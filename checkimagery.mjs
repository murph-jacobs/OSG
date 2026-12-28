import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const base = process.env.OSG_URL ?? "http://localhost:4399/OSG/";
  let calls = 0,
    offline = true;
  const [jpg, tile, naip] = await page.evaluate(() =>
    [
      [2475, 1320],
      [256, 256],
      [1650, 880],
    ].map(([width, height]) => {
      const el = document.createElement("canvas");
      el.width = width;
      el.height = height;
      return el.toDataURL("image/jpeg").split(",")[1];
    }),
  );
  await page.route("https://**/*", async (r) => {
    const url = r.request().url();
    if (
      !offline &&
      (url.includes("orthos2023/MapServer/tile/") ||
        url.includes("USGSNAIPImagery/ImageServer/exportImage?"))
    )
      return r.fulfill({
        body: Buffer.from(url.includes("orthos2023") ? tile : naip, "base64"),
        contentType: "image/jpeg",
        headers: { "access-control-allow-origin": "*" },
      });
    if (url.includes("MapServer/export?")) {
      calls++;
      if (!offline)
        return r.fulfill({
          body: Buffer.from(jpg, "base64"),
          contentType: "image/jpeg",
          headers: { "access-control-allow-origin": "*" },
        });
    }
    return r.abort();
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto(base + "pfas/");
  await click("Reports");
  await click("Report Studio");
  for (let i = 1; i <= 3; i++)
    await page.getByLabel(new RegExp("AOC " + i + " ·")).check();
  await click("Generate report");
  const source = page.locator(".rsBasemap select");
  const ready = () =>
    page.getByRole("button", { name: "Print", exact: true }).waitFor();
  const qa = async (status) => {
    await click("Validate report");
    const row = page.locator('[data-check="Map imagery"]');
    assert.equal(await row.locator("[data-status]").innerText(), status);
    await click("Close validation");
  };
  await ready();
  assert.equal(calls, 8);
  assert.equal(await page.locator(".rsSheet image").count(), 3);
  assert.match(await page.locator(".rsSource").textContent(), /NAIP/);
  await qa("Passed");
  await source.selectOption("none");
  await ready();
  assert.equal(await page.locator(".rsSheet image,.rsMap image").count(), 0);
  await qa("Skipped");
  await source.selectOption("esri");
  await ready();
  await qa("Review");
  offline = false;
  await click("Retry missing imagery");
  await ready();
  await qa("Passed");
  assert.match(
    await page.locator(".rsSource").textContent(),
    /Esri World Imagery/,
  );
  await source.selectOption("street");
  await ready();
  assert.match(await page.locator(".rsSource").textContent(), /Street Map/);
  for (const [value, credit] of [
    ["mass", /MassGIS/],
    ["naip", /USDA NAIP/],
  ]) {
    await source.selectOption(value);
    await ready();
    assert.match(await page.locator(".rsSource").textContent(), credit);
    assert.equal(await page.locator(".rsSheet image").count(), 3);
    await qa("Passed");
  }
  await source.selectOption("local");
  await ready();
  assert.match(await page.locator(".rsSource").textContent(), /NAIP/);
  await page
    .locator(".rsReader nav button")
    .filter({ hasText: "Location map" })
    .click();
  await page.screenshot({ path: "/tmp/imagery-proof.png" });
  assert.deepEqual(errors, []);
  console.log(
    "Imagery retries, packaged coverage, explicit provider, no basemap, credits and QA passed",
  );
} finally {
  await browser.close();
}
