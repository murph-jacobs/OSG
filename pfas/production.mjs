import { depthOf } from "./model.mjs";
export const papers = {
  "11 × 17": [17, 11, 1],
  Letter: [11, 8.5, 1.45],
  "22 × 34": [34, 22, 0.8],
  "24 × 36": [36, 24, 0.76],
};
export const initial = {
  format: "Single event",
  depth: "Shallowest",
  target: "",
  second: "",
  from: "",
  to: "",
  prior: "",
  paper: "11 × 17",
  placement: "Perimeter",
  manual: {},
  other: {},
};
export const interval = (s) => s.id + " / " + (depthOf(s) ?? "unknown");
export function select(g, o, date) {
  const issues = [];
  const z = depthOf,
    vertical = o.format === "Two depths",
    history = o.format === "Two dates",
    annual = o.format === "Annual comparison";
  const match = (s, d) => !d || s.date.startsWith(d);
  const rows = [...g.rows].sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      b.time.localeCompare(a.time) ||
      a.id.localeCompare(b.id),
  );
  let pool = rows.filter((s) => match(s, date));
  const custom = o.manual[g.key];
  if (custom) pool = pool.filter((s) => interval(s) === custom);
  else if (o.depth === "Range")
    pool = pool.filter(
      (s) =>
        z(s) !== null &&
        (!o.from || z(s) >= +o.from) &&
        (!o.to || z(s) <= +o.to),
    );
  let measured = pool.filter((s) => z(s) !== null);
  if (measured.length < pool.length) issues.push("Unknown depth present");
  const rank = (s) =>
    o.depth === "Nearest target"
      ? Math.abs(z(s) - Number(o.target))
      : o.depth === "Deepest"
        ? -z(s)
        : z(s);
  let a = measured.sort((a, b) => rank(a) - rank(b))[0];
  if (
    !a &&
    pool.length &&
    !vertical &&
    !annual &&
    !history &&
    (custom || ["Shallowest", "Deepest"].includes(o.depth)) &&
    new Set(pool.map((s) => s.id)).size === 1
  ) {
    a = pool[0];
    issues.push("Only interval · depth unavailable");
  }
  if (!a) issues.push("No eligible sample");
  let b;
  if (a && vertical) {
    const candidates = rows.filter(
      (s) =>
        s.date === a.date &&
        z(s) !== null &&
        z(s) !== z(a) &&
        (!o.other?.[g.key] || interval(s) === o.other[g.key]) &&
        (o.depth !== "Range" ||
          ((!o.from || z(s) >= +o.from) && (!o.to || z(s) <= +o.to))),
    );
    const score = (s) =>
      o.second !== ""
        ? Math.abs(z(s) - Number(o.second))
        : -Math.abs(z(s) - z(a));
    b = candidates.sort((x, y) => score(x) - score(y))[0];
  } else if (a && (history || annual)) {
    b = rows.find(
      (s) =>
        s.id === a.id &&
        z(s) === z(a) &&
        s.date < a.date &&
        match(s, o.prior) &&
        (!annual || s.date.slice(0, 4) !== a.date.slice(0, 4)),
    );
  }
  const pair = vertical || history || annual;
  if (a && pair && !b) issues.push("Missing comparison");
  for (const s of [a, b].filter(Boolean))
    if (
      rows.filter((t) => interval(t) === interval(s) && t.date === s.date)
        .length > 1
    )
      issues.push("Same-day repeats · latest time used");
  return { ...g, cols: pair ? [a, b] : [a], issues };
}
export function dimensions(o, count, limits) {
  const pair = o.format !== "Single event",
    scale =
      papers[o.paper][2] * (o.paper === "11 × 17" && count <= 8 ? 0.79 : 1);
  return {
    w: Math.round(
      (pair ? 304 : 220 + (limits ? 38 : 0)) * scale +
        (pair && limits ? 64 : 0),
    ),
    h: Math.round((69 + count * 17) * scale),
    scale,
  };
}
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
