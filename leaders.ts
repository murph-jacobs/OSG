import type { XY } from "./plume";
import type { Positions } from "./tableLayout";

type Station = { name: string; x: number; y: number; points: XY[] };
export type Paths = Record<string, XY[]>;
type Pair = [XY, XY];
type Finding = { names: string[]; reason: string; cost: number };
const distance = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
function near([a, b]: Pair, p: XY) {
  const x = b[0] - a[0],
    y = b[1] - a[1];
  const t = clamp(
    ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1),
    0,
    1,
  );
  return Math.hypot(a[0] + t * x - p[0], a[1] + t * y - p[1]);
}
function side(a: XY, b: XY, c: XY) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
function crosses(u: Pair, v: Pair) {
  const [a, b] = u,
    [c, d] = v;
  return (
    (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) ||
    near(u, c) < 4 ||
    near(u, d) < 4 ||
    near(v, a) < 4 ||
    near(v, b) < 4
  );
}
// Slab intersection also catches lines entirely inside the clearance rectangle.
function hits([a, b]: Pair, [x, y]: XY, w: number, h: number, pad: number) {
  let start = 0,
    end = 1;
  for (let i = 0; i < 2; i++) {
    const min = (i ? y : x) - pad,
      max = (i ? y + h : x + w) + pad,
      d = b[i] - a[i];
    if (!d) {
      if (a[i] < min || a[i] > max) return false;
      continue;
    }
    const l = (min - a[i]) / d,
      r = (max - a[i]) / d;
    start = Math.max(start, Math.min(l, r));
    end = Math.min(end, Math.max(l, r));
    if (start > end) return false;
  }
  return true;
}
function edges(p: XY[]): Pair[] {
  return p.slice(1).map((b, i) => [p[i], b]);
}
function ports([x, y]: XY, w: number, h: number, [a, b]: XY): XY[] {
  const xs = [
    ...new Set([clamp(a, x + 12, x + w - 12), x + w / 2, x + 12, x + w - 12]),
  ];
  const ys = [
    ...new Set([clamp(b, y + 12, y + h - 12), y + h / 2, y + 12, y + h - 12]),
  ];
  return [
    ...xs.flatMap((u): XY[] => [
      [u, y],
      [u, y + h],
    ]),
    ...ys.flatMap((v): XY[] => [
      [x, v],
      [x + w, v],
    ]),
  ];
}
function cost(p: XY[]) {
  return (
    edges(p).reduce(
      (sum, [a, b]) =>
        sum + distance(a, b) + (a[0] !== b[0] && a[1] !== b[1] ? 32 : 0),
      0,
    ) +
    12 * (p.length - 2)
  );
}
function candidates(
  a: XY,
  box: XY,
  w: number,
  h: number,
  obstacles: Positions,
  manual?: XY[],
) {
  const paths: XY[][] = [];
  const via = manual ?? [],
    last = via.at(-1) ?? a;
  const channels = new Set([-90, -42, -18, 18, 42, 90]);
  // Include corridors just beyond both sides of any table in the direct path.
  if (!manual)
    for (const p of Object.values(obstacles)) {
      if (p === box || !hits([a, [box[0] + w / 2, box[1] + h / 2]], p, w, h, 6))
        continue;
      for (const offset of [
        p[0] - a[0] - 12,
        p[0] + w - a[0] + 12,
        p[1] - a[1] - 12,
        p[1] + h - a[1] + 12,
      ])
        if (offset) channels.add(offset);
    }
  for (const b of ports(box, w, h, last)) {
    paths.push([a, ...via, b]);
    if (manual) continue;
    const [x, y] = a,
      [u, v] = b;
    if (x !== u && y !== v) paths.push([a, [x, v], b], [a, [u, y], b]);
    // Two turns let a leader pass a symbol or the edge of an intervening table.
    for (const offset of channels) {
      const c = x + offset,
        d = y + offset;
      if (c > 33 && c < 1667 && y !== v && c !== u)
        paths.push([a, [c, y], [c, v], b]);
      if (d > 33 && d < 897 && x !== u && d !== v)
        paths.push([a, [x, d], [u, d], b]);
    }
  }
  return paths
    .map((path) => ({ path, lines: edges(path), value: cost(path) }))
    .sort((a, b) => a.value - b.value);
}
type Route = ReturnType<typeof candidates>[number];
export function routeLeaders(
  stations: Station[],
  positions: Positions,
  w: number,
  h: number,
  manual: Paths,
  context: Station[] = [],
) {
  const options = new Map<string, Route[]>();
  const base: Finding[] = [];
  for (const [i, s] of stations.entries()) {
    const a = positions[s.name];
    options.set(
      s.name,
      candidates([s.x, s.y], a, w, h, positions, manual[s.name]),
    );
    for (const [j, t] of [...stations, ...context].entries()) {
      const b = positions[t.name];
      if (
        j < stations.length &&
        i < j &&
        Math.abs(a[0] - b[0]) < w + 8 &&
        Math.abs(a[1] - b[1]) < h + 8
      )
        base.push({
          names: [s.name, t.name],
          reason: "Tables overlap",
          cost: 25,
        });
      if (
        t.points.some(
          (p) =>
            p[0] > a[0] - 12 &&
            p[0] < a[0] + w + 12 &&
            p[1] > a[1] - 12 &&
            p[1] < a[1] + h + 12,
        )
      )
        base.push({
          names: [s.name, t.name],
          reason: "Table covers symbol",
          cost: 25,
        });
    }
  }
  function check(s: Station, r: Route, placed: Map<string, Route>) {
    const issues: Finding[] = [];
    const flag = (reason: string, other = s.name) =>
      issues.push({ names: [...new Set([s.name, other])], reason, cost: 10 });
    if (r.lines.some((l, i) => r.lines.slice(i + 2).some((k) => crosses(l, k))))
      flag("Leader crosses itself");
    for (const t of context)
      if (t.points.some((p) => r.lines.some((l) => near(l, p) < 12)))
        flag("Leader near context well", t.name);
    for (const t of stations) {
      const own = t.name === s.name;
      if (
        r.lines.some((l) => hits(l, positions[t.name], w, h, own ? -0.01 : 4))
      )
        flag("Leader through table", t.name);
      if (!own && t.points.some((p) => r.lines.some((l) => near(l, p) < 12)))
        flag("Leader near unrelated well", t.name);
      const other = placed.get(t.name);
      if (other && r.lines.some((l) => other.lines.some((k) => crosses(l, k))))
        flag("Leaders cross or touch", t.name);
    }
    return issues;
  }
  const placed = new Map<string, Route>();
  function choose(s: Station) {
    placed.delete(s.name);
    const list = options.get(s.name)!;
    let best = list[0],
      score = Infinity;
    for (const r of list) {
      if (r.value >= score) break;
      const value = r.value + 10000 * check(s, r, placed).length;
      if (value < score) {
        score = value;
        best = r;
      }
      if (score === r.value) break;
    }
    placed.set(s.name, best);
  }
  const order = [...stations].sort(
    (s, t) => Number(!!manual[t.name]) - Number(!!manual[s.name]),
  );
  order.forEach(choose);
  // Revisit early routes once later leaders are known.
  order.reverse().forEach(choose);
  const findings = [...base],
    paths: Paths = {};
  const reviewed = new Map<string, Route>();
  for (const s of stations) {
    const r = placed.get(s.name)!;
    paths[s.name] = r.path;
    findings.push(...check(s, r, reviewed));
    reviewed.set(s.name, r);
  }
  return {
    paths,
    findings,
    score: Math.max(0, 100 - findings.reduce((n, f) => n + f.cost, 0)),
    crossings: findings.length - base.length,
  };
}
