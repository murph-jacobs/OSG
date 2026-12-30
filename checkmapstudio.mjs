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
  const base = process.env.OSG_URL || "http://localhost:4521/OSG/";
  for (const route of ["pfas/", ""]) {
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.goto(base + (route || "app.html"));
    if (route) {
      await p.locator(".pfMark").first().waitFor();
      await click("Map");
    }
    const studio = p.locator(".ms");
    await studio.waitFor();
    const resize = p.getByLabel("Resize Map Studio");
    const width = async () => (await studio.boundingBox()).width;
    const old = await width();
    await resize.press("ArrowRight");
    assert.equal(await width(), old + 16);
    await p.getByLabel("Search layers").fill("water bodies");
    await p.getByLabel("Water bodies", { exact: true }).check();
    assert.equal(await studio.getByLabel("Streams & ditches").count(), 0);
    await p.getByLabel("Search layers").fill("");
    await p.getByLabel("Active only").check();
    assert.equal(await studio.getByLabel("Streams & ditches").count(), 0);
    await p.getByLabel("Active only").uncheck();
    await click("Water bodies settings");
    await p.getByLabel("Water bodies opacity").fill("54");
    await p.getByLabel("Toggle network").uncheck();
    if (route)
      await p.locator(".pfMark").first().waitFor({ state: "detached" });
    await p.getByLabel("Toggle network").check();
    if (route) await p.locator(".pfMark").first().waitFor();
    await studio.screenshot({
      path: route ? "/tmp/msPF.png" : "/tmp/msNC.png",
    });
    await click("Basemap");
    await click("Local NAIP");
    await click("Terrain");
    await click("Hillshade");
    await click("3D settings");
    await studio.getByRole("button", { name: "Oblique" }).click();
    await p.locator(".cesium-widget canvas").first().waitFor();
    await p.getByLabel("Camera perspective").selectOption("Underground");
    await studio
      .locator(".shots button[aria-pressed=true]")
      .filter({ hasText: "Underground" })
      .waitFor();
    await studio.screenshot({
      path: route ? "/tmp/msPF3.png" : "/tmp/msNC3.png",
    });
    await click("Split");
    if (!(await studio.isVisible())) await click("Map");
    await click("Layers");
    await p.setViewportSize({ width: 390, height: 844 });
    assert.ok((await studio.boundingBox()).width <= 390);
    await click("Close panel");
    assert.deepEqual(errors, []);
    console.log(route, "passed");
  }
} finally {
  await b.close();
}
