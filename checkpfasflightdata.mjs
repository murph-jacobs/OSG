import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sampleHeight } from "./vertical.ts";
import { position, validate } from "./pfas/core.mjs";
import { flightData } from "./pfas/flight.mjs";
const data = validate(
  JSON.parse(readFileSync("public/pfas/samples.json", "utf8")),
);
const model = flightData(data, sampleHeight);
assert.equal(model.compounds.length, 28);
let count = 0,
  bounds = 0;
for (const a of model.compounds) {
  const rows = model.observations(true, a);
  assert.equal(new Set(rows.map((p) => p.interval_id)).size, rows.length);
  for (const p of rows) {
    const source = data.samples[Number(p.sample.sample_id) - 1];
    const h = sampleHeight(source, position(source));
    assert.equal(source.date.slice(0, 4), "2022");
    assert.equal(h.source, "NGVD29 midpoint");
    assert.equal(h.review, false);
    assert.equal(h.top, p.navd);
    assert.equal(p.top_ft, Number(source.depth));
    assert.equal(p.top_ft, p.bottom_ft);
    assert.equal(p.site_id, source.id);
    assert.deepEqual([p.longitude, p.latitude], position(source));
    const [value, remark, flag, mdl, rl] = source.results[a];
    assert.equal(p.sample.reported, remark + value);
    assert.equal(p.sample.concentration, remark === "<" ? null : Number(value));
    assert.equal(p.sample.qualifier, flag);
    assert.equal(p.sample.mdl, mdl || null);
    assert.equal(p.sample.reporting_limit, rl || null);
    assert.match(p.color, /^#[0-9a-f]{6}$/i);
    if (remark === "<") bounds++;
    count++;
  }
}
const pfos = model.observations(true, "PFOS");
assert.equal(pfos.length, 315);
const expected = [
  [767, 541],
  [751, 280],
  [739, 180],
  [338, 153],
  [353, 1.9],
  [657, 200],
  [367, 173],
  [381, 342],
  [396, 44],
  [724, 444],
  [709, 1370],
];
for (const [row, v] of expected) {
  const item = pfos.find((p) => p.interval_id === "pfas-" + row);
  assert.equal(item.sample.concentration, v);
  assert(Math.abs(item.navd) <= 2);
}
console.log({ compounds: model.compounds.length, count, bounds });
