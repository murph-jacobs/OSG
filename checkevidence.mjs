import "./evidence/extract.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import fs from "node:fs";
const base = process.env.OSG_URL || "http://127.0.0.1:4894/OSG/";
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
  await p.goto(base + "#sources");
  await p.getByText("Explore the evidence").click();
  await p.locator(".scores").waitFor();
  for (const width of [1440, 1000, 375, 320]) {
    await p.setViewportSize({ width, height: 900 });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({
      path: "/tmp/evidence" + width + ".jpg",
      fullPage: true,
    });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      String(width),
    );
  }
  await p.getByText("Chloride", { exact: true }).first().click();
  for (const [i, r] of JSON.parse(
    fs.readFileSync("evidence/records.json"),
  ).profile.entries()) {
    await p.locator(".depths button").nth(i).click();
    assert(
      (await p.locator("#atlas article").innerText()).includes(
        String(r.chloride),
      ),
    );
  }
  await p.locator(".aerial button").last().click();
  for (const [i, state] of [
    "Above",
    "Unresolved",
    "At or below",
    "No result",
  ].entries()) {
    await p.locator("#atlas .switch").last().locator("button").nth(i).click();
    assert((await p.locator("#atlas article").innerText()).includes(state));
  }
  for (const [i, j, score] of [
    [0, 0, "37 / 46"],
    [0, 1, "7 / 13"],
    [1, 0, "1 / 7"],
    [1, 1, "0 / 3"],
  ]) {
    await p.locator(".tools .switch").first().locator("button").nth(i).click();
    await p.locator(".tools .switch").last().locator("button").nth(j).click();
    assert.deepEqual(await p.locator(".scores b").allTextContents(), [
      j ? "56 / 268" : "109 / 268",
      score,
    ]);
    assert.equal(await p.locator(".plot svg > circle").count(), 268);
    await p.locator("input").press("Home");
    assert.equal(
      await p.locator("#validation article h3").innerText(),
      "No model support",
    );
  }
  const [download] = await Promise.all([
    p.waitForEvent("download"),
    p.locator("[download]").click(),
  ]);
  assert(
    fs
      .readFileSync(await download.path())
      .equals(fs.readFileSync("public/methods/holdouts.csv")),
  );
  await p.goto(base + "#sources");
  await p.getByText("Test the estimates").click();
  await p.locator(".scores").waitFor();
  await p.waitForFunction(
    () =>
      Math.abs(
        document.querySelector("#validation").getBoundingClientRect().y,
      ) < 5,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Source records, depths, screening, 1,072 holdouts, CSV, deep links and layouts passed",
  );
} finally {
  await b.close();
}
