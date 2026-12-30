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
const click = (label) =>
  p.getByText(label, { exact: true }).filter({ visible: true }).first().click();
await openTool("Sections");
await click("Draw transect");
await p.mouse.click(760, 230);
await p.mouse.click(720, 453);
await p.mouse.click(670, 700);
await click("Done");
const dialog = p.getByRole("dialog");
await dialog.waitFor();
console.log(await dialog.locator(".sectHead").innerText());
const count = async () => dialog.locator(".sectInterval").count();
const original = await count();
const bounds = await dialog.locator(".sectPlot svg").first().boundingBox();
assert.ok(bounds.width > 1300 && bounds.height > 450);
assert.ok(original > 0);
assert.match(await dialog.locator(".sectRead").innerText(), /1240 µmol/);
await click("Layers");
await dialog.getByLabel("Land profile").check();
await dialog.getByLabel("Water profile").check();
await dialog.getByLabel("Well labels").check();
assert.ok(await dialog.locator(".landGuide").getAttribute("d"));
assert.ok(await dialog.locator(".waterGuide").getAttribute("d"));
assert.ok((await dialog.locator(".stationName").count()) > 0);
const picker = dialog.getByLabel("Overlapping intervals");
await picker.selectOption({ index: 1 });
await dialog.getByLabel("Missing results").selectOption("Fade");
assert.ok((await dialog.locator('.sectInterval[opacity="0.18"]').count()) > 0);
await dialog.getByLabel("Missing results").selectOption("Hide");
assert.ok((await count()) < original);
await dialog.getByLabel("Missing results").selectOption("Show");
await click("Layers");
if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE });
await click("Expand");
await dialog.getByLabel("Zoom in horizontally").click();
await p.waitForFunction(
  () => document.querySelector(".sectPlot").scrollLeft > 0,
);
for (const factor of [1, 2, 5, 10]) {
  await dialog.getByLabel("Vertical exaggeration").selectOption(String(factor));
  assert.match(
    await dialog.locator(".sectLegend").textContent(),
    new RegExp("Vertical scale " + factor + "×"),
  );
}
await click("Fit");
await click("Controls");
await dialog.getByLabel("Distance each side in meters").fill("350");
assert.ok((await count()) > original);
await dialog.getByRole("button", { name: "chloride" }).click();
await dialog.getByLabel("Sampling year").selectOption("1995");
const filteredCount = await count();
assert.ok(filteredCount > 0);
await click("Table");
assert.equal(await dialog.locator("tbody tr").count(), filteredCount);
await dialog.locator("tbody tr button").first().click();
const site = await dialog.locator("tbody tr button").first().innerText();
await click("Plot");
await p.setViewportSize({ width: 390, height: 844 });
await p.waitForTimeout(400);
assert.ok(
  (await dialog.locator(".sectPlot svg").first().boundingBox()).width >= 720,
);
await click("Show on map");
assert.equal(await p.locator(".info h2").innerText(), site);
await openTool("Sections");
await click("Open cross section");
await dialog.waitFor();
await p.keyboard.press("Escape");
await dialog.waitFor({ state: "detached" });
assert.deepEqual(errors, []);
await b.close();
console.log("Section passed");

async function openTool(name) {
  const button = p.locator(".rail").getByRole("button", { name, exact: true });
  if ((await button.getAttribute("aria-pressed")) !== "true")
    await button.click();
}
