export type XY = [number, number];
export type Input = { xy: XY; value: number };
export type Grid = {
  bounds: [XY, XY];
  cols: number;
  rows: number;
  values: Float64Array;
  count: number;
  radius: number;
};
export function inside([x, y]: XY, ring: XY[]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[j],
      [c, d] = ring[i];
    if (b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b)) hit = !hit;
  }
  return hit;
}
function cross(a: XY, b: XY, c: XY) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
function hull(points: XY[]) {
  const sorted = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  function half(list: XY[]) {
    const out: XY[] = [];
    for (const p of list) {
      while (out.length > 1 && cross(out.at(-2)!, out.at(-1)!, p) <= 0)
        out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  }
  return [...half(sorted), ...half(sorted.reverse())];
}
// Local tangent-plane approximation for the Cape Cod study area.
export function predict(inputs: Input[], radius: number): Grid {
  if (
    inputs.length < 3 ||
    new Set(inputs.map((p) => String(p.xy))).size !== inputs.length
  )
    throw Error("Select at least three distinct eligible locations.");
  if (
    !(radius > 0 && Number.isFinite(radius)) ||
    inputs.some((p) => !Number.isFinite(p.value) || p.value < 0)
  )
    throw Error("Invalid radius or measurement.");
  const xs = inputs.map((p) => p.xy[0]),
    ys = inputs.map((p) => p.xy[1]);
  const west = Math.min(...xs),
    east = Math.max(...xs),
    north = Math.max(...ys),
    south = Math.min(...ys);
  const dy = 111100,
    dx = 111320 * Math.cos(((north + south) * Math.PI) / 360);
  const pts = inputs.map(({ xy: [x, y], value }) => ({
    xy: [(x - west) * dx, (north - y) * dy] as XY,
    value,
  }));
  const ring = hull(pts.map((p) => p.xy));
  if (ring.length < 3)
    throw Error(
      "Select locations spread across an area, away from a single straight line.",
    );
  const w = (east - west) * dx,
    h = (north - south) * dy;
  const spacing = Math.max(w, h) / 280;
  const cols = Math.max(3, Math.ceil(w / spacing) + 1),
    rows = Math.max(3, Math.ceil(h / spacing) + 1);
  const values = new Float64Array(cols * rows).fill(NaN);
  let count = 0;
  for (let j = 0; j < rows; j++) {
    const y = (j * h) / (rows - 1);
    const nearby = pts.filter((p) => Math.abs(p.xy[1] - y) <= radius);
    for (let i = 0; i < cols; i++) {
      const x = (i * w) / (cols - 1);
      if (
        !ring.every(
          (p, k) => cross(p, ring[(k + 1) % ring.length], [x, y]) >= -1e-7,
        )
      )
        continue;
      const ns: { d: number; v: number }[] = [];
      for (const { xy, value } of nearby) {
        const d = (x - xy[0]) ** 2 + (y - xy[1]) ** 2;
        if (d <= radius ** 2) ns.push({ d, v: value });
      }
      if (ns.length < 3) continue;
      ns.sort((a, b) => a.d - b.d);
      let sum = 0,
        weights = 0;
      for (const { d, v } of ns.slice(0, 12)) {
        if (d === 0) break;
        sum += v / d;
        weights += 1 / d;
      }
      values[j * cols + i] = ns[0].d === 0 ? ns[0].v : sum / weights;
      count++;
    }
  }
  if (
    !count ||
    !values.some(
      (v, k) =>
        k % cols < cols - 1 &&
        Number.isFinite(
          v + values[k + 1] + values[k + cols] + values[k + cols + 1],
        ),
    )
  )
    throw Error(
      "No supported grid cells. Select closer locations or review the search radius.",
    );
  return {
    bounds: [
      [west, north],
      [east, south],
    ],
    cols,
    rows,
    values,
    count,
    radius,
  };
}
export function levels(grid: Grid) {
  let min = Infinity,
    max = -Infinity;
  for (const v of grid.values)
    if (Number.isFinite(v)) {
      min = Math.min(min, v);
      max = Math.max(max, v);
    }
  return [
    ...new Set(
      [1, 2, 3, 4].map((i) => +(min + ((max - min) * i) / 5).toPrecision(2)),
    ),
  ].filter((v) => v > min && v < max);
}
// Intersect two linear triangles per valid cell. Join by grid edge ID,
// never tracing the edge of a missing region as a concentration isoline.
export function contours(g: Grid, cuts: number[]) {
  const {
    cols: w,
    rows: h,
    values: v,
    bounds: [[west, north], [east, south]],
  } = g;
  return cuts.map((level) => {
    const points = new Map<string, XY>(),
      links = new Map<string, string[]>();
    function edge(a: number, b: number) {
      if (a > b) [a, b] = [b, a];
      const id = a + "/" + b;
      if (!points.has(id)) {
        const t = (level - v[a]) / (v[b] - v[a]);
        const x = (a % w) * (1 - t) + (b % w) * t,
          y = Math.floor(a / w) * (1 - t) + Math.floor(b / w) * t;
        points.set(id, [
          west + (x * (east - west)) / (w - 1),
          north + (y * (south - north)) / (h - 1),
        ]);
        links.set(id, []);
      }
      return id;
    }
    function triangle(a: number, b: number, c: number) {
      const u = v[a] >= level,
        m = v[b] >= level,
        n = v[c] >= level;
      if (u === m && m === n) return;
      const k = u !== m ? edge(a, b) : edge(a, c),
        l = m !== n ? edge(b, c) : edge(a, c);
      links.get(k)!.push(l);
      links.get(l)!.push(k);
    }
    for (let y = 0; y < h - 1; y++)
      for (let x = 0; x < w - 1; x++) {
        const a = y * w + x,
          b = a + 1,
          c = a + w,
          d = c + 1;
        if (!Number.isFinite(v[a] + v[b] + v[c] + v[d])) continue;
        triangle(a, b, d);
        triangle(a, c, d);
      }
    const lines: XY[][] = [];
    for (const degree of [1, 2])
      for (const [start, neighbors] of links) {
        if (neighbors.length !== degree) continue;
        const line = [points.get(start)!];
        let key = start;
        while (links.get(key)!.length) {
          const next = links.get(key)!.pop()!;
          const reverse = links.get(next)!;
          reverse.splice(reverse.indexOf(key), 1);
          line.push(points.get(next)!);
          key = next;
        }
        if (line.some((p) => String(p) !== String(line[0]))) lines.push(line);
      }
    return { level, lines };
  });
}
