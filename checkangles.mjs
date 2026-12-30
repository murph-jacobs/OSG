import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.OSG_URL || "http://127.0.0.1:4791/OSG/";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const pf of [false, true]) {
    const p = await browser.newPage({
      viewport: { width: 1240, height: 780 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(65000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    await p.addInitScript(
      (choice) =>
        localStorage.setItem(
          "sitelens.basemap.v1",
          JSON.stringify({ choice, opacity: 100 }),
        ),
      process.env.BASEMAP || "local",
    );
    await p.goto(base + (pf ? "pfas/" : "app.html"), {
      waitUntil: "domcontentloaded",
    });
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    if (pf) await p.locator(".pfMark").first().waitFor();
    else await click("Close panel");
    await click("3D");
    await p.locator(".cesium-widget canvas").first().waitFor();
    await p.evaluate(() => {
      const original = Cesium.Camera.prototype.lookAt;
      Cesium.Camera.prototype.lookAt = function (target, offset) {
        window.pose = {
          center: [target.x, target.y, target.z],
          pitch: (-offset.pitch * 180) / Math.PI,
          heading: (offset.heading * 180) / Math.PI,
          range: offset.range,
        };
        return original.call(this, target, offset);
      };
    });
    const menu = p.getByLabel("Camera perspective");
    for (const layout of ["3D", "Split"]) {
      if (layout === "Split") await click("Split");
      let overview;
      for (const name of ["Overview", "Oblique"]) {
        await p.evaluate(() => (window.pose = null));
        await menu.selectOption(name);
        await p.waitForFunction(() => window.pose !== null);
        await p.waitForTimeout(1600);
        const pose = await p.evaluate(() => window.pose);
        const key = [pf ? "PFAS" : "Cape", layout, name].join("-");
        console.log(key, pose);
        assert(Math.abs(pose.pitch - (name === "Overview" ? 84 : 28)) < 0.01);
        assert(Math.abs(pose.heading - (name === "Overview" ? 0 : 32)) < 0.01);
        if (name === "Overview") overview = pose;
        else assert(pose.range < overview.range);
        const steps = await p.locator(".cameraMove").evaluate((nav) => {
          const press = (selector, shiftKey = false) => {
            nav
              .querySelector(selector)
              .dispatchEvent(
                new MouseEvent("click", { bubbles: true, shiftKey }),
              );
            return window.pose;
          };
          return [
            press('[aria-label="Orbit right"]'),
            press('[aria-label="Orbit left"]', true),
            press('[title^="Tilt up"]'),
            press('[title^="Tilt down"]'),
            press('[aria-label="Face north"]'),
          ];
        });
        for (const [i, step] of steps.entries()) {
          assert.deepEqual(step.center, pose.center);
          assert.equal(step.range, pose.range);
          assert(
            Math.abs(
              step.heading -
                [
                  pose.heading + 15,
                  pose.heading + 10,
                  pose.heading + 10,
                  pose.heading + 10,
                  0,
                ][i],
            ) < 0.001,
          );
          assert(Math.abs(step.pitch - pose.pitch + (i === 2 ? 5 : 0)) < 0.001);
        }
        await menu.selectOption(name);
        await p.screenshot({ path: "/tmp/" + key + ".jpg", quality: 92 });
      }
    }
    await p.evaluate(() => (window.pose = null));
    await click("Home");
    await p.waitForFunction(() => window.pose?.heading === 0);
    assert.equal(await menu.inputValue(), "Overview");
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
}
