import { chlorideField } from "./chlorideField";
import type { Trip } from "./FlightStudio";
export function makeField(trip: Trip) {
  const grid = chlorideField(trip.campaign!, trip.at);
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 82;
  const ctx = canvas.getContext("2d")!;
  const ramp = [
    [32, 68, 123],
    [75, 93, 125],
    [129, 129, 124],
    [197, 173, 95],
    [255, 230, 71],
  ];
  grid.forEach((row, j) =>
    row.forEach((cell, i) => {
      if (!cell) return;
      const t = Math.max(0, Math.min(3.999, (cell.value - 100) / 350)),
        k = Math.floor(t);
      ctx.fillStyle =
        "rgb(" +
        ramp[k]
          .map((v, l) => Math.round(v + (ramp[k + 1][l] - v) * (t - k)))
          .join(",") +
        ")";
      ctx.fillRect(i, j, 1, 1);
    }),
  );
  const lines = [500, 1000].map((level) => {
    let path = "";
    const labels: { m: number; z: number }[] = [];
    for (let i = 0; i < 399; i++)
      for (let j = 0; j < 81; j++) {
        const corners = [
          grid[j][i],
          grid[j][i + 1],
          grid[j + 1][i + 1],
          grid[j + 1][i],
        ];
        if (corners.some((v) => !v)) continue;
        const pts = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ];
        const hits: number[][] = [];
        corners.forEach((a, k) => {
          const l = (k + 1) % 4,
            b = corners[l]!;
          if (a!.value < level === b.value < level) return;
          const f = (level - a!.value) / (b.value - a!.value);
          hits.push(pts[k].map((v, n) => v + f * (pts[l][n] - v)));
        });
        // Skip ambiguous saddle cells and never bridge a missing corner.
        if (hits.length !== 2) continue;
        const [[u, v], [w, h]] = hits;
        path +=
          "M" +
          (i + u).toFixed(2) +
          " " +
          (j + v).toFixed(2) +
          "L" +
          (i + w).toFixed(2) +
          " " +
          (j + h).toFixed(2);
        const m = (i + u) * 2,
          z = 14.5 - (j + v) * 0.5;
        if (!labels.length || m - labels[labels.length - 1].m > 105)
          labels.push({ m, z });
      }
    return { level, path, labels };
  });
  return { grid, lines, url: canvas.toDataURL() };
}
export type Field = ReturnType<typeof makeField>;
export function ChlorideLayer({
  field,
  opacity,
  contours,
  left,
  width,
  x,
  y,
}: {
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
  const placed: { cx: number; cy: number }[] = [];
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
          field.lines.map((l) => (
            <path
              key={l.level}
              d={l.path}
              fill="none"
              stroke={l.level === 500 ? "white" : "#112239"}
              strokeWidth="1.4"
              vectorEffect="non-scaling-stroke"
            />
          ))}
      </g>
      {contours &&
        field.lines.map((l) =>
          l.labels.map(({ m, z }) => {
            const cx = x(m) - left,
              cy = y(z);
            if (
              cx < 20 ||
              cx > width - 20 ||
              placed.some(
                (q) => Math.abs(cx - q.cx) < 60 && Math.abs(cy - q.cy) < 18,
              )
            )
              return null;
            placed.push({ cx, cy });
            return (
              <text
                key={m}
                x={cx}
                y={cy + 3}
                textAnchor="middle"
                style={{
                  fontWeight: 700,
                  fill: "white",
                  stroke: "#102838",
                  strokeWidth: 3,
                  paintOrder: "stroke",
                }}
              >
                {l.level}
              </text>
            );
          }),
        )}
    </svg>
  );
}
