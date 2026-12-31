import assert from "node:assert/strict";
import { hazardIndex as hi } from "./pfas/hazard.mjs";
const result = (v, flag = "", remark = "") => [v, remark, flag, "", ""];
const sample = {
  type: "GW",
  units: "ng/L",
  results: {
    PFHxS: result("6"),
    PFNA: result("4"),
    "HFPO-DA": result("2"),
    PFBS: result("100"),
  },
};
const change = (r) => ({ ...sample, results: { ...sample.results, PFHxS: r } });
const run = (...args) => hi(change(result(...args)));
assert.equal(hi(sample).lower, "1.25");
assert.equal(run("3.5").status, "at_or_below");
assert.equal(run("3.500000000001").status, "above");
assert.equal(run("3.5", "", "<").status, "at_or_below");
assert.equal(run("3.500000000001", "", "<").status, "unresolved");
assert.equal(run("3", "u n").lower, "0.95");
assert.equal(run("3", "u n").atPql, 3);
assert.equal(run("3", "m", "<").components[0].share, null);
const nd = hi(change(["4", "<", "d", "1", "90"]));
assert.deepEqual(
  [nd.lower, nd.upper, nd.upperExclusive],
  ["0.65", "1.05", true],
);
assert.equal(nd.components[0].rl, "90");
const all = hi({
  ...sample,
  results: Object.fromEntries(
    Object.keys(sample.results).map((k) => [k, result("1", "", "<")]),
  ),
});
assert.equal(all.lower, "0");
assert.equal(all.upper, "0.3005");
assert.ok(all.components.every((c) => c.share === null && c.hq === null));
for (const r of [
  null,
  ["3"],
  result(""),
  result("-1"),
  result("NaN"),
  result("0", "", "<"),
  result("1", "U"),
  result("2", "J"),
  result("3", "", "="),
  ["2", "", "", "", "bad"],
  ["2", "", "", "", "3", "ug/L"],
]) {
  const x = hi(change(r));
  assert.equal(x.status, "unavailable");
  assert.ok(!("lower" in x));
}
for (const units of ["ng/g", "µg/L", null])
  assert.equal(hi({ ...sample, units }).reason, "units");
const rows = [sample, change(result("1")), sample].map((s, i) => ({
  ...s,
  id: "same",
  depth: String(i % 2),
}));
assert.deepEqual(
  rows.map(hi).map((x) => x.lower),
  ["1.25", "0.75", "1.25"],
);
assert.deepEqual(
  hi(sample),
  hi({ ...sample, results: { ...sample.results, PFOS: result("9999") } }),
);
console.log("Hazard Index edge cases passed");
