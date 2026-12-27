import assert from "node:assert/strict";
import { selectSample } from "./sampleTable.ts";
const members = [1, 2].map((top_ft) => ({
  top_ft,
  site_id: "well",
  interval_id: String(top_ft),
}));
const row = (i, sampled, sample_id, analyte_id, reported) => ({
  interval_id: String(i),
  sampled,
  sample_id,
  analyte_id,
  reported,
});
const sites = new Map([
  [
    "well",
    {
      rows: [
        row(1, "2016-02-03", "A", "nitrate", "< 5"),
        row(1, "2016-02-03", "A", "chloride", "120"),
        row(1, "2016-02-03", "B", "nitrate", "3"),
        row(2, "2016-02-03", "C", "nitrate", "88"),
        row(2, "2016-02-03", "C", "chloride", "244"),
        row(2, "2015-02-03", "D", "nitrate", "42"),
        row(1, "2014-01-01", "E", "nitrate", "< 1"),
        row(1, "2014-01-01", "E", "chloride", "205"),
      ],
    },
  ],
]);
const select = (deep, year = "") =>
  selectSample(members, sites, year, deep)?.columns.map((c) =>
    c.values.map((r) => r?.reported),
  );
assert.deepEqual(select(false), [
  ["3", undefined],
  ["< 1", "205"],
]);
assert.deepEqual(select(true, "2016"), [
  ["88", "244"],
  ["42", undefined],
]);
assert.equal(select(false, "2017"), undefined);
console.log("Pairing and previous dates verified");
