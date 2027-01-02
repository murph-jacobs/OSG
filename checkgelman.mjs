// Test the served snapshot and application together. Optionally compare to DI3.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { DatabaseSync } from "node:sqlite";
const base = new URL(process.env.OSG_URL || "http://127.0.0.1:4791/OSG/");
const pageURL = new URL("gelman/", base).href;
const response = await fetch(new URL("snapshot.bin", pageURL));
assert.equal(response.status, 200);
const bytes = Buffer.from(await response.arrayBuffer());
assert.equal(
  createHash("sha256").update(bytes).digest("hex"),
  "ab2b7691f1a4953ab822316dbd889d0544dcdb2d51c450fdd2e19620c1aed7b8",
);
const snap = JSON.parse(gunzipSync(bytes));
assert.equal(snap.rows.length, 393);
for (const [key, count] of Object.entries({
  screen: 349,
  geology: 3736,
  chemistry: 25718,
  water: 22640,
})) {
  const keys = snap.rows.flatMap((r) =>
    r[key].map((row) => row.oid ?? row.location_oid),
  );
  assert.equal(keys.length, count);
  assert.equal(new Set(keys).size, count);
}
assert.equal(
  new Set(
    snap.rows.flatMap((s) =>
      [s.station_id, s.second_location_oid].filter(Boolean),
    ),
  ).size,
  396,
);
console.log("Served snapshot verified, including all 52,490 source keys.");
if (process.env.GELMAN_DB) {
  const db = new DatabaseSync(process.env.GELMAN_DB, { readOnly: true });
  try {
    const stations = db
      .prepare("SELECT * FROM station_summary ORDER BY name")
      .all();
    assert.equal(snap.rows.length, 393);
    for (const [table, source, order] of [
      ["screen", "screen", "top_ft"],
      ["geology", "geology", "top_ft"],
      ["water", "water_history", "epoch_ms,oid"],
      ["chemistry", "chemistry_history", "epoch_ms,oid"],
    ]) {
      const query = db.prepare(
        "SELECT * FROM " + source + " WHERE station_id=? ORDER BY " + order,
      );
      stations.forEach((s, i) => {
        const r = snap.rows[i];
        for (const key of Object.keys(s)) assert.equal(r[key], s[key]);
        assert.equal(
          JSON.stringify(r[table]),
          JSON.stringify(query.all(s.station_id)),
          table + " differs at " + s.station_id,
        );
      });
    }
    console.log(
      "Every browser station, screen, interval, chemical result and water observation matched SQLite.",
    );
  } finally {
    db.close();
  }
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1366, height: 835 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(30000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", (r) =>
    r.request().url().startsWith(base.href) ? r.continue() : r.abort(),
  );
  const btn = (name) => p.getByRole("button", { name, exact: true });
  const q = (s) => p.locator(s);
  const text = async (s, regex) => assert.match(await q(s).innerText(), regex);
  const select = async (name, val) =>
    p.getByLabel(name, { exact: true }).selectOption(val);
  const station = async (name) => {
    const input = p.getByLabel("Find station");
    await input.fill(name);
    await input.press("Enter");
    await q(".identity").waitFor();
    if (name.startsWith("#")) await text(".identity", new RegExp(name));
    else assert.equal(await q(".identity h2").innerText(), name);
  };
  const obs = async (id) => {
    const index = await q(".step option").evaluateAll(
      (opts, id) => opts.find((o) => o.textContent.endsWith("#" + id))?.value,
      id,
    );
    assert.ok(index);
    await select("Observation", index);
  };
  await p.goto(new URL("app.html", base).href);
  await select("SiteLens dataset", "gelman");
  await p.waitForURL(pageURL);
  await text(".totals", /393 stations/);
  // Exercise direct picking on a spatially isolated point, away from controls.
  const { width: w, height: h } = await q("canvas").boundingBox();
  const E = snap.rows.map((s) => s.easting_ft),
    N = snap.rows.map((s) => s.northing_ft);
  const dx = Math.max(...E) - Math.min(...E),
    dy = Math.max(...N) - Math.min(...N);
  const scale = Math.min((w * 0.87) / dx, (h * 0.76) / dy);
  const point = snap.rows.find(
    (s) =>
      s.name !== "MW-96" &&
      snap.rows.every(
        (t) =>
          s === t ||
          Math.hypot(
            s.easting_ft - t.easting_ft,
            s.northing_ft - t.northing_ft,
          ) *
            scale >
            23,
      ),
  );
  assert.ok(point);
  const x = w / 2 + scale * (point.easting_ft - Math.min(...E) - dx / 2);
  const y = h * 0.51 - scale * (point.northing_ft - Math.min(...N) - dy / 2);
  await q("canvas").click({ position: { x, y } });
  assert.equal(await q(".identity h2").innerText(), point.name);
  await station("MW-96");
  await text(".reading", /95 ppb/);
  await text(".reading", /196.5 ft/);
  await text(".metrics", /194–199/);
  await q(".itabs button").nth(1).click();
  await text(".reading", /877.8 ft/);
  await text(".reading", /Held from surfaces/);
  await q(".itabs button").last().click();
  await text(".layers", /Unsampled/);
  await q("#layer-3436").click();
  await text(".lognote", /237–253 ft unsampled/);
  await btn("Split").click();
  assert.equal(await q("canvas").count(), 2);
  await q('.depth [aria-label="Focus selected well"]').click();
  const canvas = q(".depth canvas");
  const pixels = () => canvas.evaluate((c) => c.toDataURL().slice(-8000));
  const before = await pixels();
  await btn("Rotate 45 degrees").click();
  const after = await pixels();
  assert.notEqual(before, after);
  await q(".toggleSection").click();
  assert.equal(await q(".column").count(), 4);
  await text(".fence", /5.5 ppb/);
  await q(".column").nth(2).locator(".strip button").nth(1).click();
  await text(".identity", /MW-53i/);
  await text(".lognote", /shared description/);
  await p.getByLabel("Choose interval at MW-53i").selectOption({ index: 1 });
  await text(".layers .current", /Topsoil/);
  await btn("Close section").click();
  await btn("Clear pins").click();
  await btn("Pin").click();
  await station("MW-40d");
  await btn("Pin").click();
  await btn("Compare").click();
  assert.equal(await q(".column").count(), 2);
  await btn("Close section").click();
  await btn("Clear pins").click();
  await q(".itabs button").last().click();
  await text(".layers", /85–125 ft/);
  await station("MW-85");
  await q(".itabs button").nth(1).click();
  await obs(19436);
  await text(".reading", /999.99 ft/);
  await text(".reading", /suspected placeholder/);
  await station("AE-2");
  await text(".reading", /Well only/);
  await text(".metrics", /112–122 \/ 134–149/);
  await station("#273");
  await obs(1165);
  await text(".reading", /Conflicting Result/);
  await station("#56");
  await obs(3539);
  await text(".reading", /ND - limit unavailable/);
  await station("MW-96");
  await select("Observation year", "2025");
  await text(".logtitle", /2 records/);
  await select("Station type", "Monitoring Wells");
  await btn("Save view").click();
  await p.reload();
  await btn("Recall").click();
  await text(".identity", /MW-96/);
  assert.equal(await q("canvas").count(), 2);
  assert.equal(await p.getByLabel("Observation year").inputValue(), "2025");
  await select("Station type", "Horizontal Wells");
  await select("Latest result status", "CONFLICT");
  await text(".emptyMap", /No stations/);
  await btn("Show all stations").click();
  await text(".totals", /393 stations/);
  await station("MW-96");
  await p.emulateMedia({ media: "print" });
  assert(await q(".brief").isVisible());
  await text(".brief", /95 ppb/);
  await text(".brief", /237–253 ft/);
  await p.emulateMedia({ media: "screen" });
  await p.setViewportSize({ width: 390, height: 844 });
  await q(".mini").click();
  await text(".identity", /MW-96/);
  await btn("Close inspector").click();
  await q(".toggleSection").click();
  await btn("Close section").click();
  await btn("3D").click();
  assert.equal(await q(".depth canvas").count(), 1);
  for (const width of [320, 390, 768, 1100]) {
    await p.setViewportSize({ width, height: 800 });
    assert(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.querySelector("header").scrollWidth <= innerWidth,
      ),
      "layout " + width,
    );
  }
  await p.setViewportSize({ width: 1366, height: 835 });
  await select("SiteLens dataset", "pfas");
  await q(".pfMark").first().waitFor();
  assert.equal(await q(".pfMark").count(), 127);
  await select("SiteLens dataset", "cape");
  await q(".selected").first().waitFor();
  await select("SiteLens dataset", "gelman");
  await text(".identity", /MW-96/);
  assert.deepEqual(errors, []);
  console.log(
    "Desktop, phone, dataset switch, histories, section, print fields, split and 3D checks passed.",
  );
} finally {
  await browser.close();
}
