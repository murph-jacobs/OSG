import landRefs from "./vertical-closure.json" with { type: "json" };
import cache from "./vertical-grid.json" with { type: "json" };
const grid: Record<string, (string | number | null)[]> = cache;
export const ft = 0.3048;
export const pivot = -28.4;
export function displayHeight(ellipsoid: number, scale: number) {
  return pivot + (ellipsoid - pivot) * scale;
}
export function calibration(x: number, y: number) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  const row = grid[x.toFixed(9) + "," + y.toFixed(9)];
  if (!row) return;
  const [shift, geoid, dem, flag] = row;
  if (typeof shift !== "number" || typeof geoid !== "number") return;
  return {
    shift,
    geoid,
    dem: typeof dem === "number" ? dem : null,
    flag: String(flag),
  };
}
function resolve(
  c: NonNullable<ReturnType<typeof calibration>>,
  top: number,
  bottom: number,
  land: number,
  source: string,
  closure: number | null = null,
) {
  const estimated = source === "DEM estimate";
  const delta = estimated || c.dem === null ? null : land - c.dem;
  return {
    ...c,
    source,
    estimated,
    delta,
    closure,
    review:
      (closure !== null && Math.abs(closure) > 0.1) ||
      !!c.flag ||
      (delta !== null && Math.abs(delta) > 1),
    top,
    bottom,
    land,
    ellipsoid: top + c.geoid,
    ground: land + c.geoid,
  };
}
export function intervalHeight(s: {
  longitude: number;
  latitude: number;
  top_m_ngvd29: number;
  bottom_m_ngvd29: number;
  top_ft: number;
  bottom_ft: number;
}) {
  const c = calibration(s.longitude, s.latitude);
  if (
    !c ||
    ![s.top_m_ngvd29, s.bottom_m_ngvd29, s.top_ft, s.bottom_ft].every(
      Number.isFinite,
    ) ||
    s.top_ft < 0 ||
    s.bottom_ft < s.top_ft ||
    Math.abs(
      s.top_m_ngvd29 - s.bottom_m_ngvd29 - (s.bottom_ft - s.top_ft) * ft,
    ) > 0.001
  )
    return;
  return resolve(
    c,
    s.top_m_ngvd29 + c.shift,
    s.bottom_m_ngvd29 + c.shift,
    s.top_m_ngvd29 + s.top_ft * ft + c.shift,
    "NGVD29 interval",
  );
}
export function sampleHeight(
  s: {
    type: string;
    id?: string;
    date?: string;
    time?: string;
    lon?: string;
    lat?: string;
    depth: string;
    altitude: string;
    vertical: string;
    bottomCm: string;
  },
  xy: number[],
) {
  if (
    s.type !== "GW" ||
    s.bottomCm?.trim() ||
    !s.depth?.trim() ||
    !Number.isFinite(+s.depth) ||
    +s.depth < 0
  )
    return;
  const c = calibration(xy[0], xy[1]);
  if (!c) return;
  const depth = +s.depth * ft;
  if (s.altitude?.trim()) {
    if (!Number.isFinite(+s.altitude)) return;
    const key = [
      s.id,
      s.date,
      s.time,
      s.altitude,
      s.depth,
      s.lon,
      s.lat,
      s.vertical,
    ].join("/");
    const raw = (landRefs as Record<string, number>)[key];
    const ground = Number.isFinite(raw) ? raw * ft + c.shift : null;
    const closure =
      ground === null
        ? null
        : Number((+s.altitude + +s.depth - raw).toFixed(3));
    if (!s.vertical && ground !== null) {
      const h = ground - depth;
      return resolve(c, h, h, ground, "NGVD29 land minus depth", closure);
    }
    if (!["NGVD29", "NAVD88"].includes(s.vertical)) return;
    const h = +s.altitude * ft + (s.vertical === "NGVD29" ? c.shift : 0);
    return resolve(
      c,
      h,
      h,
      ground ?? h + depth,
      s.vertical + " midpoint",
      closure,
    );
  }
  if (s.vertical?.trim() || c.flag || c.dem === null) return;
  const h = c.dem - depth;
  return resolve(c, h, h, c.dem, "DEM estimate");
}
