import assert from "node:assert/strict";
import { routeLeaders } from "./leaders.ts";
const station = (name, x, y) => ({ name, x, y, points: [[x, y]] });
const stations = [
  station("left", 100, 300),
  station("near", 225, 300),
  station("below", 450, 500),
];
const positions = { left: [500, 260], near: [260, 230], below: [400, 600] };
const route = (manual = {}) =>
  routeLeaders(stations, positions, 150, 110, manual);
const best = route();
assert.equal(best.score, 100);
assert(best.paths.left.length > 2);
assert.deepEqual(best.paths.below, [
  [450, 500],
  [450, 600],
]);
assert.deepEqual(best, route());
const bad = route({
  left: [
    [225, 300],
    [450, 300],
  ],
});
assert(bad.findings.some((f) => f.reason.includes("unrelated")));
assert(bad.findings.some((f) => f.reason.includes("through table")));
assert(bad.findings.some((f) => f.reason.includes("cross or touch")));
assert.equal(bad.score, 70);
assert.deepEqual(bad.paths.left.slice(1, -1), [
  [225, 300],
  [450, 300],
]);
const overlap = routeLeaders(
  stations,
  { ...positions, below: positions.left },
  150,
  110,
  {},
);
assert(overlap.findings.some((f) => f.cost === 25));
const dense = Array.from({ length: 24 }, (_, i) =>
  station(String(i), 120 + (i % 6) * 248, 80 + Math.floor(i / 6) * 210),
);
const boxes = Object.fromEntries(
  dense.map((s) => [s.name, [s.x - 70, s.y + 55]]),
);
const many = routeLeaders(dense, boxes, 200, 110, {});
assert.equal(many.score, 100);
assert.equal(Object.keys(many.paths).length, 24);
console.log(
  "Leader routing, overrides, clearances, scoring and dense sheet passed",
);
