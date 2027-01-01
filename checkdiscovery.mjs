import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.OSG_URL || "http://127.0.0.1:4889/OSG/";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({
    ignoreHTTPSErrors: true,
    reducedMotion: "no-preference",
  });
  p.setDefaultTimeout(15000);
  for (const [route, count] of Object.entries({
    "capabilities/explore": 3,
    "capabilities/analyze": 4,
    "capabilities/deliver": 3,
    "features/flight-studio": 1,
    "features/hazard-index": 1,
    "features/chloride-curtain": 1,
  })) {
    await p.goto(base + route + "/");
    await p.locator(".guideBadge").first().waitFor();
    assert.equal(await p.locator(".guideBadge i").count(), count);
    assert.equal(
      await p.locator(".guideBadge svg").count(),
      await p.locator("video").count(),
    );
    assert.equal(
      await p.locator(".detailLabel").count(),
      await p.locator(".picture").count(),
    );
    for (const cue of await p.locator(".guideCue:has(i)").all()) {
      await cue.evaluate((el) =>
        el.scrollIntoView({ block: "start", behavior: "instant" }),
      );
      await p.waitForTimeout(180);
    }
    assert.equal(await p.locator(".guideGlow").count(), count, route);
    console.log(route, await p.locator(".guideGlow").count(), count);
    await p.setViewportSize({ width: 320, height: 840 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.setViewportSize({ width: 1280, height: 900 });
  }
  const choice = p.locator(".switch button").first();
  await p.waitForSelector(".guideGlow");
  await choice.focus();
  assert.equal(await p.locator(".guideGlow").count(), 0);
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await choice.scrollIntoViewIfNeeded();
  await p.waitForTimeout(180);
  assert.equal(await p.locator(".guideGlow").count(), 0);
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.reload();
  await choice.waitFor();
  await p.waitForTimeout(180);
  assert.equal(await p.locator(".guideGlow").count(), 0);
  console.log(
    "Discovery cues, keyboard cancellation and reduced motion passed",
  );
} finally {
  await browser.close();
}
