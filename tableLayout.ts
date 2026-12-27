import type { XY } from "./plume";
export type Positions = Record<string, XY>;
type Anchor = { name: string; points: XY[]; x: number; y: number };
type Segment = [XY, XY];
function cross([a, b]: Segment, p: XY) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (p[0] - a[0]) * (b[1] - a[1]);
}
function intersects(a: Segment, b: Segment) {
  return (
    cross(a, b[0]) * cross(a, b[1]) < 0 && cross(b, a[0]) * cross(b, a[1]) < 0
  );
}
export function arrange(
  stations: Anchor[],
  locked: Positions,
  W: number,
  H: number,
  outline: XY[],
) {
  let positions = { ...locked };
  const overlap = ([x, y]: XY, [a, b]: XY) =>
    Math.abs(x - a) < W + 8 && Math.abs(y - b) < H + 8;
  const covers = ([x, y]: XY, [a, b]: XY) =>
    a > x - 12 && a < x + W + 12 && b > y - 12 && b < y + H + 12;
  const center = ([x, y]: XY): XY => [x + W / 2, y + H / 2];
  const leader = (s: Anchor, p: XY): Segment => [[s.x, s.y], center(p)];
  function cuts(l: Segment, [x, y]: XY) {
    const a: XY = [x - 3, y - 3],
      b: XY = [x + W + 3, y - 3],
      c: XY = [x + W + 3, y + H + 3],
      d: XY = [x - 3, y + H + 3];
    return (
      intersects(l, [a, b]) ||
      intersects(l, [b, c]) ||
      intersects(l, [c, d]) ||
      intersects(l, [d, a])
    );
  }
  const blocked = (p: XY) =>
    stations.some((t) => t.points.some((q) => covers(p, q)));
  const conflict = (s: Anchor, p: XY, t: Anchor, q: XY) =>
    intersects(leader(s, p), leader(t, q)) ||
    cuts(leader(s, p), q) ||
    cuts(leader(t, q), p);
  // Score candidates once and try different station priorities for the whole sheet.
  const free = stations.filter((s) => !locked[s.name]);
  const candidates = free.map((s) => {
    const list: { p: XY; cost: number }[] = [];
    function consider(x: number, y: number) {
      const p: XY = [Math.round(x), Math.round(y)];
      if (x < 37 || y < 37 || x > 1663 - W || y > 893 - H || blocked(p)) return;
      const cost =
        Math.hypot(x + W / 2 - s.x, y + H / 2 - s.y) +
        (outline.some((q) => covers(p, q)) ? 450 : 0);
      list.push({ p, cost });
    }
    for (let r = 1; r <= 5; r += 0.5)
      for (let i = 0; i < 24; i++) {
        const angle = (i * Math.PI) / 12;
        consider(
          s.x - W / 2 + (W / 2 + 38) * r * Math.cos(angle),
          s.y - H / 2 + (H / 2 + 38) * r * Math.sin(angle),
        );
      }
    for (let y = 42; y < 890 - H; y += H + 10)
      for (const x of [45, 1655 - W]) consider(x, y);
    return list.sort((a, b) => a.cost - b.cost);
  });
  let bestCost = Infinity;
  for (let start = 0; start < Math.max(1, free.length); start++)
    for (const direction of [1, -1]) {
      const next = { ...locked };
      const placed = stations.filter((t) => locked[t.name]);
      let total = 0;
      for (let step = 0; step < free.length; step++) {
        const i = (start + direction * step + free.length) % free.length,
          s = free[i];
        let chosen: XY = [42, 42],
          score = 1e7;
        for (const { p, cost } of candidates[i]) {
          if (cost >= score) break;
          if (placed.some((t) => overlap(p, next[t.name]))) continue;
          const penalty =
            placed.filter((t) => conflict(s, p, t, next[t.name])).length *
            10000;
          if (cost + penalty < score) {
            chosen = p;
            score = cost + penalty;
          }
        }
        next[s.name] = chosen;
        total += score;
        placed.push(s);
      }
      if (total < bestCost) {
        positions = next;
        bestCost = total;
      }
    }
  const issues = stations.filter(
    (s, i) =>
      blocked(positions[s.name]) ||
      stations.some(
        (t, j) => i < j && overlap(positions[s.name], positions[t.name]),
      ),
  );
  const crossings = stations.flatMap((s, i) =>
    stations
      .slice(i + 1)
      .filter((t) => conflict(s, positions[s.name], t, positions[t.name])),
  );
  return { positions, issues, crossings: crossings.length };
}
