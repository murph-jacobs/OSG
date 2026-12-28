import React from "react";
import { standard, styles } from "./leaders.mjs";
export function PresentationPicker({ value, change }) {
  const current = { ...standard, ...value };
  const selected = Object.keys(styles).find((name) => {
    const [placement, marker, leaders] = styles[name];
    return (
      placement === current.placement &&
      marker === current.marker &&
      leaders === current.leaders
    );
  });
  return (
    <>
      <label>
        Presentation
        <select
          aria-label="Figure presentation"
          value={selected ?? ""}
          onChange={(e) => {
            const [placement, marker, leaders] = styles[e.target.value];
            change({ ...current, placement, marker, leaders });
          }}
        >
          <option disabled value="">
            Custom
          </option>
          {Object.keys(styles).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <p>Table placement</p>
      <span className="previews9">
        {["Perimeter", "Proximity", "Balanced"].map((m, i) => (
          <button
            key={m}
            type="button"
            aria-pressed={m === current.placement}
            onClick={() => change({ ...current, placement: m })}
          >
            <svg viewBox="0 0 100 58" className="plot" aria-hidden="true">
              <path
                d="M0 35L30 24L55 30L100 4"
                stroke="#d2e2df"
                strokeWidth="7"
                fill="none"
              />
              {[
                [38, 24],
                [61, 21],
                [52, 38],
                [68, 34],
              ].map(([x, y], j) => {
                const X = [
                    [3, 77, 3, 77],
                    [13, 48, 30, 75],
                    [3, 73, 28, 77],
                  ][i][j],
                  Y = [
                    [3, 3, 43, 43],
                    [14, 5, 40, 26],
                    [3, 3, 39, 43],
                  ][i][j];
                return (
                  <g key={j}>
                    <line
                      x1={x}
                      y1={y}
                      x2={X + 10}
                      y2={Y + 6}
                      stroke="#203e52"
                    />
                    <rect
                      x={X}
                      y={Y}
                      width="20"
                      height="12"
                      rx="2"
                      fill="white"
                      stroke="#007973"
                    />
                    <circle cx={x} cy={y} r="3" fill="#007973" />
                  </g>
                );
              })}
            </svg>
            {m}
          </button>
        ))}
      </span>
      <p>
        {current.leaders
          ? current.marker + " · Leaders on"
          : "Numbered · Leaders off"}{" "}
        · Fine-tune in preview
      </p>
    </>
  );
}
