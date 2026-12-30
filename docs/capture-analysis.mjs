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
    path: (process.env.SHOTS || "docs/analysis") + "/" + name + ".jpg",
    quality: 91,
  });
  console.log(name, (await p.locator("body").innerText()).slice(-1500));
};
p.setDefaultTimeout(45000);
try {
  const mode = process.argv[2];
  await open(mode === "pfas" ? "pfas/" : "app.html");
  if (mode === "intel") {
    await click("Intelligence");
    await shot("briefings", 3100);
    await p.locator(".intelLaunch .feature").first().click();
    await p.getByLabel("Exit investigation").waitFor();
    await shot("evidence", 6800);
    await click("Exit investigation");
    await p.locator(".tourStart").click();
    await p.getByLabel("Tour chapter").selectOption({ index: 3 });
    await shot("tour", 6200);
  } else {
    await click("Analysis");
    if (mode === "plume") {
      const ui = p.locator(".plume");
      const run = (name) =>
        ui.getByRole("button", { name, exact: true }).click();
      await ui.getByText(/Use 2016/).click();
      await run("All");
      await shot("inputs");
      await run("Review data");
      await shot("review");
      await run("Done");
      await run("Generate plume");
      await run("Fit plume");
      await ui.getByText(/13 levels drawn/).waitFor();
      await shot("model", 3500);
    }
    if (mode === "trend") {
      await click("Trend analysis");
      await click("Run analysis");
      await p.getByText("379 of 2,211 intervals tested").waitFor();
      await p.locator(".trendClass").nth(1).click();
      await shot("direction", 3500);
      await p.locator(".trendClass").first().click();
      await p.waitForTimeout(1000);
      assert.equal(await p.locator(".trendPin").count(), 2);
      await p.locator(".trendPin").first().click();
      await p.locator(".senFit").first().waitFor();
      await click("Expand chart ↗");
      await shot("chart");
      await click("Close chart");
      await click("Rate of change");
      await p.getByLabel("Significant only").check();
      await shot("rates");
    }
    if (mode === "pfas") {
      await shot("screen", 3500);
      await p.getByLabel(/Individual/).check();
      await shot("criteria");
      await click("Close panel");
      await click("Clear all");
      await p.getByLabel("Compound", { exact: true }).selectOption("TFA");
      await shot("unassessed");
    }
  }
} finally {
  await b.close();
}
