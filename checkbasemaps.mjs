import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1520, height: 950 } });
  const errors = [],
    urls = new Set();
  const base = process.env.OSG_URL ?? "http://localhost:4510/OSG/";
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log("error", e.message);
  });
  p.on("console", (m) => {
    if (m.text().includes("rendering")) console.log(m.text().slice(0, 280));
  });
  await p.route("https://**/*", (r) => {
    urls.add(new URL(r.request().url()).host);
    return r.abort();
  });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const info = p.locator(".bgInfo");
  await p.goto(base + "pfas/");
  await click("Map");
  await click("Basemap");
  await p.locator(".pfMark").first().waitFor();
  await info
    .filter({ hasText: "Automatic fallback · Local USDA NAIP" })
    .waitFor();
  assert.equal(urls.size >= 4, true);
  console.log("Automatic", await info.textContent(), urls);
  await p.screenshot({ path: "/tmp/initialmap.png" });
  await click("Local NAIP");
  await click("Zoom to coverage");
  await p.getByLabel("Basemap opacity").fill("65");
  await p.getByLabel("Use for new figures").check();
  await click("Split");
  await p.locator(".pfHost .cesium-widget canvas").waitFor();
  await p.waitForTimeout(6000);
  await p.screenshot({ path: "/tmp/bmsplit.png" });
  await click("3D");
  await click("No basemap");
  await click("Local NAIP");
  await click("2D");
  await click("Reports");
  await click("Report Studio");
  assert.equal(
    await p
      .locator(".rsSetup select[aria-label='Figure basemap']")
      .inputValue(),
    "local",
  );
  await p.goto(base + "app.html");
  await p.locator("#map canvas").first().waitFor();
  await click("Basemap");
  assert.equal(await p.getByLabel("Basemap opacity").inputValue(), "65");
  await click("Zoom to coverage");
  await p.waitForTimeout(1700);
  await p.screenshot({ path: "/tmp/nitratemap.png" });
  await click("MassGIS 2023");
  await info.filter({ hasText: "Tiles unavailable" }).waitFor();
  await click("USDA NAIP");
  await info.filter({ hasText: "Tiles unavailable" }).waitFor();
  await click("Esri streets");
  await info.filter({ hasText: "Tiles unavailable" }).waitFor();
  await click("No basemap");
  console.log(urls);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
