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
      JSON.stringify({ choice: "local", opacity: 100 }),
    ),
  );
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const base = process.env.OSG_URL || "http://localhost:4521/OSG/";
  for (const route of ["", "pfas/"]) {
    await p.goto(base + (route || "app.html"));
    if (route) await p.locator(".pfMark").first().waitFor();
    await click("3D");
    await p.locator(".cesium-widget canvas").first().waitFor();
    const menu = p.getByLabel("Camera perspective");
    for (const name of ["Surface", "Overview", "Oblique", "Underground"]) {
      await menu.selectOption(name);
      await p.waitForFunction((name) => {
        const m = document.querySelector(".cameraMenu select");
        return m.value === name && !m.disabled;
      }, name);
      if (name === "Surface") {
        if (route) await click("Map");
        await click("Terrain");
        const natural = p.getByRole("button", { name: "Natural", exact: true });
        assert.equal(await natural.getAttribute("aria-pressed"), "true");
        await click("Elevation");
        await natural.click();
        assert.equal(await menu.inputValue(), "Surface");
        assert.equal(await natural.getAttribute("aria-pressed"), "true");
        const canvas = p.locator(".cesium-widget canvas").first();
        await p.waitForTimeout(3500);
        await canvas.hover();
        await p
          .locator(".landTip")
          .filter({ hasText: "NAVD88" })
          .first()
          .waitFor();
        await p.screenshot({
          path: route ? "/tmp/naturalPF.jpg" : "/tmp/naturalNC.jpg",
        });
        if (route) {
          assert.doesNotMatch(
            await p.locator(".pfGroundCredit").innerText(),
            /Unavailable/,
          );
          await click("Close panel");
        }
      }
      console.log(route, name);
    }
    await click("3D display");
    if (!route) {
      await p.getByLabel("Vertical reference").selectOption("elevation");
      await p.getByLabel("Elevation units").selectOption("m");
      await p
        .locator(".gridReference")
        .filter({ hasText: "m NGVD29" })
        .waitFor();
    } else await p.getByLabel("Depth units").selectOption("m");
    await click("Close display");
    await click("Split");
    await p.setViewportSize({ width: 1080, height: 720 });
    await p.waitForTimeout(1200);
    const button = await p.locator(".depthToggle").boundingBox(),
      menuBox = await menu.boundingBox();
    assert.ok(
      button.x + button.width <= menuBox.x ||
        button.y + button.height <= menuBox.y,
    );
    await p.screenshot({ path: route ? "/tmp/p21p.jpg" : "/tmp/p21n.jpg" });
    assert.deepEqual(errors, []);
  }
} finally {
  await b.close();
}
