export type XY = [number, number];
export type Opening = { xy: XY; shape: string; width: number; height: number };
export const initial: Opening = {
  xy: [-70.56, 41.635],
  shape: "Square",
  width: 300,
  height: 150,
};
export const dimensions = (o: Opening): XY => [
  o.width,
  o.shape === "Rectangle" ? o.height : o.width,
];
export function planes(o: Opening) {
  const [w, h] = dimensions(o);
  if (o.shape !== "Circle")
    return [
      [1, 0, w / 2],
      [0, 1, h / 2],
      [-1, 0, w / 2],
      [0, -1, h / 2],
    ];
  return Array.from({ length: 32 }, (_, i) => [
    Math.cos((i * Math.PI) / 16),
    Math.sin((i * Math.PI) / 16),
    (w / 2) * Math.cos(Math.PI / 32),
  ]);
}
export function footprint(o: Opening) {
  const [x, y] = o.xy,
    lat = (y * Math.PI) / 180,
    q = 1 - 0.00669437999014 * Math.sin(lat) ** 2;
  const dx = ((180 / Math.PI) * Math.sqrt(q)) / (6378137 * Math.cos(lat)),
    dy = ((180 / Math.PI) * q ** 1.5) / 6335439.327;
  const sides = planes(o);
  return sides.map(([a, b, d], i): XY => {
    const [u, v, k] = sides[(i + 1) % sides.length],
      det = a * v - b * u;
    return [x + (dx * (d * v - b * k)) / det, y + (dy * (a * k - u * d)) / det];
  });
}
export function inArea([x, y]: number[]) {
  return x >= -70.63 && x < -70.49 && y >= 41.57 && y < 41.7;
}
export function contains(o: Opening, xy: number[]) {
  const corners = footprint(o);
  return corners.every(([x, y], i) => {
    const [a, b] = corners[(i + 1) % corners.length];
    return (a - x) * (xy[1] - y) >= (b - y) * (xy[0] - x) - 1e-14;
  });
}
