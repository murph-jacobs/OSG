import { useEffect, useRef, useState } from "react";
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
export function Trends({
  screens,
  sites,
  analyte,
  band,
  depth,
  focus,
}: {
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
            const next =
              matches[(matches.indexOf(selected!) + 1) % matches.length];
            return (
              <button
                key={name}
                className="trendClass"
                disabled={!next}
                title={"Visit next interval · " + name}
                onClick={() =>
                  focus(screens.find((s) => s.interval_id === next.id)!)
                }
              >
                <b style={{ color }}>{symbol}</b>
                {name}
                <strong>{matches.length}</strong> ›
              </button>
            );
          })}
          <p>
            Choose a category to visit its intervals or select a well on the
            map. Map colors show concentration.
          </p>
          {selected && screen && (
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
                    τ {e.tau === null ? "undefined" : number(e.tau)} · p {number(e.p)} · adjusted p{" "}
                    {number(e.adjusted)}
                  </div>
                </>
              )}
              <div>
                {selected.days} sampling dates · {selected.censored} non-detects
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
