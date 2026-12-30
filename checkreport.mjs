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
await openTool("Sections");
await click("Draw transect");
await p.mouse.click(760, 230);
await p.mouse.click(720, 453);
await p.mouse.click(670, 700);
await click("Done");
const dialog = p.getByRole("dialog");
await dialog.waitFor();
p.setDefaultTimeout(20000);
const trend = process.env.TREND_REPORT;
if (trend) {
  const display = dialog.getByLabel("Section display");
  await display.selectOption("direction");
  await dialog
    .locator(".sectLegend strong")
    .filter({ hasText: "Trend direction" })
    .waitFor();
  assert.ok(
    (await dialog.locator(".sectInterval[fill='#00786e']").count()) > 0,
  );
  await display.selectOption(trend);
  await dialog
    .locator(".sectLegend strong")
    .filter({ hasText: /Trend direction|Sen’s slope/ })
    .waitFor();
}
await click("Callouts");
await click("Pin interval");
await click("Pin location");
p.on("console", (msg) => {
  if (msg.type() === "error") console.log(msg.text().slice(0, 150));
});
if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE });
await click("Report");
await p.getByLabel("Title", { exact: true }).fill("Cape Cod test");
await p.screenshot({ path: "/tmp/preview.png" });
assert.equal(await p.locator(".reportSheets>svg").count(), 2);
for (const format of ["SVG", "PDF"]) {
  const download = p.waitForEvent("download", { timeout: 25000 });
  await click("Download " + format);
  const file = await download;
  await file.saveAs("/tmp/section." + format.toLowerCase());
}
const { readFile } = await import("node:fs/promises");
const vector = await readFile("/tmp/section.svg", "utf8");
if (trend) {
  assert.match(vector, /Mann–Kendall/);
  assert.match(vector, /Adjusted p/);
  assert.ok(vector.includes("Slope (µmol/L/year)"));
  assert.ok(
    vector.includes(trend === "rate" ? "Sen’s slope" : "Trend direction"),
  );
  assert.match(vector, />-1.45</);
  assert.doesNotMatch(vector, /Sample date/);
} else {
  assert.match(vector, /1995-12-07/);
  assert.match(vector, /2005-07-13/);
}
assert.match(vector, /Sheet 2 \/ 2/);
assert.equal(
  (await readFile("/tmp/section.pdf")).subarray(0, 5).toString(),
  "%PDF-",
);
await click("Back to section");
assert.equal(await p.locator(".resultPin").count(), 2);
assert.deepEqual(errors, []);
await b.close();

async function openTool(name) {
  const button = p.locator(".rail").getByRole("button", { name, exact: true });
  if ((await button.getAttribute("aria-pressed")) !== "true")
    await button.click();
}
