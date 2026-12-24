import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  ChartNoAxesCombined,
  Table2,
  X,
} from "lucide-react";
import type { Station } from "./sectionData";
import "./section.css";

type Props = {
  rows: Station[];
  length: number;
  nearest: number;
  radius: number;
  setRadius: (r: number) => void;
  results: Map<string, { name: string; color: string; value: number }>;
  water: Map<string, { elevation_ft_ngvd29: number; measured: string }>;
  chemistry: ReactNode;
  analyte: string;
  colors: string[];
  labels: string[];
  selected?: string;
  pick: (s: Station) => void;
  close: () => void;
  edit?: () => void;
};
const fmt = (n: number) => n.toFixed(1);
const value = (n: number) =>
  n === -2 ? "No result" : n === -1 ? "Below limit" : String(n);
function ticks(span: number, target: number) {
  const step = span / target,
    order = 10 ** Math.floor(Math.log10(step));
  return [1, 2, 2.5, 5, 10].find((n) => n * order >= step)! * order;
}
export function Section(p: Props) {
  const { rows, length, results, water } = p;
  const dialog = useRef<HTMLDialogElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const [expanded, expand] = useState(false);
  const [table, setTable] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [height, stretch] = useState(1);
  const [size, resize] = useState([1000, 510]);
  const [hover, preview] = useState<Station>();
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    const observer = new ResizeObserver(([e]) =>
      resize([e.contentRect.width, e.contentRect.height]),
    );
    observer.observe(viewer.current!);
    return () => {
      observer.disconnect();
      d.close();
    };
  }, []);
  const index = rows.findIndex((s) => s.interval_id === p.selected);
  const selected = rows[index];
  const current = hover && rows.includes(hover) ? hover : selected;
  const width = Math.max(720, size[0] - 2) * zoom,
    H = Math.max(390, size[1] - 4) * height;
  const levels = [...new Set(rows.map((s) => s.site_id))].flatMap((id) => {
    const w = water.get(id);
    return w ? [w.elevation_ft_ngvd29 * 0.3048] : [];
  });
  const low = Math.min(0, ...rows.map((s) => s.bottom_m_ngvd29), ...levels);
  const high = Math.max(1, ...rows.map((s) => s.land), ...levels);
  const step = ticks(high - low, (H - 90) / 55);
  const min = Math.floor(low / step) * step,
    max = Math.ceil(high / step) * step;
  const x = (d: number) => 82 + (d / length) * (width - 120);
  const y = (h: number) => 36 + ((max - h) / (max - min)) * (H - 105);
  const dx = ticks(length, (width - 120) / 105);
  const name = (s: Station) => results.get(s.interval_id)!.name;
  const locations = new Set(rows.map((s) => [s.latitude, s.longitude].join()))
    .size;
  const detections = rows.filter(
    (s) => results.get(s.interval_id)!.value >= 0,
  ).length;
  const desc = (s: Station) =>
    name(s) +
    " · " +
    s.top_ft +
    "–" +
    s.bottom_ft +
    " ft below land · " +
    value(results.get(s.interval_id)!.value) +
    (results.get(s.interval_id)!.value >= 0 ? " µmol/L" : "");
  function select(s: Station) {
    preview(undefined);
    p.pick(s);
  }
  function stepTo(i: number) {
    const s = rows[i];
    if (!s) return;
    select(s);
    if (table)
      viewer.current
        ?.querySelectorAll("tbody tr")
        [i]?.scrollIntoView({ block: "nearest" });
    else
      viewer.current?.scrollTo({
        left: x(s.station) - size[0] / 2,
        top: y(s.top_m_ngvd29) - size[1] / 2,
      });
  }
  // Keep the chosen depth on screen when zooming or returning from the table.
  useEffect(() => {
    const target = selected ?? rows[Math.floor(rows.length / 2)];
    if (!target || !viewer.current) return;
    if (table) {
      if (selected)
        viewer.current
          .querySelectorAll("tbody tr")
          [index]?.scrollIntoView({ block: "center" });
      return;
    }
    viewer.current.scrollTo({
      left: x(target.station) - size[0] / 2,
      top: y((target.top_m_ngvd29 + target.bottom_m_ngvd29) / 2) - size[1] / 2,
    });
  }, [zoom, height, table, width, H]);
  const sites = new Map(rows.map((s) => [s.site_id, s]));
  return (
    <dialog
      ref={dialog}
      className={expanded ? "sectionView expandedPlot" : "sectionView"}
      aria-label="Measured cross section"
      onCancel={(e) => {
        e.preventDefault();
        p.close();
      }}
    >
      <div className="sectHead">
        <div>
          <h1>
            Cross section <span>A → B</span>
          </h1>
          <div>
            {Math.round(length).toLocaleString()} m · {locations} locations ·{" "}
            {rows.length.toLocaleString()} intervals ·{" "}
            {detections.toLocaleString()} with detections
          </div>
        </div>
        <div className="sectActions">
          {p.edit && <button onClick={p.edit}>Edit line</button>}
          <button className="sectPrimary" onClick={p.close}>
            Back to map <X />
          </button>
        </div>
      </div>
      <div className="sectTools">
        <div className="sectFilters">{p.chemistry}</div>
        <label>
          Corridor ±{p.radius} m
          <input
            aria-label="Distance each side in meters"
            type="range"
            min="5"
            max={Math.max(500, Math.ceil(p.nearest / 5) * 5)}
            step="5"
            value={p.radius}
            onChange={(e) => p.setRadius(+e.target.value)}
          />
        </label>
        <div className="sectActions">
          <button aria-pressed={expanded} onClick={() => expand(!expanded)}>
            {expanded ? (
              <>
                <Minimize2 />
                Controls
              </>
            ) : (
              <>
                <Maximize2 />
                Expand
              </>
            )}
          </button>
          {!table && (
            <>
              <button
                aria-label="Zoom out horizontally"
                disabled={zoom === 1}
                onClick={() => setZoom(zoom / 2)}
              >
                <Minus />
              </button>
              <button
                onClick={() => {
                  setZoom(1);
                  stretch(1);
                }}
              >
                Fit
              </button>
              <button
                aria-label="Zoom in horizontally"
                disabled={zoom === 16}
                onClick={() => setZoom(zoom * 2)}
              >
                <Plus />
              </button>
              <select
                aria-label="Vertical stretch"
                value={height}
                onChange={(e) => stretch(+e.target.value)}
              >
                {[1, 2, 3, 5].map((n) => (
                  <option key={n} value={n}>
                    Height {n}×
                  </option>
                ))}
              </select>
            </>
          )}
          {expanded && (
            <button onClick={p.close} aria-label="Back to map">
              <X />
            </button>
          )}
          <button
            onClick={() => {
              setTable(!table);
              preview(undefined);
              viewer.current?.scrollTo(0, 0);
            }}
          >
            {table ? (
              <>
                <ChartNoAxesCombined />
                Plot
              </>
            ) : (
              <>
                <Table2 />
                Table
              </>
            )}
          </button>
        </div>
      </div>
      <div className="sectLegend">
        <strong>Peak {p.analyte} · µmol/L</strong>
        {p.labels.map((label, i) => (
          <span key={label}>
            <i style={{ background: p.colors[i] }} />
            {label}
          </span>
        ))}
        <span className="groundKey">━ Land surface</span>
        <span className="waterKey">▼ Latest water level</span>
        {!table && rows.length > 0 && (
          <span title="Vertical scale relative to horizontal scale">
            Vertical scale{" "}
            {Number(
              (
                (length * (H - 105)) /
                ((max - min) * (width - 120))
              ).toPrecision(3),
            )}
            ×
          </span>
        )}
      </div>
      <div
        className="sectPlot"
        ref={viewer}
        onMouseLeave={() => preview(undefined)}
      >
        {!rows.length ? (
          <div className="sectEmpty">
            <h2>No intervals within {p.radius} m</h2>
            <p>
              The nearest sampling location is{" "}
              {Math.ceil(p.nearest).toLocaleString()} m from this line.
            </p>
            <button
              className="sectPrimary"
              onClick={() => p.setRadius(Math.ceil(p.nearest / 5) * 5)}
            >
              Include nearest location
            </button>
          </div>
        ) : table ? (
          <table>
            <thead>
              <tr>
                {[
                  "Distance (m)",
                  "Offset (m)",
                  "Site",
                  "Depth (ft)",
                  "Screen elevation (m)",
                  "Land (m)",
                  "Water (m) · date",
                  "Peak (µmol/L)",
                ].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const w = water.get(s.site_id),
                  r = results.get(s.interval_id)!;
                return (
                  <tr
                    key={s.interval_id}
                    aria-selected={selected === s}
                    onClick={() => select(s)}
                  >
                    <td>{fmt(s.station)}</td>
                    <td>{fmt(s.offset)}</td>
                    <td>
                      <button>{name(s)}</button>
                    </td>
                    <td>
                      {s.top_ft}–{s.bottom_ft}
                    </td>
                    <td>
                      {s.top_m_ngvd29.toFixed(2)} to{" "}
                      {s.bottom_m_ngvd29.toFixed(2)}
                    </td>
                    <td>{s.land.toFixed(2)}</td>
                    <td>
                      {w
                        ? (w.elevation_ft_ngvd29 * 0.3048).toFixed(2) +
                          " · " +
                          w.measured
                        : "—"}
                    </td>
                    <td>
                      <i style={{ background: r.color }} />
                      {value(r.value)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <svg
            width={width}
            height={H}
            aria-label="Measured intervals by distance and elevation"
            onMouseLeave={() => preview(undefined)}
          >
            <rect
              x={62}
              y={24}
              width={width - 81}
              height={H - 80}
              fill="#f2f8f9"
            />
            {Array.from(
              { length: Math.round((max - min) / step) + 1 },
              (_, i) => min + i * step,
            ).map((v) => (
              <g key={v}>
                <line
                  x1={62}
                  x2={width - 19}
                  y1={y(v)}
                  y2={y(v)}
                  stroke={v === 0 ? "#96b4c1" : "#dce8eb"}
                />
              </g>
            ))}
            {Array.from({ length: Math.ceil(length / dx) }, (_, i) => i * dx)
              .filter((v) => x(length) - x(v) > 70)
              .concat(length)
              .map((v) => (
                <g key={v}>
                  <line
                    x1={x(v)}
                    x2={x(v)}
                    y1={24}
                    y2={H - 56}
                    stroke="#dce8eb"
                  />
                  <text textAnchor="middle" x={x(v)} y={H - 34}>
                    {v === 0
                      ? "A · 0"
                      : v === length
                        ? "B · " + Math.round(v)
                        : +v.toFixed(2)}
                  </text>
                </g>
              ))}
            <text x={width / 2} y={H - 9} textAnchor="middle">
              Distance along transect (m)
            </text>
            {[...sites.values()].map((s) => (
              <line
                key={s.site_id}
                x1={x(s.station)}
                x2={x(s.station)}
                y1={y(s.land)}
                y2={y(s.bottom_m_ngvd29)}
                stroke="#809baa"
                opacity=".35"
              />
            ))}
            {rows.map((s) => {
              const r = results.get(s.interval_id)!,
                top = y(s.top_m_ngvd29),
                bottom = y(s.bottom_m_ngvd29);
              return (
                <rect
                  className="sectInterval"
                  key={s.interval_id}
                  x={x(s.station) - 5}
                  width={10}
                  y={(top + bottom) / 2 - Math.max(6, bottom - top) / 2}
                  height={Math.max(6, bottom - top)}
                  rx={2}
                  fill={r.color}
                  stroke="#254655"
                  strokeWidth={0.7}
                  onMouseEnter={() => preview(s)}
                  onClick={() => select(s)}
                >
                  <title>{desc(s)}</title>
                </rect>
              );
            })}
            {[...sites.values()].map((s) => {
              const w = water.get(s.site_id),
                pos = x(s.station);
              return (
                <g key={s.site_id}>
                  <path
                    d={`M${pos - 7},${y(s.land)}h14`}
                    stroke="#916531"
                    strokeWidth="3"
                  >
                    <title>
                      {name(s)} · land {s.land.toFixed(2)} m
                    </title>
                  </path>
                  {w && (
                    <path
                      d={`M${pos},${y(w.elevation_ft_ngvd29 * 0.3048)}l-6,-8h12z`}
                      fill="#087ddd"
                    >
                      <title>
                        {name(s)} · water{" "}
                        {(w.elevation_ft_ngvd29 * 0.3048).toFixed(2)} m ·{" "}
                        {w.measured}
                      </title>
                    </path>
                  )}
                </g>
              );
            })}
            {current && (
              <circle
                cx={x(current.station)}
                cy={y((current.top_m_ngvd29 + current.bottom_m_ngvd29) / 2)}
                r={11}
                fill="none"
                stroke="#005550"
                strokeWidth={3}
                pointerEvents="none"
              />
            )}
          </svg>
        )}
        {rows.length > 0 && !table && (
          <svg className="sectAxis" width={62} height={H}>
            <text
              transform={`translate(15 ${H / 2}) rotate(-90)`}
              textAnchor="middle"
            >
              Elevation (m NGVD29)
            </text>
            {Array.from(
              { length: Math.round((max - min) / step) + 1 },
              (_, i) => min + i * step,
            ).map((v) => (
              <text key={v} x={54} y={y(v) + 4} textAnchor="end">
                {+v.toFixed(2)}
              </text>
            ))}
          </svg>
        )}
      </div>
      <div className="sectRead">
        <div className="sectActions">
          <button
            disabled={index <= 0}
            aria-label="Previous interval"
            onClick={() => stepTo(index - 1)}
          >
            <ArrowLeft />
          </button>
          <button
            aria-label="Next interval"
            disabled={index + 1 >= rows.length}
            onClick={() => stepTo(index + 1)}
          >
            <ArrowRight />
          </button>
        </div>
        <div>
          {current ? (
            <>
              <strong>{desc(current)}</strong>
              <small>
                {fmt(current.station)} m from A · {fmt(current.offset)} m off
                line · elevation {current.top_m_ngvd29.toFixed(2)} to{" "}
                {current.bottom_m_ngvd29.toFixed(2)} m NGVD29
                {water.has(current.site_id) &&
                  " · Water " +
                    (
                      water.get(current.site_id)!.elevation_ft_ngvd29 * 0.3048
                    ).toFixed(2) +
                    " m · " +
                    water.get(current.site_id)!.measured}
              </small>
            </>
          ) : (
            <>
              <strong>Select a sampling interval</strong>
              <small>
                Use the arrows or table to inspect overlapping intervals.
              </small>
            </>
          )}
        </div>
        {selected && (
          <button
            className="sectPrimary"
            onClick={() => {
              p.pick(selected);
              p.close();
            }}
          >
            Show on map
          </button>
        )}
      </div>
      <div className="sectNote">
        Measured locations projected onto the line · Short screens enlarged for
        visibility · Water levels use the latest reading per site in the filter
        period · No interpolation
      </div>
    </dialog>
  );
}
