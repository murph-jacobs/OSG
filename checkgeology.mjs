import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 1230, height: 780 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(110000);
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
    await p.setViewportSize({ width: 1230, height: 780 });
    await p.goto(base + (route || "app.html"));
    if (route) {
      await p.locator(".pfMark").first().waitFor();
      await click("Map");
    }
    await p.getByLabel("Surficial geology").check();
    await p.locator("canvas[data-land=visible]").first().waitFor();
    await click("Compare borings in 3D");
    await p.locator('canvas[data-boring-intervals="8"]').waitFor();
    await p.waitForTimeout(12000);
    await p.screenshot({ path: route ? "/tmp/p5.png" : "/tmp/c5.png" });
    const probe = p.locator(".logProbe");
    const depth = p.getByLabel("3D log guide");
    assert.equal(await depth.inputValue(), "212");
    assert.equal(
      await probe
        .locator(".probeLog")
        .filter({ hasText: "Silty sand ·" })
        .count(),
      2,
    );
    // West column, inside its thick upper interval at the fixed test viewport.
    await p.mouse.click(route ? 719 : 711, route ? 430 : 496);
    await p.waitForFunction(
      () => document.querySelector(".probeLog[data-picked=true]"),
      null,
      { timeout: 6000 },
    );
    assert.equal(await depth.inputValue(), "103.5");
    await depth.fill("250");
    assert.match(await probe.innerText(), /Fine to coarse sand/);
    await depth.fill("280");
    assert.match(await probe.innerText(), /Unlogged/);
    await probe.getByRole("button", { name: "Elevation", exact: true }).click();
    assert.match(await probe.innerText(), /m NAVD88/);
    await click("03MW1072 Granite 285–290 ft");
    assert.equal(await depth.inputValue(), "287.5");
    await click("Cutaway settings");
    await click("100 m");
    await click("Cutaway settings");
    await click("Go to paired borings");
    await p.locator('canvas[data-boring-intervals="8"]').waitFor();
    await click("Focus WCR 272556");
    await p.locator('canvas[data-boring-intervals="1"]').waitFor();
    await p.getByLabel("Boring logs · 3").uncheck();
    await p
      .locator("canvas[data-boring-intervals]")
      .waitFor({ state: "detached" });
    console.log("Passed", route || "Cape");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
