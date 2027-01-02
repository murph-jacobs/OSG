export type Screen = {
  location_oid: number;
  top_ft: number;
  bottom_ft: number;
};
export type Interval = {
  oid: number;
  top_ft: number;
  bottom_ft: number;
  material: string;
  description: string | null;
  flags: string;
  shared_from: number | null;
  gap_before_ft: number;
  unsampled_from_ft: number | null;
  unsampled_to_ft: number | null;
};
export type Reading = {
  oid: number;
  local_day: string;
  epoch_ms: number;
  local_clock: string;
  flags: string;
};
export type Result = Reading & {
  detected_value: number | null;
  status: "ND" | "DET" | "CONFLICT";
  display_text: string;
  reported: string;
  approximate_anchor_ft: number | null;
  placement: string;
  model_input: number;
  model_flag: string;
};
export type Water = Reading & {
  published_elevation_ft: number;
  signed_depth_ft: number;
  collar_ft: number;
  source_reason: string;
  source_exclude: string;
  hold_from_surface: number;
};
export type Station = {
  station_id: number;
  name: string;
  kind: string;
  easting_ft: number;
  northing_ft: number;
  lon: number;
  lat: number;
  ground_ft: number;
  listed_depth_ft: number | null;
  flags: string;
  screen_status: string;
  geology: Interval[];
  screen: Screen[];
  water: Water[];
  chemistry: Result[];
  wl_yn: string;
  log_file: string | null;
};
export type Point = [number, number];
type Feature = {
  geometry: { type: string; coordinates: Point[] | Point[][] };
  properties: { FULLNAME: string | null; MTFCC: string };
};
export type Snapshot = {
  revision: string;
  rows: Station[];
  roads: Feature[];
  water: Feature[];
};
export const modes = ["2D", "3D", "Split"] as const;
export type Mode = (typeof modes)[number];
export const palette: Record<string, string> = {
  Sand: "#ecba61",
  Gravel: "#25b6a5",
  Clay: "#778db8",
  Silt: "#b49ed6",
  Diamicton: "#ab7956",
  "Silty Sand/Sandy Silt": "#d6addc",
  Shale: "#597085",
  "Assumed Permeable Material": "#f0e0c2",
  Topsoil: "#766047",
  Fill: "#948173",
  Interbedded: "#9ea8b0",
  Asphalt: "#333e46",
  Concrete: "#b6bcbc",
  Peat: "#87755c",
};
export function inPeriod<T extends Reading>(rows: T[], year: string) {
  return year ? rows.filter((v) => v.local_day.startsWith(year)) : rows;
}
export function display(s: Station, year: string) {
  const items = inPeriod(s.chemistry, year);
  const last = items.at(-1);
  if (!last) return { label: "No result", status: "None", color: "#849498" };
  if (items.at(-2)?.local_day === last.local_day)
    return {
      label: "Multiple results",
      status: "Multiple",
      color: "#5c4685",
      date: last.local_day,
    };
  return {
    label: last.display_text,
    status: last.status,
    color:
      last.status === "CONFLICT"
        ? "#98354e"
        : last.status === "ND"
          ? "#22578d"
          : "#007670",
    date: last.local_day,
  };
}
export type Site = Station & { mark: ReturnType<typeof display> };
export const summary = (s: Station) =>
  [
    s.geology.length + " intervals",
    s.water.length + " readings",
    s.chemistry.length + " results",
  ].join(" · ");
export const fmt = (n: number, d = 2) =>
  n.toLocaleString("en-US", { maximumFractionDigits: d });
export const dist = (a: Station, b: Station) =>
  Math.hypot(a.easting_ft - b.easting_ft, a.northing_ft - b.northing_ft);
export const statusLabels: Record<string, string> = {
  DET: "Detected",
  ND: "Non-detect",
  CONFLICT: "Conflict",
  Multiple: "Multiple",
  None: "No result",
};
export const screenLabel = (s: Station) =>
  s.screen.map((k) => k.top_ft + "–" + k.bottom_ft).join(" / ") || "Unknown";
export const flags = (f: string) =>
  f
    .split("|")
    .filter(Boolean)
    .map((x) => x.replaceAll("_", " "))
    .join(" · ");
export const geomLimit = (s: Station) =>
  Math.max(
    s.listed_depth_ft || 0,
    ...s.geology.map((g) => g.bottom_ft),
    ...s.screen.map((k) => k.bottom_ft),
    5,
  );
export const logLabel = (g: Interval) =>
  g.material + " · " + g.top_ft + "–" + g.bottom_ft + " ft";
export function sections(s: Station) {
  const out: {
    top: number;
    bottom: number;
    label: string;
    interval?: Interval;
  }[] = [];
  for (const g of s.geology) {
    if (g.gap_before_ft)
      out.push({
        top: +(g.top_ft - g.gap_before_ft).toFixed(4),
        bottom: g.top_ft,
        label: "Unknown gap",
      });
    out.push({
      top: g.top_ft,
      bottom: g.unsampled_from_ft ?? g.bottom_ft,
      label: g.material,
      interval: g,
    });
    if (g.unsampled_from_ft != null)
      out.push({
        top: g.unsampled_from_ft,
        bottom: g.unsampled_to_ft!,
        label: "Unsampled",
        interval: g,
      });
  }
  return out;
}
export function theme(label: string) {
  if (
    label === "Unsampled" ||
    label === "Unknown gap" ||
    label.startsWith("Assumed")
  )
    return "repeating-linear-gradient(135deg,#fff 0 3px,#6a8190 3px 4px)";
  const shade = palette[label] || "#cbd6d7";
  return label === "Gravel" || label === "Sand"
    ? "radial-gradient(#132e4066 " +
        (label === "Gravel"
          ? "1.5px,transparent 1.6px) 0 0 / 7px 7px "
          : "0.7px,transparent 0.9px) 0 0 / 4px 4px ") +
        shade
    : "repeating-linear-gradient(" +
        (label === "Clay" ? 0 : 45) +
        "deg,transparent 0 4px,#19334640 4px 5px) " +
        shade;
}
