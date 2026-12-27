import { frame } from "./reportingArea";
import type { XY } from "./plume";
import type { IndexMap } from "./sheetPlan";

function box(extent: XY[], xy: (p: XY) => XY) {
  const [x, y] = xy(extent[0]),
    [r, b] = xy(extent[1]);
  return { x, y, width: r - x, height: b - y };
}
export function SheetIndex({
  index,
  xy,
}: {
  index: IndexMap;
  xy: (p: XY) => XY;
}) {
  const taken: XY[] = [];
  const points = index.points.map(xy);
  return (
    <g className="sheetIndex">
      {index.extents.map((e, i) => {
        const rect = box(e, xy);
        return (
          <g key={i}>
            {" "}
            <rect {...rect} fill="none" stroke="#112c3d" strokeWidth="6" />
            <rect
              {...rect}
              fill="#00bca9"
              fillOpacity=".055"
              stroke="#fff"
              strokeWidth="3"
              strokeDasharray="12 5"
            />
          </g>
        );
      })}{" "}
      {index.extents.map((extent, i) => {
        const rect = box(extent, xy);
        const { x, y, width, height } = rect;
        const options: XY[] = [];
        for (const v of [y, y + height - 38])
          for (const u of [x, x + width - 60, x + width / 2 - 30])
            options.push([u, v]);
        for (const v of [y - 40, y + height + 2])
          for (const u of [x, x + width - 60, x + width / 2 - 30])
            if (v > 28 && v < 864) options.push([u, v]);
        const penalty = ([a, b]: XY) =>
          taken.filter(([c, d]) => Math.abs(a - c) < 65 && Math.abs(b - d) < 44)
            .length *
            100 +
          points.filter(
            ([c, d]) => c > a - 11 && c < a + 71 && d > b - 11 && d < b + 49,
          ).length;
        const [u, v] = options.sort((a, b) => penalty(a) - penalty(b))[0];
        taken.push([u, v]);
        return (
          <g key={i}>
            <rect
              x={u}
              y={v}
              width="60"
              height="38"
              rx="4"
              fill="#0b3944"
              stroke="white"
              strokeWidth="2"
            />
            <text
              x={u + 30}
              y={v + 27}
              textAnchor="middle"
              fontSize="23"
              fontWeight="bold"
              fill="white"
            >
              {String(i + 1).padStart(2, "0")}
            </text>
          </g>
        );
      })}
    </g>
  );
}
export function Locator({ index }: { index: IndexMap }) {
  const { xy } = frame(
    [...index.extents.flat(), ...index.boundary, ...index.points],
    1,
    false,
  );
  const r = box(index.extents[index.detail], xy);
  return (
    <g className="locator">
      <text x="45" y="933" fontWeight="bold">
        Detail {String(index.detail + 1).padStart(2, "0")} of{" "}
        {index.extents.length} · Locator
      </text>
      <g transform="translate(42 940) scale(0.14)">
        <rect
          x="25"
          y="25"
          width="1650"
          height="880"
          fill="#eff5f6"
          stroke="#758e99"
          strokeWidth="8"
        />
        {index.boundary.length > 0 && (
          <polygon
            points={index.boundary.map((p) => xy(p).join(",")).join(" ")}
            fill="#d1e7e7"
            stroke="#52767d"
            strokeWidth="10"
          />
        )}
        {index.extents.map((e, i) => (
          <rect
            key={i}
            {...box(e, xy)}
            fill="none"
            stroke="#92afb2"
            strokeWidth="6"
          />
        ))}
        {index.points.map((p, i) => {
          const [x, y] = xy(p);
          return <circle key={i} cx={x} cy={y} r="9" fill="#173e49" />;
        })}
        <rect
          {...r}
          fill="#00c9a5"
          fillOpacity=".32"
          stroke="#005950"
          strokeWidth="17"
        />
      </g>
    </g>
  );
}
