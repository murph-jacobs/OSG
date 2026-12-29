import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() =>
    localStorage.setItem(
      "sitelens.basemap.v1",
      JSON.stringify({ choice: "local", opacity: 100 }),
    ),
  );
  await p.goto((process.env.OSG_URL || "http://localhost:4515/OSG/") + "pfas/");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.locator(".pfMark").first().waitFor();
  await click("Map");
  await p.getByText(/Explore 15 depths/).click();
  const ticks = p.locator(".pfDepthTicks span");
  await ticks.filter({ hasText: "Land · 0 ft" }).waitFor();
  await p.evaluate(() => {
    const proto = window.Cesium.Scene.prototype,
      original = proto.requestRender;
    proto.requestRender = function (...args) {
      window.surfaceScene = this;
      return original.apply(this, args);
    };
  });
  await click("3D display");
  await click("Hide");
  await p.waitForFunction(() => window.surfaceScene?.globe.show === false);
  assert.equal(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("sitelens.basemap.v1")).opacity,
    ),
    100,
  );
  await p.getByLabel("Depth units").selectOption("m");
  await ticks.filter({ hasText: "Land · 0 m" }).waitFor();
  await p.getByLabel("Vertical scale", { exact: true }).selectOption("5");
  await p.getByLabel("Selected well ruler").uncheck();
  await ticks.first().waitFor({ state: "detached" });
  await p.getByLabel("Selected well ruler").check();
  await ticks.filter({ hasText: "10 m" }).waitFor();
  await click("Solid");
  await p.waitForFunction(
    () =>
      window.surfaceScene.globe.show &&
      !window.surfaceScene.globe.translucency.enabled,
  );
  await p.getByLabel("Surface opacity").fill("26");
  await p.waitForFunction(
    () => window.surfaceScene.globe.translucency.frontFaceAlpha === 0.26,
  );
  await p.screenshot({ path: "/tmp/f4panel.jpg" });
  await click("Close display");
  await p.screenshot({ path: "/tmp/f4profile.jpg" });
  await p.getByLabel("Camera perspective").selectOption("Underground");
  await p.waitForFunction(() => !window.surfaceScene.globe.show);
  await p.getByLabel("Camera perspective").selectOption("Overview");
  await p.waitForFunction(
    () =>
      window.surfaceScene.globe.show &&
      window.surfaceScene.globe.translucency.frontFaceAlpha === 0.85,
  );
  assert.deepEqual(errors, []);
  console.log("PFAS surface, unit, ruler, scale and perspective checks passed");
} finally {
  await browser.close();
}
