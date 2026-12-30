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
    await click("Geological cross-section");
    const d = p.locator(".gsView");
    await d.waitFor();
    assert.ok((await d.locator("svg").boundingBox()).height > 300);
    assert.equal(
      await d
        .locator(".gsCompare strong")
        .getByText("Silty sand", { exact: true })
        .count(),
      2,
    );
    assert.equal(await d.locator("rect").count(), 8);
    await p.screenshot({ path: "/tmp/dt5cpair.png" });
    await d.getByLabel("Compare materials").fill("250");
    assert.deepEqual(await d.locator(".gsCompare strong").allTextContents(), [
      "Fine to coarse sand",
      "Silty sand",
    ]);
    await d.getByLabel("Vertical reference").selectOption("elevation");
    await d
      .getByText(/Estimated ground/)
      .first()
      .waitFor();
    assert.equal(await d.locator("rect").count(), 8);
    await d.locator("select").first().selectOption("south");
    console.log(route, await d.locator(".gsGrid b").first().innerText());
    const obs = d.getByLabel("Groundwater observation");
    await obs.selectOption("0", { timeout: 5000 });
    await p.screenshot({ path: route ? "/tmp/dt5cp.png" : "/tmp/dt5cn.png" });
    await d.getByLabel("Vertical reference").selectOption("depth");
    await d.getByLabel("Section distance").press("Home");
    await click("Close ×");
    if (!route) {
      await p
        .locator(".rail")
        .getByRole("button", { name: "Sections", exact: true })
        .click();
      await p.getByText("Draw transect", { exact: true }).first().click();
      await p.mouse.click(620, 260);
      await p.mouse.click(705, 450);
      await p.mouse.click(720, 590);
      await p.getByText("Done", { exact: true }).first().click();
      await p
        .locator(".sectTools")
        .getByText("Layers", { exact: true })
        .click();
      await p.locator(".sectLayers .gsLaunch").click();
      assert.equal(await d.locator("select").first().inputValue(), "custom");
      await click("Close ×");
      await p.locator(".sectHead").waitFor();
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
