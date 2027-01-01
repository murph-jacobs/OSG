// Run from the repository root with --write to refresh the reviewed snapshot.
import fs from "node:fs";
import assert from "node:assert/strict";
import { median } from "simple-statistics";
import { analyze } from "../../trends.ts";
import { trendInputs } from "../../trendDisplay.ts";
import { criteria, screen } from "../../pfas/core.mjs";
import { predict, validCell } from "../../plume.ts";
const read = (f) => JSON.parse(fs.readFileSync("public/" + f));
const sites = new Map(
  read("cape/locations.geojson").features.map((f) => [
    f.id,
    { name: f.properties.name.replace(/\s+/g, " "), rows: [] },
  ]),
);
for (const row of read("cape/result.json"))
  sites.get(row.site_id).rows.push(row);
const intervals = read("cape/screen_interval.json");
const { ids, rows } = trendInputs(intervals, sites, "nitrate");
const all = analyze(ids, rows);
assert.equal(all.filter((t) => t.estimate).length, 379);
const examples = [
  "413822070324006/36.50/36.60",
  "413808070322203/23.01/23.11",
  "413822070324014/96.70/96.80",
].map((id) => {
  const { status, estimate, days } = all.find((t) => t.id === id);
  const daily = Map.groupBy(
    rows.filter((r) => r.interval_id === id),
    (r) => r.sampled,
  );
  const series = [...daily]
    .map(([d, rs]) => [d, median(rs.map((r) => r.concentration))])
    .sort();
  assert.equal(series.length, days);
  return {
    id,
    xy: (({ longitude, latitude }) => [longitude, latitude])(intervals.find(r => r.interval_id === id)),
    name: sites.get(id.split("/")[0]).name,
    status,
    ...estimate,
    series,
  };
});
const peaks = new Map();
const keys = new Map(intervals.map((r) => [r.interval_id, r]));
for (const r of rows) {
  if (
    !r.sampled.startsWith("2016") ||
    r.concentration == null ||
    !ids.includes(r.interval_id)
  )
    continue;
  const s = keys.get(r.interval_id);
  if (s.bottom_m_ngvd29 > 5 || s.top_m_ngvd29 < 0) continue;
  const xy = [s.longitude, s.latitude],
    prev = peaks.get(String(xy));
  if (
    !prev ||
    prev.value < r.concentration ||
    (prev.value === r.concentration && prev.date < r.sampled)
  )
    peaks.set(String(xy), {
      xy,
      value: r.concentration,
      name: sites.get(r.site_id).name,
      date: r.sampled,
      depth: r.interval_id.split("/").slice(1).join("–"),
    });
}
const inputs = [...peaks.values()].sort((a, b) => b.value - a.value);
assert.equal(inputs.length, 55);
for (const radius of [250, 500, 750]) {
  const g = predict(inputs, radius);
  console.log(
    radius,
    g.count,
    g.cols,
    g.rows,
    g.values.filter((v, i) => validCell(g, i)).length,
  );
}
const s = read("pfas/samples.json").samples.find(
  (s) => s.name.endsWith("340-M01-03RT") && s.date === "20221128",
);
const { name, date, depth, units, type } = s;
const sample = {
  name,
  date,
  depth,
  units,
  type,
  results: Object.fromEntries(
    Object.keys(criteria[0].limits)
      .filter((c) => s.results[c])
      .map((c) => [c, s.results[c]]),
  ),
};
console.log(
  inputs[0],
  examples.map((t) => [t.name, t.status, t.slope]),
  Object.keys(sample.results).map((c) => screen(sample, c, criteria[0])),
);
const file = "capabilities/analyze/data.json",
  data = { inputs, examples, sample };
if (process.argv.includes("--write"))
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
else assert.deepEqual(JSON.parse(fs.readFileSync(file)), data);
