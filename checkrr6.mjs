import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const path = "reports/cape-cod-pfas-2022/";
const name = "SiteLens-PFAS-at-Depth.pdf";
const url = new URL(path, process.env.OSG_URL || "http://127.0.0.1:4791/OSG/")
  .href;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({
    ignoreHTTPSErrors: true,
    reducedMotion: "reduce",
  });
  await p.goto(url);
  for (const [width, selector] of [
    [1360, ".cover"],
    [320, "footer"],
  ]) {
    await p.setViewportSize({ width, height: 840 });
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      p.locator(selector + " a[download]").click(),
    ]);
    assert.equal(download.suggestedFilename(), name);
    assert(
      readFileSync(await download.path()).equals(
        readFileSync("dist/" + path + name),
      ),
    );
    console.log("Verified download", width);
  }
  for (const id of [
    "findings",
    "study",
    "analytical-map",
    "profiles",
    "compounds",
    "lower-full",
    "section",
    "screening",
    "followup",
    "sources",
    "results",
  ]) {
    await p.goto(url + "#" + id);
    await p.waitForFunction(
      (t) => document.activeElement.id === t,
      id === "lower-full" ? "lower" : id,
      { timeout: 6000 },
    );
    if (id === "lower-full") await p.locator(".gap").waitFor();
  }
  console.log("QR targets passed");
} finally {
  await browser.close();
}
