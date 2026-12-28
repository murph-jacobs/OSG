import { routes, checks, arrange, slots } from "./geometry.mjs";
export const standard = {
  placement: "Perimeter",
  marker: "Numbered",
  leaders: true,
  routing: "Auto",
  color: "#122634",
  weight: 1.7,
  halo: true,
  radius: 12,
  symbol: 4,
  font: 100,
};
export const styles = {
  "Engineering standard": ["Perimeter", "Numbered", true],
  "Executive presentation": ["Perimeter", "Numbered", false],
  "Technical analysis": ["Proximity", "Traditional", true],
  "Dense network": ["Balanced", "Numbered", false],
  "Historical comparison": ["Balanced", "Numbered", true],
};
export function place(sheet, boxes, mode) {
  const locked = Object.fromEntries(
    boxes.filter((b) => b.lock).map((b) => [b.key, b]),
  );
  const available = (kind) =>
    slots(sheet.dim, kind).filter(
      (b) =>
        !sheet.obstacles?.some(
          ([x, y]) =>
            x > b.x - 10 &&
            x < b.x + b.w + 10 &&
            y > b.y - 10 &&
            y < b.y + b.h + 10,
        ),
    );
  const next =
    arrange(sheet.items, available(mode), locked, mode) ??
    arrange(sheet.items, available("Balanced"), locked, mode);
  return (next ?? boxes).map((b) => {
    const { side, bends } = boxes.find((a) => a.key === b.key);
    return { ...b, side, bends };
  });
}
const turn = ([a, b], [c, d], [x, y]) => (c - a) * (y - b) - (d - b) * (x - a);
function crosses(a, b, c, d) {
  return turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
}
function hit([x, y], [u, v], b) {
  let lo = 0,
    hi = 1;
  for (const [start, delta, min, max] of [
    [x, u - x, b.x + 0.05, b.x + b.w - 0.05],
    [y, v - y, b.y + 0.05, b.y + b.h - 0.05],
  ]) {
    if (!delta) {
      if (start < min || start > max) return false;
      continue;
    }
    const a = (min - start) / delta,
      c = (max - start) / delta;
    lo = Math.max(lo, Math.min(a, c));
    hi = Math.min(hi, Math.max(a, c));
    if (hi < lo) return false;
  }
  return true;
}
const segments = (p) => p.slice(1).map((v, i) => [p[i], v]);
const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function route(b, boxes, prior, style) {
  const { x, y, w, h, point: p } = b;
  const preferred = [
    Math.min(x + w, Math.max(x, 850)),
    Math.min(y + h, Math.max(y, 465)),
  ];
  const ports = {
    ...((preferred[0] !== 850 || preferred[1] !== 465) &&
    style.routing !== "Elbow"
      ? { Inner: preferred }
      : {}),
    Left: [x, y + h / 2],
    Right: [x + w, y + h / 2],
    Top: [x + w / 2, y],
    Bottom: [x + w / 2, y + h],
  };
  let best = Infinity,
    path = [];
  for (const [key, end] of Object.entries(ports)) {
    if (b.side && b.side !== "Auto" && b.side !== key) continue;
    const [a, c] = p,
      [d, e] = end;
    const options = [];
    if (b.bends) options.push(b.bends);
    else {
      if (style.routing !== "Elbow") options.push([]);
      if (style.routing !== "Straight") {
        options.push([[a, e]], [[d, c]]);
        const dx = key === "Left" ? -10 : key === "Right" ? 10 : 0,
          dy = key === "Top" ? -10 : key === "Bottom" ? 10 : 0;
        if (dx)
          options.push([
            [d + dx, c],
            [d + dx, e],
          ]);
        if (dy)
          options.push([
            [a, e + dy],
            [d, e + dy],
          ]);
        for (const t of [0.25, 0.5, 0.75]) {
          const midX = a + (d - a) * t,
            midY = c + (e - c) * t;
          options.push(
            [
              [midX, c],
              [midX, e],
            ],
            [
              [a, midY],
              [d, midY],
            ],
          );
        }
      }
    }
    for (const bends of options) {
      const pts = [p, ...bends, end];
      let score = bends.length * 220 + (key === "Inner" ? 0 : 190);
      for (let i = 1; i < pts.length && score < best; i++) {
        const u = pts[i - 1],
          v = pts[i];
        score += length(u, v);
        for (const other of boxes) {
          if (hit(u, v, other)) score += 50000;
          if (
            other.key !== b.key &&
            other.badge &&
            hit(u, v, {
              x: other.badge[0] - style.radius,
              y: other.badge[1] - style.radius,
              w: style.radius * 2,
              h: style.radius * 2,
            })
          )
            score += 55;
        }
        for (const [q, r] of prior) if (crosses(u, v, q, r)) score += 1600;
      }
      if (score < best) {
        best = score;
        path = pts;
      }
    }
  }
  return path;
}
export function layout(boxes, style) {
  const numbered = style.marker === "Numbered",
    points = numbered ? routes(boxes, style.radius) : boxes;
  const prior = [];
  let crossings = 0,
    through = 0,
    hidden = 0,
    disconnected = 0;
  const links = points.map((b) => {
    const path = style.leaders ? route(b, points, prior, style) : [];
    if (style.leaders && path.length < 2) disconnected++;
    for (const [a, c] of segments(path)) {
      through += boxes.filter((t) => hit(a, c, t)).length;
      crossings += prior.filter(([u, v]) => crosses(a, c, u, v)).length;
      prior.push([a, c]);
    }
    hidden += boxes.filter((t) => hit(b.point, b.point, t)).length;
    return { ...b, path };
  });
  if (style.marker === "Well IDs") placeIDs(links);
  return {
    links,
    idOnly: links.filter((b) => b.idInTable).length,
    overlaps: checks(boxes).overlaps,
    missing: links.filter((b) => b.badgeMissing).length,
    crossings,
    through,
    hidden,
    disconnected,
    manual: boxes.filter(
      (b) => b.lock || b.bends || (b.side && b.side !== "Auto"),
    ).length,
  };
}

// Place source IDs along their own leaders, preferring the end near the well.
function placeIDs(links) {
  const used = [];
  for (const b of links) {
    const text = b.cols[0].id,
      w = text.length * 7 + 10,
      h = 17;
    const points = [];
    for (const [a, c] of segments(b.path)) {
      const n = Math.ceil(length(a, c) / 9);
      for (let i = 1; i < n; i++)
        points.push([
          a[0] + ((c[0] - a[0]) * i) / n,
          a[1] + ((c[1] - a[1]) * i) / n,
        ]);
    }
    let best = Infinity;
    for (const [x, y] of points) {
      const r = { x: x - w / 2, y: y - h / 2, w, h, text };
      if (r.x < 26 || r.x + w > 1674 || r.y < 26 || r.y + h > 904) continue;
      if (
        [...used, ...links].some(
          (t) =>
            r.x < t.x + t.w + 2 &&
            r.x + w + 2 > t.x &&
            r.y < t.y + t.h + 2 &&
            r.y + h + 2 > t.y,
        )
      )
        continue;
      if (
        links.some((t) =>
          hit(t.point, t.point, {
            x: r.x - 6,
            y: r.y - 6,
            w: w + 12,
            h: h + 12,
          }),
        )
      )
        continue;
      const score = links.filter(
        (t) => b !== t && segments(t.path).some(([p, q]) => hit(p, q, r)),
      ).length;
      if (score < best) {
        b.tag = r;
        best = score;
      }
      if (!score) break;
    }
    if (b.tag) used.push(b.tag);
    else b.idInTable = true;
  }
}
