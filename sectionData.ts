import { LngLat } from "maplibre-gl";
import type { Screen } from "./Globe";
export type XY = [number, number];
export interface Station extends Screen {
  station: number;
  offset: number;
  land: number;
}
export function projectPoints<
  T extends { longitude: number; latitude: number },
>(path: XY[], screens: T[]) {
  let length = 0;
  const segments = path
    .slice(1)
    .map((b, i) => {
      const a = path[i],
        start = length;
      const span = LngLat.convert(a).distanceTo(LngLat.convert(b));
      length += span;
      const cos = Math.cos(((a[1] + b[1]) * Math.PI) / 360);
      const dx = (b[0] - a[0]) * cos,
        dy = b[1] - a[1];
      return { a, b, dx, dy, cos, start, span };
    })
    .filter((seg) => seg.span > 0);
  const rows: (T & { station: number; offset: number })[] = [];
  if (segments.length)
    for (const s of screens) {
      const location = new LngLat(s.longitude, s.latitude);
      let offset = Infinity,
        station = 0;
      for (const { a, b, dx, dy, cos, start, span } of segments) {
        // Local east/north projection, clamped to the finite segment.
        const t = Math.max(
          0,
          Math.min(
            1,
            ((s.longitude - a[0]) * cos * dx + (s.latitude - a[1]) * dy) /
              (dx * dx + dy * dy),
          ),
        );
        const d = location.distanceTo(
          new LngLat(a[0] + (b[0] - a[0]) * t, a[1] + dy * t),
        );
        if (d < offset) {
          offset = d;
          station = start + t * span;
        }
      }
      rows.push({
        ...s,
        station,
        offset,
      });
    }
  return { length, rows };
}
export function projectSection(path: XY[], screens: Screen[]) {
  const projected = projectPoints(path, screens);
  const length = projected.length;
  const rows = projected.rows.map((s) => ({
    ...s,
    land: s.top_m_ngvd29 + s.top_ft * 0.3048,
  }));
  rows.sort((a, b) => a.station - b.station || b.top_m_ngvd29 - a.top_m_ngvd29);
  return { length, rows };
}
