import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { analyze } from "./trends.ts";
const read = (file) =>
  JSON.parse(readFileSync("public/cape/" + file + ".json"));
const screens = read("screen_interval").filter((s) =>
  ["W", "C", "M", "D"].includes(s.site_type),
);
const rows = read("result").filter((r) => r.analyte_id === "nitrate");
const trends = analyze(
  screens.map((s) => s.interval_id),
  rows,
);
const ids = [
  ...readFileSync("Intelligence.tsx", "utf8").matchAll(/"(\d{15}\/[^"]+)"/g),
].map((m) => m[1]);
assert.equal(ids.length, 8);
const evidence = ids.map((id) => {
  const samples = rows
    .filter((r) => r.interval_id === id)
    .sort((a, b) => a.sampled.localeCompare(b.sampled));
  const peak = samples
    .filter((r) => r.concentration !== null)
    .sort((a, b) => b.concentration - a.concentration)[0];
  const t = trends.find((t) => t.id === id);
  return [
    t.status,
    t.days,
    samples[0].concentration,
    peak.concentration,
    peak.sampled,
    samples.at(-1).concentration,
  ];
});
assert.deepEqual(evidence, [
  ["Increasing", 17, 14.3, 199, "2012-07-12", 31.7],
  ["Decreasing", 17, 207, 227, "1998-06-12", 34.2],
  ["No significant trend", 17, 19.3, 82.9, "2013-07-08", 37.5],
  ["Decreasing", 25, 128, 630, "1998-05-18", 2.7],
  ["Increasing", 29, 19.3, 70, "2006-06-16", 33.2],
  ["Indeterminate", 32, 503, 1240, "1995-12-07", 23.4],
  ["Decreasing", 24, 1460, 1780, "1995-12-28", 34.7],
  ["Decreasing", 16, 348, 1420, "1995-12-06", 464],
]);
for (const [a, b] of [
  [0, 1],
  [0, 2],
  [3, 4],
]) {
  const coords = (i) => {
    const s = screens.find((r) => r.interval_id === ids[i]);
    return [s.longitude, s.latitude];
  };
  assert.deepEqual(coords(a), coords(b));
}
assert(
  rows.some(
    (r) =>
      r.interval_id === ids[5] &&
      r.reported === "< 5" &&
      r.sampled === "1998-06-18",
  ),
);
console.log("Cape Cod briefing evidence passed");
