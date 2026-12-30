import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 1240, height: 650 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(100000);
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
      JSON.stringify({ choice: "local", opacity: 100 }),
    ),
  );
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const base = process.env.OSG_URL || "http://localhost:4521/OSG/";
  for (const route of ["", "pfas/"]) {
    await p.goto(base + (route || "app.html"));
    if (route) await p.locator(".pfMark").first().waitFor();
    await click("3D");
    if (!route) await click("Close panel");
    await p.locator(".cesium-widget canvas").first().waitFor();
    const menu = p.getByLabel("Camera perspective");
    await p.evaluate(() => {
      const scene = window.Cesium.Scene.prototype;
      const render = scene.render;
      scene.render = function (...args) {
        window.currentScene = this;
        return render.apply(this, args);
      };
    });
    for (const name of ["X-ray", "Cutaway", "Surface", "Underground"]) {
      console.log("choosing", route, name);
      await menu.selectOption(name);
      await p.waitForFunction((name) => {
        const m = document.querySelector(".cameraMenu select");
        return m.value === name && !m.disabled && !!window.currentScene;
      }, name);
      await p.waitForTimeout(1800);
      const info = await p.evaluate(() => {
        const s = window.currentScene;
        return {
          clip: !!s.globe.clippingPlanes?.enabled,
          show: s.globe.show,
          alpha: s.globe.translucency.frontFaceAlpha,
          scale: s.verticalExaggeration,
        };
      });
      console.log(route, name, info);
      await p.screenshot({
        path: "/tmp/" + (route ? "pf" : "nc") + name + ".jpg",
      });
      assert.equal(info.clip, name === "Cutaway");
      assert.equal(info.show, name !== "Underground");
      if (name === "X-ray" || name === "Cutaway") {
        assert.equal(info.alpha, name === "X-ray" ? 0.35 : 1);
        console.log("scaling");
        await click("3D display");
        await p.getByLabel("Vertical scale", { exact: true }).selectOption("5");
        await p.waitForFunction(
          () => window.currentScene.verticalExaggeration === 5,
        );
        console.log("scaled");
        await click("Close display");
      }
      assert.equal(await p.locator(".cesium-widget-errorPanel").count(), 0);
      assert.deepEqual(errors, []);
    }
  }
} finally {
  await b.close();
}
