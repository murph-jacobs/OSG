import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
import assert from "node:assert/strict";
const p = await b.newPage({ viewport: { width: 1440, height: 840 } });
const errors = [];
p.on("pageerror", (e) => {
  console.log(e.message);
  errors.push(e.message);
});
await p.goto(new URL("app.html", process.env.OSG_URL ?? "http://localhost:5173").href);
const click = (label) => p.getByText(label, { exact: true }).first().click();
p.setDefaultTimeout(14000);
await p.locator(".selected").waitFor();
await p.locator(".rail").getByText("Analysis").click();
const ui = p.locator(".plume");
const action = (t) => ui.getByRole("button", { name: t, exact: true }).click();
await ui.getByText(/Use 2016/).click();
await action("All");
assert.ok(await ui.getByText("Generate plume").isEnabled());
await action("Review data");
await ui.locator("tbody input").first().uncheck();
await action("Done");
await action("All");
await action("Generate plume");
await action("Fit plume");
await p.waitForTimeout(900);
assert.ok(
  await p.locator(".plumeOverlay").evaluate(
    (c) =>
      c.height > 200 &&
      c
        .getContext("2d")
        .getImageData(0, 0, c.width, c.height)
        .data.some((v) => v),
  ),
);
await p.screenshot({ path: "/tmp/plume.png" });
await ui.getByText(/13 levels drawn/).waitFor();
assert.equal(
  await ui.locator(".plStats").evaluate((el) => getComputedStyle(el).position),
  "static",
);
await ui.getByLabel("Color scale").selectOption("Logarithmic");
await ui.getByLabel("Palette").selectOption("Turbo");
await action("Rounded");
assert.equal(
  await ui.getByLabel("Contour levels").inputValue(),
  "20, 25, 30, 35, 40, 45, 50, 65, 85, 100, 150, 250",
);
await ui.getByLabel("Grayscale map").check();
await p.locator(".plFloat button").click();
await p.locator(".plFloat button").click();
await p.waitForTimeout(600);
await p.screenshot({ path: "/tmp/log62.png" });
await ui.getByLabel("Color scale").selectOption("Custom");
await ui.getByLabel("Color stops").fill("10,25,50,100");
await action("Apply colors");
await ui.getByLabel("Coverage edge").uncheck();
await ui.getByLabel("Coverage edge").check();
await ui.getByLabel("Color scale").selectOption("Quantile");
await ui.getByLabel("Smooth lines").check();
await ui.getByLabel("Contour interval").fill("25");
await action("Apply interval");
assert.equal(
  (await ui.getByLabel("Contour levels").inputValue()).split(",").length,
  12,
);
await action("Automatic");
await ui.getByLabel("Contour levels").fill("10, 50, 100, 250");
await action("Apply levels");
await ui.getByLabel("Plume name").fill("Test plume");
await action("Save plume");
const d = p.waitForEvent("download");
await action("Export GeoJSON");
const download = await d;
const { readFile } = await import("node:fs/promises");
const f = JSON.parse(await readFile(await download.path(), "utf8"));
assert.equal(
  f.features.filter((d) => d.properties.status === "Included").length,
  55,
);
assert.equal(f.metadata.style.scale, "Quantile");
assert.deepEqual(f.metadata.cuts, [10, 50, 100, 250]);
assert(f.features.some((d) => d.geometry.type === "LineString"));
await ui.getByLabel("Filled surface").uncheck();
await ui.getByLabel("Filled surface").check();
await ui.getByLabel("Palette").selectOption("Thermal");
await p.getByText("Street map", { exact: true }).click();
await action("Edit locations");
await ui.getByText("Model settings").click();
await ui.getByLabel("IDW power").selectOption("1.5");
await action("Generate plume");
await p
  .locator(".plFloat")
  .getByText(/IDW 1.5/)
  .waitFor();
await action("Edit locations");
await p.waitForTimeout(500);
const sample = f.features.find((d) => d.properties.status === "Included");
const records = JSON.parse(await readFile("public/cape/result.json", "utf8"));
const original = records.find(
  (r) =>
    r.sample_id === sample.properties.sample_id && r.analyte_id === "nitrate",
);
assert.equal(original.concentration, sample.properties.concentration);
const dot = await p.locator(".plumeOverlay").evaluate((c) => {
  const { width, height } = c,
    ctx = c.getContext("2d"),
    pixels = ctx.getImageData(0, 0, width, height).data;
  for (let y = 40; y < height - 100; y++)
    for (let x = 60; x < width - 60; x++) {
      const i = (y * width + x) * 4;
      if (
        pixels[i] === 0 &&
        pixels[i + 1] === 164 &&
        pixels[i + 2] === 148 &&
        pixels[i + 3] === 255
      ) {
        const rect = c.getBoundingClientRect();
        return [rect.left + x, rect.top + y];
      }
    }
});
assert.ok(dot);
await p.mouse.click(...dot);
await ui.getByText(/165 selected/).waitFor();
await action("Clear");
await action("Rectangle");
await p.mouse.click(400, 160);
await p.mouse.click(1350, 775);
assert.ok(await ui.getByText("Generate plume").isEnabled());
await action("Clear");
await action("Polygon");
for (const [x, y] of [
  [400, 160],
  [1350, 160],
  [1350, 775],
  [400, 775],
])
  await p.mouse.click(x, y);
await action("Finish");
assert.ok(await ui.getByText("Generate plume").isEnabled());
await p.reload();
await action("Test plume");
await ui.getByText("Fit plume").waitFor();
await p.setViewportSize({ width: 390, height: 844 });
await p.waitForTimeout(1200);
assert.equal(
  await p.locator(".plFloat button").getAttribute("aria-expanded"),
  "false",
);
await p.screenshot({ path: "/tmp/plmobile.png" });
await p.setViewportSize({ width: 1440, height: 840 });
await click("3D");
await p.getByText("Open Plumes in 2D").waitFor();
assert.deepEqual(errors, []);
await b.close();
