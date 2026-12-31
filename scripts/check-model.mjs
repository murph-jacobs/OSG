import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.argv[2];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({ ignoreHTTPSErrors: true });
  page.on("pageerror", console.error);
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 900 });
    let baseline;
    for (const section of ["methods", "model"]) {
      await page.goto(base + section + "/");
      await page.waitForSelector("article");
      await page.evaluate(() => document.fonts.ready);
      const style = await page.evaluate(() =>
        ["html", "header", ".logo", "aside", "article", "h2", ".pdf"].map(
          (s) => {
            const c = getComputedStyle(document.querySelector(s));
            return [
              c.fontFamily,
              c.fontSize,
              c.color,
              c.backgroundColor,
              c.padding,
              c.borderRadius,
              c.display,
            ];
          },
        ),
      );
      if (!baseline) baseline = style;
      else assert.deepEqual(style, baseline);
    }
    await page.waitForSelector(".diagram g");
    assert.equal(await page.locator("g").count(), 45);
    assert.equal(await page.locator(".diagram").count(), 7);
    assert.equal(
      new Set(
        await page
          .locator("article:not(#flow) g")
          .evaluateAll((nodes) =>
            nodes.map((n) => n.getAttribute("aria-label")),
          ),
      ).size,
      30,
    );
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({ path: "/tmp/model" + width + ".png" });
    for (const g of await page.locator("g").all()) {
      await g.press("Enter");
      assert.equal(
        await g.evaluate(
          (n) => n.closest(".diagram").querySelector(".info b").textContent,
        ),
        await g.getAttribute("aria-label"),
      );
    }
    await page.locator('button[aria-label="Zoom in"]').first().click();
    await page.getByText("Fit", { exact: true }).first().click();
    await page.getByText("Expand", { exact: true }).first().click();
    await page.getByText("Close", { exact: true }).first().click();
    console.log(width, "OK");
  }
  if (process.argv.includes("--print")) {
    await page.evaluate(() => {
      document.querySelectorAll("details").forEach((d) => (d.open = true));
      for (const a of document.links)
        if (
          a.origin === location.origin &&
          !a.getAttribute("href").startsWith("#")
        )
          a.href = "https://murph-jacobs.github.io" + a.pathname + a.hash;
    });
    await page.pdf({
      path: "dist/model/SiteLens-Implementation.pdf",
      printBackground: true,
      preferCSSPageSize: true,
      tagged: true,
      outline: true,
    });
  }
} finally {
  await browser.close();
}
