import assert from "node:assert/strict";
import {
  select,
  initial,
  dimensions,
  slots,
  arrange,
  checks,
  routes,
  papers,
} from "./pfas/production.mjs";
import { criteria } from "./pfas/core.mjs";
import { locations } from "./pfas/model.mjs";
import data from "./public/pfas/samples.json" with { type: "json" };
const groups = locations(data.samples, {
  medium: "GW",
  year: "",
  min: "",
  max: "",
  search: "",
  compound: "",
  rule: criteria[0],
});
assert.equal(groups.length, 127);
for (const g of groups) {
  for (const format of ["Two dates", "Annual comparison", "Two depths"]) {
    const {
      cols: [a, b],
    } = select(g, { ...initial, format }, "");
    if (!a || !b) continue;
    assert.ok(a.depth !== "" && b.depth !== "");
    if (format === "Two depths") {
      assert.equal(a.date, b.date);
      assert.notEqual(+a.depth, +b.depth);
    } else {
      assert.equal(a.id, b.id);
      assert.equal(+a.depth, +b.depth);
      assert.ok(b.date < a.date);
      if (format === "Annual comparison")
        assert.notEqual(a.date.slice(0, 4), b.date.slice(0, 4));
    }
  }
}
const row = (id, depth, date) => ({
  id,
  depth,
  date,
  type: "GW",
  time: "1200",
});
const g = {
  key: "x",
  rows: [
    row("a", "10", "20240101"),
    row("a", "10", "20230501"),
    row("b", "10", "20230901"),
    row("c", "40", "20240101"),
  ],
};
assert.equal(
  select(g, { ...initial, format: "Two dates" }, "").cols[1].date,
  "20230501",
);
assert.equal(
  select(g, { ...initial, format: "Two dates", prior: "20230901" }, "").cols[1],
  undefined,
);
assert.equal(
  select(g, { ...initial, depth: "Nearest target", target: "36" }, "").cols[0]
    .id,
  "c",
);
assert.equal(
  select(g, { ...initial, depth: "Range", from: "11", to: "30" }, "").cols[0],
  undefined,
);
assert.equal(
  select(g, { ...initial, manual: { x: "c / 40" } }, "").cols[0].id,
  "c",
);
for (const paper of Object.keys(papers)) {
  for (const count of [1, 8, 13]) {
    const cells = slots(
      dimensions({ ...initial, paper, format: "Two dates" }, count, true),
      "Automatic",
    );
    const items = Array.from(
      { length: Math.min(10, cells.length - 2) },
      (_, i) => ({ key: i, point: [825 + i * 3, 455 + i * 3] }),
    );
    const placed = arrange(items, cells);
    assert.ok(placed);
    assert.equal(checks(placed).overlaps, 0);
    assert.ok(routes(placed).every((b) => !b.badgeMissing));
  }
}
console.log("Selection and layout checks passed");
