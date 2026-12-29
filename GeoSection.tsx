import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { logs, material } from "./geology";
import { elevation, ensureLand, useLand } from "./Land";
import { projectPoints, type XY } from "./sectionData";
import { ft } from "./vertical";
import "./geoSection.css";

type Reading = {
  longitude: number;
  latitude: number;
  name: string;
  top: number;
  bottom: number;
  ref?: { top: number; bottom: number; review: boolean; estimated: boolean };
  color: string;
  keyLabel: string;
  detail: string;
};
type Props = {
  read: () => Reading[];
  caption: string;
  path?: XY[];
  radius?: number;
  custom?: boolean;
};
const [west, east, south] = logs;
const pair: XY[] = [
  [-70.551, 41.6606125],
  west.xy,
  east.xy,
  [-70.5434, 41.65819],
];
const nearby: XY[] = [
  [-70.5472, south.xy[1]],
  [-70.5416, south.xy[1]],
];
export function GeoSection(p: Props) {
  const [open, set] = useState(false);
  return (
    <>
      <button className="gsLaunch" onClick={() => set(true)}>
        Geological cross-section
      </button>
      {open &&
        createPortal(
          <Profile {...p} dismiss={() => set(false)} />,
          document.body,
        )}
    </>
  );
}
function Profile(p: Props & { dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [preset, select] = useState(p.custom ? "custom" : "pair"),
    [radius, width] = useState(p.custom ? (p.radius ?? 100) : 50),
    [navd, align] = useState(false),
    [active, pick] = useState(-1);
  const [data] = useState(p.read);
  const land = useLand();
  useEffect(() => {
    dialog.current!.showModal();
    ensureLand();
  }, []);
  const path =
    preset === "custom" ? p.path! : preset === "pair" ? pair : nearby;
  const { length, rows } = projectPoints(
    path,
    logs.map((log) => ({ longitude: log.xy[0], latitude: log.xy[1], log })),
  );
  const holes = rows
    .filter((r) => r.offset <= radius)
    .map((r) => ({ ...r, h: elevation(...r.log.xy) }))
    .sort((a, b) => a.station - b.station);
  const all = projectPoints(path, data)
    .rows.filter((r) => r.offset <= radius)
    .sort((a, b) => a.station - b.station || a.top - b.top);
  const points = all.filter((r) => !navd || !!r.ref);
  const bands = holes.flatMap(({ log, station, h }) => {
    if (navd && h === undefined) return [];
    const z = (d: number) => (navd ? h! - d * ft : d);
    return log.rows.map(([a, b, m]) => ({
      station,
      top: z(a),
      bottom: z(b),
      m,
      name: log.name,
      a,
      b,
    }));
  });
  const positions = points.map((r) => ({
    top: navd ? r.ref!.top : r.top,
    bottom: navd ? r.ref!.bottom : r.bottom,
  }));
  const values = [
    0,
    ...bands.flatMap((b) => [b.top, b.bottom]),
    ...positions.flatMap((b) => [b.top, b.bottom]),
  ];
  const step = navd ? 10 : 25;
  const max = Math.max(step, Math.ceil(Math.max(...values) / step) * step),
    min = Math.floor(Math.min(...values) / step) * step;
  const x = (s: number) => 75 + (790 * s) / (length || 1),
    y = (v: number) => 62 + (360 * (navd ? max - v : v - min)) / (max - min);
  const [level, move] = useState(212);
  const cursor = Math.min(max, Math.max(min, level));
  const selected = points[active];
  return (
    <dialog
      ref={dialog}
      className="gsView"
      aria-label="Geological cross-section"
      onClose={p.dismiss}
    >
      <div className="gsBar">
        <div>
          <small>SITELENS　 /　 CAPE COD</small>
          <h2>Geological cross-section</h2>
        </div>
        <button onClick={() => dialog.current!.close()}>Close ×</button>
      </div>
      <div className="gsTools">
        <label>
          Section
          <select
            value={preset}
            onChange={(e) => {
              select(e.target.value);
              move(
                e.target.value === "pair" ? (navd ? -40 : 212) : navd ? 10 : 60,
              );
              width(e.target.value === "custom" ? (p.radius ?? 100) : 50);
              pick(-1);
            }}
          >
            <option value="pair">Deep borings · West to east</option>
            <option value="south">Groundwater · WCR 272556</option>
            {!!p.path && p.path.length > 1 && (
              <option value="custom">Current transect</option>
            )}
          </select>
        </label>
        <label>
          Vertical reference
          <select
            value={navd ? "elevation" : "depth"}
            onChange={(e) => {
              align(e.target.value === "elevation");
              move(e.target.value === "elevation" ? -40 : 212);
              pick(-1);
            }}
          >
            <option value="depth">Depth below local land · ft</option>
            <option value="elevation">Elevation · m NAVD88</option>
          </select>
        </label>
        <label>
          Within {radius} m of line
          <input
            aria-label="Section distance"
            type="range"
            min="0"
            max={Math.max(500, p.radius ?? 0)}
            step="1"
            value={radius}
            onChange={(e) => {
              width(+e.target.value);
              pick(-1);
            }}
          />
        </label>
      </div>
      <div className="gsGrid">
        <div>
          <b>
            {holes.length} {holes.length === 1 ? "boring" : "borings"} ·{" "}
            {points.length} groundwater{" "}
            {points.length === 1 ? "observation" : "observations"}
          </b>
          <p>{p.caption} · Current map filters apply to chemistry only.</p>
          <svg
            className="gsChart"
            viewBox="0 0 940 492"
            aria-label="Section profile from A to B"
          >
            <text x="14" y="20">
              {navd ? "Elevation (m NAVD88)" : "Depth (ft)"}
            </text>
            {Array.from(
              { length: Math.min(100, 1 + (max - min) / step) },
              (_, i) => min + i * step,
            ).map((t) => (
              <g key={t}>
                <path d={`M75 ${y(t)}H865`} stroke="#dbe6ea" />
                <text x="62" textAnchor="end" y={y(t) + 5}>
                  {t}
                </text>
              </g>
            ))}
            {Array.from({ length: 6 }, (_, i) => (
              <text key={i} x={x((length * i) / 5)} y="450" textAnchor="middle">
                {Math.round((length * i) / 5)}
              </text>
            ))}
            <text x="75" y="480">
              A
            </text>
            <text x="470" y="480" textAnchor="middle">
              Distance along section (m)
            </text>
            <text x="865" y="480">
              B
            </text>
            {holes.map(({ station, log }, i) => (
              <text
                key={log.id}
                x={x(station)}
                textAnchor="middle"
                y={34 + 18 * i}
                fontWeight="bold"
              >
                {log.name}
              </text>
            ))}
            {bands.map((b) => (
              <rect
                key={b.name + b.a}
                x={x(b.station) - 16}
                y={y(b.top)}
                width="32"
                height={y(b.bottom) - y(b.top)}
                fill={material[b.m]}
                stroke="#153548"
                strokeWidth=".7"
              >
                <title>
                  {b.name} · {b.a}–{b.b} ft · {b.m}
                </title>
              </rect>
            ))}
            {positions.map((v, i) => (
              <g
                key={i}
                onMouseEnter={() => pick(i)}
                onClick={() => pick(i)}
                style={{ cursor: "pointer" }}
              >
                <title>
                  {points[i].name} · {points[i].detail}
                </title>
                <line
                  x1={x(points[i].station)}
                  x2={x(points[i].station)}
                  y1={y(v.top)}
                  y2={y(v.bottom) + 0.1}
                  stroke="white"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <line
                  x1={x(points[i].station)}
                  x2={x(points[i].station)}
                  y1={y(v.top)}
                  y2={y(v.bottom) + 0.1}
                  stroke={points[i].color}
                  strokeWidth="7"
                  strokeLinecap="round"
                />
              </g>
            ))}
            {selected && (
              <circle
                cx={x(selected.station)}
                cy={y(positions[active].top)}
                r="9"
                stroke="#103950"
                fill="none"
                strokeWidth="2"
                pointerEvents="none"
              />
            )}
            {bands.length > 0 && (
              <path
                stroke="#007974"
                strokeDasharray="5 4"
                strokeWidth="1.6"
                pointerEvents="none"
                d={`M75 ${y(cursor)}H865`}
              />
            )}
          </svg>
          {points.length > 0 && (
            <div className="gsKey">
              {[...new Map(points.map((r) => [r.keyLabel, r.color]))].map(
                ([name, color]) => (
                  <span key={name}>
                    <i style={{ background: color }} />
                    {name}
                  </span>
                ),
              )}
            </div>
          )}
          <p>
            {!holes.length ? "No reviewed borings within range. " : ""}
            {!points.length ? "No eligible chemistry in this corridor. " : ""}
            {navd
              ? "Ground at borings estimated from USGS 3DEP. " +
                (all.length - points.length) +
                " observations without supported elevations omitted."
              : "Each location starts at its own land surface. Equal depths can have different elevations."}
          </p>
          {navd &&
            !land.ready &&
            (land.error ? (
              <button onClick={ensureLand}>Retry terrain</button>
            ) : (
              <p>Loading ground elevations…</p>
            ))}
          <p>
            Columns show reported intervals only. Widths and vertical scale are
            exaggerated. No layers inferred between borings.
          </p>
        </div>
        <div className="gsRail">
          {bands.length > 0 && (
            <div className="gsCompare">
              <label>
                Compare at {cursor} {navd ? "m NAVD88" : "ft below land"}
                <input
                  type="range"
                  aria-label="Compare materials"
                  min={min}
                  max={max}
                  value={cursor}
                  onChange={(e) => move(+e.target.value)}
                />
              </label>
              {holes.map(({ log, h }) => {
                const depth = navd ? ((h ?? NaN) - cursor) / ft : cursor;
                const row = log.rows.find(
                  ([a, b], i) =>
                    depth >= a &&
                    (depth < b || (depth === b && i === log.rows.length - 1)),
                );
                return (
                  <span key={log.id}>
                    {log.name} ·{" "}
                    <strong>
                      {row ? row[2] : depth < 0 ? "Above land" : "No log"}
                    </strong>
                  </span>
                );
              })}
            </div>
          )}
          <b>MassDEP boring logs</b>
          {holes.map(({ log, station, offset, h }) => (
            <div className="gsLog" key={log.id}>
              <strong>{log.name}</strong>
              <small>
                {station.toFixed(1)} m along · {offset.toFixed(1)} m off line
              </small>
              {navd && (
                <small>
                  {h === undefined
                    ? "Ground unavailable"
                    : "Estimated ground " + h.toFixed(1) + " m NAVD88"}
                </small>
              )}
              {log.rows.map(([a, b, m]) => (
                <div key={a}>
                  <i style={{ background: material[m] }} />
                  {a}–{b} ft · {m}
                </div>
              ))}
              {log.id === "644306" && <div>278–284 ft · Unlogged</div>}
              {log.id === "272556" && (
                <div>Well depth 157 ft · Log to 158 ft</div>
              )}
            </div>
          ))}
          {!holes.length && (
            <p>
              Nearest boring is{" "}
              {Math.round(Math.min(...rows.map((r) => r.offset)))} m off line.
            </p>
          )}
          {points.length > 0 && (
            <>
              <b>Groundwater observations</b>
              <p>
                Separate locations can overlap. Select a reading to highlight
                it.
              </p>
              <select
                aria-label="Groundwater observation"
                value={active}
                onChange={(e) => pick(+e.target.value)}
              >
                <option value="-1">Inspect a reading</option>
                {points.map((r, i) => (
                  <option key={i} value={i}>
                    {r.name} · {r.top} ft
                  </option>
                ))}
              </select>
              {selected && (
                <div className="gsLog">
                  <strong>{selected.name}</strong>
                  <small>
                    {selected.station.toFixed(1)} m along ·{" "}
                    {selected.offset.toFixed(1)} m off line
                  </small>
                  <div>
                    {selected.top}
                    {selected.bottom !== selected.top
                      ? "–" + selected.bottom
                      : ""}{" "}
                    ft below land
                  </div>
                  {navd && (
                    <div>
                      {selected.ref!.top.toFixed(2)} to{" "}
                      {selected.ref!.bottom.toFixed(2)} m{" "}
                      {selected.ref!.estimated ? "· Estimated" : ""}
                      {selected.ref!.review
                        ? " · Check vertical reference"
                        : ""}
                    </div>
                  )}
                  <i style={{ background: selected.color }} />
                  {selected.detail}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
