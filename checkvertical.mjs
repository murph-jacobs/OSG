import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { position } from "./pfas/core.mjs";
import { intervalHeight, sampleHeight, displayHeight, ft } from "./vertical.ts";
const read = (p) => JSON.parse(readFileSync("public/" + p));
const samples = read("pfas/samples.json").samples;
const rows = samples.filter((s) => s.type === "GW");
const refs = rows.map((s) => sampleHeight(s, position(s)));
const groundwater = refs.filter(Boolean);
const screens = read("cape/screen_interval.json");
const wells = screens.map(intervalHeight);
const offsets = read("cape/terrain.json").offsets;
assert.equal(wells.filter(Boolean).length, 2224);
assert.equal(groundwater.length, 614);
assert.equal(groundwater.filter((r) => r.estimated).length, 3);
assert.equal(groundwater.filter((r) => r.source.endsWith("depth")).length, 23);
assert.equal(
  groundwater.filter((r) => r.source.endsWith("midpoint")).length,
  588,
);
assert.equal(groundwater.filter((r) => r.closure !== null).length, 611);
assert.equal(groundwater.filter((r) => Math.abs(r.closure) > 0.1).length, 22);
assert.equal(rows.filter((s, i) => s.bottomCm && !refs[i]).length, 149);
assert.ok(
  samples
    .filter((s) => s.type !== "GW")
    .every((s) => !sampleHeight(s, position(s))),
);
let max = 0;
for (const [i, s] of screens.entries()) {
  const v = wells[i];
  max = Math.max(
    max,
    Math.abs(v.ellipsoid - s.top_m_ngvd29 - offsets[s.site_id]),
  );
  assert.ok(Math.abs(v.top - v.bottom - (s.bottom_ft - s.top_ft) * ft) < 1e-6);
}
assert.ok(max < 0.000011);
for (const [i, s] of rows.entries()) {
  const r = refs[i];
  if (!r) continue;
  assert.ok(Number.isFinite(r.top) && r.ground >= r.ellipsoid);
  if (s.vertical === "NGVD29")
    assert.ok(Math.abs(r.top - r.shift - s.altitude * ft) < 1e-8);
  else assert.ok(Math.abs(r.land - r.top - s.depth * ft) < 1e-8);
  for (const scale of [1, 3, 6, 20])
    assert.ok(
      Math.abs(
        (displayHeight(r.ground, scale) - displayHeight(r.ellipsoid, scale)) /
          scale -
          (r.land - r.top),
      ) < 1e-8,
    );
}
const s = rows.find((s) => s.vertical === "NGVD29");
for (const patch of [
  { vertical: "unknown" },
  { altitude: "bad" },
  { depth: "-1" },
  { depth: "" },
  { bottomCm: "12" },
])
  assert.equal(sampleHeight({ ...s, ...patch }, position(s)), undefined);
assert.equal(sampleHeight(s, [0, 0]), undefined);
for (const [label, values] of [
  ["PFAS", groundwater],
  ["Intervals", wells],
]) {
  const diffs = values
    .filter((v) => v.delta !== null)
    .map((v) => Math.abs(v.delta))
    .sort((a, b) => a - b);
  console.log(label, {
    n: values.length,
    review: values.filter((v) => v.review).length,
    water: values.filter((v) => v.flag === "water").length,
    over1m: diffs.filter((d) => d > 1).length,
    median:
      (diffs[Math.floor((diffs.length - 1) / 2)] +
        diffs[Math.floor(diffs.length / 2)]) /
      2,
    max: diffs.at(-1),
    minShift: Math.min(...values.map((v) => v.shift)),
    maxShift: Math.max(...values.map((v) => v.shift)),
  });
}
console.log("Max difference from existing Cesium offsets (m)", max);
