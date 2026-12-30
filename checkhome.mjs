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
      viewport: { width: 1360, height: 810 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(65000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    await p.addInitScript(() =>
      localStorage.setItem(
        "sitelens.basemap.v1",
        JSON.stringify({ choice: "none", opacity: 100 }),
      ),
    );
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const label = (name) => p.getByLabel(name, { exact: true });
    await p.goto(base + (pf ? "pfas/" : "app.html"));
    await p.locator(".maplibregl-canvas").first().waitFor();
    for (const width of [320, 390, 768, 1360]) {
      await p.setViewportSize({ width, height: 810 });
      await p.evaluate(() => document.fonts.ready);
      assert(
        await p.evaluate(
          () =>
            document.querySelector("#root > header").scrollWidth <= innerWidth,
        ),
        "Header overflow at " + width,
      );
      if (width === 320 || width === 1360)
        await p.screenshot({
          path: "/tmp/home-" + pf + width + ".png",
          clip: { x: 0, y: 0, width, height: 130 },
        });
    }
    if (pf) {
      await label("Compound").selectOption("PFOS");
      await label("Year").selectOption("2022");
      await label("Find site").fill("MA-MIW 211");
      await p.locator(".pfMark").first().waitFor();
      await click("Map");
    } else {
      await click("chloride");
      await click("Filters");
      const panel = p.locator(".filterFields");
      await panel.getByLabel("From").selectOption("2005");
      await panel.getByText("Concentration · µmol/L", { exact: true }).click();
      await panel.getByLabel("At least").fill("50");
      await click("Map");
    }
    const filters = async () =>
      pf
        ? [
            await label("Compound").inputValue(),
            await label("Year").inputValue(),
            await label("Find site").inputValue(),
            await label("Medium").inputValue(),
            await label("Map meaning").inputValue(),
          ]
        : [
            await label("Sampling year").inputValue(),
            await p.locator(".syncbar .tabs .active").innerText(),
            await p.locator("#root > .filterStrip").innerText(),
          ];
    const before = await filters();
    console.log(before);
    await label("Toggle network").uncheck();
    await click("Close panel");
    await p.locator(".maplibregl-ctrl-zoom-in").first().click();
    await click("Home");
    assert.deepEqual(await filters(), before);
    assert.equal(await p.getByText("Show network", { exact: true }).count(), 0);
    if (!pf) {
      await click("Pause filters");
      await click("Home");
      await click("Resume filters");
      assert.deepEqual(await filters(), before);
    }
    await click("Split");
    await p.locator(".cesium-widget canvas").first().waitFor();
    if (!pf) await click("Link cameras");
    const menu = label("Camera perspective");
    await menu.selectOption("Cutaway");
    await p.locator(".cutOutline polygon").waitFor();
    await p.waitForFunction(
      () => !document.querySelector(".cameraMenu select").disabled,
    );
    await p.evaluate(() => {
      const original = Cesium.Camera.prototype.lookAt;
      Cesium.Camera.prototype.lookAt = function (target, offset) {
        window.lastPose = {
          heading: offset.heading,
          pitch: offset.pitch,
          range: offset.range,
        };
        return original.call(this, target, offset);
      };
    });
    await click("Place cutaway");
    await click("Home");
    await p
      .locator(".cutTools,.cutOutline,.cutPick")
      .first()
      .waitFor({ state: "detached" });
    await p.waitForFunction(
      () => window.lastPose?.heading === 0 && window.lastPose.pitch < -1,
    );
    assert.equal(await menu.inputValue(), "Overview");
    if (!pf)
      assert.equal(
        await label("Link cameras").getAttribute("aria-pressed"),
        "true",
      );
    assert.deepEqual(await filters(), before);
    console.log("Split recovered", await p.evaluate(() => window.lastPose));
    await p.screenshot({ path: "/tmp/home-split-" + pf + ".png" });
    assert((await p.evaluate(() => window.lastPose.range)) >= 1200);
    await click("3D");
    if (!pf) {
      await click("Focus well");
      await p
        .locator(".focusPin")
        .first()
        .waitFor({ state: "attached", timeout: 15000 });
      await click("Home");
      await p.locator(".focusPin").first().waitFor({ state: "detached" });
    }
    await menu.selectOption("X-ray");
    await click("Home");
    assert.equal(await menu.inputValue(), "Overview");
    assert.deepEqual(await filters(), before);
    await click("Home");
    assert.deepEqual(await filters(), before);
    await click("2D");
    if (pf) {
      await label("Find site").fill("no matching site");
      await click("Home");
      assert.equal(await label("Find site").inputValue(), "no matching site");
      assert.equal(await p.locator(".pfMark").count(), 0);
    } else {
      await click("Filters");
      assert.equal(
        await p.locator(".filterFields").getByLabel("At least").inputValue(),
        "50",
      );
    }
    assert.deepEqual(errors, []);
    console.log(pf ? "PFAS" : "Cape", "passed");
    await p.close();
  }
} finally {
  await browser.close();
}
