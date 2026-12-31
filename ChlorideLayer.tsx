import { shade, contour, resolution } from "./chloridePresentation";
import { chlorideField } from "./chlorideField";
import type { Trip } from "./FlightStudio";
export function makeField(trip: Trip) {
  const grid = chlorideField(trip.campaign!, trip.at);
  const canvas = document.createElement("canvas");
  canvas.width = 400 * resolution;
  canvas.height = 82 * resolution;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(canvas.width, canvas.height);
  img.data.set(shade(grid));
  ctx.putImageData(img, 0, 0);
  const lines = [500, 1000].map((level) => contour(grid, level));
  const wells = [
    ...new Set(trip.near.filter((p) => p.offset <= 25).map((p) => p.station)),
  ];
  return { canvas, grid, lines, wells, elevation: trip.z, url: canvas.toDataURL() };
}
export type Field = ReturnType<typeof makeField>;
export function ChlorideLayer({
  cursor,
  field,
  opacity,
  contours,
  left,
  width,
  x,
  y,
}: {
  cursor: number;
  field: Field;
  opacity: number;
  contours: boolean;
  left: number;
  width: number;
  x: (m: number) => number;
  y: (z: number) => number;
}) {
  const dx = x(2) - x(0),
    dy = y(14) - y(14.5);
  const placed: { cx: number; cy: number; level: number }[] = [];
  if (contours)
    for (const line of field.lines) {
      for (const { m, z } of line.labels) {
        const cx = x(m) - left,
          cy = y(z);
        if (
          Math.abs(cy - y(field.elevation)) < 11 ||
          cx < 24 ||
          cx > width - 24 ||
          field.wells.some((w) => Math.abs(x(m) - x(w)) < 27)
        )
          continue;
        if (
          placed.some(
            (q) =>
              Math.abs(q.cx - cx) < (line.level === q.level ? 245 : 68) &&
              Math.abs(q.cy - cy) < (line.level === q.level ? 105 : 24),
          )
        )
          continue;
        placed.push({ cx, cy, level: line.level });
      }
    }
  return (
    <svg
      x={left}
      width={width}
      height="100%"
      overflow="hidden"
      pointerEvents="none"
      className="clLayer"
    >
      <g transform={`translate(${x(0) - left},${y(14.5)}) scale(${dx},${dy})`}>
        <image
          x={-0.5}
          y={-0.5}
          width={400}
          height={82}
          href={field.url}
          preserveAspectRatio="none"
          opacity={opacity / 100}
          style={{ imageRendering: "pixelated" }}
        />
        {contours &&
          field.lines.flatMap((l) =>
            [true, false].map((casing) => (
              <path
                key={l.level + String(casing)}
                d={l.path}
                fill="none"
                stroke={(l.level === 500) !== casing ? "#fff" : "#071f32"}
                strokeOpacity={casing ? 0.62 : 1}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={casing ? 2.8 : 1.35}
                vectorEffect="non-scaling-stroke"
              />
            )),
          )}
      </g>
      {placed.map(
        ({ cx, cy, level }) =>
          Math.abs(cx + left - x(cursor)) > 23 && (
            <g
              key={level + "-" + cx + "-" + cy}
              transform={`translate(${cx},${cy})`}
            >
              <rect
                x={-18}
                y={-8}
                width={36}
                height={16}
                rx={5}
                fill={level === 500 ? "#f4fafb" : "#092233"}
                stroke={level === 500 ? "#163949" : "#d8edef"}
              />
              <text
                y={3.6}
                textAnchor="middle"
                style={{
                  fontWeight: 700,
                  fontSize: 10.5,
                  fill: level === 500 ? "#092233" : "white",
                }}
              >
                {level === 500 ? "500" : "1,000"}
              </text>
            </g>
          ),
      )}
    </svg>
  );
}
