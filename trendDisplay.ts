import type { Screen } from "./Globe";
import type { Observation, Trend } from "./trends";
export const classes = [
  ["Increasing", "↑", "#b94720"],
  ["Decreasing", "↓", "#00786e"],
  ["No significant trend", "—", "#41669c"],
  ["Indeterminate", "◇", "#815fa4"],
  ["Insufficient data", "○", "#75848b"],
];

export type IntervalSymbols = Map<
  string,
  { color: string; label: string; symbol: string; short: string }
>;
export function slopeColor(slope: number, cap: number) {
  const amount = Math.min(1, Math.abs(slope) / cap);
  const target = slope < 0 ? [22, 91, 182] : [194, 55, 34];
  return (
    "rgb(" +
    target.map((c) => Math.round(250 + (c - 250) * amount)).join(",") +
    ")"
  );
}

export function trendInputs(
  screens: Screen[],
  sites: Map<string, { rows: (Observation & { analyte_id: string })[] }>,
  analyte: string,
) {
  const ids = screens
    .filter((s) => ["W", "M", "C", "D"].includes(s.site_type))
    .map((s) => s.interval_id);
  const rows = Array.from(sites.values()).flatMap((s) =>
    s.rows.filter((r) => r.analyte_id === analyte),
  );

  return { ids, rows };
}
export function magnitudeLimit(results: Trend[], scale = 95) {
  const magnitudes = results
    .flatMap((r) => (r.estimate ? [Math.abs(r.estimate.slope)] : []))
    .sort((a, b) => a - b);
  return Math.max(
    0.01,
    magnitudes[Math.ceil((magnitudes.length * scale) / 100) - 1] ?? 0,
  );
}
