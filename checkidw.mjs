import assert from "node:assert/strict";
import { predict, contours, inside } from "./plume.ts";
const wells = [
  [0, 0],
  [0.002, 0],
  [0, 0.002],
  [0.002, 0.002],
].map((xy, i) => ({ xy, value: i * 10 }));
const grid = predict(wells, 500);
const { cols, rows, values } = grid;
assert.equal(values[0], 20);
assert.equal(values.at(-1), 10);
const mid = values[((rows - 1) / 2) * cols + (cols - 1) / 2];
assert(Math.abs(mid - 15) < 1e-7);
assert.throws(() => predict(wells, 10), /supported/);
assert.throws(() => predict(wells.slice(0, 2), 500), /three/);
assert.throws(() => predict([...wells, wells[0]], 500), /distinct/);
assert.throws(
  () =>
    predict(
      [0, 1, 2].map((x) => ({ xy: [x, 0], value: 1 })),
      500,
    ),
  /line/,
);
const tri = predict(wells.slice(0, 3), 500);
assert(Number.isNaN(tri.values[cols - 1]));
assert(
  inside(
    [1, 1],
    [
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
    ],
  ),
);
const sample = {
  cols: 3,
  rows: 2,
  bounds: [
    [0, 1],
    [2, 0],
  ],
  values: [0, 2, NaN, 0, 2, NaN],
};
const [cut] = contours(sample, [1]);
assert.equal(cut.lines.length, 1);
assert(cut.lines[0].every(([x]) => x === 0.5));
console.log("IDW, masking and isolines passed");
import {
  at,
  distribution,
  intervals,
  levels,
  boundary,
  stretch,
} from "./plume.ts";
assert.equal(at(sample, [0.5, 0.4]), 1);
assert(Number.isNaN(at(sample, [1.1, 0.5])));
assert.equal(boundary(sample).length, 4);
assert.equal(levels(grid).length, 13);
assert.deepEqual(
  levels(
    predict(
      wells.map((w) => ({ ...w, value: 7 })),
      500,
    ),
  ),
  [],
);
const stats = distribution(grid);
assert.deepEqual(intervals(stats, 10), [10, 20]);
assert.deepEqual(intervals(stats, 0.01), []);
assert.equal(
  stats.bins.reduce((a, b) => a + b),
  grid.count,
);
assert.equal(stretch(stats, "Custom", [5])(5), 0.5);
assert.equal(stretch(stats, "Linear", [])(15), 0.5);
assert.equal(stretch(stats, "Quantile", [])(stats.median), 0.5);
assert.equal(
  stretch({ ...stats, min: 1, max: 100 }, "Logarithmic", [])(10),
  0.5,
);
assert.equal(predict(wells, 500, true).cols, 561);
import { roundedLevels, roundedEdge } from "./plume.ts";
const smooth = predict(wells, 500, false, 1),
  local = predict(wells, 500, false, 3);
assert.equal(smooth.count, local.count);
assert.equal(smooth.values[0], 20);
assert(smooth.values.at(-20) > local.values.at(-20));
assert.throws(() => predict(wells, 500, false, 0), /power/);
const rounded = roundedLevels(grid);
assert(
  rounded.length > 0 &&
    rounded.every((v, i) => v > 0 && v < 30 && (!i || rounded[i - 1] < v)),
);
assert.equal(roundedEdge(boundary(sample)).length, 4);
