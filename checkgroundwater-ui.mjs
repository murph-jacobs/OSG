import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  const base = process.env.OSG_URL || "http://127.0.0.1:4791/OSG/";
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const label = (name) => p.getByLabel(name, { exact: true });
  async function tool(name) {
    const btn = p.locator(".rail").getByRole("button", { name, exact: true });
    if ((await btn.getAttribute("aria-pressed")) !== "true") await btn.click();
  }
  const levels = () =>
    p
      .locator("[data-head]")
      .evaluateAll((els) => els.map((e) => +e.dataset.head));
  await p.goto(base + "app.html", { waitUntil: "domcontentloaded" });
  await p.locator(".selected").first().waitFor();
  await tool("Map");
  const toggle = label("Groundwater elevation contours");
  assert.equal(await toggle.isChecked(), false);
  await toggle.check();
  assert.ok(
    await p
      .locator(".gwOverlay svg")
      .evaluate((e) => e.clientWidth > 300 && e.clientHeight > 300),
  );
  await p.waitForTimeout(2100);
  await p.screenshot({ path: "/tmp/gw2.jpg" });
  assert.deepEqual(await levels(), [44, 46]);
  assert.equal(await p.locator(".gwOverlay [data-well]").count(), 9);
  await label("Groundwater contour interval").selectOption("1");
  await p.waitForTimeout(500);
  await p.screenshot({ path: "/tmp/gw1.jpg" });
  assert.deepEqual(await levels(), [43, 44, 45, 46, 47]);
  await p.locator(".gwOptions summary").click();
  await click("Zoom to FSW 577-0051");
  await p.waitForTimeout(700);
  await p.screenshot({ path: "/tmp/gwnear.jpg" });
  await click("Zoom to survey");
  await label("Measured heads").uncheck();
  await click("chloride");
  await tool("Filters");
  await p.locator(".filterFields").getByLabel("From").selectOption("2005");
  assert.deepEqual(await levels(), [43, 44, 45, 46, 47]);
  assert.match(await p.locator(".gwKey").innerText(), /1995/);
  await tool("Views");
  await label("View name").fill("Heads");
  await click("Save view");
  await tool("Map");
  await toggle.uncheck();
  assert.deepEqual(await levels(), []);
  await tool("Views");
  await p
    .locator(".savedItem button")
    .filter({ hasText: "Heads" })
    .first()
    .click();
  await p.locator(".gwOverlay").waitFor();
  assert.deepEqual(await levels(), [43, 44, 45, 46, 47]);
  assert.equal(await p.locator(".gwOverlay [data-well]").count(), 0);
  await tool("Map");
  await label("Measured heads").check();
  await click("Zoom to survey");
  await click("Basemap");
  await click("CARTO light");
  await p.locator(".gwLight").waitFor();
  await click("Layers");
  await click("Close panel");
  await p.waitForTimeout(600);
  await p.screenshot({ path: "/tmp/gwfull.jpg" });
  await click("Split");
  await p.locator(".cesium-widget canvas").first().waitFor();
  assert.deepEqual(await levels(), [43, 44, 45, 46, 47]);
  await click("3D");
  await p.locator(".gwOverlay").waitFor({ state: "detached" });
  await click("2D");
  await p.locator(".gwOverlay").waitFor();
  await tool("Map");
  await click("Clear terrain & layers");
  assert.deepEqual(await levels(), []);
  await p.goto(base + "pfas/", { waitUntil: "domcontentloaded" });
  await p.locator(".pfMark").first().waitFor();
  await tool("Map");
  assert.equal(await toggle.count(), 0);
  assert.deepEqual(errors, []);
  console.log("Groundwater test passed");
} finally {
  await b.close();
}
