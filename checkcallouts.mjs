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
p.setDefaultTimeout(7000);
await click("Callouts");
await click("Pin interval");
const card = p.locator(".resultPin").first();
console.log(await card.innerText());
assert.match(await card.innerText(), /1240/);
const points = () =>
  p.locator(".annotationCanvas polyline").first().getAttribute("points");
for (const selector of [".pinTop>div", ".joint"]) {
  const el = p.locator(selector).first();
  const { x, y, width, height } = await el.boundingBox();
  const before = await points();
  await p.mouse.move(x + width / 2, y + height / 2);
  await p.mouse.down();
  await p.mouse.move(x + width / 2 + 30, y + height / 2 + 35, { steps: 7 });
  await p.mouse.up();
  assert.notEqual(await points(), before);
}
const saved = await points();
await p.locator(".sectHead .libraryButton").click();
await p.getByRole("textbox", { name: "Transect name" }).fill("A north");
await p.locator(".library[open] form button").click();
await p.reload();
await openTool("Sections");
await p.locator(".savedItem button").first().click();
await card.waitFor();
await p.getByText(/^Callouts ·/).click();
await p.waitForFunction(
  (v) =>
    document
      .querySelector(".annotationCanvas polyline")
      ?.getAttribute("points") === v,
  saved,
);
assert.equal(await points(), saved);
await p.getByLabel("Callout analytes").selectOption("chloride");
assert.match(await card.innerText(), /Chloride/);
await click("Pin location");
await p.screenshot({ path: "/tmp/anno.png" });
await click("Auto arrange");
assert.deepEqual(errors, []);
await b.close();

async function openTool(name) {
  const button = p.locator(".rail").getByRole("button", { name, exact: true });
  if ((await button.getAttribute("aria-pressed")) !== "true")
    await button.click();
}
