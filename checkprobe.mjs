import assert from "node:assert/strict";
import { makeProbe, probeDepth, extent, sampleLog } from "./logProbe.ts";
const log = {
  depth: 284,
  rows: [
    [0, 208, "sand"],
    [208, 218, "silty"],
    [218, 248, "sand"],
    [248, 278, "silty"],
  ],
};
assert.equal(extent(log), 284);
assert.equal(extent({ depth: 157, rows: [[0, 158, "sand"]] }), 158);
assert.equal(sampleLog(log, 208)[2], "silty");
assert.equal(sampleLog(log, 218)[2], "sand");
for (const z of [-1, 280, 284, 290]) assert.equal(sampleLog(log, z), undefined);
const guide = makeProbe();
assert.equal(probeDepth(guide.read(), 30, 158), 158);
let count = 0;
const off = guide.listen(() => count++);
guide.update({ ...guide.read(), elevation: -10 });
assert.ok(Math.abs(probeDepth(guide.read(), 30, 284) * 0.3048 - 40) < 0.0001);
off();
guide.update({ depth: 250, collapsed: false });
assert.equal(count, 1);
console.log("Depth, elevation, gaps, contacts and guide cleanup passed");
