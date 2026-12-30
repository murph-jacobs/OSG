import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/tiles/**", (r) => r.abort());
  await p.goto(new URL("app.html", process.env.OSG_URL ?? "http://localhost:3000").href, {
    waitUntil: "domcontentloaded",
  });
  const button = (name) => p.getByRole("button", { name, exact: true }).click();
  const panel = p.locator(".filterFields");
  const open = (name) => panel.getByText(name, { exact: true }).click();
  const status = p.locator("#root > .filterStrip");
  await button("Filters");
  await panel.getByLabel("From").selectOption("2005");
  await open("Concentration · µmol/L");
  await panel.getByLabel("At least").fill("50");
  await open("Detection & sampling");
  await panel.getByLabel("Minimum matching samples").fill("2");
  const rows = JSON.parse(readFileSync("public/cape/result.json")).filter(
    (r) =>
      r.analyte_id === "nitrate" &&
      r.sampled >= "2005" &&
      r.concentration >= 50 &&
      r.interval_id,
  );
  const n = Object.values(Object.groupBy(rows, (r) => r.interval_id)).filter(
    (g) => g.length >= 2,
  ).length;
  assert.ok((await status.innerText()).includes(n + " of 2,224"));
  assert.equal(await p.locator(".filterBadge").innerText(), "3");
  await open("Saved filters");
  await panel.getByLabel("Filter name").fill("Investigation");
  await button("Save filter");
  await button("Pause filters");
  assert.match(await status.innerText(), /2,224 of 2,224/);
  await button("Resume filters");
  await p.screenshot({
    path: "/tmp/filter76.png",
    clip: { x: 0, y: 60, width: 1050, height: 710 },
  });
  await button("Clear all");
  await button("Investigation");
  assert.equal(await p.locator(".filterBadge").innerText(), "3");
  await panel.getByLabel("Result status").selectOption("Missing");
  await p.locator(".emptyFilters").waitFor();
  await status.getByText("Clear all").click();
  await open("Spatial selection");
  await panel.getByText("Rectangle").click();
  await p.mouse.click(420, 200);
  await p.mouse.click(900, 650);
  await button("Apply area");
  await status.getByText("Rectangle area ×").waitFor();
  await button("Focus map");
  await status.waitFor();
  await button("Exit focus map");
  await button("Analysis");
  await button("Trend analysis");
  await button("Run analysis");
  await p.getByText("379 of 2,211 intervals tested").waitFor();
  assert.deepEqual(errors, []);
  console.log("Filter workflow passed", n);
} finally {
  await b.close();
}
