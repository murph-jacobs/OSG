type Grid = ({ value: number } | null)[][];
export const resolution = 6;
const ramp = [
  [32, 68, 123],
  [75, 93, 125],
  [129, 129, 124],
  [197, 173, 95],
  [255, 230, 71],
];

// Supersample the display only. Every subpixel belongs to one original cell.
// Interpolate across complete quads only. Fade inward at unsupported edges.
export function shade(grid: Grid) {
  const n = resolution,
    width = grid[0].length * n;
  const pixels = new Uint8ClampedArray(width * grid.length * n * 4);
  grid.forEach((row, j) =>
    row.forEach((cell, i) => {
      if (!cell) return;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const u = (x + 0.5) / n - 0.5,
            v = (y + 0.5) / n - 0.5;
          const a = Math.abs(u),
            b = Math.abs(v);
          const k = i + Math.sign(u),
            adj = grid[j + Math.sign(v)];
          const horizontal = row[k],
            vertical = adj?.[i],
            diagonal = adj?.[k];
          const value =
            horizontal && vertical && diagonal
              ? (1 - b) * ((1 - a) * cell.value + a * horizontal.value) +
                b * ((1 - a) * vertical.value + a * diagonal.value)
              : cell.value;
          const t = Math.min(3.999, Math.max(0, (value - 100) / 350)),
            lo = Math.floor(t);
          const p = 4 * ((j * n + y) * width + i * n + x);
          for (let c = 0; c < 3; c++)
            pixels[p + c] =
              ramp[lo][c] + (ramp[lo + 1][c] - ramp[lo][c]) * (t - lo);
          const edge = Math.max(
            horizontal ? 0 : a,
            vertical ? 0 : b,
            diagonal ? 0 : Math.min(a, b),
          );
          pixels[p + 3] = 255 * (1 - 3.6 * edge * edge);
        }
    }),
  );
  return pixels;
}

type Point = { x: number; y: number; links: Point[] };
export function contour(grid: Grid, level: number) {
  // Join on shared edges, never by proximity across a gap or a saddle.
  const points = new Map<string, Point>();
  for (let j = 0; j < grid.length - 1; j++)
    for (let i = 0; i < grid[j].length - 1; i++) {
      const hits: Point[] = [];
      if (
        !grid[j][i] ||
        !grid[j][i + 1] ||
        !grid[j + 1][i] ||
        !grid[j + 1][i + 1]
      )
        continue;
      function edge(x: number, y: number, dx: number, dy: number) {
        const a = grid[y][x]!.value,
          b = grid[y + dy][x + dx]!.value;
        if (a < level === b < level) return;
        const key = [x, y, dx].join(",");
        const t = (level - a) / (b - a);
        const p = points.get(key) ?? {
          x: x + dx * t,
          y: y + dy * t,
          links: [],
        };
        points.set(key, p);
        hits.push(p);
      }
      edge(i, j, 1, 0);
      edge(i, j, 0, 1);
      edge(i + 1, j, 0, 1);
      edge(i, j + 1, 1, 0);
      if (hits.length !== 2) continue;
      hits[0].links.push(hits[1]);
      hits[1].links.push(hits[0]);
    }
  const seen = new Set<Point>();
  const labels: { m: number; z: number; score: number }[] = [];
  let path = "";
  const xy = (p: Point) => p.x.toFixed(3) + " " + p.y.toFixed(3);
  for (const start of [...points.values()].sort(
    (a, b) => a.links.length - b.links.length,
  )) {
    if (!start.links.length || seen.has(start)) continue;
    const line: Point[] = [];
    let p: Point | undefined = start;
    while (p && !seen.has(p)) {
      line.push(p);
      seen.add(p);
      p = p.links.find((q) => !seen.has(q));
    }
    if (line.length > 2 && line.at(-1)!.links.includes(start)) line.push(start);
    path += "M" + xy(start);
    // Each rounded join stays in the two neighboring complete squares.
    for (let k = 1; k < line.length - 1; k++) {
      const a = line[k],
        b = line[k + 1];
      path +=
        "Q" +
        xy(a) +
        " " +
        xy({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, links: [] });
      if (k >= 4 && k + 4 < line.length) {
        const l = line[k - 4],
          r = line[k + 4];
        if (Math.abs(r.x - l.x) > 5)
          labels.push({
            m: 2 * a.x,
            z: 14.5 - a.y * 0.5,
            score: Math.abs(l.y - a.y) + Math.abs(r.y - a.y),
          });
      }
    }
    path += "L" + xy(line.at(-1)!);
  }
  return { level, path, labels: labels.sort((a, b) => a.score - b.score) };
}

// Only supported vertical runs become geometry, independent of texture filtering.
export function curtainRuns(grid: Grid) {
  const runs = [];
  for (let i = 0; i < grid[0].length; i++) {
    let j = 0;
    while (j < grid.length) {
      if (!grid[j][i]) {
        j++;
        continue;
      }
      const first = j;
      while (j < grid.length && grid[j][i]) j++;
      runs.push({ i, first, end: j });
    }
  }
  return runs;
}
