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
export { slots, checks, arrange, routes } from "../studio/geometry.mjs";
