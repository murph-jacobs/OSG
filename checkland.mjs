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
  p.setDefaultTimeout(55000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message.slice(0, 300));
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  await p.addInitScript(() =>
    localStorage.setItem(
      "sitelens.basemap.v1",
      JSON.stringify({ choice: "none", opacity: 100 }),
    ),
  );
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const base = process.env.OSG_URL || "http://localhost:4520/OSG/";
  for (const route of ["pfas/", ""]) {
    const key = route ? "pf" : "nc";
    await p.goto(base + (route || "app.html"));
    if (route) {
      await p.locator(".pfMark").first().waitFor();
      await click("Map");
    }
    await click("Layers");
    for (const name of [
      "Wetlands & bogs",
      "Streams & ditches",
      "Interim protection",
      "Water bodies",
      "Wetland linework",
      "Zone II protection",
    ])
      await p.getByLabel(name, { exact: true }).check();
    await click("Terrain");
    await p.getByLabel("5 m contours").check();
    await click("Hillshade");
    await p.locator('canvas[data-land="visible"]').waitFor();
    await click("Layers");
    await click("Water bodies settings");
    await p.getByLabel("Water bodies opacity").fill("73");
    await click("Terrain");
    await click("Elevation");
    await p.waitForFunction(() =>
      performance
        .getEntriesByType("resource")
        .some((x) => x.name.includes("relief.png")),
    );
    await p.locator('canvas[data-land="visible"]').waitFor();
    await p.waitForTimeout(1200);
    await p.screenshot({ path: "/tmp/dt" + key + "2.jpg" });
    console.log(key, "2D");
    await click("Explore 3D terrain");
    const canvas = p
      .locator(route ? ".pfHost .cesium-widget canvas" : "#earth canvas")
      .first();
    await canvas.waitFor();
    await p.waitForTimeout(7000);
    await canvas.hover();
    await p.locator(".landTip").filter({ hasText: "NAVD88" }).first().waitFor();
    await p.screenshot({ path: "/tmp/dt" + key + "3.jpg" });
    console.log(key, "3D", await p.locator(".landTip").allTextContents());
    await click("Split");
    await p.locator('canvas[data-land="visible"]').waitFor();
    await p.waitForTimeout(4000);
    await p.screenshot({ path: "/tmp/dt" + key + "S.jpg" });
    console.log(key, "Split");
    if (route) {
      await p.getByLabel("Camera perspective").selectOption("Underground");
      await p.locator(".syncbar").filter({ hasText: "local land" }).waitFor();
      await p.getByLabel("3D display").waitFor();
    }
    if (route) {
      await click("Layers");
      await click("Clear terrain & layers");
      await p.locator('canvas[data-land="off"]').waitFor();
    }
    assert.deepEqual(errors, []);
  }
} finally {
  await b.close();
}
