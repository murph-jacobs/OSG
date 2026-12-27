import type { Props } from "./Figure";
import type { Screen } from "./Globe";
import type { XY } from "./plume";
import { frame } from "./reportingArea";
import { type Entry, type Config } from "./siteLibrary";

export type Area = Entry & { screens: Screen[] };
export type IndexMap = {
  extents: XY[][];
  points: XY[];
  boundary: XY[];
  detail: number;
  total: number;
  capacity: number;
};
export type Page = Area & {
  config: Config;
  indexMap?: IndexMap;
  tab: string;
  fit?: XY[];
};
export const coordinate = (s: Screen): XY => [s.longitude, s.latitude];
export function stationName(s: Screen, sites: Props["sites"]) {
  return (
    sites
      .get(s.site_id)!
      .name.match(/MA-\w+\s+\d+/)?.[0]
      .replace(/\s+/g, " ") ?? s.site_id
  );
}
export function clusters(screens: Screen[], sites: Props["sites"]) {
  const groups = new Map<string, Screen[]>();
  for (const s of screens) {
    const name = stationName(s, sites);
    const members = groups.get(name) ?? [];
    members.push(s);
    groups.set(name, members);
  }
  return [...groups.values()].map((members) => {
    const mid = (axis: number) => {
      const values = members.map((s) => coordinate(s)[axis]);
      return (Math.max(...values) + Math.min(...values)) / 2;
    };
    return { members, x: mid(0) * 0.747, y: mid(1) };
  });
}
type Cluster = ReturnType<typeof clusters>[number];
// Split along either axis. Favor clear gaps, balanced counts and landscape frames.
function span(rows: Cluster[], axis: "x" | "y") {
  const values = rows.map((r) => r[axis]);
  return Math.max(...values) - Math.min(...values);
}
function partition(rows: Cluster[], limit: number): Screen[][] {
  if (rows.length <= limit) return [rows.flatMap((r) => r.members)];
  const n = Math.ceil(rows.length / limit),
    left = Math.floor(n / 2);
  let best = Infinity,
    parts: Cluster[][] = [];
  for (const axis of ["x", "y"] as const) {
    const sorted = [...rows].sort((a, b) =>
      axis === "x" ? a.x - b.x : b.y - a.y,
    );
    for (
      let i = Math.max(left, rows.length - (n - left) * limit);
      i <= Math.min(left * limit, rows.length - (n - left));
      i++
    ) {
      const a = sorted.slice(0, i),
        b = sorted.slice(i);
      const size = (r: Cluster[]) =>
        Math.max(span(r, "x"), span(r, "y") * 1.875);
      const gap = Math.abs(sorted[i][axis] - sorted[i - 1][axis]);
      const score =
        size(a) +
        size(b) -
        gap * 0.7 +
        Math.abs(i - (rows.length * left) / n) * 0.00032;
      if (score < best) {
        best = score;
        parts = [a, b];
      }
    }
  }
  return parts.flatMap((part) => partition(part, limit));
}
export function plan(
  area: Area,
  sites: Props["sites"],
  config: Config,
  capacity = 0,
): Page[] {
  const rows = clusters(area.screens, sites);
  const limit =
    capacity || (config.analyte === "Both" ? (rows.length > 12 ? 8 : 12) : 15);
  if (!config.labels || rows.length <= limit)
    return [{ ...area, config, tab: area.name }];
  const details = partition(rows, limit);
  const extents = details.map(
    (s) => frame(s.map(coordinate), config.padding, false).extent,
  );
  const fit = extents.flat();
  const index = {
    extents,
    points: area.screens.map(coordinate),
    boundary: config.boundary ? area.ring : [],
    total: rows.length,
    capacity,
  };
  const overview: Page = {
    ...area,
    config,
    preset: false,
    tab: area.name + " · Index",
    fit,
    indexMap: { ...index, detail: -1 },
  };
  return [
    overview,
    ...details.map((screens, i) => {
      const code = String(i + 1).padStart(2, "0");
      return {
        ...area,
        name: area.name + " · " + code,
        tab: area.name.split(" · ")[0] + " · " + code,
        ring: [],
        screens,
        preset: false,
        config: { ...config, number: config.number + "." + code },
        indexMap: { ...index, detail: i },
      };
    }),
  ];
}
