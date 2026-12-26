import { useRef, useState } from "react";
import { median } from "simple-statistics";
import type { Trend, Observation } from "./trends";

type Sample = Observation & {
  upper_bound: number | null;
  reported: string;
  sample_id: string;
};
const fmt = (n: number) => String(+n.toPrecision(3));
export function TrendChart({
  trend,
  rows,
  label,
  analyte,
}: {
  trend: Trend;
  rows: Sample[];
  label: string;
  analyte: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [hover, setHover] = useState<Sample>();
  const e = trend.estimate;
  const start = Date.parse(trend.first ?? "");
  const elapsed = (date: string) =>
    (Date.parse(date) - start) / 86400000 / 365.2425;
  const years = elapsed(trend.last ?? "");
  const daily = new Map<string, number[]>();
  for (const r of rows) {
    if (r.concentration === null) continue;
    const values = daily.get(r.sampled) ?? [];
    values.push(r.concentration);
    daily.set(r.sampled, values);
  }
  const intercept = e
    ? median([...daily].map(([day, v]) => median(v) - elapsed(day) * e.slope))
    : 0;
  const end = e ? intercept + years * e.slope : 0;
  const low = Math.min(0, intercept, end);
  const high = Math.max(
    0.01,
    intercept,
    end,
    ...rows.map((r) => r.concentration ?? r.upper_bound!),
  );
  const explanation = e
    ? trend.status === "No significant trend"
      ? "The record does not establish a consistent increase or decrease after network adjustment."
      : "The test indicates " +
        (e.score > 0 ? "an increase" : "a decrease") +
        " over the sampled period."
    : trend.status === "Indeterminate"
      ? "Reporting limits prevent an uncensored trend estimate."
      : "Testing requires eight sampling dates spanning at least 730 days.";
  function plot(large: boolean) {
    const width = large ? Math.max(300, window.innerWidth - 100) : 300;
    const height = large ? Math.max(220, window.innerHeight - 310) : 190;
    const x = (t: number) => 50 + (width - 65) * (years ? t / years : 0.5);
    const y = (v: number) => 14 + ((height - 44) * (high - v)) / (high - low);
    return (
      <>
        <svg
          className="plot senPlot"
          viewBox={`0 0 ${width} ${height}`}
          aria-label={analyte + " concentration by sampling date"}
        >
          {[0, 1, 2, 3, 4].map((i) => {
            const v = low + ((high - low) * i) / 4;
            return (
              <g key={i}>
                <path d={`M50 ${y(v)}H${width - 15}`} stroke="#d4e1e6" />
                <text x="44" y={y(v) + 4} textAnchor="end">
                  {fmt(v)}
                </text>
              </g>
            );
          })}
          {years >= 4 &&
            Array.from({ length: Math.floor(years) }, (_, i) => {
              const year = Number(trend.first!.slice(0, 4)) + i + 1;
              const pos = x(elapsed(year + "-01-01"));
              if (
                pos < 135 ||
                pos > width - 100 ||
                year % Math.ceil((years * 75) / width)
              )
                return null;
              return (
                <text key={year} x={pos} y={height - 6} textAnchor="middle">
                  {year}
                </text>
              );
            })}
          <text x="50" y={height - 6}>
            {trend.first}
          </text>
          {!!years && (
            <text x={width - 15} textAnchor="end" y={height - 6}>
              {trend.last}
            </text>
          )}
          {e && (
            <line
              className="senFit"
              x1={x(0)}
              x2={x(years)}
              y1={y(intercept)}
              y2={y(end)}
              stroke="#bf5421"
              strokeWidth="2.5"
              strokeDasharray="6 3"
            />
          )}
          {rows.map((r) => (
            <circle
              key={r.sample_id}
              cx={x(elapsed(r.sampled))}
              cy={y(r.concentration ?? r.upper_bound!)}
              r={hover === r ? 6 : 4}
              fill={r.concentration === null ? "white" : "#007d76"}
              stroke={r.concentration === null ? "#804cb0" : "white"}
              strokeWidth="1.6"
              tabIndex={0}
              aria-label={r.sampled + " " + r.reported + " µmol/L"}
              onFocus={() => setHover(r)}
              onPointerEnter={() => setHover(r)}
              onClick={() => setHover(r)}
            />
          ))}
        </svg>
        <div className="senRead">
          {hover
            ? hover.sampled + " · " + hover.reported + " µmol/L"
            : "Select a sample to read its value"}
        </div>
        <small>
          ● Detection {trend.censored > 0 && " · ○ Reporting limit"}{" "}
          {e && " · ┄ Sen’s slope"}
        </small>
      </>
    );
  }
  return (
    <div className="sen">
      <strong>{analyte} · µmol/L · Full history</strong>
      <h3>{trend.status}</h3>
      {e && <b>Sen’s slope · {fmt(e.slope)} µmol/L/year</b>}
      {rows.length > 0 && (
        <>
          {plot(false)}
          <button onClick={() => dialog.current?.showModal()}>
            Expand chart ↗
          </button>
          <dialog ref={dialog} aria-label="Trend chart">
            <button
              style={{ float: "right" }}
              onClick={() => dialog.current?.close()}
            >
              Close chart
            </button>
            <strong>{label}</strong>
            <p>
              {analyte} · µmol/L · {trend.status}{" "}
              {e && " · " + fmt(e.slope) + " µmol/L/year"}
            </p>
            {plot(true)}
            <p>{explanation}</p>
          </dialog>
        </>
      )}
      <p>{explanation}</p>
      <details>
        <summary>Statistics and data quality</summary>
        <p>
          {rows.length} results · {trend.days} sampling dates · {trend.censored}{" "}
          non-detects
        </p>
        {e && (
          <p>
            S {e.score} · τ {e.tau === null ? "undefined" : fmt(e.tau)} · p{" "}
            {fmt(e.p)} · adjusted p {fmt(e.adjusted)}
          </p>
        )}
        <p>
          Exploratory screening. Seasonality and dependence between samples may
          affect significance.
        </p>
      </details>
    </div>
  );
}
