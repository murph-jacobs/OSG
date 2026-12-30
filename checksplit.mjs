import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
import assert from "node:assert/strict";
const p = await b.newPage({ viewport: { width: 1440, height: 840 } });
const errors = [];
p.on("pageerror", (e) => {
  console.log(e.message);
  errors.push(e.message);
});
await p.goto(new URL("app.html", process.env.OSG_URL ?? "http://localhost:5173").href);
const click = (label) => p.getByText(label, { exact: true }).first().click();
await click("Split");
await p.locator(".selected").waitFor();
await p.locator(".orientation span").waitFor();
await p.waitForTimeout(3000);
// Pick an isolated location north of the default selection at this viewport.
const before = await p.locator(".info h2").innerText();
// Capture the actual Cesium pose immediately before the linked flight.
await p.evaluate(() => {
  const original = Cesium.Camera.prototype.lookAt;
  Cesium.Camera.prototype.lookAt = function (...args) {
    window.pose = () => [
      ...Object.values(this.positionWC),
      ...Object.values(this.directionWC),
    ];
    window.startPose = window.pose();
    Cesium.Camera.prototype.lookAt = original;
    return original.apply(this, args);
  };
});
const box = await p.locator("#map").boundingBox();
await p.mouse.click(box.x + box.width / 2 - 24, box.y + box.height / 2 - 111);
await p.waitForFunction(
  (name) => document.querySelector(".info h2")?.innerText !== name,
  before,
);
await p.locator(".ports button[aria-pressed=true]").waitFor();
console.log("2D pick", await p.locator(".info h2").innerText());
const card = p.locator(".focusCard");
await card.waitFor();
assert.equal(await p.locator(".gridReference").innerText(), "Depth below ground at well (ft)");
assert.equal(
  await card.locator("strong").textContent(),
  await p.locator(".info h2").textContent(),
);
assert.match(await card.innerText(), /ft below land/);
assert.match(await card.innerText(), /Elevation · .* m NGVD29/);
assert.match(await card.innerText(), /Peak nitrate/);
await p.waitForTimeout(1100);
if (process.env.CAPTURE_FOCUS)
  await p.screenshot({ path: process.env.CAPTURE_FOCUS });
const pose = () => p.evaluate(() => window.pose());
const zoomed = await pose();
const start = await p.evaluate(() => window.startPose);
assert.notDeepEqual(zoomed, start);
const next = p.locator('.ports button[aria-pressed="false"]').first();
const nextName = await next.locator("small").textContent();
await next.click();
await card.getByText(nextName, { exact: true }).waitFor();
assert.deepEqual(await pose(), zoomed);
await p.keyboard.press("Escape");
await card.waitFor({ state: "detached" });
const restored = await pose();
assert.ok(
  restored.every((v, i) => Math.abs(v - start[i]) < 1e-6),
  "Escape should restore the camera",
);
console.log("Focus and restore passed");
await p.getByLabel("Resize views").press("ArrowRight");
assert.equal(await p.locator(".divider").getAttribute("aria-valuenow"), "55");
await click("chloride");
// This station has a chloride result only in 2007. Filtered sites have no map pin.
await p.getByLabel("Sampling year").selectOption("2007");
await p.locator(".search input").fill("413828070323502");
await p.locator(".search input").press("Enter");
await p.getByText("USGS 413828070323502").waitFor();
await p.getByLabel("Link cameras").click();
await p.setViewportSize({ width: 390, height: 844 });
await p.getByLabel("Close inspector").click();
await p.waitForTimeout(1500);
assert.equal(
  await p.locator(".divider").getAttribute("aria-orientation"),
  "horizontal",
);
await click("3D");
await click("Split");
await p.locator(".selected").waitFor();
await click("2D");

assert.equal(await p.getByLabel("Sampling year").inputValue(), "2007");
assert.deepEqual(errors, []);
await b.close();
console.log("Split passed");
