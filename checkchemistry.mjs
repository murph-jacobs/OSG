import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  ignoreHTTPSErrors: true,
  viewport: { width: 1540, height: 940 },
  reducedMotion: "reduce",
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(90000);
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const shot = (name) =>
  p.screenshot({
    path: (process.env.SHOTS || "/tmp/") + "UX12-" + name + ".jpg",
  });
const tip = p.locator(".ncFloat .ncCard"),
  panel = p.locator(".info .ncCard");
async function verify(mode, x, y) {
  await p.mouse.move(x, y);
  await tip.waitFor({ timeout: 40000 });
  const id = await tip.getAttribute("data-interval");
  assert(id);
  const value = await tip.locator(".ncValue").innerText();
  await shot(mode);
  await p.mouse.click(x, y);
  await p.waitForFunction(
    (id) => document.querySelector(".info .ncCard")?.dataset.interval === id,
    id,
  );
  assert.equal(await panel.locator(".ncValue").innerText(), value);
  console.log(mode, id, value);
}
try {
  await p.goto(
    (process.env.OSG_URL || "http://127.0.0.1:4791/OSG/") +
      "app.html?ux12=cards",
    { waitUntil: "domcontentloaded" },
  );
  await p.getByLabel("Find site", { exact: true }).fill("413811070323236");
  await p.locator(".search section button").first().click();
  await panel.waitFor();
  await p.waitForTimeout(2600);
  const r = await p.locator(".selected").first().boundingBox();
  await verify("2D", r.x + r.width / 2, r.y + r.height / 2);
  await click("chloride");
  assert.match(await panel.innerText(), /chloride/i);
  await click("3D");
  await p.locator(".cesium-widget canvas").first().waitFor();
  await p.evaluate(() => {
    const proto = Cesium.Scene.prototype,
      render = proto.render;
    proto.render = function (...a) {
      window.testScene = this;
      return render.apply(this, a);
    };
  });
  await p.getByLabel("Camera perspective").selectOption("Oblique");
  for (const mode of ["3D", "Split"]) {
    if (mode === "Split") await click(mode);
    await p.waitForTimeout(3500);
    const point = await p.evaluate(() => {
      const s = window.testScene,
        rect = s.canvas.getBoundingClientRect();
      function find(c) {
        for (let i = 0; i < c.length; i++) {
          const v = c.get(i);
          if (
            v instanceof Cesium.PrimitiveCollection ||
            v instanceof Cesium.BillboardCollection
          ) {
            const hit = find(v);
            if (hit) return hit;
          } else if (v.show && v.id?.interval_id) {
            const q = s.cartesianToCanvasCoordinates(v.position);
            if (!q) continue;
            const x = q.x + rect.left,
              y = q.y + rect.top;
            if (
              document.elementFromPoint(x, y) === s.canvas &&
              s.pick(q)?.id?.interval_id
            )
              return [x, y];
          }
        }
      }
      return find(s.primitives);
    });
    console.log(mode, point);
    assert(point);
    await verify(mode, ...point);
  }
  assert.deepEqual(errors, []);
} catch (e) {
  await shot("error");
  console.error(errors);
  throw e;
} finally {
  await b.close();
}
