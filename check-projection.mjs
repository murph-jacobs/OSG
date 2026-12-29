import assert from "node:assert/strict";
import { projectPoints } from "./sectionData.ts";
const path = [
  [0, 0],
  [0, 0],
  [0.01, 0],
  [0.01, 0.01],
];
const observations = [
  [0.005, 0.001],
  [0.011, 0.005],
  [-0.001, 0],
  [0.01, 0.011],
].map(([longitude, latitude]) => ({ longitude, latitude }));
const { length, rows } = projectPoints(path, observations);
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.1, a + " vs " + b);
near(length, 2223.9);
[0.25, 0.75, 0, 1].forEach((f, i) => {
  near(rows[i].station, length * f);
  near(rows[i].offset, 111.195);
});
const back = projectPoints([...path].reverse(), observations);
rows.forEach((r, i) => near(r.station + back.rows[i].station, length));
assert.equal(
  projectPoints(
    [
      [0, 0],
      [0, 0],
    ],
    observations,
  ).rows.length,
  0,
);
console.log(
  "Finite segments, bends, endpoints, reversed and zero-length paths passed",
);
