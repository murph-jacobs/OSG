import { Science } from "./Science";
import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Map as GLMap } from "maplibre-gl";
import { headLines, survey, type HeadLayer } from "./groundwater";
import "./groundwater.css";

export function HeadControls({
  value,
  set,
  zoom,
  three,
}: {
  value: HeadLayer;
  set: (v: HeadLayer) => void;
  zoom: (id?: string) => void;
  three: boolean;
}) {
  return (
    <div className="gwPanel">
      <label className="msRow">
        <input
          type="checkbox"
          aria-label="Groundwater elevation contours"
          checked={value.enabled}
          onChange={(e) => {
            set({ ...value, enabled: e.target.checked });
            if (e.target.checked) zoom();
          }}
        />
        <div>
          <strong>Groundwater elevation contours</strong>
          <small>27 Sep 1995 · Nine wells · Contours + 3D surface</small>
        </div>
      </label>
      {value.enabled && (
        <div className="gwOptions">
        <Science label="Surface method" topic="water" context={value.step+" ft contours · Historical survey"}/>
          <button type="button" onClick={() => zoom()}>
            Zoom to survey
          </button>
          {three && (
            <label>
              Surface opacity · {value.opacity}%
              <input
                type="range"
                aria-label="Groundwater surface opacity"
                min="10"
                max="90"
                step="5"
                value={value.opacity}
                onChange={(e) =>
                  set({ ...value, opacity: Number(e.target.value) })
                }
              />
            </label>
          )}
          <label>
            Contour interval
            <select
              aria-label="Groundwater contour interval"
              value={value.step}
              onChange={(e) =>
                set({ ...value, step: e.target.value === "1" ? 1 : 2 })
              }
            >
              <option value="2">2 ft</option>
              <option value="1">1 ft · detail</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={value.measurements}
              onChange={(e) =>
                set({ ...value, measurements: e.target.checked })
              }
            />
            Measured heads
          </label>
          <p>
            Lines show estimated groundwater elevation in feet above NGVD 29.
            Rings mark survey wells. Zoom in for crowded labels.
          </p>
          <p>
            Survey date stays fixed as chemistry filters change. Inspector
            readings may be from other dates. The nine-well model omits
            triangles with an edge over 500 m. This trial limit leaves gaps.
          </p>
          <details>
            <summary>Survey readings · ft NGVD 29</summary>
            {survey.map((w) => (
              <div key={w.id}>
                <button
                  type="button"
                  aria-label={"Zoom to " + w.name}
                  onClick={() => {
                    set({ ...value, measurements: true });
                    zoom(w.id);
                  }}
                >
                  {w.name}
                </button>
                <b>{w.head.toFixed(2)}</b>
                <a
                  aria-label={"USGS record for " + w.name}
                  href={
                    "https://waterdata.usgs.gov/monitoring-location/USGS-" +
                    w.id +
                    "/"
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  USGS ↗
                </a>
              </div>
            ))}
          </details>
        </div>
      )}
    </div>
  );
}

const paths = { 1: headLines(1), 2: headLines(2) };
export function HeadOverlay({
  map,
  value,
  light,
  markers,
}: {
  map: GLMap;
  value: HeadLayer;
  light: boolean;
  markers: number[][];
}) {
  const [, refresh] = useState(0);
  useLayoutEffect(() => {
    const draw = () => refresh((n) => n + 1);
    map.on("move", draw);
    map.on("resize", draw);
    return () => {
      map.off("move", draw);
      map.off("resize", draw);
    };
  }, [map]);
  const el = map.getContainer(),
    W = el.clientWidth,
    H = el.clientHeight;
  const points = survey.map((w) => ({ ...map.project([w.xy[0], w.xy[1]]), w }));
  const obstacles = markers.map((xy) => map.project([xy[0], xy[1]]));
  const boxes: number[][] = [
    [W / 2 - 92, H - 100, W / 2 + 92, H - 38],
    [W - 50, 0, W, 100],
  ];
  function label(x: number, y: number, r: number) {
    if (
      x < r + 3 ||
      x > W - r - 3 ||
      y < 14 ||
      y > H - 14 ||
      boxes.some(
        ([l, t, b, d]) => x + r > l && x - r < b && y + 11 > t && y - 11 < d,
      ) ||
      obstacles.some(
        (p) => Math.abs(p.x - x) < r + 6 && Math.abs(p.y - y) < 15,
      ) ||
      points.some((p) => Math.abs(p.x - x) < r + 9 && Math.abs(p.y - y) < 18)
    )
      return false;
    boxes.push([x - r, y - 10, x + r, y + 10]);
    return true;
  }
  return createPortal(
    <div className={"gwOverlay" + (light ? " gwLight" : "")}>
      <svg
        style={{ width: "100%", height: "100%", display: "block" }}
        width="100%"
        height="100%"
        role="img"
        aria-label="Groundwater elevations from 27 September 1995, feet NGVD 29"
      >
        {paths[value.step].map(({ level, segments }) => {
          const lines = segments.map((s) => s.map((p) => map.project(p.xy)));
          const d = lines
            .map(([a, b]) => "M" + a.x + "," + a.y + "L" + b.x + "," + b.y)
            .join("");
          let tag;
          for (const [a, b] of [...lines].sort(
            ([a, b], [c, d]) => c.dist(d) - a.dist(b),
          )) {
            if (a.dist(b) < 25) continue;
            for (const q of [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9, 0.05, 0.95]) {
              const x = a.x + (b.x - a.x) * q,
                y = a.y + (b.y - a.y) * q;
              if (label(x, y, 13)) {
                tag = (
                  <g transform={`translate(${x} ${y})`}>
                    <rect x="-12" y="-9" width="24" height="18" rx="5" />
                    <text y="4">{level}</text>
                  </g>
                );
                break;
              }
            }
            if (tag) break;
          }
          return (
            <g key={level} data-head={level}>
              <path d={d} className="gwHalo" />
              <path d={d} className="gwStroke" />
              {tag}
            </g>
          );
        })}
        {value.measurements &&
          points.map(({ w, x, y }) => {
            const offset = [
              [36, 0],
              [-36, 0],
              [0, -24],
              [30, -19],
              [-30, -19],
              [30, 19],
              [-30, 19],
              [0, 24],
            ].find(([u, v]) => label(x + u, y + v, 21));
            return (
              <g
                key={w.id}
                transform={`translate(${x} ${y})`}
                data-well={w.name}
              >
                <circle r="10" fill="none" stroke="#082c40" strokeWidth="4" />
                <circle r="10" fill="none" stroke="#fff" strokeWidth="2" />
                {offset && (
                  <g
                    transform={`translate(${offset.join(" ")})`}
                    className="gwReading"
                  >
                    <rect x="-21" y="-9" width="42" height="18" rx="4" />
                    <text y="4">{w.head.toFixed(2)}</text>
                  </g>
                )}
              </g>
            );
          })}
      </svg>
      <div className="gwKey">
        <b>Groundwater · 27 Sep 1995</b>
        <span>━━ Trial contours · {value.step} ft · NGVD 29</span>
        {value.measurements && <span>○ Measured · 9 wells</span>}
      </div>
    </div>,
    el,
  );
}
