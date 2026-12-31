import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const base = process.env.OSG_URL || "http://127.0.0.1:4791/OSG/";
try {
  for (const pf of [false, true]) {
    const p = await browser.newPage({
      viewport: { width: 1200, height: 720 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(80000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() =>
      localStorage.setItem(
        "sitelens.basemap.v1",
        JSON.stringify({ choice: "none", opacity: 100 }),
      ),
    );
    await p.goto(base + (pf ? "pfas/" : "app.html"), {
      waitUntil: "domcontentloaded",
    });
    const button = (name) =>
      p.getByRole("button", { name, exact: true }).first();
    if (pf) await p.locator(".pfMark").first().waitFor();
    await button("Split").click();
    const flat = p.locator(".maplibregl-canvas").first(),
      scene = p.locator(".cesium-widget canvas").first();
    await scene.waitFor();
    const menu = p.getByLabel("Camera perspective");
    await menu.selectOption("Underground");
    await p.waitForTimeout(3000);
    await p.evaluate(() => {
      const C = window.Cesium,
        proto = C.Camera.prototype,
        old = proto.lookAt;
      proto.lookAt = function (c, o) {
        if (o && Number.isFinite(o.range)) {
          const a = C.Cartographic.fromCartesian(c);
          window.lastPose = {
            x: a.longitude,
            y: a.latitude,
            h: a.height,
            pitch: o.pitch,
            heading: o.heading,
            range: o.range,
          };
        }
        return old.apply(this, arguments);
      };
    });
    const pose = async () => {
      await p.waitForTimeout(1100);
      return p.evaluate(() => window.lastPose);
    };
    async function gesture(el, wheel = false, right = false) {
      const box = await el.boundingBox(),
        x = box.x + box.width * 0.46,
        y = box.y + box.height * 0.52;
      const button = right ? "right" : "left";
      await p.mouse.move(x, y);
      if (wheel) await p.mouse.wheel(0, -250);
      else {
        await p.mouse.down({ button });
        await p.mouse.move(x + 53, y + 10, { steps: 3 });
        await p.mouse.up({ button });
      }
    }
    await gesture(scene, false, true);
    const before = await pose();
    assert.ok(before);
    await gesture(flat);
    const pan = await pose();
    console.log(pf ? "PFAS" : "Cape", before, pan);
    assert.notEqual(before.x, pan.x);
    await gesture(flat, true);
    const zoom = await pose();
    console.log("zoom", zoom);
    assert.ok(zoom.range < pan.range);
    for (const key of ["pitch", "heading", "h"])
      assert.ok(Math.abs(zoom[key] - before[key]) < 1e-5, key);
    const shot = () => flat.screenshot();
    const start = await shot();
    await gesture(scene);
    await pose();
    const moved = await shot();
    assert.ok(!start.equals(moved), "3D drag should move map");
    await gesture(scene, true);
    const last = await pose();
    assert.ok(!moved.equals(await shot()), "3D zoom should move map");
    if (!pf) {
      await button("Link cameras").click();
      await gesture(flat);
      await gesture(flat, true);
      assert.deepEqual(await pose(), last);
      await button("Link cameras").click();
      await gesture(flat);
      assert.notEqual((await pose()).x, last.x);
    }
    assert.equal(await menu.inputValue(), "Underground");
    assert.deepEqual(errors, []);
    await p.close();
    console.log("Passed", pf ? "PFAS" : "Cape");
  }
} finally {
  await browser.close();
}
