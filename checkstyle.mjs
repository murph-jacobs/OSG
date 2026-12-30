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
p.setDefaultTimeout(25000);
p.on("console", (m) => {
  if (m.type() === "error" && !m.text().startsWith("Failed to load resource"))
    console.log(m.text().slice(0, 200));
});
const press = (name) => p.getByRole("button", { name, exact: true }).click();
const counts = () =>
  p
    .locator("button.legend b")
    .evaluateAll((ns) => ns.reduce((a, b) => a + Number(b.textContent), 0));
await p.locator(".selected").waitFor();
assert.equal(await counts(), 376);
await press("Expand inspector");
await p.locator(".stats").waitFor();
await press("Full screen inspector");
await p.screenshot({ path: "/tmp/full.png" });
await p.keyboard.press("Escape");
await press("Compact inspector");
await click("Layer details & display");
await click("Symbology");
await p.getByRole("combobox", { name: "Symbols" }).selectOption("Color + size");
for (const v of [
  "Natural breaks",
  "Quantile",
  "Equal interval",
  "Logarithmic",
  "Screening level",
  "Custom",
]) {
  await p.getByLabel("Classification").selectOption(v);
  assert.equal(await counts(), 376);
}
await p.getByLabel("Breaks · µmol/L").fill("50,20");
assert.ok(await p.getByText("Apply", { exact: true }).isDisabled());
await p.getByLabel("Breaks · µmol/L").fill("100,200,400");
await click("Apply");
await p.getByRole("combobox", { name: "Palette" }).selectOption("Viridis");
await click("Symbology");
const button = p.locator("button.legend").first();
const n = await button.locator("b").innerText();
await button.click();
assert.match(
  await p.locator(".count").innerText(),
  new RegExp(n + " coordinates"),
);
await p.mouse.move(500, 500);
await p.waitForTimeout(600);
await p.screenshot({ path: "/tmp/sym.png" });
await p.locator(".legendHead button").click();
await click("chloride");
assert.equal(await counts(), 376);
await click("nitrate");
await p.locator("button.legend").nth(3).click();
await openTool("Sections");
await click("Draw transect");
await p.mouse.click(760, 230);
await p.mouse.click(720, 453);
await p.mouse.click(670, 700);
await click("Done");
await p.locator(".sectHead .libraryButton").click();
await p.getByRole("textbox", { name: "Transect name" }).fill("Class test");
await p.locator(".library[open] form button").click();
await p.reload();
await openTool("Sections");
await p.locator(".savedItem button").first().click();
await click("Report");
assert.match(
  await p.locator(".reportSheets").textContent(),
  /Location peak >= 400/,
);
assert.deepEqual(errors, []);
await b.close();

async function openTool(name) {
  const button = p.locator(".rail").getByRole("button", { name, exact: true });
  if ((await button.getAttribute("aria-pressed")) !== "true")
    await button.click();
}
