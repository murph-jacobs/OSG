import { Guide } from "../../features/Guide.jsx";
import React, { useState } from "react";
import wells from "./wells.json";
import "./legend.css";
const positions = [
  [656, 278],
  [1044, 221],
  [656, 482],
  [656, 554],
  [656, 626],
  [656, 698],
  [656, 377],
  [1044, 698],
  [1044, 626],
  [1044, 365],
  [1044, 554],
  [1044, 445],
];
const ranges = ["100+", "10–<100", "1–<10", "Non-detect"];
export function Legend() {
  const [filter, set] = useState(null),
    [n, pick] = useState(3);
  const current = wells[n - 1];
  const visible = (w) => !filter || w.band === filter;
  return (
    <div className="keyView">
      <div>
        <small>West · PFNA in ng/L</small>
        <h3>Which wells fall in each range?</h3>
        <p>
          Choose a numbered label to inspect its sample.
        </p>
        <Guide target=".ranges button:nth-child(2)">Select a range to highlight wells.</Guide>
        <div className="ranges" role="group" aria-label="PFNA concentration">
          {[null, ...ranges].map((b) => {
            const group = wells.filter((w) => !b || w.band === b);
            return (
              <button
                key={b || "all"}
                aria-pressed={filter === b}
                onClick={() => {
                  set(b);
                  pick(b ? group[0].n : 3);
                }}
              >
                <i
                  style={{
                    background: b
                      ? group[0].color
                      : "linear-gradient(120deg,#ad1457,#c85418,#087a78)",
                  }}
                />
                {b || "All samples"} <b>{group.length}</b>
              </button>
            );
          })}
        </div>
      </div>
      <figure>
        <div className="keyMap">
          <svg
            viewBox="560 155 580 600"
            aria-label="West sampling locations, north up"
          >
            <image
              href="../../deliver/wells.jpg"
              x="25"
              y="25"
              width="1650"
              height="880"
            />
            <rect
              x="560"
              y="155"
              width="580"
              height="600"
              fill="#001c31"
              opacity=".39"
            />
            <rect
              x="754.09"
              y="245"
              width="191.82"
              height="440"
              stroke="#64fce3"
              strokeDasharray="9 6"
              strokeWidth="2"
              fill="#50f5da16"
            />
            {wells.filter(visible).map((w) => (
              <line
                key={w.n}
                x1={w.x}
                y1={w.y}
                x2={positions[w.n - 1][0]}
                y2={positions[w.n - 1][1]}
                stroke={w.n === n ? "#62ffe4" : "white"}
                strokeWidth={w.n === n ? 4 : 1.6}
              />
            ))}
            {wells
              .filter(visible)
              .sort((a, b) => Number(a.n === n) - Number(b.n === n))
              .map((w) => (
                <g key={w.n}>
                  {w.n === n && (
                    <circle
                      cx={w.x}
                      cy={w.y}
                      r="19"
                      stroke="#60ebd7"
                      strokeWidth="3"
                      fill="#60ebd744"
                    />
                  )}
                  <circle
                    cx={w.x}
                    cy={w.y}
                    r={w.n === n ? 10 : 7}
                    fill={w.color}
                    stroke="white"
                    strokeWidth="2"
                  />
                </g>
              ))}
          </svg>
          {wells.map((w) => {
            const [x, y] = positions[w.n - 1];
            return (
              <button
                key={w.n}
                style={{
                  left: (x - 560) / 5.8 + "%",
                  top: (y - 155) / 6 + "%",
                }}
                aria-pressed={w.n === n}
                aria-label={"Table " + w.n + " · " + w.value + " ng/L"}
                disabled={!visible(w)}
                onClick={() => pick(w.n)}
              >
                <b style={{ background: w.color }}>{w.n}</b>
                {w.value}
              </button>
            );
          })}
        </div>
        <figcaption>North up · USGS Cape Cod PFAS v2.0 · USDA NAIP</figcaption>
      </figure>
      <article aria-live="polite">
        <small>
          Table {n} · {current.date}
        </small>
        <h3>{current.name}</h3>
        <strong>
          {current.value} <span>ng/L PFNA</span>
        </strong>
        <div>
          {current.band === "Non-detect"
            ? "Non-detect · below the reported limit"
            : +current.value > 5.9
              ? "Above"
              : "At or below"}
          {current.band === "Non-detect" ? "" : " the 5.9 ng/L screening level"}
        </div>
      </article>
    </div>
  );
}
