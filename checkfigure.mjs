import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1520, height: 1020 } });
  p.on("pageerror", (e) => console.log(e.message));
  p.on("requestfailed", (r) => {
    if (r.url().includes("export?")) console.log(r.url(), r.failure());
  });
  if (process.env.FIG_IMAGE)
    await p.route("https://server.arcgisonline.com/**/export?*", (r) =>
      r.fulfill({
        path: process.env.FIG_IMAGE,
        contentType: "image/jpeg",
        headers: { "Access-Control-Allow-Origin": "*" },
      }),
    );
  else if (process.env.SYSTEM_CA)
    await p.route("https://server.arcgisonline.com/**/export?*", (r) =>
      r.fulfill({
        body: execFileSync("curl", ["-fsS", r.request().url()], {
          maxBuffer: 8000000,
        }),
        contentType: "image/jpeg",
        headers: { "Access-Control-Allow-Origin": "*" },
      }),
    );
  await p.route("**/tiles/**", (r) => r.abort());
  await p.goto(new URL("app.html", process.env.OSG_URL ?? "http://localhost:3000").href, {
    waitUntil: "domcontentloaded",
  });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Reports");
  await click("Create map figure");
  const status = p.locator(".figStatus");
  await status.filter({ hasNotText: "Loading" }).waitFor({ timeout: 60000 });
  console.log(await status.innerText());
  await p.screenshot({ path: "/tmp/fig.png" });
  assert.match(await status.innerText(), /No box/);
  assert.equal(await p.locator(".analytical").count(), 11);
  for (const compare of [false, true]) {
    if (compare) await p.getByLabel("Previous date").check();
    console.log(await status.innerText());
    assert.match(await status.innerText(), /No box/);
    for (const type of ["SVG", "PDF"]) {
      const d = p.waitForEvent("download");
      await click("Export " + type);
      await (
        await d
      ).saveAs(
        (process.env.FIG_DIR ?? "/tmp") +
          (compare ? "/SiteLens-Comparison." : "/SiteLens-Paired.") +
          type.toLowerCase(),
      );
    }
  }
  await p.getByLabel("Sampling period").selectOption("2016");
  await p.getByLabel("Depth on latest date").selectOption("deep");
  await p.getByLabel("Shading").uncheck();
  await p.getByLabel("Figure analyte").selectOption("Chloride");
  await p.getByText("Chloride in Groundwater").waitFor();
  const first = p.locator(".stationBox").first();
  const box = await first.boundingBox();
  await p.mouse.move(box.x + 10, box.y + 10);
  await p.mouse.down();
  await p.mouse.move(box.x + 18, box.y + 15, { steps: 4 });
  await p.mouse.up();
  await status.filter({ hasText: "1 locked" }).waitFor();
  assert.equal(
    await p.evaluate(
      () =>
        Object.keys(JSON.parse(localStorage.getItem("sitelens.figure.564.v1")))
          .length,
    ),
    1,
  );
  await click("Auto layout");
  await click("Close figure");
  console.log("Figure workflow passed");
  await click("Central preset");
  await p.waitForTimeout(2400);
  await p.screenshot({ path: "/tmp/select4.png" });
  assert((await p.locator(".areaOverlay").boundingBox()).width > 500);
  const symbol = p.locator('.areaOverlay circle[r="7"]').first();
  const rect = await symbol.boundingBox();
  const x = rect.x + 7,
    y = rect.y + 7;
  assert.equal(
    (await p.locator(".areaOverlay").boundingBox()).y,
    (await p.locator("#map canvas").first().boundingBox()).y,
  );

  await click("Pick wells");
  await p.mouse.click(x, y);
  const stats = p.locator(".reports .filterStats");
  await stats.filter({ hasText: "1 coordinate" }).waitFor({ timeout: 4000 });
  await p.mouse.click(x, y);
  await stats.filter({ hasText: "0 coordinates" }).waitFor({ timeout: 4000 });
  await click("Rectangle");
  await p.mouse.click(x - 12, y - 12);
  await p.mouse.click(x + 12, y + 12);
  await click("Create map figure");
  await p.locator(".analytical").first().waitFor();
  await p.getByLabel("Depths", { exact: true }).uncheck();
  await p.getByLabel("Dates", { exact: true }).uncheck();
  await click("Close figure");
  await click("Polygon");
  for (const [dx, dy] of [
    [-15, -15],
    [15, -15],
    [0, 15],
  ])
    await p.mouse.click(x + dx, y + dy);
  await click("Finish polygon");
  await click("Edit boundary");
  await p.mouse.click(x - 15, y - 15);
  await p.mouse.click(x - 20, y - 20);
  await click("Apply edits");
  await click("Filters");
  await click("Reports");
  assert.equal(await p.locator(".areaOverlay polygon").count(), 1);

  await p.getByLabel("Analytical callouts").uncheck();
  await p.getByLabel("Map context").selectOption("1.5");
  await click("Create map figure");
  await p
    .getByText("Groundwater Monitoring Locations", { exact: true })
    .waitFor();
  assert.equal(await p.locator(".analytical").count(), 0);
  assert.equal(await p.locator(".figSheet .plot polygon").count(), 1);
  await click("Close figure");
  await click("Map view");
  await click("Filter results");
  assert.equal(
    await p.getByLabel("Limit eligible intervals").isChecked(),
    true,
  );
  console.log("Reporting area checks passed");
} finally {
  await b.close();
}
