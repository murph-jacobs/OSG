import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({
    ignoreHTTPSErrors: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  const loads = [];
  p.on("request", (r) => loads.push(r.url()));
  await p.goto(
    (process.env.OSG_URL || "http://localhost:4698/OSG/") + "#gallery",
  );
  const img = p.locator("#sheet img");
  const ready = () => img.evaluate((el) => el.decode());
  for (const width of [1440, 375, 320, 768]) {
    await p.setViewportSize({ width, height: 820 });
    await p.evaluate(() => document.fonts.ready);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      String(width),
    );
  }
  assert.equal(await p.locator(".demoBadge").count(), 6);
  assert.equal(await p.locator("[data-example]").count(), 6);
  assert(!loads.some((u) => /gallery\/.*(jpg|pdf)/.test(u)));
  for (const width of [1280, 375]) {
    await p.setViewportSize({ width, height: 840 });
    await p.locator("#gallery").scrollIntoViewIfNeeded();
    await p.waitForTimeout(300);
    await p.screenshot({ path: "/tmp/gallery" + width + ".jpg" });
    for (const card of await p.locator("[data-example]").all()) {
      await card.click();
      await ready();
      await p.getByLabel("Zoom in", { exact: true }).click();
      const sheet = p.locator("#sheet");
      const pos = await sheet.boundingBox();
      const x = pos.x + pos.width / 2,
        y = pos.y + pos.height / 2;
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x - 65, y - 50);
      await p.mouse.up();
      assert(await sheet.evaluate((e) => e.scrollLeft > 0 || e.scrollTop > 0));
      await p.locator("#fit").click();
      await p.locator("#detail").click();
      assert(await sheet.evaluate((el) => el.classList.contains("zoomed")));
      assert(
        (await p.locator("#tryDemo").getAttribute("href")).includes(
          await card.getAttribute("data-demo"),
        ),
      );
      await p.locator("#fit").click();
      if (await p.locator("#viewer select").isVisible()) {
        for (const value of ["7", "11", "16", "21", "3"]) {
          await p.locator("#viewer select").selectOption(value);
          await ready();
          assert((await img.getAttribute("src")).endsWith(value + ".jpg"));
        }
      }
      if (width === 1280 && (await p.locator("#saveExample").isVisible())) {
        const [file] = await Promise.all([
          p.waitForEvent("download"),
          p.locator("#saveExample").click(),
        ]);
        assert.equal(await file.failure(), null);
        console.log(file.suggestedFilename());
      }
      await p.keyboard.press("Escape");
    }
  }
  await p.locator("[data-example]").first().click();
  await p.locator("#previous").click();
  await ready();
  assert.match(await img.getAttribute("src"), /trends.jpg$/);
  await p.locator("#next").click();
  await ready();
  assert.match(await img.getAttribute("src"), /figure.jpg$/);
  assert.deepEqual(errors, []);
  console.log("Gallery passed");
} finally {
  await browser.close();
}
