import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const url = process.env.OSG_URL || "http://localhost:4567/OSG/";
try {
  const p = await b.newPage({
    ignoreHTTPSErrors: true,
    reducedMotion: "reduce",
  });
  const requests = [];
  p.on("request", (r) => requests.push(r.url()));
  p.on("pageerror", console.error);
  p.on("response", (r) => {
    if (r.url().includes(".mp4")) console.log(r.status(), r.url());
  });
  await p.goto(url);
  for (const width of [375, 1024, 1051, 1440]) {
    await p.setViewportSize({ width, height: 850 });
    await p.evaluate(() => document.fonts.ready);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const menu = p.locator("#navToggle");
    const links = p.locator("#navLinks");
    assert.equal(await menu.isVisible(), width <= 1050);
    if (width <= 1050) {
      assert(await links.isHidden());
      await menu.click();
      assert.equal(await links.locator("a:visible").count(), 8);
      await p.keyboard.press("Tab");
      await p.keyboard.press("Escape");
      assert(await links.isHidden());
      assert(await menu.evaluate(el => el === document.activeElement));
      await menu.click();
      await links.locator('[href="#gallery"]').click();
      assert.equal(new URL(p.url()).hash, "#gallery");
      assert(await links.isHidden());
      await p.evaluate(() => window.scrollTo(0, 0));
    } else {
      assert.equal(await links.locator("a:visible").count(), 8);
      assert(await links.evaluate(el => el.scrollHeight <= el.clientHeight && el.clientHeight <= 48));
    }
    await p.screenshot({
      path: "/tmp/landing" + width + ".jpg",
      fullPage: true,
    });
  }
  assert(
    !requests.some((r) => /\.mp4|\/cesium\/|\/cape\/|samples.json/.test(r)),
  );
  assert.equal(await p.locator(".updates a").count(), 3);
  await p.locator("#watch").click();
  const v = p.locator("video");
  await p.waitForFunction(
    () => document.querySelector("video").currentTime > 0.1,
    null,
    { timeout: 15000 },
  );
  assert.equal(await v.evaluate((v) => Math.round(v.duration)), 300);
  await v.evaluate((v) => {
    v.textTracks[0].mode = "hidden";
    v.currentTime = 82;
  });
  await p.waitForFunction(() =>
    document.querySelector("video").textTracks[0].activeCues?.[0]?.text.includes("Flight Studio"),
  );
  await v.evaluate((v) => (v.currentTime = 176));
  await p.waitForFunction(
    () => document.querySelector("video").currentTime > 176.1,
  );
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => !document.querySelector("video").src);
  await p.locator(".hero").getByText("Enter SiteLens").click();
  await p.getByText("Split", { exact: true }).waitFor();
  await p.getByLabel("SiteLens dataset").selectOption("pfas");
  await p.locator(".pfMark").first().waitFor();
  await p.getByLabel("SiteLens dataset").selectOption("cape");
  await p.waitForURL("**/app.html");
  console.log("Landing page, playback, seek and workspace navigation passed");
} finally {
  await b.close();
}
