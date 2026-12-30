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
const selected = await p.locator(".info h2").innerText();
await openTool("Sections");
await click("Draw transect");
await p.mouse.click(380, 320);
await p.mouse.click(760, 480);
await p.locator(".insert").click();
assert.equal(await p.locator(".vertex:not(.insert)").count(), 3);
const length = await p.locator(".drawBar strong").innerText();
await p.mouse.move(570, 400);
await p.mouse.down();
await p.mouse.move(590, 570, { steps: 4 });
await p.mouse.up();
await p.waitForFunction(
  (old) => document.querySelector(".drawBar strong").innerText !== old,
  length,
);
await p.mouse.click(696, 315);
await click("Undo");
await click("Done");
await p.getByRole("dialog").waitFor();
await click("Back to map");
assert.equal(await p.locator(".info h2").innerText(), selected);
await openTool("Sections");
await click("Edit transect");
await click("Undo");
await click("Cancel");
await openTool("Sections");
await click("Edit transect");
assert.equal(await p.locator(".vertex:not(.insert)").count(), 3);
await click("Clear");
await p.getByText("Draw transect").waitFor();
await openTool("Sections");
await click("Draw transect");
await p.mouse.click(320, 250);
await p.mouse.click(340, 300);
await click("Done");
await p.getByText("Include nearest location").click();
await p.locator(".sectInterval").first().waitFor();
await click("Edit line");
await p.locator(".drawBar").waitFor();
await click("Cancel");
await openTool("Sections");
await click("Open cross section");
await p.getByRole("dialog").waitFor();
assert.deepEqual(errors, []);
await b.close();
console.log("Transect passed");

async function openTool(name) {
  const button = p.locator(".rail").getByRole("button", { name, exact: true });
  if ((await button.getAttribute("aria-pressed")) !== "true")
    await button.click();
}
