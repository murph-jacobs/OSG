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
const shot = async (name, t = 350) => {
  await p.waitForTimeout(t);
  await p.screenshot({
    path: (process.env.SHOTS || "docs/reports") + "/" + name + ".jpg",
    quality: 91,
  });
  console.log(
    name,
    (await p.locator(".rsPaper[data-current=true]").count())
      ? await p.locator(".rsPaper[data-current=true]").innerText()
      : await p.locator(".studio").first().innerText(),
  );
};
p.setDefaultTimeout(45000);
try {
  await open("pfas/");
  await click("Reports");
  await click("Report Studio");
  await shot("west", 3000);
  for (let n of [2, 3])
    await p.getByLabel(new RegExp("AOC " + n + " ·")).check();
  await shot("scope");
  const label = (name) => p.getByLabel(name);
  const template = label("Report template");
  await template.selectOption("Executive briefing");
  await click("Move Location map up");
  await shot("custom");
  await template.selectOption("Full investigation");
  await p
    .locator('[aria-label="Figure basemap"]')
    .first()
    .selectOption("local");
  await label("Figure sample depth").evaluate((el) =>
    el.scrollIntoView({ block: "center" }),
  );
  await shot("options");
  await label("Table of contents").evaluate((el) =>
    el.scrollIntoView({ block: "start" }),
  );
  await shot("sections");
  assert.match(await p.locator(".studioSummary").innerText(), /23 pages/);
  await click("Generate report");
  await p.getByRole("button", { name: "Print", exact: true }).waitFor();
  const nav = p.locator(".rsReader nav button");
  console.log("outline", await nav.allTextContents());
  const go = async (n) => {
    await nav.nth(n - 1).click();
    await p.waitForTimeout(140);
  };
  for (let n = 1; n <= 23; n++) {
    await go(n);
    await shot("page" + n);
  }
  await go(3);
  await click("Review narrative");
  await shot("passage");
  console.log("narrative", (await p.locator("body").innerText()).slice(-950));
  await click("Cancel");
  await label("Reviewer note").fill(
    "Check the sample counts against the West, Central and East profiles.",
  );
  await shot("note");
  await click("Validate report");
  await shot("checks");
  console.log("validation", (await p.locator("body").innerText()).slice(-2000));
  await click("Close validation");
  await go(21);
  await click("Expand preview");
  await label("Page zoom").selectOption("width");
  await shot("wide");
  await click("Restore panels");
  await click("Edit figure");
  await p
    .locator(".pfProof")
    .getByLabel("Presentation template")
    .selectOption("Engineering standard");
  await shot("editor", 1200);
  await click("Apply to report");
  await label("Page zoom").selectOption("page");
  await shot("applied");
  await click("Back to setup");
  await label("Narrative style").selectOption("Data only");
  await label("Report template").selectOption("Technical review");
  await label("Figure sample depth").selectOption("Deepest");
  await label("Include all screened compounds").check();
  await shot("technical");
} finally {
  await b.close();
}
