import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  ignoreHTTPSErrors: true,
  viewport: { width: 1380, height: 860 },
});
p.setDefaultTimeout(60000);
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message);
});
p.on("console", (e) => {
  if (e.type() === "error") console.log(e.text().slice(0, 120));
});
const shot = (name) =>
  p.screenshot({
    path: (process.env.SHOTS || "/tmp/") + "FL2-" + name + ".jpg",
  });
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const open = () =>
  p.locator(".syncbar button").filter({ hasText: "Flight Studio" }).click();
const distance = p.getByLabel("Flight distance");
const progress = () =>
  p.waitForFunction(
    () => +document.querySelector(".flControls input")?.value > 2,
  );
const jump = async (n) => {
  await distance.evaluate((e, n) => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set.call(e, "" + n);
    e.dispatchEvent(new Event("input", { bubbles: true }));
  }, n);
  await p.waitForTimeout(500);
};
try {
  await p.goto(
    (process.env.OSG_URL || "http://127.0.0.1:4791/OSG/") +
      "app.html?release=fl2",
    { waitUntil: "domcontentloaded" },
  );
  await open();
  await click("Below ground");
  await p.getByText(/Follows USGS/).waitFor();
  const field = p.locator(".flConfig input[type=number]");
  for (const n of [60, 80, 90, 110, 100]) {
    await field.fill("" + n);
    console.log(n, await p.locator(".flStats").innerText());
  }
  await p.getByLabel("Path name").fill("Cape traverse");
  await click("Save path");
  await p.reload({ waitUntil: "domcontentloaded" });
  await open();
  await p.getByRole("button", { name: /^Cape traverse/ }).click();
  await p.getByText(/Follows USGS/).waitFor();
  assert.equal(await field.inputValue(), "100");
  await shot("planner");
  await click("Start flight");
  await progress();
  await click("Pause flight");
  const badge = p.locator(".flBadge");
  const initial = await badge.innerText();
  await p.evaluate(() => {
    const proto = Cesium.Scene.prototype,
      render = proto.render;
    proto.render = function (...args) {
      window.testScene = this;
      return render.apply(this, args);
    };
  });
  await jump(380);
  const mid = await badge.innerText();
  console.log(initial, mid);
  assert.notEqual(initial, mid);
  assert.match(mid, /100 ft below terrain · -2\.2 m NAVD88/);
  await shot("depth");
  // FSW 591 has multiple profile intervals. The nearer stop at 380 m can have just one.
  await jump(200);
  await p.locator(".flStack button[aria-pressed=false]").first().click();
  assert.match(await p.locator(".flCard").innerText(), /pinned/i);
  await click("Next →");
  await click("← Previous");
  console.log(await p.locator(".flVelocity").innerText());
  await click("Play flight");
  await p.getByText(/Slowing near well/).waitFor();
  await click("Pause flight");
  await p.locator(".flAuto").click();
  assert.equal(
    await p.locator(".flAuto").getAttribute("aria-pressed"),
    "false",
  );
  const pick = await p.evaluate(() => {
    const scene = window.testScene,
      rect = scene.canvas.getBoundingClientRect();
    for (let j = 0; j < scene.primitives.length; j++) {
      const layer = scene.primitives.get(j);
      if (!(layer instanceof Cesium.PointPrimitiveCollection)) continue;
      for (let i = 0; i < layer.length; i++) {
        const item = layer.get(i);
        if (!item.id?.interval_id) continue;
        const xy = scene.cartesianToCanvasCoordinates(item.position);
        if (
          !xy ||
          xy.x < 15 ||
          xy.y < 130 ||
          xy.x > rect.width - 15 ||
          xy.y > rect.height - 145
        )
          continue;
        const id = scene.pick(xy)?.id;
        if (id?.interval_id)
          return [xy.x + rect.left, xy.y + rect.top, id.name];
      }
    }
  });
  assert(pick);
  await p.mouse.click(pick[0], pick[1]);
  await p
    .locator(".flCard")
    .filter({ hasText: /pinned/i })
    .waitFor();
  console.log("3D point", pick[2], await p.locator(".flCard b").innerText());
  assert.equal(await p.locator(".flCard b").innerText(), pick[2]);
  await click("Edit route");
  await click("Draw path");
  const map = p.locator(".flMap canvas").first();
  for (const [x, y] of [
    [630, 520],
    [510, 380],
    [305, 305],
  ])
    await map.click({ position: { x, y } });
  await p.getByRole("button", { name: /Round turns/ }).click();
  await field.fill("75");
  await p.getByLabel("Path name").fill("Custom");
  await click("Save path");
  await p.reload({ waitUntil: "domcontentloaded" });
  await open();
  await p.getByRole("button", { name: /Custom ·/ }).click();
  await p.getByText(/Follows USGS/).waitFor();
  assert.equal(await field.inputValue(), "75");
  await p.locator(".flPin").nth(2).waitFor();
  assert.equal(await p.locator(".flPin").count(), 3);
  assert.equal(
    await p
      .getByRole("button", { name: /Round turns/ })
      .getAttribute("aria-pressed"),
    "true",
  );
  await click("Start flight");
  await progress();
  await click("Pause flight");
  assert.equal(
    await p.locator(".flAuto").getAttribute("aria-pressed"),
    "false",
  );
  await shot("custom");
  await click("Exit flight");
  assert.deepEqual(errors, []);
  console.log("FL2 passed");
} catch (e) {
  await shot("error");
  throw e;
} finally {
  await b.close();
}
