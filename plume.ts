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
export function predict(
  inputs: Input[],
  radius: number,
  fine = false,
  power = 2,
): Grid {
  if (![1, 1.5, 2, 2.5, 3].includes(power)) throw Error("Invalid IDW power.");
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
  const spacing = Math.max(w, h) / (fine ? 560 : 280);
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
        const distanceFactor = power === 2 ? d : Math.pow(d, power / 2);
        sum += v / distanceFactor;
        weights += 1 / distanceFactor;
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

export function validCell(g: Grid, k: number) {
  const w = g.cols,
    v = g.values;
  return (
    k >= 0 &&
    k % w < w - 1 &&
    Number.isFinite(v[k] + v[k + 1] + v[k + w] + v[k + w + 1])
  );
}
export function at(g: Grid, [lon, lat]: XY) {
  const [[w, n], [e, s]] = g.bounds;
  const x = ((lon - w) / (e - w)) * (g.cols - 1),
    y = ((lat - n) / (s - n)) * (g.rows - 1);
  if (x < 0 || y < 0 || x > g.cols - 1 || y > g.rows - 1) return NaN;
  const i = Math.min(g.cols - 2, Math.floor(x)),
    j = Math.min(g.rows - 2, Math.floor(y)),
    k = j * g.cols + i;
  return validCell(g, k) ? plane(g, k, x - i, y - j) : NaN;
}
export function plane(g: Grid, k: number, u: number, v: number) {
  const z = g.values,
    a = z[k],
    b = z[k + 1],
    c = z[k + g.cols],
    d = z[k + g.cols + 1];
  return u >= v ? a + (b - a) * u + (d - b) * v : a + (c - a) * v + (d - c) * u;
}
export function boundary(g: Grid) {
  const edges: XY[][] = [],
    w = g.cols,
    [[a, b], [c, d]] = g.bounds;
  const point = (i: number): XY => [
    a + ((i % w) * (c - a)) / (w - 1),
    b + (Math.floor(i / w) * (d - b)) / (g.rows - 1),
  ];
  for (let k = 0; k < g.values.length; k++) {
    if (!validCell(g, k)) continue;
    if (!validCell(g, k - w)) edges.push([point(k), point(k + 1)]);
    if (!validCell(g, k + w)) edges.push([point(k + w), point(k + w + 1)]);
    if (!validCell(g, k - 1)) edges.push([point(k), point(k + w)]);
    if (!validCell(g, k + 1)) edges.push([point(k + 1), point(k + w + 1)]);
  }
  return edges;
}
export function distribution(g: Grid) {
  const sorted = g.values.filter(Number.isFinite).sort();
  const min = sorted[0],
    max = sorted[sorted.length - 1];
  function q(t: number) {
    const i = (sorted.length - 1) * t,
      j = Math.floor(i);
    return sorted[j] + (sorted[Math.ceil(i)] - sorted[j]) * (i - j);
  }
  const bins = Array<number>(24).fill(0);
  for (const z of sorted)
    bins[
      max === min
        ? 12
        : Math.min(23, Math.floor(((z - min) / (max - min)) * 24))
    ]++;
  return { min, max, median: q(0.5), q, bins };
}
export type Stats = ReturnType<typeof distribution>;
export function levels(g: Grid) {
  const { min, max, q } = distribution(g);
  // Combine percentile cuts with range coverage for sparse high values.
  if (max - min <= Math.max(1, max) * 1e-12) return [];
  const cuts = [
    ...Array.from({ length: 10 }, (_, i) => q((i + 1) / 11)),
    ...[0.25, 0.5, 0.75].map((t) => min + (max - min) * t),
  ];
  const out: number[] = [];
  for (const z of cuts.sort((a, b) => a - b)) {
    let v = +z.toPrecision(3);
    if (v <= min || v >= max) v = +z.toPrecision(8);
    if (v > min && v < max && v > (out.at(-1) ?? min)) out.push(v);
  }
  return out;
}
export function intervals({ min, max }: Stats, step: number) {
  const start = Math.floor(min / step) + 1,
    end = Math.ceil(max / step) - 1;
  if (!(
    step > 0 &&
    Number.isSafeInteger(end) &&
    end >= start &&
    end - start < 50
  ))
    return [];
  return Array.from(
    { length: end - start + 1 },
    (_, i) => +((start + i) * step).toPrecision(14),
  ).filter((v) => v > min && v < max);
}
export function stretch(s: Stats, mode: string, breaks: number[]) {
  const { min, max, q } = s;
  if (min === max) return (_: number) => 0.5;
  if (mode === "Logarithmic" && min > 0)
    return (v: number) => Math.log(v / min) / Math.log(max / min);
  const stops =
    mode === "Quantile"
      ? Array.from({ length: 101 }, (_, i) => q(i / 100))
      : mode === "Custom"
        ? [min, ...breaks.filter((v) => v > min && v < max), max]
        : [min, max];
  return (v: number) => {
    if (v <= min) return 0;
    if (v >= max) return 1;
    let lo = 0,
      hi = stops.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (stops[mid] <= v) lo = mid;
      else hi = mid;
    }
    return (
      (lo + (v - stops[lo]) / (stops[hi] - stops[lo])) / (stops.length - 1)
    );
  };
}

// Snap adaptive thresholds to a readable step within each decade.
export function roundedLevels(g: Grid) {
  const { min, max } = distribution(g);
  const cuts = levels(g);
  const snapped = cuts.map((v) => {
    const magnitude = Math.pow(
      10,
      Math.floor(Math.log10(Math.min(v, max - min))),
    );
    const step = magnitude / 2;
    return +(Math.round(v / step) * step).toPrecision(12);
  });
  const result = [...new Set(snapped.filter((v) => v > min && v < max))].sort(
    (a, b) => a - b,
  );
  return result.length ? result : cuts;
}

// Join the midpoints of adjacent exposed edges. Keep touching corners
// exact where four edges meet, so disconnected regions remain separate.
export function roundedEdge(edges: XY[][]) {
  const nodes = new Map<string, { corner: XY; ends: XY[] }>();
  for (const [a, b] of edges) {
    const mid: XY = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (const corner of [a, b]) {
      const key = String(corner);
      if (!nodes.has(key)) nodes.set(key, { corner, ends: [] });
      nodes.get(key)!.ends.push(mid);
    }
  }
  return [...nodes.values()];
}
