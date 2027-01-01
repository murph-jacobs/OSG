import { chromium } from "playwright";
import assert from "node:assert/strict";
import "./capabilities/analyze/snapshot.mjs";
const base = process.env.OSG_URL || "http://127.0.0.1:4877/OSG/";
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
    if (r.status() >= 400) console.log(r.status(), r.url());
  });
  await p.goto(base + "#capabilities");
  await p.locator("#capabilities a").nth(1).click();
  await p.locator("#plume").waitFor();
  assert.equal(p.url(), base + "capabilities/analyze/");
  for (let width of [1440, 1024, 375, 320]) {
    await p.setViewportSize({ width, height: 900 });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({
      path: "/tmp/analysis" + width + ".jpg",
      fullPage: true,
    });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      String(width),
    );
  }
  await p.locator("video").evaluate((v) => v.play());
  await p.waitForFunction(
    () => document.querySelector("video").currentTime > 0.2,
  );
  await p.locator("video").evaluate((v) => v.pause());
  assert.equal(await p.locator(".well").count(), 55);
  for (const [j, count] of ["5,095", "7,265", "9,548"].entries()) {
    await p.locator("#plume .switch button").nth(j).click();
    assert((await p.locator("#plume").innerText()).includes(count));
  }
  await p.getByText("Hide estimates").click();
  assert(await p.locator("canvas").isHidden());
  await p.getByText("Show estimates").click();
  await p.locator("select").selectOption("1");
  assert.match(await p.locator("#plume .big").innerText(), /199/);
  for (const j of [1, 2, 0]) {
    await p.locator(".trendPin button").nth([0, 2, 1][j]).click();
    assert.equal(await p.locator("#trends .switch button").nth(j).getAttribute("aria-pressed"), "true");
  }
  for (const [j, n] of [41, 17, 41].entries()) {
    await p.locator("#trends .switch button").nth(j).click();
    assert.equal(await p.locator("circle").count(), n);
    await p.locator("input").press("End");
    assert.equal(await p.locator("input").inputValue(), String(n - 1));
  }
  assert.equal(await p.locator("button.compound").count(), 13);
  for (const [c, state] of [
    ["PFOS", "Above"],
    ["HFPO-DA", "Unresolved"],
    ["PFPrA", "No result"],
    ["PFBS", "At or below"],
    ["PFDoDA", "Non-detect"],
  ]) {
    await p.locator("button.compound").filter({ hasText: c }).click();
    assert.equal(
      await p.locator("#screening .reader").getAttribute("data-state"),
      state,
    );
  }
  await p.locator("summary").click();
  assert.match(await p.locator(".hiNumber").innerText(), /13.1029/);
  assert.deepEqual(errors, []);
  console.log(
    "Analyze playback, responsive layouts, model, trends, screening and HI passed",
  );
} finally {
  await b.close();
}
