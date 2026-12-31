import { chlorideField } from "./chlorideField.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
const read = (p) => JSON.parse(fs.readFileSync(p));
const values = new Map();
for (const p of read("public/cape/result.json"))
  if (p.event_id === "QW2016" && p.analyte_id === "chloride")
    values.set(
      p.interval_id,
      Math.max(values.get(p.interval_id) ?? 0, p.concentration),
    );
const route = fs
  .readFileSync("FlightStudio.tsx", "utf8")
  .split("const demoRoute: XY[] = ")[1]
  .split(";")[0];
const [a, b] = JSON.parse(route.replace(/,\s*\]/g, "]"));
const at = (m) => a.map((x, i) => x + ((b[i] - x) * m) / 799.7372834018639);
const { LngLat } = await import("maplibre-gl");
const c = Math.cos(((a[1] + b[1]) * Math.PI) / 360);
const dx = (b[0] - a[0]) * c,
  dy = b[1] - a[1];
const points = read("public/cape/screen_interval.json")
  .filter((p) => values.has(p.interval_id))
  .map((p) => {
    const t = Math.min(
      1,
      Math.max(
        0,
        ((p.longitude - a[0]) * c * dx + (p.latitude - a[1]) * dy) /
          (dx ** 2 + dy ** 2),
      ),
    );
    const station = t * 799.7372834018639;
    return {
      ...p,
      station,
      offset: new LngLat(p.longitude, p.latitude).distanceTo(
        LngLat.convert(at(station)),
      ),
      sample: { concentration: values.get(p.interval_id) },
    };
  });
assert.equal(points.length, 882);
const g = chlorideField(points, at);
assert.equal(g[39].filter(Boolean).length, 291);
assert(g.every((row) => row.slice(314).every((v) => !v)));
const ref = process.argv[2] ? read(process.argv[2]) : null;
let max = 0,
  n = 0;
for (const [j, row] of g.entries())
  for (const [i, q] of row.entries()) {
    if (ref) assert.equal(q === null, ref[j][i] === null);
    if (!q) continue;
    n++;
    assert(q.ids.length >= 3 && q.ids.length <= 4);
    if (ref) max = Math.max(max, Math.abs(q.value - ref[j][i]));
  }
console.log({ n, max, cell: g[29][90] });
assert(max < 0.001);

import { shade, contour, resolution } from "./chloridePresentation.ts";
const rgba = shade(g);
for (let y = 0; y < 82 * resolution; y++)
  for (let x = 0; x < 400 * resolution; x++) {
    assert.equal(
      rgba[4 * (y * 400 * resolution + x) + 3] > 0,
      !!g[Math.floor(y / resolution)][Math.floor(x / resolution)],
    );
  }
const low = { value: 100 },
  high = { value: 1500 };
assert.equal(
  contour(
    [
      [low, high],
      [high, low],
    ],
    500,
  ).path,
  "",
);
assert.equal(
  contour(
    [
      [low, high],
      [null, high],
    ],
    500,
  ).path,
  "",
);
for (const level of [500, 1000]) {
  const { path, labels } = contour(g, level);
  assert(labels.length && path.includes("Q"));
  console.log(level, labels.length, "candidate labels");
}

import { curtainRuns } from "./chloridePresentation.ts";
const cover = g.map((r) => new Uint8Array(r.length));
for (const { i, first, end } of curtainRuns(g)) {
  for (let j = first; j < end; j++) cover[j][i]++;
}
g.forEach((r, j) =>
  r.forEach((v, i) => assert.equal(cover[j][i], Number(!!v))),
);
console.log(
  "Curtain coverage matches every cell exactly once where supported.",
);
