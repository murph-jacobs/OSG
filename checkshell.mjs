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
  p.locator(".rail").getByText(label, { exact: true }).first().click();
await p.locator(".selected").waitFor();
await p.screenshot({ path: "/tmp/sldesk.png" });
await click("Sections");
assert.equal(await p.locator(".toolScroll:visible").count(), 1);
await p.screenshot({ path: "/tmp/slsections.png" });
await click("Focus");
assert.equal(await p.locator(".info").count(), 0);
await p.keyboard.press("f");
await p.locator(".info").waitFor();
await p.keyboard.press("/");
assert.equal(
  await p
    .locator(".search input")
    .evaluate((e) => e === document.activeElement),
  true,
);
await p.keyboard.press("Tab");
await p.setViewportSize({ width: 390, height: 844 });
await click("Filters");
await p.screenshot({ path: "/tmp/slmobile.png" });
await click("Filters");
await p.screenshot({ path: "/tmp/slphone.png" });
assert.deepEqual(errors, []);
await b.close();
