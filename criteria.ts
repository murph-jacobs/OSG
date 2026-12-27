import { inside, type XY } from "./plume";
import type { Band } from "./Explore";
import type { Style } from "./Symbology";
export type Criteria = {
  min?: number;
  max?: number;
  status?: string;
  samples?: number;
  wells?: string[];
  exclude?: boolean;
  area?: XY[];
  shape?: string;
};
export type Scenario = {
  criteria: Criteria;
  year: string;
  band?: Band;
  active: number | null;
  style: Style;
  analyte: string;
};
export function inPeriod(date: string, period: string) {
  if (period === "All years") return true;
  const [start, end = start] = period.split("–"),
    y = date.slice(0, 4);
  return y >= start && y <= end;
}
type RecordRow = {
  sampled: string;
  concentration: number | null;
  analyte_id: string;
  interval_id: string | null;
};
export function query<T extends RecordRow>(
  sites: Map<string, { rows: T[]; xy: XY; intervals: string[] }>,
  c: Criteria,
  year: string,
  analyte: string,
) {
  const intervals = new Set<string>(),
    locations = new Set<string>(),
    rows = new Set<T>();
  const numeric = c.min !== undefined || c.max !== undefined;
  const missing = c.status === "Missing";
  for (const [id, s] of sites) {
    if (c.area && !inside(s.xy, c.area)) continue;
    if (c.wells?.length && c.wells.includes(id) === !!c.exclude) continue;
    const groups = new Map<string, T[]>();
    for (const r of s.rows) {
      if (r.analyte_id !== analyte || !inPeriod(r.sampled, year)) continue;
      const k = r.interval_id ?? "";
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(r);
    }
    for (const key of s.intervals.length ? s.intervals : [""]) {
      const all = groups.get(key) ?? [];
      const hits = all.filter(({ concentration: v }) =>
        v === null
          ? !numeric && c.status !== "Detected"
          : c.status !== "Non-detect" &&
            v >= (c.min ?? -Infinity) &&
            v <= (c.max ?? Infinity),
      );
      if (
        missing
          ? all.length || numeric || c.samples
          : hits.length <
            (c.samples ?? (numeric || c.status || year !== "All years" ? 1 : 0))
      )
        continue;
      if (key) intervals.add(key);
      locations.add(id);
      for (const r of hits) rows.add(r);
    }
  }
  return { rows, locations, intervals };
}
export function describe(c: Criteria) {
  return [
    c.min !== undefined || c.max !== undefined
      ? (c.min ?? "−∞") + " to " + (c.max ?? "∞") + " µmol/L"
      : "",
    c.status ?? "",
    c.samples ? "Min " + c.samples + " samples" : "",
    c.wells?.length
      ? (c.exclude ? "Exclude " : "Include ") + c.wells.length + " sites"
      : "",
    c.area ? c.shape + " area" : "",
  ];
}
