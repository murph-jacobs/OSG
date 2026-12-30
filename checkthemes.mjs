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
  p.setDefaultTimeout(22000);
  for (const route of ["", "pfas/"]) {
    const open = async () => {
      await p.goto(base + (route || "app.html"));
      if (route) {
        await p.locator(".pfMark").first().waitFor();
        await click("Map");
      } else await p.locator(".selected").waitFor();
    };
    await open();
    const theme = (label) =>
      p.getByLabel("Apply map theme").selectOption({ label });
    const studio = p.locator(".ms");
    const shot = async (name) =>
      studio.screenshot({
        path: "/tmp/ms56" + (route ? "pf" : "nc") + name + ".png",
      });
    await theme("Environmental context");
    await click("Water bodies settings");
    await p.getByLabel("Water bodies opacity").fill("60");
    const water = p.getByLabel("Water bodies", { exact: true });
    await water.uncheck();
    await water.check();
    assert.equal(await p.getByLabel("Water bodies opacity").inputValue(), "60");
    await p.getByLabel("Fill opacity").fill("50");
    await p.getByLabel("Line width").fill("4");
    await studio.locator(".msEdit input[type=color]").first().fill("#006699");
    await click("Dashed");
    await click("Move up");
    await shot("style");
    await click("Water bodies settings");
    await studio.getByText("2D monitoring symbols").click();
    await click("Square");
    await p.getByLabel("Marker scale").fill("135");
    await click("Basemap");
    await studio.getByText("Imagery adjustments").click();
    await click("Muted aerial");
    await p.getByLabel("Brightness").fill("18");
    await shot("tone");
    await click("Save or manage themes");
    await p.getByLabel("Theme name").fill("My water map");
    await studio.getByRole("button", { name: "Save", exact: true }).click();
    await theme("Site exploration");
    await open();
    await theme("My water map");
    await click("Water bodies settings");
    assert.equal(await p.getByLabel("Line width").inputValue(), "4");
    assert.equal(
      await studio.locator(".msEdit input[type=color]").first().inputValue(),
      "#006699",
    );
    assert.equal(
      await studio
        .locator(".msRow label")
        .first()
        .innerText()
        .then((s) => s.trim()),
      "Wetland linework",
    );
    await click("Water bodies settings");
    await studio.getByText("2D monitoring symbols").click();
    assert.equal(await p.getByLabel("Marker scale").inputValue(), "135");
    if (route)
      assert.equal(
        await p
          .locator(".pfMark")
          .first()
          .evaluate((e) => e.style.borderRadius),
        "2px",
      );
    await click("Basemap");
    await studio.getByText("Imagery adjustments").click();
    assert.equal(await p.getByLabel("Brightness").inputValue(), "18");
    await click("Layers");
    await p.waitForTimeout(1300);
    await p.screenshot({
      path: "/tmp/ms56" + (route ? "pf" : "nc") + "map.jpg",
    });
    if (!route) {
      const title = p.locator(".info h2");
      const original = await title.innerText();
      // Isolated monitoring point west of the main cluster in this fixed viewport.
      await p.mouse.click(513, 499);
      await p.waitForFunction(
        (before) => document.querySelector(".info h2")?.innerText !== before,
        original,
      );
      assert.notEqual(await title.innerText(), original);
    }
    await theme("Topographic analysis");
    assert.ok(await p.getByLabel("5 m contours").isChecked());
    await theme("Groundwater investigation");
    assert.equal(await p.getByLabel("Marker scale").inputValue(), "145");
    await theme("Subsurface exploration");
    await p.locator(".cesium-widget canvas").first().waitFor();
    assert.equal(
      await p.getByLabel("Camera perspective").inputValue(),
      "Underground",
    );
    await theme("Presentation");
    await studio.waitFor({ state: "hidden" });
    await click("Map");
    await click("Save or manage themes");
    p.once("dialog", (d) => d.accept());
    await click("Delete My water map");
    await click("Restore map defaults");
    assert.equal(
      await p.locator(".ms option").filter({ hasText: "My water map" }).count(),
      0,
    );
    assert.deepEqual(errors, []);
    console.log(route, "passed");
  }
} finally {
  await b.close();
}
