import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1360, height: 760 } });
  p.setDefaultTimeout(75000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await p.goto(new URL("app.html", process.env.OSG_URL ?? "http://localhost:5173").href);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Split");
  await p.locator("#earth canvas").first().waitFor();
  await click("Analysis");
  await click("Trend analysis");
  await click("Run analysis");
  await p
    .locator(".orientation")
    .getByText(/2211 intervals/)
    .waitFor();
  await p.locator(".trendClass").first().click();
  await p
    .locator(".focusCard")
    .getByText(/Increasing/)
    .waitFor();
  assert.equal(await p.locator(".trendPin").count(), 2);
  await p
    .locator(".orientation")
    .getByText(/· 2 intervals/)
    .waitFor();
  await p.locator(".trends").getByText("Show all").click();
  await p
    .locator(".orientation")
    .getByText(/2211 intervals/)
    .waitFor();
  const directions = await p.locator(".ports b").allTextContents();
  assert.ok(directions.includes("↑") && directions.includes("↓"));
  console.log("Mixed-depth selection passed");
  await p.locator(".ports button").filter({ hasText: "↓" }).first().click();
  await p
    .locator(".focusCard")
    .getByText(/Decreasing/)
    .waitFor();
  await p.locator(".sen h3").getByText("Decreasing").waitFor();
  await p.locator(".trendCamera select").selectOption("Underground");
  await p
    .locator(".orientation")
    .getByText(/Elevation/)
    .waitFor();
  if (process.env.CAPTURE) await p.screenshot({ path: process.env.CAPTURE });
  await click("Rate of change");
  await p
    .locator(".orientation")
    .getByText(/379 intervals/)
    .waitFor();
  await p.getByLabel("Significant only").check();
  await p
    .locator(".orientation")
    .getByText(/195 intervals/)
    .waitFor();
  await click("3D");
  await p
    .locator(".orientation")
    .getByText(/195 intervals/)
    .waitFor();
  assert.equal(await p.locator(".senFit").count(), 2);
  assert.deepEqual(errors, []);
  console.log("3D interval trends passed");
} finally {
  await b.close();
}
