import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 840 } });
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto(new URL("app.html", process.env.OSG_URL ?? "http://localhost:5173").href);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Analysis");
  await click("Trend analysis");
  await click("Run analysis");
  await p.getByText("379 of 2,211 intervals tested").waitFor();
  await p.locator(".trendClass").first().click();
  const pins = p.locator(".trendPin");
  assert.equal(await pins.count(), 2);
  assert.deepEqual([...new Set(await pins.allTextContents())], ["↑"]);
  await p.waitForTimeout(700);
  if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE });
  await pins.first().click();
  await p.locator(".trends article").waitFor();
  assert.match(
    await p.locator(".trends article").innerText(),
    /Increasing[\s\S]*Sen’s slope/,
  );
  await p.locator(".sen > svg .senFit").waitFor();
  await click("Expand chart ↗");
  const chart = p.getByRole("dialog", { name: "Trend chart" });
  await chart.locator("circle").first().focus();
  assert.match(await chart.locator(".senRead").innerText(), /µmol/);
  await click("Close chart");
  await click("Rate of change");
  await p.locator(".trendPin[data-slope]").first().waitFor();
  const allRates = await pins.count();
  await p.getByLabel("Significant only").check();
  assert.ok((await pins.count()) < allRates);
  await p.getByLabel("Color range").fill("25");
  if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE });
  await p.getByLabel("Significant only").uncheck();
  await click("Direction");
  await p.locator(".trendClass").nth(3).click();
  await p.locator('.sen > svg circle[fill="white"]').first().waitFor();
  assert.equal(await p.locator(".senFit").count(), 0);
  await p.locator(".trendClass").nth(1).click();
  assert.ok((await pins.count()) > 2);
  assert.deepEqual([...new Set(await pins.allTextContents())], ["↓"]);
  await p.locator(".trends").getByText("Show all").click();
  assert.equal(
    (await pins.allTextContents()).filter((v) => v === "↕").length,
    2,
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await click("Close panel");
  await pins.first().waitFor({ state: "attached" });
  await p.setViewportSize({ width: 1440, height: 840 });
  await click("Analysis");
  await click("chloride");
  assert.equal(await p.locator(".trendClass").count(), 0);
  await click("Run analysis");
  await p.getByText("712 of 2,211 intervals tested").waitFor();
  await click("Plumes");
  await p.locator(".plume").waitFor();
  console.log("Trend workflow passed");
} finally {
  await browser.close();
}
