import { chromium } from "playwright";
import assert from "node:assert/strict";
import { locations, underground, category } from "./pfas/model.mjs";
import { HI, hiLevels, hiLabel } from "./pfas/hiMap.mjs";
import { criteria } from "./pfas/core.mjs";
import data from "./public/pfas/samples.json" with { type: "json" };
const rule = criteria[0];
for (const [i, filter] of ["", ...hiLevels].entries()) {
  const g = locations(data.samples, {
    mode: HI,
    filter,
    rule,
    year: "",
    search: "",
    medium: "GW",
    min: "",
    max: "",
  });
  const pts = underground(g, "", rule);
  assert.deepEqual(
    [g.length, pts.length, g.flatMap((x) => x.rows).length],
    [
      [127, 394, 763],
      [104, 324, 632],
      [25, 49, 66],
      [29, 51, 65],
      [0, 0, 0],
    ][i],
  );
  for (const x of [...g, ...pts]) {
    const labels = x.rows.map(hiLabel);
    assert.equal(
      category(x, HI),
      hiLevels.find((l) => labels.includes(l)),
    );
    if (filter) assert(labels.every((l) => l === filter));
  }
}
console.log("Grouped samples and depth intervals passed");
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 960 },
  });
  p.setDefaultTimeout(60000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const mode = p.getByLabel("Map meaning"),
    legend = p.locator(".pfLegend button[aria-pressed]"),
    marks = p.locator(".pfMark");
  const shot = async (n) => {
    await p.waitForTimeout(1800);
    await p.screenshot({
      path: (process.env.SHOTS || "/tmp/") + "UX11D-" + n + ".jpg",
      quality: 92,
    });
  };
  await p.goto(
    (process.env.OSG_URL || "http://127.0.0.1:4791/OSG/") + "pfas/",
    { waitUntil: "domcontentloaded" },
  );
  await marks.first().waitFor();
  await mode.selectOption(HI);
  assert.deepEqual(await legend.locator("b").allTextContents(), [
    "632",
    "66",
    "65",
    "0",
  ]);
  await shot("2D");
  for (const [i, n] of [104, 25, 29, 0].entries()) {
    await legend.nth(i).click();
    assert.equal(await marks.count(), n);
  }
  await legend.last().click();
  console.log("2D passed");
  await click("Map");
  await p.getByText(/Explore 15 depths/).click();
  await p.locator(".cesium-widget canvas").first().waitFor();
  assert.deepEqual(await legend.locator("b").allTextContents(), [
    "8",
    "1",
    "6",
    "0",
  ]);
  await shot("Split");
  // Observe new point collections so the test checks the actual rendered depths.
  await p.evaluate(() => {
    const proto = Cesium.PointPrimitiveCollection.prototype,
      add = proto.add;
    proto.add = function (opts) {
      if (Number.isFinite(opts?.id?.z)) window.depthDots = this;
      return add.call(this, opts);
    };
  });
  async function verifyDots(count, color) {
    const dots = await p.evaluate(() => {
      const c = window.depthDots;
      return Array.from({ length: c.length }, (_, i) => c.get(i))
        .filter((x) => Number.isFinite(x.id?.z))
        .map((x) => x.color.toCssHexString().slice(0, 7));
    });
    assert.deepEqual(dots, Array(count).fill(color));
  }
  await legend.nth(2).click();
  assert.match(await p.locator(".syncbar").innerText(), /6 intervals/);
  assert.equal(await marks.count(), 1);
  await verifyDots(6, "#087753");
  await click("Views");
  await p.getByLabel("View name").fill("HI test");
  await click("Save view");
  await p.locator(".savedItem").first().waitFor();
  await click("3D");
  await legend.nth(1).click();
  assert.match(await p.locator(".syncbar").innerText(), /1 intervals?/);
  await click("Close panel");
  await shot("3D");
  await verifyDots(1, "#cb7000");
  console.log("3D passed");
  await click("2D");
  await mode.selectOption("Status");
  await click("Views");
  await p.locator(".savedItem button").first().click();
  await p.locator(".cesium-widget canvas").first().waitFor();
  assert.equal(await mode.inputValue(), HI);
  assert.equal(await legend.nth(2).getAttribute("aria-pressed"), "true");
  assert.match(await p.locator(".syncbar").innerText(), /6 intervals/);
  assert.equal(await marks.count(), 1);
  await shot("Restored");
  await verifyDots(6, "#087753");
  assert.deepEqual(errors, []);
  console.log("Split and Saved Views passed");
} finally {
  await b.close();
}
