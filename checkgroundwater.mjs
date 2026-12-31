import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
  survey,
  faces,
  headLines,
  savedHeads,
  initialHeads,
} from "./groundwater.ts";
const obs = JSON.parse(readFileSync("public/cape/water_level.json"));
const sites = JSON.parse(
  readFileSync("public/cape/locations.geojson"),
).features;
assert.equal(new Set(survey.map((w) => w.id)).size, 9);
for (const w of survey) {
  assert.deepEqual(
    obs
      .filter((r) => r.site_id === w.id && r.measured === "1995-09-27")
      .map((r) => r.elevation_ft_ngvd29),
    [w.head],
  );
  const site = sites.find((s) => s.id === w.id);
  assert.ok(
    w.xy.every((v, i) => Math.abs(v - site.geometry.coordinates[i]) < 1e-6),
  );
  assert.ok(!Number.isInteger(w.head));
}
assert.equal(faces.length, 11);
assert.equal(faces.filter((f) => f.longest > 500).length, 3);
assert.deepEqual(savedHeads(), initialHeads);
assert.deepEqual(
  headLines(2),
  headLines(1).filter((l) => l.level % 2 === 0),
);
// Independently computed UX10B clipped lengths in EPSG:26986, meters.
const lengths = headLines(1).map(({ level, segments }) => [
  level,
  Math.round(
    segments.reduce(
      (s, [a, b]) => s + Math.hypot(...a.meters.map((x, i) => x - b.meters[i])),
      0,
    ) * 1000,
  ),
]);
assert.deepEqual(lengths, [
  [43, 313735],
  [44, 253175],
  [45, 120126],
  [46, 231273],
  [47, 27317],
]);
console.log(
  "Nine survey readings, support limits, contour lengths and legacy defaults verified",
);
const retained = faces.filter((f) => f.longest <= 500);
assert.equal(new Set(retained.flatMap((f) => f.ids)).size, 9);
for (const { level, segments } of headLines(1)) {
  for (const { a, b, t } of segments.flat()) {
    assert.ok(t > 0 && t < 1);
    assert.ok(Math.abs(a.head + t * (b.head - a.head) - level) < 1e-10);
  }
}
assert.equal(savedHeads({ enabled: true }).opacity, 55);
assert.equal(savedHeads({ opacity: 120 }).opacity, 90);
assert.equal(savedHeads({ opacity: 75 }).opacity, 75);
