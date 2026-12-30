export const labelsByShape = {
  circle: "Groundwater",
  triangle: "Surface water",
  diamond: "Direct push",
  cross: "Gas vapor",
  square: "Boring log",
  other: "Other",
};
export type Shape = keyof typeof labelsByShape;
export function sampleShape(code: string): Shape {
  switch (code) {
    case "GW":
    case "W":
    case "C":
    case "M":
      return "circle";
    case "S":
    case "LK":
    case "RV":
      return "triangle";
    case "D":
      return "diamond";
    case "A":
      return "cross";
    default:
      return "other";
  }
}
// Signed distance in sprite pixels, positive inside the symbol.
export function sprite(shape: Shape) {
  const data = new Uint8Array(48 * 48 * 4);
  for (let row = 0; row < 48; row++)
    for (let col = 0; col < 48; col++) {
      const x = Math.abs(col - 23.5),
        y = row - 23.5,
        a = Math.abs(y);
      const d =
        shape === "triangle"
          ? Math.min(15 - y, (y + 19 - 1.8 * x) / Math.hypot(1, 1.8))
          : shape === "diamond"
            ? (21 - x - a) / Math.SQRT2
            : shape === "cross"
              ? Math.min(18 - Math.max(x, a), 7 - Math.min(x, a))
              : shape === "other"
                ? Math.min(16 - Math.max(x, a), (23 - x - a) / Math.SQRT2)
                : 16 - Math.max(x, a);
      data[(row * 48 + col) * 4 + 3] = Math.min(255, Math.max(0, 192 + d * 16));
    }
  return { width: 48, height: 48, data };
}
export function boringIcon() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 48;
  const ctx = canvas.getContext("2d")!;
  ctx.strokeStyle = "#433315";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 38, 38);
  ctx.strokeStyle = "#ffd35b";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 38, 38);
  return canvas;
}
