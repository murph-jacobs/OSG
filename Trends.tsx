import * as maplibre from "maplibre-gl";
import { useMemo, useEffect, useRef, useState } from "react";
import type { Trend, Observation } from "./trends";
import type { Screen } from "./Globe";
import "./trends.css";

const classes = [
  ["Increasing", "↑", "#b94720"],
  ["Decreasing", "↓", "#00786e"],
  ["No significant trend", "—", "#41669c"],
  ["Indeterminate", "◇", "#815fa4"],
  ["Insufficient data", "○", "#75848b"],
];
const number = (v: number) => String(+v.toPrecision(3));
export type IntervalSymbols = Map<
  string,
  { color: string; label: string; symbol: string; short: string }
>;
function slopeColor(slope: number, cap: number) {
  const amount = Math.min(1, Math.abs(slope) / cap);
  const target = slope < 0 ? [22, 91, 182] : [194, 55, 34];
  return (
    "rgb(" +
    target.map((c) => Math.round(250 + (c - 250) * amount)).join(",") +
    ")"
  );
}
export function Trends({
  onSymbols,
  map,
  onResults,
  rate,
  setRate,
  screens,
  sites,
  analyte,
  band,
  depth,
  focus,
}: {
  map: maplibre.Map | null;
  onSymbols: (symbols?: IntervalSymbols) => void;
  onResults: (results?: Trend[]) => void;
  rate: boolean;
  setRate: (rate: boolean) => void;
  screens: Screen[];
  sites: Map<
    string,
    { name: string; rows: (Observation & { analyte_id: string })[] }
  >;
  analyte: string;
  band: string;
  depth?: string;
  focus: (s: Screen) => void;
}) {
  const [results, setResults] = useState<Trend[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  function run() {
    setBusy(true);
    setError(false);
    const job = new Worker(new URL("./trends.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = job;
    job.onmessage = ({ data }) => {
      setFilter("");
      setResults(data);
      setBusy(false);
      job.terminate();
    };
    job.onerror = () => {
      setError(true);
      setBusy(false);
      job.terminate();
    };
    const ids = screens
      .filter((s) => ["W", "M", "C", "D"].includes(s.site_type))
      .map((s) => s.interval_id);
    const rows = Array.from(sites.values()).flatMap((s) =>
      s.rows.filter((r) => r.analyte_id === analyte),
    );
    job.postMessage({ ids, rows });
  }
  const [filter, setFilter] = useState("");
  const [significant, setSignificant] = useState(false);
  const [scale, setScale] = useState(95);
  const magnitudes = useMemo(
    () =>
      (results ?? [])
        .flatMap((r) => (r.estimate ? [Math.abs(r.estimate.slope)] : []))
        .sort((a, b) => a - b),
    [results],
  );
  const cap = Math.max(
    0.01,
    magnitudes[Math.ceil((magnitudes.length * scale) / 100) - 1] ?? 0,
  );
  const pick = useRef(focus);
  pick.current = focus;
  const current = useRef(depth);
  current.current = depth;
  useEffect(() => {
    onResults(results);
    return () => onResults(undefined);
  }, [results, onResults]);
  const points = useMemo(() => {
    const byId = new Map(screens.map((s) => [s.interval_id, s]));
    const groups = new Map<
      string,
      { screen: Screen; rank: number; slope: number }[]
    >();
    for (const row of results ?? []) {
      if (rate && !row.estimate) continue;
      if (significant && !["Increasing", "Decreasing"].includes(row.status))
        continue;
      if (filter && row.status !== filter) continue;
      const screen = byId.get(row.id)!;
      const key = screen.longitude + "," + screen.latitude;
      const group = groups.get(key) ?? [];
      group.push({
        screen,
        slope: row.estimate?.slope ?? 0,
        rank: classes.findIndex(([name]) => name === row.status),
      });
      groups.set(key, group);
    }
    return [...groups.values()].map((group) => {
      group.sort(
        (a, b) =>
          (rate ? Math.abs(b.slope) - Math.abs(a.slope) : a.rank - b.rank) ||
          a.screen.top_ft - b.screen.top_ft,
      );
      const { screen, rank } = group[0];
      const mixed =
        group.some((item) => item.rank === 0) &&
        group.some((item) => item.rank === 1);
      const [name, symbol, color] = mixed
        ? ["Mixed trends", "↕", "#94377d"]
        : classes[rank];
      return {
        group,
        name,
        symbol: rate && !mixed ? "" : symbol,
        color,
        rank,
        xy: [screen.longitude, screen.latitude] as [number, number],
      };
    });
  }, [screens, results, filter, rate, significant]);
  useEffect(() => {
    if (!map || !points.length) return;
    const bounds = new maplibre.LngLatBounds();
    const markers = points.map(({ group, name, symbol, color, rank, xy }) => {
      bounds.extend(xy);
      const el = document.createElement("button");
      el.className = "trendPin";
      el.textContent = symbol;
      if (rate) el.dataset.slope = String(group[0].slope);
      el.title =
        (rate ? number(group[0].slope) + " µmol/L/year · " : "") +
        name +
        " · " +
        group.length +
        " interval(s) · click to cycle";
      el.setAttribute(
        "aria-label",
        name + " · " + sites.get(group[0].screen.site_id)?.name,
      );
      el.style.backgroundColor = color;
      el.style.zIndex = String(6 - rank);
      el.dataset.rank = String(rank);
      let visited = false;
      el.onclick = () => {
        const i = group.findIndex(
          (item) => item.screen.interval_id === current.current,
        );
        pick.current(group[visited ? (i + 1) % group.length : 0].screen);
        visited = true;
      };
      return new maplibre.Marker({ element: el }).setLngLat(xy).addTo(map);
    });
    map.fitBounds(
      bounds,
      {
        maxZoom: 16,
        padding: Math.min(
          64,
          map.getContainer().clientHeight / 5,
          map.getContainer().clientWidth / 5,
        ),
        duration: 400,
      },
      { fromViewer: true },
    );
    return () => {
      markers.forEach((marker) => marker.remove());
    };
  }, [map, points, sites]);
  useEffect(() => {
    const pins = map?.getContainer().querySelectorAll(".trendPin");
    pins?.forEach((pin, i) =>
      pin.classList.toggle(
        "picked",
        points[i]?.group.some((item) => item.screen.interval_id === depth),
      ),
    );
  }, [depth, map, points]);
  useEffect(() => {
    if (!rate) return;
    map
      ?.getContainer()
      .querySelectorAll<HTMLElement>(".trendPin")
      .forEach((pin) => {
        const slope = Number(pin.dataset.slope);
        const amount = Math.min(1, Math.abs(slope) / cap);
        pin.style.backgroundColor = slopeColor(slope, cap);
        pin.style.color = amount > 0.6 ? "white" : "#163645";
      });
  }, [map, rate, points, cap]);
  useEffect(() => {
    if (!results) return;
    const symbols: IntervalSymbols = new Map();
    for (const { group } of points)
      for (const { screen, rank, slope } of group) {
        const [status, symbol, color] = classes[rank];
        const speed = number(slope);
        symbols.set(screen.interval_id, {
          color: rate ? slopeColor(slope, cap) : color,
          symbol: rate ? "" : symbol,
          short: rate ? speed : symbol,
          label:
            symbol +
            " " +
            status +
            (rank <= 2 ? " · " + speed + " µmol/L/year" : ""),
        });
      }
    onSymbols(symbols);
    return () => onSymbols(undefined);
  }, [results, points, rate, cap, onSymbols]);
  const selected = results?.find((r) => r.id === depth);
  const screen = screens.find((s) => s.interval_id === depth);
  const e = selected?.estimate;
  const tested = results?.filter((r) => r.estimate).length;
  return (
    <div className="trends">
      <h3>Mann–Kendall</h3>
      <p>
        All groundwater intervals · {band}
        <br />
        Full {analyte} history, independent of map year and legend filters.
      </p>
      <button disabled={busy} className="runTrend" onClick={run}>
        {busy ? "Calculating…" : results ? "Run again" : "Run analysis"}
      </button>
      {error && <p role="alert">Analysis failed. Please retry.</p>}
      {results && (
        <div aria-live="polite">
          <div className="analysisTabs">
            <button
              aria-pressed={!rate}
              onClick={() => {
                setRate(false);
                setFilter("");
              }}
            >
              Direction
            </button>
            <button
              aria-pressed={rate}
              onClick={() => {
                setRate(true);
                setFilter("");
              }}
            >
              Rate of change
            </button>
          </div>
          <label>
            <input
              type="checkbox"
              checked={significant}
              onChange={(ev) => {
                setSignificant(ev.target.checked);
                setFilter("");
              }}
            />{" "}
            Significant only
          </label>
          {rate && (
            <label className="rateLegend">
              Sen’s slope · µmol/L/year
              <div>
                <span>≤ −{number(cap)}</span>
                <span>0</span>
                <span>≥ {number(cap)}</span>
              </div>
              <input
                type="range"
                min="1"
                max="100"
                value={scale}
                aria-label="Color range"
                onChange={(ev) => setScale(+ev.target.value)}
              />
              Absolute slope percentile · {scale} Largest absolute slope per
              location. Hover for rate. Only tested intervals appear.
            </label>
          )}
          <h4>
            {tested} of {results.length.toLocaleString()} intervals tested
          </h4>
          <div className="trendBar">
            {classes.map(([name, , color]) => (
              <span
                key={name}
                style={{
                  background: color,
                  flex: results.filter((r) => r.status === name).length,
                }}
              />
            ))}
          </div>
          {classes.map(([name, symbol, color]) => {
            const matches = results.filter((r) => r.status === name);
            return (
              <button
                key={name}
                className="trendClass"
                disabled={
                  !matches.length ||
                  (rate && !matches[0]?.estimate) ||
                  (significant &&
                    name !== "Increasing" &&
                    name !== "Decreasing")
                }
                aria-pressed={filter === name}
                onClick={() => {
                  setFilter(filter === name ? "" : name);
                  if (filter !== name && selected?.status !== name)
                    focus(
                      screens.find((s) => s.interval_id === matches[0].id)!,
                    );
                }}
              >
                <b style={{ color }}>{symbol}</b>
                {name}
                <strong>{matches.length}</strong> {filter === name ? "✓" : "›"}
              </button>
            );
          })}
          <p>
            <strong>
              {points.length} locations ·{" "}
              {filter ||
                (significant
                  ? "Significant"
                  : rate
                    ? "Tested"
                    : "All categories")}
            </strong>{" "}
            {filter && <button onClick={() => setFilter("")}>Show all</button>}
          </p>
          <p>
            Filter by interval category.{" "}
            {!rate && "Arrows take priority at shared locations."} ↕ indicates
            opposing trends. Click a marker to cycle depths.
          </p>
          {selected &&
            screen &&
            (!rate || e) &&
            (!significant || (e && e.adjusted <= 0.05)) &&
            (!filter || selected.status === filter) && (
              <article>
                <strong>{sites.get(screen.site_id)?.name}</strong>
                <div>
                  {screen.top_ft}–{screen.bottom_ft} ft below land
                </div>
                <h4>{selected.status}</h4>
                {e && (
                  <>
                    <strong>Sen’s slope · {number(e.slope)} µmol/L/year</strong>
                    <div>
                      τ {e.tau === null ? "undefined" : number(e.tau)} · p{" "}
                      {number(e.p)} · adjusted p {number(e.adjusted)}
                    </div>
                  </>
                )}
                <div>
                  {selected.days} sampling dates · {selected.censored}{" "}
                  non-detects
                </div>
                {selected.first && (
                  <div>
                    {selected.first} to {selected.last}
                  </div>
                )}
              </article>
            )}
        </div>
      )}
      <details>
        <summary>How results are screened</summary>
        <p>
          At least 8 dates spanning 730 days. Any non-detect in a qualifying
          record makes it indeterminate. Same-day detections use their median.
        </p>
        <p>
          Two-sided permutation test with ties. Benjamini–Hochberg adjusted p ≤
          0.05 across tested intervals. Exploratory only. Seasonal patterns and
          dependence between visits can affect significance.
        </p>
      </details>
    </div>
  );
}
