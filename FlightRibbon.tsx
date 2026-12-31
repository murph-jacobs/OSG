import { useEffect, useMemo, useRef, useState } from "react";
import type { Trip } from "./FlightStudio";
import { ChevronDown, ChevronUp } from "lucide-react";
import "./flightRibbon.css";

type Point = Trip["near"][number];
type Props = {
  trip: Trip;
  distance: number;
  title: string;
  card?: Point;
  inspect: (p: Point) => void;
  scrub: (d: number) => void;
};

function shortName(p: Point) {
  return (
    p.name.replace(/^MA-/, "").match(/^[A-Z]+ \d+/)?.[0] ?? p.name.slice(0, 10)
  );
}

function describe(p: Point) {
  return (
    p.name +
    " · " +
    p.sample.reported +
    " µmol/L · " +
    p.sample.sampled +
    " · " +
    p.top_ft +
    "–" +
    p.bottom_ft +
    " ft below land · " +
    Math.round(p.offset) +
    " m off route"
  );
}

// Keep a stable elevation scale throughout the trip, including gaps in sampling.
function section(trip: Trip) {
  const marks = new Set(trip.nodes.map((n) => n.at));
  if (trip.depth) for (let m = 0; m < trip.length; m += 3) marks.add(m);
  const path = [...marks]
    .sort((a, b) => a - b)
    .map((station) => ({ station, h: trip.altitude(station) }));
  const samples = trip.near
    .filter((p) => p.offset <= 25)
    .map((p) => ({ p, h: trip.center(p) }));
  const heights = [...path, ...samples].map((q) => q.h);
  const low = heights.reduce((a, b) => Math.min(a, b), Infinity);
  const high = heights.reduce((a, b) => Math.max(a, b), -Infinity);
  const step = Math.max(5, Math.ceil((high - low) / 20) * 5);
  const bottom = Math.floor((low - 0.2) / step) * step,
    top = Math.ceil((high + 0.2) / step) * step;
  return { path, samples, step, bottom, top };
}

