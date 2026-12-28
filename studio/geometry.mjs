export function slots({ w, h }, mode) {
  const nx = Math.floor(1640 / (w + 7)),
    ny = Math.floor(875 / (h + 7)),
    cells = [];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      let edge = !i || !j || i === nx - 1 || j === ny - 1;
      if (!edge && mode === "Perimeter") continue;
      cells.push({
        x: nx === 1 ? 850 - w / 2 : 34 + (i * (1632 - w)) / (nx - 1),
        y: 34 + (j * (862 - h)) / Math.max(1, ny - 1),
        w,
        h,
        edge,
      });
    }
  return cells;
}
const covers = (b, [x, y]) =>
  x > b.x - 8 && x < b.x + b.w + 8 && y > b.y - 8 && y < b.y + b.h + 8;
const side = (a, b, c) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const cross = (a, b, c, d) =>
  side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
const center = (b) => [b.x + b.w / 2, b.y + b.h / 2];
export function checks(boxes) {
  let overlaps = 0,
    leaders = 0;
  boxes.forEach((a, i) => {
    for (let j = 0; j < boxes.length; j++) {
      const b = boxes[j];
      if (covers(a, b.point)) overlaps++;
      if (i === j) continue;
      if (
        i < j &&
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
      )
        overlaps++;
      if (i < j && cross(a.point, center(a), b.point, center(b))) leaders++;
      if (intersects(a.point, center(a), b)) leaders++;
    }
  });
  return { overlaps, leaders };
}
export function arrange(items, cells, locks = {}, mode = "Perimeter") {
  const candidates = cells.filter(
    (c) => !items.some((a) => covers(c, a.point)),
  );
  const boxes = items
    .filter((i) => locks[i.key])
    .map((i) => ({ ...i, ...locks[i.key] }));
  const free = items.filter((i) => !locks[i.key]);
  if (candidates.length < free.length) return null;
  const distance = (i, c) =>
    Math.hypot(i.point[0] - center(c)[0], i.point[1] - center(c)[1]);
  for (const item of free.sort(
    (a, b) =>
      distance(b, { x: 850, y: 465, w: 0, h: 0 }) -
      distance(a, { x: 850, y: 465, w: 0, h: 0 }),
  )) {
    let best = Infinity,
      index = 0;
    candidates.forEach((c, j) => {
      const next = { ...item, ...c };
      let overlaps = 0,
        leaders = 0;
      for (const prev of boxes) {
        const q = checks([prev, next]);
        overlaps += q.overlaps;
        leaders += q.leaders;
      }
      const cost =
        overlaps * 1e6 +
        leaders * (mode === "Proximity" ? 45 : 1400) +
        distance(item, c) +
        (c.edge
          ? 0
          : mode === "Perimeter"
            ? 50000
            : mode === "Balanced"
              ? 180
              : 0);
      if (cost < best) {
        best = cost;
        index = j;
      }
    });
    boxes.push({ ...item, ...candidates.splice(index, 1)[0] });
  }
  // Pairwise shortest assignments remove crossed straight segments without
  // moving the table slots or changing the geographic anchors.
  const port = ({ x, y, w, h }) => [
    Math.min(x + w, Math.max(x, 850)),
    Math.min(y + h, Math.max(y, 465)),
  ];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (let pass = 0; pass < boxes.length; pass++) {
    let changed = false;
    for (const a of boxes)
      for (const b of boxes) {
        if (a.lock || b.lock || a === b) continue;
        const u = port(a),
          v = port(b);
        if (
          dist(a.point, u) + dist(b.point, v) >
          dist(a.point, v) + dist(b.point, u) + 1e-6
        ) {
          [a.x, b.x] = [b.x, a.x];
          [a.y, b.y] = [b.y, a.y];
          changed = true;
        }
      }
    if (!changed) break;
  }
  return boxes;
}

// Offset index badges
// independently so samples with nearby coordinates remain distinguishable.
export function routes(boxes, radius = 12) {
  const used = [],
    lines = [];
  const distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const output = boxes.map((b) => {
    const p = b.point;
    let badge = null,
      best = Infinity;
    for (let r = radius + 6; r <= 200; r += 9) {
      for (let j = 0; j < 32; j++) {
        const angle =
          Math.atan2(center(b)[1] - p[1], center(b)[0] - p[0]) +
          (j * Math.PI) / 16;
        const t = [p[0] + r * Math.cos(angle), p[1] + r * Math.sin(angle)];
        if (
          t[0] < 40 ||
          t[0] > 1660 ||
          t[1] < 40 ||
          t[1] > 890 ||
          boxes.some(
            (v) =>
              covers(
                {
                  ...v,
                  x: v.x - radius + 6,
                  y: v.y - radius + 6,
                  w: v.w + 2 * radius - 12,
                  h: v.h + 2 * radius - 12,
                },
                t,
              ) || distance(t, v.point) < radius + 6,
          ) ||
          used.some((u) => distance(t, u) < radius * 2 + 3)
        )
          continue;
        const cost =
          r + lines.filter(([a, c]) => cross(a, c, p, t)).length * 200;
        if (cost < best) {
          badge = t;
          best = cost;
        }
      }
      if (best <= r) break;
    }
    if (!badge) return { ...b, badge: p, badgeMissing: true };
    used.push(badge);
    lines.push([p, badge]);
    return { ...b, badge };
  });
  return output;
}
function intersects(a, b, { x, y, w, h }) {
  const corners = [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ];
  return corners.some((c, i) => cross(a, b, c, corners[(i + 1) % 4]));
}
