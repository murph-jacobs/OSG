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
await p.goto(process.env.OSG_URL ?? "http://localhost:5173");
const click = (label) => p.getByText(label, { exact: true }).first().click();
await click("Split");
await p.locator(".selected").waitFor();
await p.locator(".orientation span").waitFor();
await p.waitForTimeout(3000);
// Pick an isolated location north of the default selection at this viewport.
const before = await p.locator(".info h2").innerText();
await p.mouse.click(256, 369);
await p.waitForFunction(
  (name) => document.querySelector(".info h2")?.innerText !== name,
  before,
);
await p.locator(".ports button[aria-pressed=true]").waitFor();
console.log("2D pick", await p.locator(".info h2").innerText());
await p.getByLabel("Resize views").press("ArrowRight");
assert.equal(await p.locator(".divider").getAttribute("aria-valuenow"), "55");
await click("chloride");
await p.getByLabel("Sampling year").selectOption("1995");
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
await click("Map layers");
assert.equal(await p.getByLabel("Sampling year").inputValue(), "1995");
assert.deepEqual(errors, []);
await b.close();
console.log("Split passed");
