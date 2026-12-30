import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { criteria } from "./pfas/core.mjs";
import {
  locations,
  underground,
  category,
  levels,
  matchingDepths,
} from "./pfas/model.mjs";
const load = (file) => JSON.parse(readFileSync("public/" + file + ".json"));
const rows = load("cape/result"),
  screens = load("cape/screen_interval");
function cape(analyte) {
  const peaks = new Map();
  for (const r of rows)
    if (r.analyte_id === analyte)
      peaks.set(
        r.interval_id,
        Math.max(peaks.get(r.interval_id) ?? -2, r.concentration ?? -1),
      );
  return screens.map((s) => ({
    id: s.interval_id,
    xy: [s.longitude, s.latitude].join(),
    peak: peaks.get(s.interval_id) ?? -2,
  }));
}
const rule = criteria[0];
const groups = locations(load("pfas/samples").samples, {
  compound: "PFOS",
  rule,
  medium: "GW",
  search: "",
  year: "",
  min: "",
  max: "",
});
const pfPoints = underground(groups, "PFOS", rule);
for (const mode of ["Concentration", "Status", "Magnitude"]) {
  const union = [];
  for (const label of levels(mode)) {
    const subset = matchingDepths(pfPoints, mode, label, "PFOS", rule);
    assert(
      subset.points.every(
        (p) => category(p, mode) === label && subset.groups.includes(p.group),
      ),
    );
    const included = subset.points.flatMap((p) => p.rows);
    assert.deepEqual(
      new Set(included),
      new Set(subset.groups.flatMap((g) => g.rows)),
    );
    union.push(...included);
  }
  assert.equal(union.length, pfPoints.flatMap((p) => p.rows).length);
}
const base = process.env.OSG_URL || "http://127.0.0.1:4899/OSG/";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const pf of [false, true]) {
    const p = await b.newPage({
      viewport: { width: 1450, height: 880 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(90000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    await p.addInitScript(() =>
      localStorage.setItem(
        "sitelens.basemap.v1",
        JSON.stringify({ choice: "none", opacity: 100 }),
      ),
    );
    await p.goto(base + (pf ? "pfas/" : "app.html"), {
      waitUntil: "domcontentloaded",
    });
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    if (pf) {
      await p.getByLabel("Compound", { exact: true }).selectOption("PFOS");
      await p.getByLabel("Map meaning").selectOption("Concentration");
    } else
      await p
        .getByText("Layer details & display", { exact: true })
        .first()
        .click();
    await click("3D");
    await p.locator(".cesium-widget canvas").first().waitFor();
    await p.getByLabel("Camera perspective").selectOption("Oblique");
    // Inspect the actual primitives added by the renderer, independently of UI totals.
    await p.evaluate((pf) => {
      const proto = (
          pf ? Cesium.PointPrimitiveCollection : Cesium.BillboardCollection
        ).prototype,
        add = proto.add;
      proto.add = function (opts) {
        if (
          pf
            ? opts?.id?.group && Number.isFinite(opts.id.z)
            : opts?.id?.interval_id
        ) {
          window.rendered = this;
        }
        return add.call(this, opts);
      };
      window.readIDs = () => {
        const ids = [],
          c = window.rendered;
        if (c && !c.isDestroyed())
          for (let i = 0; i < c.length; i++) {
            const v = c.get(i).id;
            if (pf ? v?.group && Number.isFinite(v.z) : v?.interval_id)
              ids.push(pf ? v.group.key + "/" + v.z : v.interval_id);
          }
        return ids;
      };
    }, pf);
    const legend = p.locator(
      pf ? ".pfLegend button[aria-pressed]" : "button.legend",
    );
    async function verify(label, expected) {
      const ids = expected
        .map((s) => (pf ? s.group.key + "/" + s.z : s.id))
        .sort();
      assert(ids.length > 0);
      await p.waitForFunction((n) => window.readIDs().length === n, ids.length);
      const actual = await p.evaluate(() => window.readIDs());
      assert.deepEqual(actual.sort(), ids);
      console.log(label, ids.length, "exact matches");
    }
    if (pf) {
      await p.locator(".pfLegend button").first().click();
      await legend.nth(1).click();
      const mid = pfPoints.filter((s) => s.peak >= 10 && s.peak < 100);
      assert(mid.some((p) => p.group.peak >= 100));
      await verify("PFOS 10 to <100", mid);
      await click("Split");
      await verify("PFOS Split", mid);
      await p.locator(".pfMark").first().waitFor();
      assert.equal(
        await p.locator(".pfMark").count(),
        groups.filter((g) => g.peak >= 10 && g.peak < 100).length,
      );
      await click("Filters");
      await p.getByLabel("Interval category").selectOption("Non-detect");
      await verify(
        "PFOS nondetect",
        pfPoints.filter((s) => s.peak === null && s.limit !== null),
      );
      await p.getByLabel("Interval category").selectOption("");
      await verify("PFOS restored", pfPoints);
      await p.getByLabel("Map meaning").selectOption("Status");
      await p.getByLabel("Interval category").selectOption("Above");
      await verify(
        "PFOS screening",
        pfPoints.filter((s) => category(s, "Status") === "Above"),
      );
    } else {
      const nitrate = cape("nitrate");
      const low = nitrate.filter((s) => s.peak >= 0 && s.peak < 50);
      const high = new Set(
        nitrate.filter((s) => s.peak >= 500).map((s) => s.xy),
      );
      assert(low.some((s) => high.has(s.xy)));
      await legend.first().click();
      await verify("Nitrate <50", low);
      await click("Split");
      await verify("Nitrate Split", low);
      await click("Map");
      await legend.nth(4).click();
      await verify(
        "Nitrate 500+",
        nitrate.filter((s) => s.peak >= 500),
      );
      await legend.nth(5).click();
      await verify(
        "Nitrate below limit",
        nitrate.filter((s) => s.peak === -1),
      );
      await legend.nth(6).click();
      await verify(
        "Nitrate missing",
        nitrate.filter((s) => s.peak === -2),
      );
      await click("chloride");
      await legend.nth(3).click();
      await verify(
        "Chloride 250 to <500",
        cape("chloride").filter((s) => s.peak >= 250 && s.peak < 500),
      );
      await p.locator(".legendHead button").click();
      await verify(
        "Chloride restored",
        cape("chloride").filter((s) => s.peak !== -2),
      );
    }
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
