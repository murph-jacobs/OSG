import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  viewport: { width: 1440, height: 900 },
  ignoreHTTPSErrors: true,
  reducedMotion: "reduce",
});
const open = async (route = "app.html") => {
  await p.goto((process.env.OSG_URL || "http://localhost:4791/OSG/") + route, {
    waitUntil: "domcontentloaded",
  });
  await p
    .locator(route === "app.html" ? ".ms" : ".pfMark")
    .first()
    .waitFor();
};
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const shot = async (name, t = 1800) => {
  await p.waitForTimeout(t);
  await p.screenshot({
    path: (process.env.SHOTS || "docs/studio") + "/" + name + ".jpg",
    quality: 91,
  });
  console.log(name, (await p.locator("body").innerText()).slice(0, 5000));
};
p.setDefaultTimeout(45000);
try {
  const cape = process.argv[2] === "cape";
  if (cape && process.env.AOC_CACHE) {
    const fs = await import("node:fs");
    await p.route("**/MapServer/export?*", (r) => {
      const root = process.env.AOC_CACHE;
      const id = [1, 2, 3].find(
        (i) =>
          fs.readFileSync(root + "/" + i + ".url", "utf8").trim() ===
          r.request().url(),
      );
      return id
        ? r.fulfill({
            path: root + "/aoc" + id + ".jpg",
            contentType: "image/jpeg",
            headers: { "Access-Control-Allow-Origin": "*" },
          })
        : r.continue();
    });
  }
  await open(cape ? "app.html" : "pfas/");
  await click("Reports");
  if (cape) {
    await shot("draw", 3200);
    await click("Generate preview");
    await p.locator("[data-box]").first().waitFor();
    await p.getByLabel("Figure basemap", { exact: true }).selectOption("none");
    await shot("central");
    await click("Close figure");
    await click("Site layer");
    for (let i = 1; i <= 3; i++) await p.getByLabel("AOC " + i).check();
    await shot("sites");
    await p.getByLabel("Batch production").check();
    await p
      .getByText("Sampling years", { exact: true })
      .first()
      .evaluate((el) => el.scrollIntoView({ block: "center" }));
    await shot("batch");
    await click("Create 24 figures");
    await p.locator(".qaRows button").nth(23).waitFor({ timeout: 90000 });
    await p
      .locator(".qaCounts [data-state=Loading]")
      .filter({ hasText: /^0 Loading/ })
      .waitFor({ timeout: 120000 });
    if (await p.locator(".qaRows button[data-state=Blocked]").count())
      await shot("blocked");
    else {
      await shot("qa");
      await p.locator(".qaRows button").first().click();
      await p
        .locator(".bookPage:visible")
        .getByLabel("Location display")
        .selectOption("context");
      await shot("context");
    }
  } else {
    await p.getByRole("button", { name: /AOC 1 · West/ }).click();
    await shot("west", 3000);
    await click("Content");
    await shot("samples");
    await click("EPA 13");
    await shot("chem");
    await click("Standard 8");
    await click("Review & export");
    await p.getByText("4 locations to review", { exact: true }).click();
    await shot("setup");
    await click("Generate preview");
    await p.locator("[data-box]").first().waitFor();
    await p.waitForFunction(
      () => !document.querySelector(".pfProof").innerText.includes("Loading"),
    );
    assert.equal(await p.locator("[data-box]").count(), 24);
    await shot("perimeter");
    const first = p.locator("[data-box]").first();
    await first.click();
    await click("Fit selection");
    await shot("detail");
    await click("Fit page");
    const line = p.locator("[data-segment]").first();
    const pt = await line.evaluate((l) => {
      const v = l
        .getPointAtLength(l.getTotalLength() * 0.65)
        .matrixTransform(l.getScreenCTM());
      return [v.x, v.y];
    });
    await p.mouse.click(...pt);
    await p.locator("[data-bend]").first().waitFor();
    await shot("handles");
    for (let i = 0; i < 6; i++) {
      await p.mouse.wheel(0, -120);
      await p.waitForTimeout(200);
    }
    await shot("bend");
    await click("Fit page");
    await p.getByText("Styling", { exact: true }).click();
    await shot("style");
    await p.getByText("Styling", { exact: true }).click();
    await p
      .locator(".pfProof")
      .getByLabel("Presentation template")
      .selectOption("Executive presentation");
    await shot("executive");
    await click("Back to setup");
    await click("Content");
    await p.getByLabel("Table format").selectOption("Two dates");
    await shot("paired");
    await click("Generate preview");
    await p.locator("[data-box]").first().waitFor();
    await p.waitForFunction(
      () => !document.querySelector(".pfProof").innerText.includes("Loading"),
    );
    await shot("dates");
    await first.click();
    await click("Fit selection");
    await shot("datebox");
  }
} finally {
  await b.close();
}
