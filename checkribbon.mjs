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
    path: (process.env.SHOTS || "/tmp/") + "FL3C3-" + name + ".jpg",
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
async function camera(z) {
  const coords = await p.evaluate(() => {
    const c = window.flightScene.camera.positionCartographic;
    const f =
      +document.querySelector(".fr").dataset.distance /
      +document.querySelector(".flControls input").max;
    return [
      Cesium.Math.toDegrees(c.longitude),
      Cesium.Math.toDegrees(c.latitude),
      c.height / 3,
      f,
    ];
  });
  const [lon, lat, h, t] = coords;
  assert(Math.abs(lon - (-70.5391042 + t * (-70.5464701 + 70.5391042))) < 1e-7);
  assert(Math.abs(lat - (41.635544 + t * (41.6401725 - 41.635544))) < 1e-7);
  assert(Math.abs(h - z) < 0.05);
  console.log("Camera location verified", coords);
}
async function sync() {
  const result = await p.evaluate(() => {
    const r = document.querySelector(".fr"),
      s = document.querySelector(".flControls input");
    const marker = r.querySelector(".frCursor").getBoundingClientRect();
    const svg = r.querySelector(".frPlot").getBoundingClientRect();
    const span = Math.min(+s.max, 300),
      m = +s.value,
      start = Math.min(Math.max(0, m - span / 2), +s.max - span);
    if (svg.width < 200 || svg.height < 110) throw Error("Ribbon size");
    return [
      m,
      +r.dataset.distance,
      marker.x + marker.width / 2 - svg.x,
      42 + ((m - start) * (svg.width - 57)) / span,
    ];
  });
  assert(Math.abs(result[0] - result[1]) < 1e-6);
  assert(Math.abs(result[2] - result[3]) < 1, JSON.stringify(result));
  console.log("Synced", result);
}
try {
  await p.goto(
    (process.env.OSG_URL || "http://127.0.0.1:4791/OSG/") +
      "app.html?release=fl3c3",
    { waitUntil: "domcontentloaded" },
  );
  await open();
  await click("Start flight");
  await progress();
  await sync();
  await click("Pause flight");
  await p.evaluate(() => {
    const proto = Cesium.Scene.prototype,
      render = proto.render;
    proto.render = function (...args) {
      if (!this.globe) window.flightScene = this;
      return render.apply(this, args);
    };
  });
  await jump(375);
  await camera(-5);
  await sync();
  const side = (label) => p.locator("[data-side=" + label + "]");
  console.log(await p.locator(".frHead").innerText());
  assert.match(await side("Ahead").innerText(), /54\.6/);
  assert.match(await side("Behind").innerText(), /39\.8/);
  const tip = p.locator(".frPreview");
  await side("Behind").hover();
  await tip.waitFor({ timeout: 5000 });
  assert.match(await tip.innerText(), /39.8/);
  assert.match(await tip.innerText(), /NGVD29/);
  await p.keyboard.press("Escape");
  assert.equal(await tip.count(), 0);
  await shot("ribbon");
  await side("Behind").click();
  assert.match(await p.locator(".flCard").innerText(), /39\.8/);
  await sync();
  await click("Full route");
  const box = await p.locator(".frPlot").boundingBox();
  await p.mouse.click(box.x + 42 + 0.75 * (box.width - 57), box.y + 117);
  assert(Math.abs(+(await distance.inputValue()) - 600) < 2);
  await p.locator('.frPlot [data-reading="54.6"]').first().click();
  assert.match(await p.locator(".flCard").innerText(), /54\.6/);
  await click("Follow");
  await click("Next →");
  await sync();
  await distance.press("End");
  await sync();
  assert(await side("Ahead").isDisabled());
  await distance.press("Home");
  assert(await side("Behind").isDisabled());
  await click("Edit route");
  await click("Below ground");
  await p.getByText(/Follows USGS/).waitFor();
  await click("Start flight");
  await progress();
  await click("Pause flight");
  await jump(380);
  await camera(-2.21);
  assert.match(await side("Ahead").innerText(), /< 2/);
  await sync();
  await shot("terrain");
  await p.setViewportSize({ width: 1906, height: 900 });
  await jump(455);
  const mode = p.getByLabel("Transect height");
  const target = p.locator('.frWell[data-active="true"]');
  console.log(await p.locator(".frHead").innerText());
  await target.hover();
  await tip.waitFor({ timeout: 5000 });
  assert.match(await tip.innerText(), /31.6/);
  assert.match(await tip.innerText(), /NAVD88/);
  const profile = await tip.locator(".fpBody svg").boundingBox();
  assert(profile.width >= 60 && profile.height >= 90);
  assert.equal(await tip.locator(".fpBody circle").count(), 16);
  await shot("analytical");
  const nd = p.locator('.frWell[aria-label*="< 2"]').first();
  await nd.hover({ timeout: 5000 });
  console.log(await tip.innerText());
  assert.match(await tip.innerText(), /Latest nondetect/);
  assert.match(await tip.innerText(), /< 2/);
  assert.match(await p.locator(".flCard").innerText(), /31.6/);
  await shot("limit");
  await p.mouse.move(20, 20);

  assert.match(await target.textContent(), /31.6/);
  assert.match(await side("Ahead").innerText(), /13.1/);
  assert.match(await side("Behind").innerText(), /19.2/);
  for (const size of ["Compact", "Expanded", "Analytical"]) {
    await mode.selectOption(size);
    await p.waitForTimeout(400);
    await sync();
    if (size === "Compact") assert.equal(await target.count(), 0);
    else {
      const xs = await p
        .locator(".frWell rect")
        .evaluateAll((list) =>
          list.map((e) => e.getBoundingClientRect().left).sort((a, b) => a - b),
        );
      assert(xs.length >= 4 && xs.every((x, i) => !i || x - xs[i - 1] >= 88));
      assert.match(await target.textContent(), /31.6/);
    }
    if (size === "Expanded") {
      const dot = p.locator('.frPlot circle[data-reading="31.6"]').first();
      await dot.hover({ timeout: 5000 });
      assert.match(await tip.innerText(), /31.6/);
      await shot("expanded");
      await dot.click();
      assert.equal(await tip.count(), 0);
    }
  }
  await click("Play flight");
  await side("Featured").hover();
  const start = +(await distance.inputValue());
  await p.waitForFunction(
    (m) => +document.querySelector(".flControls input").value > m + 1,
    start,
    { timeout: 6000 },
  );
  await click("Pause flight");
  await jump(455);
  await target.click();
  assert.match(await p.locator(".flCard").innerText(), /Pinned/i);
  await p.setViewportSize({ width: 390, height: 850 });
  await p.waitForTimeout(500);
  await shot("small");
  assert(
    await p.locator(".fr").evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
  );

  await p.locator(".frHead button").first().click();
  assert.equal(await p.locator(".frPlot").count(), 0);
  await click("Exit flight");
  assert.deepEqual(errors, []);
  console.log("Ribbon checks passed");
} catch (e) {
  await shot("error");
  throw e;
} finally {
  await b.close();
}
