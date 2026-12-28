import assert from "node:assert/strict";
import { auditData, figureIssues } from "./pfas/reportQA.mjs";
import { summarize } from "./pfas/report.mjs";
import { criteria } from "./pfas/core.mjs";

const options = { rule: criteria[0], compound: "PFOS", min: "", max: "" };
const rows = [["0.2", ""], ["0.3", ""], ["0.3", "<"], ["0.1", "<"], null].map(
  (r, i) => ({
    id: "001",
    time: "0800",
    date: "2022010" + (i + 1),
    type: "GW",
    units: "ng/L",
    depth: "5",
    results: r ? { PFOS: r } : {},
  }),
);
const report = summarize([{ groups: [{ key: "point", rows }] }], options);
const good = auditData(report);
assert.deepEqual(good.errors, []);
assert.deepEqual(good.totals, {
  detected: 2,
  above: 1,
  other: 1,
  unresolved: 1,
});
assert.equal(good.unique, true);
assert.equal(good.verified, false);
assert.equal(good.validRule, true);
assert.equal(auditData({ ...report, rule: criteria[1] }).validRule, false);
assert.deepEqual(auditData({ ...report, detected: 0 }).errors, [
  "report totals",
]);
assert.deepEqual(
  auditData({ ...report, stats: [{ ...report.stats[0], median: 99 }] }).errors,
  ["PFOS"],
);
rows[1].date = rows[0].date;
assert.equal(auditData(report).unique, false);
const boxes = [1, 2].map((num) => ({
  num,
  key: "p" + num,
  x: 50,
  y: 50,
  w: 100,
  h: 90,
  point: [500 + num * 100, 500],
}));
const figure = { sheet: { items: boxes, boxes } };
assert.ok(figureIssues(figure).some((t) => t.includes("conflicts")));
assert.deepEqual(
  figureIssues(figure, { tables: [boxes[0], { ...boxes[1], x: 250 }] }),
  [],
);
console.log(
  "R10F calculation, screening, duplicate and edited geometry checks passed",
);
