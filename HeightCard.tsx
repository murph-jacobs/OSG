import { ft, intervalHeight } from "./vertical";
import { useState } from "react";
import "./height.css";
export function HeightCard({
  value,
  bottom,
}: {
  value: ReturnType<typeof intervalHeight>;
  bottom?: string;
}) {
  const [feet, set] = useState(false);
  if (!value)
    return (
      <p className="heightNote">
        {bottom
          ? bottom +
            " cm below waterbody bottom. A bed elevation is required to derive NAVD88."
          : "No supported elevation reference for this record."}
      </p>
    );
  const { top, land, dem, source, delta, review, flag, estimated, shift } =
    value;
  const unit = feet ? "ft" : "m";
  const fmt = (n: number) =>
    (n / (feet ? ft : 1)).toFixed(feet ? 1 : 2) + " " + unit;
  return (
    <details className="heightCard">
      <summary>
        <span>
          {estimated
            ? "Estimated · "
            : source.endsWith("depth")
              ? "Calculated · "
              : ""}
          NAVD88{review ? " · Review" : ""}
        </span>
        <strong>
          {fmt(top)}
          {value.bottom !== top ? " to " + fmt(value.bottom) : ""}
        </strong>
      </summary>
      <button onClick={() => set(!feet)}>
        Show in {feet ? "metres" : "feet"}
      </button>
      <p>
        {source}
        {source.startsWith("NGVD29") ? " · NOAA VERTCON 3.0 " + fmt(shift) : ""}
      </p>
      {estimated ? (
        <p>
          2021 terrain minus measured depth. No source sample altitude.
          Approximate only.
        </p>
      ) : (
        <p>
          {value.closure === null
            ? "Land inferred from source"
            : "Reported land converted to NAVD88"}{" "}
          · {fmt(land)}
        </p>
      )}
      <p>USGS 3DEP terrain · {dem === null ? "outside coverage" : fmt(dem)}</p>
      {delta !== null && <p>Land − terrain · {fmt(delta)}</p>}
      {source.endsWith("depth") && (
        <p>
          Midpoint datum missing. Position calculated from reported land and
          depth.
        </p>
      )}
      {value.closure !== null && Math.abs(value.closure) > 0.1 && (
        <p>
          Source check · midpoint plus depth differs from land altitude by{" "}
          {Math.abs(value.closure).toFixed(2)} ft.
          {source.endsWith("depth") ? " Midpoint datum unknown." : ""}
        </p>
      )}
      {flag && (
        <p>
          {flag === "water"
            ? "Mapped water overlap. Terrain may represent water level."
            : "Outside the terrain interior."}
        </p>
      )}
      {delta !== null && Math.abs(delta) > 1 && (
        <p>Difference exceeds 1 m. Check survey, date and location.</p>
      )}
      <small>
        Exploratory elevations. Vertical exaggeration does not affect these
        values.
      </small>
    </details>
  );
}
