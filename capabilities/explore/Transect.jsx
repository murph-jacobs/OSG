import { Guide } from "../../features/Guide.jsx";
import React, { useState, useRef } from "react";
import { Detail } from "../layout.jsx";
import rows from "./transect.json";
import "./transect.css";
const media = import.meta.env.BASE_URL + "explore/";
const defaults = [3, 10, 18, 22, 8, 14, 17, 21];
const initial = () =>
  defaults.map((id, i) => ({ id, x: 22 + 277 * (i % 4), y: i < 4 ? 14 : 518 }));
const points = rows.map((r) => ({
  ...r,
  x: 59 + 3.74 * r.station,
  y: 329 - 9 * r.elevation,
  depth: r.id.split("/").slice(1).join("–"),
  color: !r.value
    ? "#98acbb"
    : r.value >= 500
      ? "#ff6972"
      : r.value >= 250
        ? "#ffa046"
        : r.value >= 100
          ? "#ffe068"
          : r.value >= 50
            ? "#a7df73"
            : "#55e3d0",
}));
const wells = points.filter(
  (p, i) => !i || p.station !== points[i - 1].station,
);
const clamp = (v, max) => Math.min(max, Math.max(0, v));
function Plot() {
  const [pins, set] = useState(initial),
    drag = useRef(null);
  function toggle(id) {
    set((old) => {
      if (old.some((p) => p.id === id)) return old.filter((p) => p.id !== id);
      const r = points[id];
      const spots = initial().concat(
        initial().map((p) => ({ ...p, y: p.y === 14 ? 148 : 384 })),
      );
      const free = spots.filter(
        (s) =>
          points.every(
            (p) =>
              p.x < s.x - 10 ||
              p.x > s.x + 248 ||
              p.y < s.y - 10 ||
              p.y > s.y + 118,
          ) &&
          old.every(
            (p) => Math.abs(s.x - p.x) > 238 || Math.abs(s.y - p.y) > 110,
          ),
      );
      const spot = free.sort(
        (a, b) =>
          Math.hypot(a.x + 119 - r.x, a.y + 54 - r.y) -
          Math.hypot(b.x + 119 - r.x, b.y + 54 - r.y),
      )[0];
      return [
        ...old,
        {
          id,
          x: spot?.x ?? clamp(r.x + 22, 882),
          y: spot?.y ?? clamp(r.y - 54, 532),
        },
      ];
    });
  }
  function move(id, x, y) {
    set((old) =>
      old.map((p) =>
        p.id === id ? { id, x: clamp(x, 882), y: clamp(y, 532) } : p,
      ),
    );
  }
  return (
    <>
      <div className="sectionTools">
        <button onClick={() => set([])} disabled={!pins.length}>
          Before · Clear labels
        </button>
        <button onClick={() => set(initial())}>After · Restore eight</button>
        <select
          aria-label="Toggle sample label"
          value=""
          onChange={(e) => toggle(Number(e.target.value))}
        >
          <option disabled value="">
            Choose an interval…
          </option>
          {points.map(
            (r, i) =>
              r.value && (
                <option key={i} value={i}>
                  {pins.some((p) => p.id === i) ? "Remove" : "Pin"} {r.name} ·{" "}
                  {r.depth} ft
                </option>
              ),
          )}
        </select>
        <span aria-live="polite">{pins.length} pinned</span>
      </div>
      <div
        className="scrollPlot"
        tabIndex={0}
        role="region"
        aria-label="Interactive nitrate cross-section. Scroll horizontally to see the full route."
      >
        <div className="crossPlot">
          <svg viewBox="0 0 1120 640" aria-hidden="true">
            {[-15, -10, -5, 0, 5, 10, 15].map((v) => (
              <g key={v} transform={"translate(0 " + (329 - 9 * v) + ")"}>
                <path d="M48 0H1080" stroke={v ? "#234050" : "#527281"} />
                <text x="38" y="4" textAnchor="end">
                  {v}
                </text>
              </g>
            ))}
            <text
              x="16"
              y="332"
              textAnchor="middle"
              transform="rotate(-90 16 332)"
            >
              Elevation · m NGVD29
            </text>
            {wells.map((r) => (
              <g key={r.id}>
                <path
                  d={"M" + r.x + " 173v293"}
                  stroke="#698998"
                  strokeDasharray="3 5"
                />
                <text x={r.x} y="162" textAnchor="middle">
                  {r.name.split("-")[0]}
                </text>
                <text x={r.x} y="488" textAnchor="middle">
                  {Math.round(r.station)} m
                </text>
              </g>
            ))}
            <text x="50" y="490">
              A
            </text>
            <text x="1070" y="490">
              B
            </text>
            {pins.map(({ id, x, y }) => {
              const r = points[id];
              return (
                <line
                  key={id}
                  x1={r.x}
                  y1={r.y}
                  x2={x + (Math.abs(r.x - x - 119) < 75 ? 32 : 119)}
                  y2={y + clamp(r.y - y, 108)}
                  stroke="#b4d3de"
                  strokeWidth="1.4"
                />
              );
            })}
          </svg>
          {points.map((r, id) => (
            <button
              key={id}
              className="sampleDot"
              style={{ left: r.x, top: r.y, "--dot": r.color }}
              disabled={!r.value}
              aria-pressed={pins.some((p) => p.id === id)}
              onClick={() => toggle(id)}
              title={
                r.name +
                " · " +
                r.depth +
                " ft · " +
                (r.value ? r.value + " µmol/L" : "No nitrate result")
              }
              aria-label={"Toggle " + r.name + " at " + r.depth + " ft"}
            />
          ))}
          {pins.map(({ id, x, y }) => {
            const r = points[id];
            return (
              <div
                key={id}
                className="wellTag"
                style={{ left: x, top: y, "--dot": r.color }}
              >
                <button
                  className="grip"
                  aria-label={"Move " + r.name + " with arrow keys or drag"}
                  onPointerDown={(e) => {
                    drag.current = { id, x: e.clientX - x, y: e.clientY - y };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onLostPointerCapture={() => (drag.current = null)}
                  onPointerMove={(e) => {
                    const d = drag.current;
                    if (d?.id === id)
                      move(id, e.clientX - d.x, e.clientY - d.y);
                  }}
                  onKeyDown={(e) => {
                    const dir = {
                      ArrowLeft: [-1, 0],
                      ArrowRight: [1, 0],
                      ArrowUp: [0, -1],
                      ArrowDown: [0, 1],
                    }[e.key];
                    if (dir) {
                      e.preventDefault();
                      move(id, x + dir[0] * 8, y + dir[1] * 8);
                    }
                  }}
                >
                  ⠿ &nbsp;{r.name}
                </button>
                <button
                  className="unpin"
                  aria-label={"Remove " + r.name}
                  onClick={() => toggle(id)}
                >
                  ×
                </button>
                <div>
                  <b>{r.value}</b> µmol/L
                </div>
                <div>
                  {r.depth} ft <time>{r.date}</time>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="legend">
        Peak nitrate · µmol/L{" "}
        {["<50", "50–<100", "100–<250", "250–<500", "≥500", "No result"].map(
          (v, i) => (
            <span key={v}>
              <i
                style={{
                  background: [
                    "#55e3d0",
                    "#a7df73",
                    "#ffe068",
                    "#ffa046",
                    "#ff6972",
                    "#98acbb",
                  ][i],
                }}
              />
              {v}
            </span>
          ),
        )}
      </div>
    </>
  );
}
export default function Transect() {
  return (
    <section id="cross-section">
      <small>03 / Create a cross-section</small>
      <h2>Draw a line. Reveal the subsurface.</h2>
      <p>
        Choose <strong>Sections → Draw transect</strong>, mark a path on the map
        and select <strong>Done</strong>. SiteLens places nearby sampling
        intervals along the line. Pick an interval, pin its results and drag the
        label into place.
      </p>
      <div className="demoGrid">
        <figure>
          <Guide />
          <video
          controls
          muted
          playsInline
          preload="none"
          poster={media + "draw.webp"}
          src={media + "build-section.mp4"}
          aria-label="Silent demonstration of a transect, eight callouts and a label move"
          />
        </figure>
        <div>
          <small>Silent walkthrough · 27 seconds</small>
          <h3>Six locations along 270 metres</h3>
          <p>
            This line picks up 24 intervals within 25 m on either side. Four
            locations have nitrate detections. Adjust the corridor or vertical
            scale in SiteLens to refine your section.
          </p>
          <Detail
            src={media + "annotated.webp"}
            alt="Finished SiteLens section with eight draggable callouts across four monitoring locations"
          />
        </div>
      </div>
      <h3>Arrange the callouts yourself.</h3>
      <p>
        Clear the labels to see the underlying section. Use the arrow keys to move a focused card. Distances run from A to B. On smaller screens, scroll across the
        section.
      </p>
      <Guide target=".grip">Drag a card by its heading or select a dot to pin a reading.</Guide>
      <Plot />
      <p className="sectionNote">
        USGS Cape Cod · Each dot marks the midpoint of a sampling interval.
        Cards show depth below land and the date of the highest measured nitrate
        result for that interval. These peaks span different years.
      </p>
      <a className="more" href="../../features/flight-studio/">
        Follow a transect in Flight Studio →
      </a>
    </section>
  );
}
