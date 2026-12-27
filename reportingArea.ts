import { inside, type XY } from "./plume";
export const central: XY[] = [
  [-70.54175, 41.63522],
  [-70.54045, 41.63497],
  [-70.53874, 41.63497],
  [-70.5386, 41.63599],
  [-70.54022, 41.63662],
  [-70.54175, 41.63638],
];
export function rectangle([x, y]: XY, [a, b]: XY): XY[] {
  return [
    [x, y],
    [a, y],
    [a, b],
    [x, b],
  ];
}
function side([x, y]: XY, [a, b]: XY, [c, d]: XY) {
  return (a - x) * (d - y) - (b - y) * (c - x);
}
function touches(a: XY, b: XY, p: XY) {
  return (
    Math.abs(side(a, b, p)) < 1e-15 &&
    p.every((n, i) => n >= Math.min(a[i], b[i]) && n <= Math.max(a[i], b[i]))
  );
}
export function contains(r: XY[], p: XY) {
  return inside(p, r) || r.some((a, i) => touches(a, r[(i + 1) % r.length], p));
}
export function valid(r: XY[]) {
  if (r.length < 3 || !r.some((p) => Math.abs(side(r[0], r[1], p)) > 1e-14))
    return false;
  return r.every((a, i) => {
    const b = r[(i + 1) % r.length];
    return (
      String(a) !== String(b) &&
      r.every((c, j) => {
        if (i === j || j === (i + 1) % r.length) return true;
        if (touches(a, b, c)) return false;
        const d = r[(j + 1) % r.length];
        return !(
          side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
        );
      })
    );
  });
}
const rad = Math.PI / 180,
  R = 6378137;
const north = (lat: number) =>
  R * Math.log(Math.tan(Math.PI / 4 + (lat * rad) / 2));
export function frame(points: XY[], padding: number, preset: boolean) {
  const xs = points.map((p) => p[0] * R * rad),
    ys = points.map((p) => north(p[1]));
  const mid = (n: number[]) => (Math.min(...n) + Math.max(...n)) / 2;
  const cx = preset || !points.length ? -70.54015 * R * rad : mid(xs),
    cy = preset || !points.length ? north(41.63579) : mid(ys);
  const k = 1 / Math.cosh(cy / R);
  const span = (n: number[]) => Math.max(...n) - Math.min(...n);
  const width =
    (preset
      ? 440
      : Math.max(
          140,
          span(xs) * k * 1.22,
          ((span(ys) * k * 1650) / 880) * 1.25,
        )) * padding;
  const scale = (1650 * k) / width;
  const xy = ([x, y]: XY): XY => [
    850 + (x * R * rad - cx) * scale,
    465 - (north(y) - cy) * scale,
  ];
  const bbox = [
    cx - 825 / scale,
    cy - 440 / scale,
    cx + 825 / scale,
    cy + 440 / scale,
  ].join(",");
  const url =
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=" +
    bbox +
    "&bboxSR=3857&imageSR=3857&size=2475,1320&format=jpg&f=image";
  const target = (width / 0.3048) * 0.18,
    unit = 10 ** Math.floor(Math.log10(target));
  const feet =
    [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
      .filter((n) => n * unit <= target)
      .at(-1)! * unit;
  const corner = (i: number, j: number): XY => [
    (cx + (i * 825) / scale) / R / rad,
    Math.atan(Math.sinh((cy + (j * 440) / scale) / R)) / rad,
  ];
  const extent = [corner(-1, 1), corner(1, -1)];
  return { xy, url, extent, feet, bar: (feet * 0.3048 * 1650) / width };
}