export function FlightRibbon({
  trip,
  distance: d,
  title,
  card,
  inspect,
  scrub,
}: Props) {
  const [open, expand] = useState(
    () => window.innerHeight >= 650 && window.innerWidth > 720,
  );
  const [mode, setMode] = useState("Analytical");
  const labeled = mode !== "Compact";
  const extra = mode === "Expanded" ? 88 : 0;
  const band = labeled ? 48 : 0;
  const height = 124 + extra + band;
  const [full, overview] = useState(false);
  const chart = useRef<SVGSVGElement>(null);
  const [width, resize] = useState(800);
  useEffect(() => {
    const el = chart.current;
    if (!el) return;
    const ro = new ResizeObserver(() => resize(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);
  const { path, samples, step, bottom, top } = useMemo(
    () => section(trip),
    [trip],
  );
  const span = Math.min(trip.length, full ? Infinity : 300);
  const start = Math.min(Math.max(0, d - span / 2), trip.length - span);
  const left = 42,
    right = Math.max(left + 1, width - 15);
  const x = (m: number) => left + ((m - start) * (right - left)) / span;
  const y = (z: number) => 10 + ((top - z) * (90 + extra)) / (top - bottom);
  const ahead = trip.stops.find((p) => p.station > d);
  const behind = trip.stops.filter((p) => p.station < d).at(-1);
  const view = samples.filter(
    ({ p }) => p.station >= start && p.station <= start + span,
  );
  // One label per physical location. Only eligible stops get a reading.
  const labels: { p: Point; active: boolean; cx: number; reading: boolean }[] =
    [];
  if (labeled) {
    const seen = new Set<string>();
    for (const p of [
      card,
      ahead,
      behind,
      ...trip.stops,
      ...view.map((v) => v.p),
    ]) {
      if (!p || p.offset > 25 || p.station < start || p.station > start + span)
        continue;
      const key = p.longitude + "," + p.latitude;
      if (seen.has(key)) continue;
      seen.add(key);
      const cx = Math.max(left + 30, Math.min(width - 46, x(p.station)));
      if (labels.some((l) => Math.abs(l.cx - cx) < 94)) continue;
      labels.push({
        p,
        active: p === card,
        cx,
        reading: p === card || trip.stops.includes(p),
      });
    }
  }
  const pathPoints = useMemo(
    () => path.map((p) => p.station + "," + p.h).join(" "),
    [path],
  );
  const [hover, show] = useState<Point>();
  const label = (p: Point | undefined, side: string) => (
    <button
      className="frValue"
      data-side={side}
      disabled={!p}
      title={p ? describe(p) : "No qualifying stop"}
      onClick={() => p && inspect(p)}
    >
      <span>
        {side === "Ahead" ? "Next stop" : side === "Behind" ? "Previous" : side}
      </span>
      {p ? (
        <>
          <strong>{shortName(p)}</strong>
          <i style={{ background: p.color }} />
          <b>{p.sample.reported}</b>
          <span>
            {Math.round(Math.abs(p.station - d))} m
            {side === "Featured" ? (p.station < d ? " behind" : " ahead") : ""}
          </span>
        </>
      ) : (
        "—"
      )}
    </button>
  );
  const ticks = width < 600 ? 2 : 4;
  return (
    <div
      className="fr"
      role="region"
      aria-label="Analytical flight ribbon"
      data-open={open}
      data-distance={d}
    >
      <div className="frHead">
        <button
          aria-expanded={open}
          onClick={() => {
            expand(!open);
            show(undefined);
          }}
        >
          {open ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          <b>{title} · µmol/L</b>
        </button>
        {label(behind, "Behind")}
        {open && labeled && label(card, "Featured")}
        {label(ahead, "Ahead")}
        {open && (
          <select
            aria-label="Transect height"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            {["Compact", "Analytical", "Expanded"].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        )}
        {open && trip.length > 300 && (
          <button className="frZoom" onClick={() => overview(!full)}>
            {full ? "Follow" : "Full route"}
          </button>
        )}
      </div>
      {open && (
        <>
          <svg
            ref={chart}
            className="frPlot"
            style={{ width: "100%", height }}
            height={height}
            width="100%"
            aria-label="Elevation by route distance"
            onMouseLeave={() => show(undefined)}
            onClick={(e) => {
              const px =
                e.clientX - e.currentTarget.getBoundingClientRect().left;
              if (px >= left && px <= right)
                scrub(
                  Math.min(
                    trip.length,
                    start + ((px - left) * span) / (right - left),
                  ),
                );
            }}
          >
            {labels.map(({ p, cx, active, reading }) => (
              <g
                key={p.interval_id}
                className="frWell"
                data-active={active}
                transform={`translate(${cx} 0)`}
                onMouseEnter={() => show(p)}
                onMouseLeave={() => show(undefined)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (reading) inspect(p);
                }}
                style={{ cursor: reading ? "pointer" : "help" }}
              >
                <title>
                  {reading
                    ? describe(p)
                    : p.name + " · No stop at flight elevation"}
                </title>
                <path
                  d={`M0 39 L${x(p.station) - cx} 52`}
                  stroke={active ? "#ffda76" : "#719ba8"}
                />
                <rect x={-44} y={3} width={88} height={36} rx={6} />
                <text textAnchor="middle" y={17}>
                  {shortName(p)}
                </text>
                <text textAnchor="middle" y={32}>
                  {reading ? p.sample.reported : "—"}
                </text>
              </g>
            ))}
            <g transform={`translate(0 ${band})`}>
              <rect
                x={left}
                y="4"
                width={x(d) - left}
                height={102 + extra}
                fill="#132e40"
              />
              <rect
                x={x(d)}
                y="4"
                width={right - x(d)}
                height={102 + extra}
                fill="#123d4b"
              />
              {Array.from(
                { length: Math.round((top - bottom) / step) + 1 },
                (_, i) => bottom + step * i,
              ).map((h) => (
                <g key={h}>
                  <line
                    x1={left}
                    x2={right}
                    y1={y(h)}
                    y2={y(h)}
                    stroke="#7aa5b035"
                  />
                  <text x={left - 7} y={y(h) + 3} textAnchor="end">
                    {h}
                  </text>
                </g>
              ))}
              {Array.from(
                { length: ticks + 1 },
                (_, i) => start + (i * span) / ticks,
              ).map((m, i) => (
                <g key={i}>
                  <line
                    x1={x(m)}
                    x2={x(m)}
                    y1={4}
                    y2={106 + extra}
                    stroke="#7aa5b035"
                  />
                  <text
                    x={x(m)}
                    y={119 + extra}
                    textAnchor={
                      i === 0 ? "start" : i === ticks ? "end" : "middle"
                    }
                  >
                    {Math.round(m)} m
                  </text>
                </g>
              ))}
              <svg
                x={left}
                style={{ width: right - left, height: 108 + extra }}
                overflow="hidden"
              >
                <polyline
                  points={pathPoints}
                  transform={`matrix(${(right - left) / span} 0 0 ${-(90 + extra) / (top - bottom)} ${x(0) - left} ${y(0)})`}
                  stroke="#63e4da"
                  strokeWidth="1.7"
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray="5 3"
                  fill="none"
                />
              </svg>
              {labels
                .filter((l) => l.active)
                .map(({ p }) => (
                  <g key={p.interval_id} pointerEvents="none">
                    <rect
                      x={x(p.station) - 13}
                      width={26}
                      y={4}
                      height={102 + extra}
                      fill="#ffd87a22"
                    />
                    <line
                      x1={x(p.station)}
                      x2={x(p.station)}
                      y1={4}
                      y2={106 + extra}
                      stroke="#ffd87aaa"
                    />
                  </g>
                ))}
              {view.map(({ p, h }) => (
                <circle
                  key={p.interval_id}
                  cx={x(p.station)}
                  cy={y(h)}
                  r={p === card ? 5 : 3.7}
                  fill={p.sample.concentration === null ? "#102c3b" : p.color}
                  stroke={p.sample.concentration === null ? p.color : "#0d2737"}
                  strokeWidth={p.sample.concentration === null ? 1.8 : 1}
                  data-station={p.station}
                  data-reading={p.sample.reported}
                  onMouseEnter={() => show(p)}
                  onMouseLeave={() => show(undefined)}
                  onClick={(e) => {
                    e.stopPropagation();
                    inspect(p);
                  }}
                />
              ))}
              {card &&
                card.offset <= 25 &&
                card.station >= start &&
                card.station <= start + span && (
                  <circle
                    cx={x(card.station)}
                    cy={y(trip.center(card))}
                    r={7}
                    stroke="#ffd87a"
                    strokeWidth={2}
                    fill="none"
                    pointerEvents="none"
                  />
                )}
              <g
                pointerEvents="none"
                className="frCursor"
                transform={`translate(${x(d)} 0)`}
              >
                <line y1="4" y2={106 + extra} stroke="#fff" strokeWidth={1.5} />
                <path d="M-5 3h10L0 10Z" fill="white" />
                <circle
                  cy={y(trip.altitude(d))}
                  r="4"
                  fill="#002c36"
                  stroke="white"
                  strokeWidth={2}
                />
              </g>
              {!view.length && (
                <text x={(left + right) / 2} y="37" textAnchor="middle">
                  No samples in this window
                </text>
              )}
            </g>
          </svg>
          <div className="frFoot">
            {hover ? (
              describe(hover)
            ) : (
              <>
                Elevation · m {trip.depth ? "NAVD88" : "NGVD29"}　|　±25 m
                corridor　·　● Peak　○ Nondetect　<span>┄ Flight path</span>
                　|　
                {labeled
                  ? " Stops ±2 m · — no stop · Gold = inspected interval"
                  : "Click a point to inspect"}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
