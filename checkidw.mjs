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
