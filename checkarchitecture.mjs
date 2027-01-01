import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.OSG_URL || "http://127.0.0.1:4893/OSG/";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({
    ignoreHTTPSErrors: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const fit = async (width) => {
    await p.setViewportSize({ width, height: 940 });
    await p.evaluate(() => document.fonts.ready);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      p.url() + width,
    );
  };
  await p.goto(base + "#sources");
  for (const w of [320, 375, 820, 1200, 1440]) {
    await fit(w);
    if (w === 1440 || w === 375)
      await p
        .locator("#sources")
        .screenshot({ path: "/tmp/hood" + w + ".jpg" });
  }
  for (const btn of await p.locator(".miniModel button").all()) {
    await btn.click();
    assert(
      (await p.locator("#entityNote").innerText()).includes(
        (await btn.innerText()).toLowerCase(),
      ),
    );
  }
  await p.locator('.hoodGrid a[href="./architecture/"]').click();
  await p.locator("#flow button").first().waitFor();
  for (const [route, count] of [
    ["current", 5],
    ["eia", 4],
    ["warehouse", 4],
  ]) {
    if (route !== "current")
      await p
        .locator('a[href="#' + route + '"]:visible')
        .first()
        .click();
    await p.locator('body[data-route="' + route + '"]').waitFor();
    assert.equal(await p.locator("#flow button").count(), count);
    const labels = await p.locator("#flow").innerText();
    assert.equal(labels.includes("Gold"), route === "warehouse");
    assert.equal(labels.includes("EQuIS"), route === "eia");
    for (const width of [320, 375, 720, 960, 1280]) {
      await fit(width);
      if (width === 1280 || width === 375)
        await p.screenshot({
          fullPage: true,
          path: "/tmp/arch" + route + width + ".jpg",
        });
    }
    for (const btn of await p.locator("#flow button").all()) {
      await btn.click();
      assert.equal(await btn.getAttribute("aria-pressed"), "true");
      assert(await p.locator("#detail h2").isVisible());
    }
    await p.locator("#next").click();
    assert(await p.locator("#back").isDisabled());
    await p.locator("#next").press("Enter");
    await p.locator("#back").click();
  }
  await p.goBack();
  await p.locator("body[data-route=eia]").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Homepage, model interactions, all 13 stages, alternative sources, keyboard and browser navigation passed",
  );
} finally {
  await b.close();
}
