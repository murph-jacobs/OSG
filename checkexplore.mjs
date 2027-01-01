import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import profile from "./capabilities/explore/profile.json" with { type: "json" };
const results = JSON.parse(fs.readFileSync("public/cape/result.json"));
const sites = JSON.parse(
  fs.readFileSync("public/cape/locations.geojson"),
).features;
assert.equal(profile.length, 8);
for (const r of profile) {
  const id = sites.find(
    (s) => s.properties.name.replace(/\s+/g, " ") === r.name,
  ).id;
  for (const chemical of ["nitrate", "chloride"]) {
    const measured = results.filter(
      (v) =>
        v.interval_id === id + "/" + r.top + "/" + r.bottom &&
        v.sampled === "1995-12-05" &&
        v.analyte_id === chemical,
    );
    assert.equal(measured.length, 1);
    assert.equal(measured[0].unit, "µmol/L");
    assert.equal(measured[0].concentration, r[chemical]);
  }
}
import points from "./capabilities/explore/transect.json" with { type: "json" };
import { projectSection } from "./sectionData.ts";
const line = [
  [-70.5436918, 41.6380417],
  [-70.5461796, 41.6396031],
];
const projected = projectSection(
  line,
  JSON.parse(fs.readFileSync("public/cape/screen_interval.json")),
).rows.filter((r) => r.offset <= 25);
assert.equal(points.length, 24);
assert.deepEqual(
  points.map((r) => r.id),
  projected.map((r) => r.interval_id),
);
for (const [i, r] of projected.entries()) {
  const peak = results
    .filter(
      (s) =>
        s.interval_id === r.interval_id &&
        s.analyte_id === "nitrate" &&
        s.concentration != null,
    )
    .sort(
      (a, b) =>
        b.concentration - a.concentration || b.sampled.localeCompare(a.sampled),
    )[0];
  assert.equal(points[i].value, peak?.reported ?? null);
  assert.equal(points[i].date, peak?.sampled ?? null);
  assert.equal(points[i].station, Number(r.station.toFixed(2)));
  assert.equal(
    points[i].elevation,
    Number(((r.top_m_ngvd29 + r.bottom_m_ngvd29) / 2).toFixed(3)),
  );
}
const base = process.env.OSG_URL || "http://127.0.0.1:4866/OSG/";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    ignoreHTTPSErrors: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base + "#capabilities");
  await p.locator("#capabilities a").first().click();
  await p.locator(".lab").waitFor();
  assert.equal(p.url(), base + "capabilities/explore/");
  assert.deepEqual(
    await p.locator("nav a").evaluateAll((as) => as.map((a) => a.href)),
    [p.url(), base + "capabilities/analyze/", base + "capabilities/deliver/"],
  );
  for (const width of [1440, 1024, 375, 320]) {
    await p.setViewportSize({ width, height: 850 });
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => i.decode()));
    });
    await p.screenshot({
      path: "/tmp/explore" + width + ".jpg",
      fullPage: true,
    });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      String(width),
    );
  }
  await p.locator(".lead video").evaluate((v) => v.play());
  await p.waitForFunction(
    () => document.querySelector("video").currentTime > 0.2,
  );
  await p.locator(".lead video").evaluate((v) => {
    v.pause();
    v.currentTime = 34;
  });
  await p.waitForFunction(
    () => document.querySelector("video").readyState >= 2,
  );
  for (let i = 0; i < 3; i++) {
    await p.locator(".views .switch button").nth(i).click();
    await p.locator(".views .picture").click();
    await p.locator("dialog[open] img").evaluate((i) => i.decode());
    await p.keyboard.press("Escape");
  }
  const tags = p.locator(".wellTag");
  assert.equal(await tags.count(), 8);
  assert.equal(await p.locator(".sampleDot:enabled").count(), 22);
  await p.locator("#cross-section video").evaluate((v) => v.play());
  await p.waitForFunction(
    () => document.querySelector("#cross-section video").currentTime > 0.15,
  );
  await p.locator("#cross-section video").evaluate((v) => v.pause());
  await p.locator(".sectionTools button").first().click();
  assert.equal(await tags.count(), 0);
  await p.locator(".sampleDot").nth(14).click();
  assert((await tags.innerText()).includes("1600"));
  await p.locator(".unpin").click();
  await p.locator(".sectionTools button").last().click();
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.locator(".crossPlot").screenshot({ path: "/tmp/plot261.png" });
  const grip = p.locator(".grip").first();
  await grip.press("ArrowRight");
  assert.equal(await tags.first().evaluate((e) => e.offsetLeft), 30);
  const pos = await grip.boundingBox();
  await p.mouse.move(pos.x + 10, pos.y + 10);
  await p.mouse.down();
  await p.mouse.move(pos.x + 54, pos.y + 26, { steps: 6 });
  await p.mouse.up();
  assert.equal(await tags.first().evaluate((e) => e.offsetLeft), 74);
  console.log(
    "Verified section geometry, nitrate peaks, playback, label placement and dragging",
  );
  const cards = () => p.locator(".amount").allInnerTexts();
  assert.deepEqual(await cards(), ["1,600 µmol/L", "156 µmol/L"]);
  await p.locator(".label button").click();
  assert.deepEqual(await cards(), ["156 µmol/L", "1,600 µmol/L"]);
  await p.locator(".chart button").nth(0).click();
  await p.locator("#profile .switch button").last().click();
  assert.deepEqual(await cards(), ["1,290 µmol/L", "1,580 µmol/L"]);
  await p.locator(".picture").last().click();
  await p.locator("dialog[open] img").evaluate((i) => i.decode());
  await p.keyboard.press("Escape");
  assert.deepEqual(errors, []);
  console.log(
    "Verified all 16 values, navigation, layouts, tour, image viewer, pinning and compound switch",
  );
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.locator(".try a").click();
  await p.getByText("Split", { exact: true }).click();
  await p.getByPlaceholder("Search site name or ID").fill("475-0090");
  await p
    .locator(".search section button")
    .filter({ hasText: "475-0090" })
    .first()
    .waitFor();
  console.log("Split and SDW 475 search passed");
} finally {
  await b.close();
}
