import type {Preset} from "./FlightPresets";
import { makeField, ChlorideLayer } from "./ChlorideLayer";
import { createPortal } from "react-dom";
import { FlaskConical } from "lucide-react";
import { useLayoutEffect, useEffect, useMemo, useRef, useState } from "react";
import type { Trip } from "./FlightStudio";
import { ChevronDown, ChevronUp } from "lucide-react";
import "./flightRibbon.css";

type Point = Trip["near"][number];
type Props = {
  preset?:Preset;
  scale: { label: string; color: string }[];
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
    (p.navd != null ? " ng/L · " : " µmol/L · ") +
    p.sample.sampled +
    " · " +
    (p.navd != null ? "" : p.top_ft + "–") +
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

function FlightScale({
  scale,
  narrow,
}: {
  scale: Props["scale"];
  narrow: boolean;
}) {
  const key = "sitelens.flight.legend";
  const [choice, setChoice] = useState(() => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  });
  const visible = choice === null ? !narrow : choice === "open";
  const action = visible
    ? "Hide concentration legend"
    : "Show concentration legend";
  return (
    <button
      className="frScale"
      data-narrow={narrow}
      aria-expanded={visible}
      aria-label={action}
      title={action + " · ND means nondetect"}
      onClick={() => {
        const next = visible ? "closed" : "open";
        setChoice(next);
        try {
          localStorage.setItem(key, next);
        } catch {
          /* Session only */
        }
      }}
    >
      {!visible && "Legend"}
      <span className="frBands">
        {scale.map(({ label, color }, i) => (
          <span key={i} style={{ borderColor: color }} aria-label={label}>
            {visible && (label === "Nondetect" ? "ND" : label)}
          </span>
        ))}
      </span>
      {visible ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
    </button>
  );
}

export function FlightRibbon({
  preset,
  scale,
  trip,
  distance: d,
  title,
  card,
  inspect,
  scrub,
}: Props) {
  const interpolated = preset==="section" || preset==="curtain";
  const expanded = interpolated || preset==="inspect";
  const [open, expand] = useState(
    () => expanded || (window.innerHeight >= 650 && window.innerWidth > 720),
  );
  const [mode, setMode] = useState(expanded && window.innerHeight>=800 && window.innerWidth>1040 ? "Expanded":"Analytical");
  const available = !!trip.campaign && title === "Chloride";
  const [enabled, enable] = useState(interpolated);
  const [opacity, fade] = useState(78);
  const [contours, outline] = useState(true);
  const [probe, probeAt] = useState<{
    u: number;
    z: number;
    cx: number;
    cy: number;
  }>();
  const field = useMemo(
    () => (available && enabled ? makeField(trip) : null),
    [available, enabled, trip],
  );
  const labeled = mode !== "Compact";
  const extra = mode === "Expanded" ? 88 : 0;
  const band = labeled ? 48 : 0;
  const height = 124 + extra + band;
  const [full, overview] = useState(preset==="section");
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
  // Keep the cursor and forward target in the same window, even across long gaps.
  const span = Math.min(
    trip.length,
    full
      ? Infinity
      : trip.pfas && card
        ? Math.max(300, 2 * Math.abs(card.station - d) + 24)
        : 300,
  );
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
  const [hover, show] = useState<{
    anchor: Element;
    p: Point;
    reading: boolean;
  }>();
  const preview = (p: Point, reading = true) => ({
    "data-preview": p.interval_id,
    "aria-label": reading
      ? describe(p)
      : p.name + " · No stop at flight elevation",
    onMouseEnter: (e: React.MouseEvent) =>
      show({ anchor: e.currentTarget, p, reading }),
    onMouseLeave: () => show(undefined),
    onFocus: (e: React.FocusEvent) =>
      show({ anchor: e.currentTarget, p, reading }),
    onBlur: () => show(undefined),
  });
  function pin(p: Point) {
    show(undefined);
    inspect(p);
  }
  useEffect(() => {
    if (!hover) return;
    const dismiss = () => show(undefined);
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        dismiss();
      }
    };
    window.addEventListener("keydown", escape, true);
    window.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", dismiss);
    return () => {
      window.removeEventListener("keydown", escape, true);
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
    };
  }, [hover]);
  const label = (p: Point | undefined, side: string) => (
    <button
      className="frValue"
      data-side={side}
      disabled={!p}
      {...(p ? preview(p) : { title: "No qualifying stop" })}
      onClick={() => p && pin(p)}
    >
      <span>
        {side === "Ahead" ? "Next stop" : side === "Behind" ? "Previous" : side}
      </span>
      {p ? (
        <>
          <strong>
            {shortName(p)}
            {trip.pfas ? " · " + Math.round(p.station) + " m" : ""}
          </strong>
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
  const pointer = field && open && probe && !hover ? probe : null;
  const col = pointer ? Math.round((start + pointer.u * span) / 2) : 0;
  const row = pointer ? Math.round((14.5 - pointer.z) * 2) : 0;
  const cell = pointer ? field?.grid[row]?.[col] : null;
  const ticks = width < 600 ? 2 : 4;
  return (
    <div
      className="fr"
      role="region"
      aria-label="Analytical flight ribbon"
      data-open={open}
      data-distance={d}
    >
      {hover && (
        <TransectPreview
          {...hover}
          trip={trip}
          title={title}
          d={d}
          clear={show}
        />
      )}
      <div className="frHead">
        <button
          aria-expanded={open}
          onClick={() => {
            probeAt(undefined);
            expand(!open);
            show(undefined);
          }}
        >
          {open ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          <b>
            {title} · {trip.units}
          </b>
        </button>
        <FlightScale scale={scale} narrow={width < (trip.pfas ? 1010 : 1360)} />
        {!trip.pfas && label(behind, "Behind")}
        {trip.pfas && <span>Camera {Math.round(d)} m</span>}
        {((open && labeled) || trip.pfas) && label(card, "Featured")}
        {!trip.pfas && label(ahead, "Ahead")}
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
        {available && open && (
          <button
            className="frZoom"
            aria-pressed={enabled}
            onClick={() => {
              probeAt(undefined);
              enable(!enabled);
            }}
          >
            Interpolation {enabled ? "✓" : "+"}
          </button>
        )}
      </div>
      {open && field && (
        <div className="clBar">
          <b>Estimated chloride</b>
          <span>
            ≤100 <i /> ≥1,500 µmol/L
          </span>
          <label>
            Opacity{" "}
            <input
              type="range"
              min={10}
              max={100}
              value={opacity}
              onChange={(e) => fade(e.target.valueAsNumber)}
            />
            {opacity}%
          </label>
          <label>
            <input
              type="checkbox"
              checked={contours}
              onChange={(e) => outline(e.target.checked)}
            />{" "}
            Contours
          </label>
          <span>Dots = measured · Blank = insufficient support</span>
        </div>
      )}
      {pointer && (
        <div
          className="clTip"
          role="tooltip"
          style={{
            left: Math.max(6, Math.min(innerWidth - 272, pointer.cx - 130)),
            top: Math.max(4, pointer.cy - 165),
          }}
        >
          <b>◇ ESTIMATED CHLORIDE</b>
          <strong>
            {cell
              ? Math.round(cell.value).toLocaleString("en-US") + " µmol/L"
              : "No estimate"}
          </strong>
          Station {col * 2} m · {14.5 - row / 2} m NGVD29
          <div>
            {cell ? (
              <>
                {cell.ids.length} supporting groups · Nearest{" "}
                {cell.distance.toFixed(1)} m<br />
                Log IDW · QW2016
              </>
            ) : (
              "Insufficient spatial support"
            )}
          </div>
        </div>
      )}
      {open && (
        <>
          <svg
            ref={chart}
            className="frPlot"
            style={{ width: "100%", height }}
            height={height}
            width="100%"
            aria-label="Elevation by route distance"
            onMouseMove={
              field
                ? (e) => {
                    const box = e.currentTarget.getBoundingClientRect();
                    const u = (e.clientX - box.left - left) / (right - left),
                      f = (e.clientY - box.top - band - 10) / (90 + extra);
                    probeAt(
                      u >= 0 && u <= 1 && f >= 0 && f <= 1
                        ? {
                            u,
                            z: top - f * (top - bottom),
                            cx: e.clientX,
                            cy: e.clientY,
                          }
                        : undefined,
                    );
                  }
                : undefined
            }
            onMouseLeave={() => {
              show(undefined);
              probeAt(undefined);
            }}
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
                data-interval={p.interval_id}
                transform={`translate(${cx} 0)`}
                {...preview(p, reading)}
                tabIndex={reading ? 0 : undefined}
                role={reading ? "button" : undefined}
                onKeyDown={(e) => {
                  if (reading && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    pin(p);
                  }
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (reading) pin(p);
                }}
                style={{ cursor: reading ? "pointer" : "help" }}
              >
                <path
                  d={`M0 39 L${x(p.station) - cx} 52`}
                  stroke={active ? "#ffda76" : "#719ba8"}
                />
                <rect x={-44} y={3} width={88} height={36} rx={6} />
                <text textAnchor="middle" y={17}>
                  {shortName(p)}
                </text>
                <text textAnchor="middle" y={32}>
                  {reading
                    ? p.sample.reported + (trip.fallbackLabel(p) ? "*" : "")
                    : "—"}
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
              {field && (
                <ChlorideLayer
                  cursor={d}
                  field={field}
                  left={left}
                  width={right - left}
                  opacity={opacity}
                  contours={contours}
                  x={x}
                  y={y}
                />
              )}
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
              {cell &&
                view
                  .filter(({ p }) => cell.ids.includes(p.interval_id))
                  .map(({ p, h }) => (
                    <circle
                      key={p.interval_id}
                      className="clContributor"
                      cx={x(p.station)}
                      cy={y(h)}
                      r={7}
                      stroke="white"
                      strokeWidth={2}
                      fill="none"
                      pointerEvents="none"
                    />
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
                  data-interval={p.interval_id}
                  {...preview(p)}
                  data-previewing={hover?.p === p}
                  onClick={(e) => {
                    e.stopPropagation();
                    pin(p);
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
                    data-inspected={card.interval_id}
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
            Elevation · m {trip.datum}　|　±25 m corridor　·　●{" "}
            {trip.pfas ? "Detected" : "Peak"}　○ Nondetect　
            <span>┄ Flight path</span>
            　|　
            {labeled
              ? trip.pfas
                ? " Stops ±2 m · * nearest within ±5 m · — no stop · Gold = inspected sample"
                : " Stops ±2 m · — no stop · Gold = inspected interval"
              : "Click a point to inspect"}
          </div>
        </>
      )}
    </div>
  );
}

function TransectPreview({
  p,
  anchor,
  reading,
  trip,
  title,
  d,
  clear,
}: {
  p: Point;
  anchor: Element;
  reading: boolean;
  trip: Trip;
  title: string;
  d: number;
  clear: (v: undefined) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const host = anchor.closest("dialog");
  useLayoutEffect(() => {
    const node = ref.current;
    if (
      !node ||
      !anchor.isConnected ||
      anchor.getAttribute("data-preview") !== String(p.interval_id)
    ) {
      clear(undefined);
      return;
    }
    const box = anchor.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const left = Math.max(
      8,
      Math.min(innerWidth - node.offsetWidth - 8, x - node.offsetWidth / 2),
    );
    const above = box.top > node.offsetHeight + 18;
    node.style.left = left + "px";
    node.style.top =
      Math.max(
        6,
        above
          ? box.top - node.offsetHeight - 12
          : Math.min(innerHeight - node.offsetHeight - 6, box.bottom + 12),
      ) + "px";
    node.style.setProperty(
      "--tip",
      Math.max(18, Math.min(node.offsetWidth - 18, x - left)) + "px",
    );
    node.dataset.above = String(above);
  });
  const profile = useMemo(
    () =>
      trip.near
        .filter((q) => q.longitude === p.longitude && q.latitude === p.latitude)
        .sort((a, b) => a.top_ft - b.top_ft),
    [p, trip],
  );
  if (!host) return null;
  const diff = p.station - d,
    s = p.sample,
    nd = s.concentration === null;
  const depth = (q: Point) => (q.top_ft + q.bottom_ft) / 2;
  const first = depth(profile[0]),
    range = depth(profile[profile.length - 1]) - first;
  const cy = (q: Point) => (range ? 8 + (80 * (depth(q) - first)) / range : 48);
  return createPortal(
    <div ref={ref} className="frPreview" role="tooltip">
      <div className="fpTop">
        <FlaskConical size={15} />
        {title}
        <span>Transect</span>
      </div>
      <strong>{p.name}</strong>
      {reading ? (
        <>
          <div className="fpBody">
            <div>
              <div className="fpResult">
                <i style={{ background: p.color }} />
                {s.reported}
                <small>{trip.units}</small>
              </div>
              <div className="fpType">
                {trip.pfas
                  ? nd
                    ? "Nondetect"
                    : "Detection"
                  : nd
                    ? "Latest nondetect"
                    : "Peak detection"}
              </div>
              <div>
                {s.sampled} {s.sample_time}
              </div>
              <div>
                {trip.pfas ? p.top_ft : p.top_ft + "–" + p.bottom_ft} ft below
                land
              </div>
            </div>
            <svg
              width="62"
              viewBox="0 0 62 96"
              style={{ width: 62, height: "min(96px, 21vh)" }}
              height="96"
              aria-label="Sample depths at this location"
            >
              <line x1="32" x2="32" y1="5" y2="91" stroke="#6295a8" />
              {profile.map((q) => (
                <circle
                  key={q.interval_id}
                  cx="32"
                  cy={cy(q)}
                  r="2.9"
                  stroke={q.color}
                  fill={q.sample.concentration === null ? "#082639" : q.color}
                />
              ))}
              <circle
                cx="32"
                cy={cy(p)}
                r="6.5"
                fill={p.color}
                stroke="white"
                strokeWidth="2"
              />
              <path d={`M12 ${cy(p) - 4}l7 4 -7 4Z`} fill="white" />
            </svg>
          </div>
          <div className="fpMeta">
            <span>
              Midpoint
              <strong>
                {trip.center(p).toFixed(2)} m {trip.datum}
              </strong>
            </span>
            <span>
              Lab flag<strong>{s.qualifier || "—"}</strong>
            </span>
            <span>
              Reporting limit
              <strong>
                {s.reporting_limit == null
                  ? "—"
                  : s.reporting_limit + " " + trip.units}
              </strong>
            </span>
          </div>
        </>
      ) : (
        <p>
          {trip.pfas
            ? "No qualifying result within 5 m of flight elevation."
            : "No qualifying result at flight elevation."}{" "}
          Hover a sample point to explore other depths.
        </p>
      )}
      {trip.pfas && reading && (
        <div>
          MDL {s.mdl ?? "—"} ng/L · Flag {s.qualifier || "—"}
        </div>
      )}
      {reading && trip.fallbackLabel(p) && <div>{trip.fallbackLabel(p)}</div>}
      <div className="fpRoute">
        <span>
          {Math.abs(diff) < 1
            ? "Passing"
            : Math.round(Math.abs(diff)) +
              " m " +
              (diff > 0 ? "ahead" : "behind")}{" "}
          · {Math.round(p.offset)} m off route
        </span>
        {reading && <b>Click to pin</b>}
      </div>
    </div>,
    host,
  );
}
