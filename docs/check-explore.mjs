import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({
    ignoreHTTPSErrors: true,
    viewport: { width: 1400, height: 900 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const base = process.env.OSG_URL || "http://localhost:4791/OSG/";
  await p.goto(base + "docs/#navigation");
  for (const key of [
    "navigation",
    "map-studio",
    "filters",
    "split",
    "terrain",
    "geology",
    "sections",
    "pins",
    "plumes",
    "trends",
    "screening",
    "intelligence",
  ]) {
    const tab = p.locator('nav a[href="#' + key + '"]');
    await tab.click();
    await p.locator('nav a[aria-current=page][href="#' + key + '"]').waitFor();
    assert((await p.locator("main section").count()) >= 4);
    assert(
      (await p.locator("main .primary").getAttribute("href")).includes(
        ["geology", "split", "screening"].includes(key) ? "pfas/" : "app.html",
      ),
    );
    await p.evaluate(() =>
      Promise.all(
        [...document.images].map((im) => {
          im.loading = "eager";
          return im.decode();
        }),
      ),
    );
    const links = p.locator(".toc a");
    await links.last().click();
    await p.waitForFunction(
      () =>
        document.querySelector("section:last-of-type").getBoundingClientRect()
          .top < innerHeight,
    );
    await p.locator(".shot").first().click();
    await p.locator("dialog img").evaluate((img) => img.decode());
    await p.keyboard.press("Escape");
    console.log(key, await p.locator("main section").count());
  }
  await p.setViewportSize({ width: 375, height: 830 });
  await p.goto(base + "docs/#pins/pin");
  await p.locator("#pin").waitFor();
  await p.locator(".jump summary").click();
  await p.locator(".jump a").last().click();
  await p.waitForURL("**/save");
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
