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
  for (const route of ["pfas/", ""]) {
    await p.goto(base + (route || "app.html"));
    if (route) await p.locator(".pfMark").first().waitFor();
    else await click("Close panel");
    await click("Split");
    await p.locator(".cesium-widget canvas").first().waitFor();
    const menu = p.getByLabel("Camera perspective");
    // Pan the linked map away from the initial camera target before entering.
    const flat = p.locator(".maplibregl-canvas").first();
    const box = await flat.boundingBox();
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + 80, y, { steps: 5 });
    await p.waitForTimeout(250);
    await p.mouse.up();
    await p.waitForTimeout(650);
    await menu.selectOption("Cutaway");
    await p.waitForFunction(
      () => !document.querySelector(".cameraMenu select").disabled,
    );
    const center = () => p.locator(".cutTools").getAttribute("data-center");
    const polygon = p.locator(".cutOutline polygon");
    await polygon.waitFor({ state: "attached" });
    const start = await center();
    console.log(route, "start", start);
    assert.ok(
      +start.split(",")[0] < (route ? -70.5093 : -70.5431),
      "Opening follows the panned longitude",
    );
    await click("Place cutaway");
    const map = p.locator(".maplibregl-map .cutPick");
    await map.click({ position: { x: 140, y: 260 } });
    assert.notEqual(await center(), start);
    const next = await center();
    console.log("map", next);
    await click("Cutaway settings");
    await p.locator(".cutTools select").selectOption("Circle");
    assert.equal((await polygon.getAttribute("points")).split(" ").length, 32);
    await click("500 m");
    await p.waitForTimeout(750);
    assert.ok(
      await polygon.evaluate(
        (el) =>
          getComputedStyle(el).fill.includes("rgba") &&
          el.parentNode.clientWidth > 200 &&
          el.getBoundingClientRect().width > 50,
      ),
    );
    await p.screenshot({ path: route ? "/tmp/pfcirc.jpg" : "/tmp/nccirc.jpg" });
    await p.locator(".cutTools select").selectOption("Rectangle");
    const size = p.locator(".cutTools input[type=number]").last();
    await size.fill("175");
    await size.press("Enter");
    assert.match(await p.locator(".cutRow").innerText(), /175/);
    await click("Cutaway settings");
    await click("Place cutaway");
    await p
      .locator(".pfPane > .cutPick,.scene > .cutPick")
      .last()
      .click({ position: { x: 130, y: 205 } });
    console.log("3D", await center());
    assert.notEqual(await center(), next);
    await p.screenshot({ path: route ? "/tmp/pfrect.jpg" : "/tmp/ncrect.jpg" });
    const fixed = await center();
    if (route) {
      const marker = p.locator(".pfMark").first();
      await marker.evaluate((el) => el.click());
      assert.equal(await center(), fixed);
      await click("Cutaway settings");
      await click("Center on selected well");
      assert.notEqual(await center(), fixed);
      await click("Cutaway settings");
    }
    await menu.selectOption("Oblique");
    await polygon.waitFor({ state: "detached" });
    assert.equal(await p.locator(".cesium-widget-errorPanel").count(), 0);
    assert.deepEqual(errors, []);
  }
} finally {
  await b.close();
}
