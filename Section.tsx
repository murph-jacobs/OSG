import { describe } from "./criteria";
import { useSectionTrends } from "./sectionTrends";
import { bandLabel } from "./Explore";
import { Report } from "./Report";
import {
  Library,
  type Pin,
  type Snapshot,
  type Settings,
} from "./SavedSections";
import { Callouts, type Source } from "./Callouts";
import { campaigns, profile, type Reading } from "./sectionProfiles";
import { useMemo, useEffect, useRef, useState, type ReactNode } from "react";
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
  profileButton: ReactNode;
  indicator: React.ReactNode;
  filteredSource: import("./Callouts").Source;
  network: import("./Globe").Screen[];
  snapshot: Snapshot;
  source: Source;
  changePins: (pins: Pin[]) => void;
  changeSettings: React.Dispatch<React.SetStateAction<Settings>>;
  saved: (name: string) => void;
  rows: Station[];
  length: number;
  nearest: number;
  radius: number;
  setRadius: (r: number) => void;
  results: Map<
    string,
    { name: string; color: string; value: number; factor: number }
  >;
  water: Map<string, Reading>;
  records: Map<string, Reading[]>;
  year: string;
  chemistry: ReactNode;
  analyte: string;
  colors: string[];
  factors: number[];
  locationClass?: string;
  clearDepth: () => void;
  clearClass: () => void;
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
  const { length } = p;
  const [layers, setLayers] = useState(false);
  const { pins, settings } = p.snapshot;
  const {
    terrain,
    groundwater,
    labels,
    day,
    metric,
    display = "peak",
  } = settings;
  const trends = useSectionTrends(p.network, p.source, p.analyte, display);
  const missing =
    trends || p.snapshot.criteria?.status === "Missing"
      ? "Show"
      : settings.missing;
  const results = useMemo(
    () =>
      trends
        ? new Map(
            [...p.results].map(([id, r]) => [
              id,
              { ...r, color: trends.color(id), factor: 1 },
            ]),
          )
        : p.results,
    [trends, p.results],
  );
  const legend = trends?.legend.map(([label]) => label) ?? p.labels;
  const colors = trends?.legend.map(([, color]) => color) ?? p.colors;
  const factors = trends ? legend.map(() => 1) : p.factors;
  const [report, setReport] = useState(false);
  const { height, zoom } = report ? { height: 0, zoom: 1 } : settings;
  const [annotating, annotate] = useState(false);
  const [chemistry, configure] = useState("both");
  const update = (changes: Partial<Settings>) =>
    p.changeSettings((old) => ({ ...old, ...changes }));
  const setZoom = (zoom: number) => update({ zoom });
  const stretch = (height: number) => update({ height });
  const sites = useMemo(
    () => [...new Map(p.rows.map((s) => [s.site_id, s])).values()],
    [p.rows],
  );
  const dates = useMemo(
    () => campaigns(sites, p.records, p.year),
    [sites, p.year, p.records],
  );
  const campaign = dates.find(([d]) => d === day) ?? dates[0];
  const water = groundwater
    ? (campaign?.[1] ?? new Map<string, Reading>())
    : p.water;
  const ground = useMemo(() => profile(sites, (s) => s.land), [sites]);
  const surface = useMemo(
    () =>
      profile(sites, (s) => {
        const w = water.get(s.site_id);
        return w ? w.elevation_ft_ngvd29 * 0.3048 : undefined;
      }),
    [sites, water],
  );
  const rows = useMemo(
    () =>
      missing === "Hide"
        ? p.rows.filter((s) => results.get(s.interval_id)!.value !== -2)
        : p.rows,
    [p.rows, results, missing],
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const [expanded, expand] = useState(false);
  const [table, setTable] = useState(false);

  const [screen, resize] = useState([1000, 510]);
  const size = report ? [1506, 784] : screen;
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
  function pin(location: boolean) {
    if (!selected) return;
    const id = location
      ? "location:" + [selected.longitude, selected.latitude].join()
      : "interval:" + selected.interval_id;
    const existing = pins.find((v) => v.id === id);
    const next = {
      ...existing,
      id,
      anchor: selected.interval_id,
      location,
      chemistry,
    };
    p.changePins([...pins.filter((v) => v.id !== id), next]);
    setTable(false);
  }
  const hiddenPins = pins.filter(
    (pin) => !rows.some((s) => s.interval_id === pin.anchor),
  );
  const current = hover && rows.includes(hover) ? hover : selected;
  const levels = sites.flatMap((s) => {
    const w = water.get(s.site_id);
    return w ? [w.elevation_ft_ngvd29 * 0.3048] : [];
  });
  const low = Math.min(0, ...p.rows.map((s) => s.bottom_m_ngvd29), ...levels);
  const high = Math.max(1, ...p.rows.map((s) => s.land), ...levels);
  const pad = labels ? 119 : 36;
  const available = Math.max(390, size[1] - 4) - pad - 69;
  const rounding = ticks(high - low, available / 55);
  const min = Math.floor(low / rounding) * rounding,
    max = Math.ceil(high / rounding) * rounding;
  // At fixed exaggeration, zoom both axes together. Grow the drawing to
  // fill the viewport without distorting the requested metres-per-pixel ratio.
  const baseWidth = Math.max(720, size[0] - 2) - 120;
  const px = height
    ? Math.max(baseWidth / length, available / ((max - min) * height)) * zoom
    : (baseWidth * zoom) / length;
  const width = px * length + 120;
  const plotHeight = height ? px * height * (max - min) : available;
  const H = plotHeight + pad + 69;
  const step = ticks(max - min, Math.min(160, plotHeight / 55));
  const grid = Array.from(
    { length: Math.ceil(max / step) - Math.ceil(min / step) + 1 },
    (_, i) => (Math.ceil(min / step) + i) * step,
  ).filter((v) => v <= max + 1e-6);
  const x = (d: number) => 82 + (d / length) * (width - 120);
  const y = (h: number) => pad + ((max - h) / (max - min)) * plotHeight;
  const dx = ticks(length, Math.min(500, (width - 120) / 105));
  const name = (s: Station) => results.get(s.interval_id)!.name;
  const locations = new Set(rows.map((s) => [s.latitude, s.longitude].join()))
    .size;
  const detections = rows.filter((s) =>
    trends
      ? !!trends.entries.get(s.interval_id)?.estimate
      : results.get(s.interval_id)!.value >= 0,
  ).length;
  const desc = (s: Station) =>
    name(s) +
    " · " +
    s.top_ft +
    "–" +
    s.bottom_ft +
    " ft below land · " +
    (trends?.describe(s.interval_id) ??
      value(results.get(s.interval_id)!.value) +
        (results.get(s.interval_id)!.value >= 0 ? " µmol/L" : ""));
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
  const midY = (s: Station) => y((s.top_m_ngvd29 + s.bottom_m_ngvd29) / 2);
  const halfMark = (s: Station) =>
    Math.max(3, (y(s.bottom_m_ngvd29) - y(s.top_m_ngvd29)) / 2);
  // Include coincident columns and marks that visually overlap in both axes.
  const overlaps = selected
    ? rows
        .filter((s) => {
          const gap = Math.abs(x(s.station) - x(selected.station));
          return (
            gap <= 1 ||
            (gap <= 11 &&
              Math.abs(midY(s) - midY(selected)) <=
                halfMark(s) + halfMark(selected) + 1)
          );
        })
        .sort(
          (a, b) =>
            Math.abs(midY(a) - midY(selected)) -
            Math.abs(midY(b) - midY(selected)),
        )
    : [];
  // Reserve a lane for the selection before thinning crowded labels.
  const named: Station[] = [];
  if (labels)
    for (const s of selected ? [selected, ...sites] : sites) {
      if (!named.some((a) => Math.abs(x(a.station) - x(s.station)) < 19))
        named.push(s);
    }
  const guide = (pairs: ReturnType<typeof profile>) =>
    pairs
      .map(
        ([a, b]) => "M" + x(a.d) + "," + y(a.z) + "L" + x(b.d) + "," + y(b.z),
      )
      .join(" ");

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
      {p.indicator}
      <div className="sectHead">
        <div>
          <h1>
            {p.snapshot.name || "Cross section"} <span>A → B</span>
          </h1>
          <div>
            {Math.round(length).toLocaleString()} m · {locations} locations ·{" "}
            {rows.length.toLocaleString()} intervals ·{" "}
            {detections.toLocaleString()}{" "}
            {trends ? "tested" : "with detections"}
          </div>
        </div>
        <div className="sectActions">
          {p.snapshot.band && (
            <button onClick={p.clearDepth}>
              {bandLabel(p.snapshot.band)} ×
            </button>
          )}
          {p.locationClass && (
            <button onClick={p.clearClass}>
              Location peak · {p.locationClass} ×
            </button>
          )}
          {!table && rows.length > 0 && (
            <button
              disabled={!!trends?.message}
              onClick={() => setReport(true)}
            >
              Report
            </button>
          )}
          <Library
            saveOnly
            snapshot={p.snapshot}
            open={(s) => s && p.saved(s.name)}
          />
          {p.edit && <button onClick={p.edit}>Edit line</button>}
          <button className="sectPrimary" onClick={p.close}>
            Back to map <X />
          </button>
        </div>
      </div>
      <div className="sectTools">
        <div className="sectFilters">
          <select
            aria-label="Section display"
            value={display}
            onChange={(e) => update({ display: e.target.value })}
          >
            <option value="peak">Concentration</option>
            <option value="direction">Trend direction</option>
            <option value="rate">Rate of change</option>
          </select>
          {p.chemistry}
        </div>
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
          <button
            aria-expanded={annotating}
            aria-pressed={annotating}
            onClick={() => annotate(!annotating)}
          >
            Callouts{pins.length ? " · " + pins.length : ""}
          </button>
          <button
            aria-pressed={layers}
            aria-expanded={layers}
            onClick={() => setLayers(!layers)}
          >
            Layers
          </button>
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
                  stretch(0);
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
                aria-label="Vertical exaggeration"
                value={height}
                onChange={(e) => stretch(+e.target.value)}
              >
                <option value={0}>Auto scale</option>
                {[1, 2, 5, 10].map((n) => (
                  <option key={n} value={n}>
                    Vertical {n}×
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
      {annotating && (
        <div className="sectLayers pinTools">
          {!trends && (
            <select
              aria-label="Analytes for new callouts"
              value={chemistry}
              onChange={(e) => configure(e.target.value)}
            >
              <option value="both">Nitrate + chloride</option>
              <option value="nitrate">Nitrate</option>
              <option value="chloride">Chloride</option>
            </select>
          )}
          <button disabled={!selected} onClick={() => pin(false)}>
            Pin interval
          </button>
          <button disabled={!selected} onClick={() => pin(true)}>
            Pin location
          </button>
          <label>
            Depth
            <select
              value={metric ? "m" : "ft"}
              onChange={(e) => update({ metric: e.target.value === "m" })}
            >
              <option>ft</option>
              <option>m</option>
            </select>
          </label>
          {pins.length > 0 && (
            <button
              onClick={() =>
                p.changePins(
                  pins.map((p) => ({
                    ...p,
                    position: undefined,
                    bend: undefined,
                  })),
                )
              }
            >
              Auto arrange
            </button>
          )}
          {hiddenPins.length > 0 && (
            <button
              onClick={() =>
                p.changePins(pins.filter((p) => !hiddenPins.includes(p)))
              }
            >
              Remove {hiddenPins.length} hidden
            </button>
          )}
          <small>
            {selected
              ? "Drag a box by its header or move the dot on its leader."
              : "Select an interval on the plot to pin results."}
          </small>
        </div>
      )}
      {layers && (
        <div className="sectLayers">
          <div>{p.profileButton}</div>
          <label>
            <input
              type="checkbox"
              checked={terrain}
              onChange={(e) => update({ terrain: e.target.checked })}
            />
            Land profile
          </label>
          <label>
            <input
              type="checkbox"
              checked={groundwater}
              onChange={(e) => update({ groundwater: e.target.checked })}
            />
            Water profile
          </label>
          {groundwater && campaign && (
            <select
              aria-label="Water measurement date"
              value={campaign[0]}
              onChange={(e) => update({ day: e.target.value })}
            >
              {dates.map(([d, w]) => (
                <option key={d} value={d}>
                  {d} · {w.size} {w.size === 1 ? "well" : "wells"}
                </option>
              ))}
            </select>
          )}
          <label>
            <input
              type="checkbox"
              checked={labels}
              onChange={(e) => update({ labels: e.target.checked })}
            />
            Well labels
          </label>
          {!trends && (
            <label>
              Missing results
              <select
                value={missing}
                onChange={(e) => update({ missing: e.target.value })}
              >
                {["Show", "Fade", "Hide"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
          )}
          <button onClick={() => p.setRadius(20)}>Narrow to ±20 m</button>
        </div>
      )}
      {(terrain || groundwater) && (
        <div className="guideNote">
          {terrain && (
            <span>
              Land · {ground.length ? "projected profile" : "no nearby pairs"}
            </span>
          )}
          {groundwater && (
            <span>
              Water ·{" "}
              {campaign
                ? campaign[0] +
                  " · " +
                  (surface.length ? "interpreted profile" : "no nearby pairs")
                : "no readings in this period"}
            </span>
          )}
          <span>Dashed guides connect station medians up to 250 m apart.</span>
        </div>
      )}
      <div className="sectLegend">
        <strong>
          {trends
            ? trends.message ||
              trends.title +
                " · Full history" +
                (trends.rates ? " · µmol/L/year" : "")
            : "Peak " + p.analyte + " · µmol/L"}
        </strong>
        {legend.map((label, i) => (
          <span key={label}>
            <i
              style={{
                background: colors[i],
                width: 11 * factors[i],
                height: 11 * factors[i],
              }}
            />
            {label}
          </span>
        ))}
        <span className="groundKey">━ Land surface</span>
        <span className="waterKey">
          ▼ {groundwater ? "Dated water level" : "Latest water level"}
        </span>
        {!table && rows.length > 0 && (
          <span title="Vertical scale relative to horizontal scale">
            Vertical scale{" "}
            {Number(
              (
                (length * plotHeight) /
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
        {!rows.length && p.rows.length ? (
          <div className="sectEmpty">
            <h2>No results for this filter</h2>
            <button onClick={() => update({ missing: "Show" })}>
              Show missing intervals
            </button>
          </div>
        ) : !rows.length ? (
          p.snapshot.band ? (
            <div className="sectEmpty">
              <h2>No matching intervals in this corridor</h2>
              <button onClick={p.clearDepth}>
                Clear depth and location filters
              </button>
            </div>
          ) : p.locationClass ? (
            <div className="sectEmpty">
              <h2>No intervals match the location filter here</h2>
              <button onClick={p.clearClass}>Show all locations</button>
            </div>
          ) : (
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
          )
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
                  trends ? "Trend · full history" : "Peak (µmol/L)",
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
                      <i
                        style={{
                          background: r.color,
                          width: 11 * r.factor,
                          height: 11 * r.factor,
                        }}
                      />
                      {trends?.describe(s.interval_id) ?? value(r.value)}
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
              y={pad - 12}
              width={width - 81}
              height={plotHeight + 24}
              fill="#f2f8f9"
            />
            {grid.map((v) => (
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
                    y1={pad - 12}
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
            {terrain && (
              <path
                className="landGuide"
                d={guide(ground)}
                fill="none"
                stroke="#916531"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
            )}
            {groundwater && (
              <path
                className="waterGuide"
                d={guide(surface)}
                fill="none"
                stroke="#087ddd"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
            )}
            {named.map((s) => (
              <g
                key={s.site_id}
                className="stationName"
                onClick={() => {
                  const first = rows.find((r) => r.site_id === s.site_id);
                  if (first) select(first);
                }}
              >
                <line
                  x1={x(s.station)}
                  x2={x(s.station)}
                  y1={pad - 12}
                  y2={y(s.land)}
                  stroke="#b7c6cc"
                  strokeDasharray="2 4"
                />
                <text
                  transform={`translate(${x(s.station) + 4} ${pad - 16}) rotate(-90)`}
                  fill={s.site_id === selected?.site_id ? "#007d79" : "#39576a"}
                >
                  {name(s)
                    .split(" (")[0]
                    .replace(/^MA-\w+ /, "")
                    .slice(0, 13)}
                  <title>{name(s)}</title>
                </text>
              </g>
            ))}
            {sites.map((s) => (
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
            {(selected
              ? [...rows.filter((s) => s !== selected), selected]
              : rows
            ).map((s) => {
              const r = results.get(s.interval_id)!;
              return (
                <rect
                  className="sectInterval"
                  key={s.interval_id}
                  x={x(s.station) - 5 * r.factor}
                  width={10 * r.factor}
                  y={midY(s) - halfMark(s)}
                  height={halfMark(s) * 2}
                  rx={2}
                  opacity={r.value === -2 && missing === "Fade" ? 0.18 : 1}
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
            {sites.map((s) => {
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
            {grid.map((v) => (
              <text key={v} x={54} y={y(v) + 4} textAnchor="end">
                {+v.toFixed(2)}
              </text>
            ))}
          </svg>
        )}
        {!table && rows.length > 0 && pins.length > 0 && (
          <Callouts
            trends={trends?.entries}
            analyte={p.analyte}
            pins={pins}
            change={p.changePins}
            rows={rows}
            source={p.filteredSource}
            year={p.year}
            metric={metric}
            width={width}
            height={H}
            x={x}
            y={midY}
            pick={select}
          />
        )}
      </div>
      {report && (
        <Report
          filterData={JSON.stringify({
            criteria: p.snapshot.criteria,
            period: p.year,
            verticalRange: p.snapshot.band,
            peakClass: p.locationClass,
            missing,
            analyte: p.analyte,
            trendHistory: trends
              ? "Full network within vertical range"
              : undefined,
          })}
          trendTitle={trends?.title}
          viewer={viewer}
          close={() => setReport(false)}
          title={p.snapshot.name || "Cross section"}
          details={
            Math.round(length) +
            " m   /   Corridor ±" +
            p.radius +
            " m   /   " +
            locations +
            " locations   /   " +
            rows.length +
            " intervals   /   " +
            (trends
              ? "Full history / Water & peak filters: " + p.year
              : p.year) +
            (missing === "Hide" ? " / Missing hidden" : "") +
            (p.snapshot.band ? "   /   " + bandLabel(p.snapshot.band) : "") +
            describe(p.snapshot.criteria ?? {})
              .filter(Boolean)
              .map((x) => " / " + x)
              .join("") +
            (p.locationClass
              ? "   /   Location peak " +
                p.locationClass.replace("≥", ">=").replace("≤", "<=") +
                " µmol/L"
              : "")
          }
          year={p.year}
          legend={legend}
          factors={factors}
          colors={colors}
          analyte={p.analyte}
          water={
            groundwater ? (campaign?.[0] ?? "No campaign") : "Latest in period"
          }
          scale={Number((plotHeight / (max - min) / px).toPrecision(3))}
          hidden={hiddenPins.length}
        />
      )}
      <div className="sectRead">
        {!table && selected && overlaps.length > 1 && (
          <select
            className="stackPicker"
            aria-label="Overlapping intervals"
            value={selected.interval_id}
            onChange={(e) =>
              stepTo(rows.findIndex((s) => s.interval_id === e.target.value))
            }
          >
            {overlaps.map((s) => (
              <option key={s.interval_id} value={s.interval_id}>
                {s === selected ? overlaps.length + " stacked · " : ""}
                {desc(s)} · {fmt(s.offset)} m off line
              </option>
            ))}
          </select>
        )}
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
        Short screens enlarged for visibility ·{" "}
        {groundwater
          ? "Water levels use one measurement date"
          : "Latest water reading per site in the period"}{" "}
        ·{" "}
        {trends
          ? "Full history · adjusted p ≤ 0.05 · Year applies to water and peak filters"
          : "Chemistry shown only at measured intervals"}
        {labels
          ? " · Crowded labels simplified. Zoom or select a well for details."
          : ""}
      </div>
    </dialog>
  );
}
