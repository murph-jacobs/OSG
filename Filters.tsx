import { useEffect, useState } from "react";
import type { Map as GL, MapMouseEvent } from "maplibre-gl";
import type { XY } from "./plume";
import { type Scenario, type Criteria } from "./criteria";
import "./filters.css";
const storage = "sitelens.filters.v1";
export function Filters({
  state,
  apply,
  update,
  sites,
  map,
  draw,
  setDraw,
  children,
}: {
  state: Scenario;
  apply: (s: Scenario) => void;
  update: (c: Criteria) => void;
  sites: Map<string, { name: string }>;
  map: GL | null;
  draw: string;
  setDraw: (v: string) => void;
  children: React.ReactNode;
}) {
  const { criteria: c, year } = state;
  const [points, plot] = useState<XY[]>([]),
    [term, search] = useState(""),
    [name, title] = useState(""),
    [error, warn] = useState("");
  const [saved, save] = useState<{ name: string; state: Scenario }[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(storage) ?? "[]");
    } catch {
      return [];
    }
  });
  function store(list: typeof saved) {
    try {
      localStorage.setItem(storage, JSON.stringify(list));
      save(list);
      warn("");
      title("");
    } catch {
      warn("Browser storage unavailable.");
    }
  }
  const patch = (v: Criteria) => update({ ...c, ...v });
  useEffect(() => {
    if (!map || !draw) {
      plot([]);
      return;
    }
    function click(e: MapMouseEvent) {
      plot((prev) => [...prev, e.lngLat.toArray()]);
    }
    map.on("click", click);
    return () => {
      map.off("click", click);
    };
  }, [map, draw]);
  useEffect(() => {
    if (!map || (!draw && !c.area)) return;
    const ring = !draw
      ? c.area!
      : draw === "Rectangle" && points.length >= 2
        ? rectangle(points)
        : points;
    const canvas = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg",
    );
    canvas.classList.add("areaSketch");
    if (!draw) canvas.classList.add("applied");
    map.getContainer().append(canvas);
    function redraw() {
      canvas.replaceChildren();
      const path = document.createElementNS(canvas.namespaceURI, "polygon");
      path.setAttribute(
        "points",
        ring
          .map((xy) => {
            const { x, y } = map!.project(xy);
            return x + "," + y;
          })
          .join(" "),
      );
      canvas.append(path);
      for (const xy of ring) {
        const { x, y } = map!.project(xy);
        const dot = document.createElementNS(canvas.namespaceURI, "circle");
        dot.setAttribute("cx", String(x));
        dot.setAttribute("cy", String(y));
        dot.setAttribute("r", "5");
        canvas.append(dot);
      }
    }
    redraw();
    map.on("move", redraw);
    return () => {
      canvas.remove();
      map.off("move", redraw);
    };
  }, [map, points, draw, c.area]);
  const [start, end = start] =
    year === "All years" ? ["1994", "2017"] : year.split("–");
  const wells = c.wells ?? [];
  return (
    <div className="filterFields">
      <details open>
        <summary>Sampling period</summary>
        <div className="pair">
          {["From", "To"].map((label, i) => (
            <label key={label}>
              {label}
              <select
                value={i ? end : start}
                onChange={(e) => {
                  const v = e.target.value,
                    a = i ? start : v,
                    b = i ? v : end;
                  apply({
                    ...state,
                    active: null,
                    year:
                      a === b
                        ? a
                        : a === "1994" && b === "2017"
                          ? "All years"
                          : a + "–" + b,
                  });
                }}
              >
                {Array.from({ length: 24 }, (_, i) => String(1994 + i)).map(
                  (v) => (
                    <option disabled={i ? v < start : v > end} key={v}>
                      {v}
                    </option>
                  ),
                )}
              </select>
            </label>
          ))}
        </div>
      </details>
      {children}
      <details>
        <summary>Concentration · µmol/L</summary>
        <div className="pair">
          {(["min", "max"] as const).map((k) => (
            <label key={k}>
              {k === "min" ? "At least" : "At most"}
              <input
                type="number"
                step="any"
                placeholder="Any"
                value={c[k] ?? ""}
                onChange={(e) =>
                  patch({
                    [k]:
                      e.target.value === ""
                        ? undefined
                        : e.target.valueAsNumber,
                  })
                }
              />
            </label>
          ))}
        </div>
        <small>Inclusive bounds on detections only.</small>
      </details>
      <details>
        <summary>Detection & sampling</summary>
        <label>
          Result status
          <select
            value={c.status ?? ""}
            onChange={(e) => patch({ status: e.target.value || undefined })}
          >
            <option value="">Any status</option>
            {["Detected", "Non-detect", "Missing"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Minimum matching samples
          <input
            type="number"
            min="1"
            placeholder="Any"
            value={c.samples ?? ""}
            onChange={(e) =>
              patch({
                samples: e.target.value
                  ? Math.max(1, Math.ceil(+e.target.value))
                  : undefined,
              })
            }
          />
        </label>
        <small>
          Missing means no result for this analyte in the period. Sample counts
          use matching records per interval.
        </small>
      </details>
      <details>
        <summary>Monitoring locations</summary>
        <select
          aria-label="Site selection"
          value={c.exclude ? "exclude" : "include"}
          onChange={(e) => patch({ exclude: e.target.value === "exclude" })}
        >
          <option value="include">Include selected</option>
          <option value="exclude">Exclude selected</option>
        </select>
        <input
          type="search"
          placeholder="Search wells or IDs"
          value={term}
          onChange={(e) => search(e.target.value)}
        />
        <div className="wellChoices">
          {[...sites]
            .filter(
              ([id, s]) =>
                wells.includes(id) ||
                (s.name + " " + id).toLowerCase().includes(term.toLowerCase()),
            )
            .sort(
              ([a], [b]) =>
                Number(wells.includes(b)) - Number(wells.includes(a)),
            )
            .slice(0, 60 + wells.length)
            .map(([id, s]) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={wells.includes(id)}
                  onChange={(e) =>
                    patch({
                      wells: e.target.checked
                        ? [...wells, id]
                        : wells.filter((v) => v !== id),
                    })
                  }
                />
                {s.name}
              </label>
            ))}
        </div>
        <small>
          Showing selected sites and up to 60 more. Search to narrow the list.
        </small>
      </details>
      <details className="areaControls">
        <summary>Spatial selection</summary>
        {!map ? (
          <p>Switch to 2D or Split to draw.</p>
        ) : draw ? (
          <>
            <p>
              {draw === "Rectangle"
                ? "Click opposite corners."
                : "Click at least three vertices."}{" "}
              {points.length} placed
            </p>
            <div className="pair">
              <button
                disabled={points.length < (draw === "Rectangle" ? 2 : 3)}
                onClick={() => {
                  patch({
                    area: draw === "Rectangle" ? rectangle(points) : points,
                    shape: draw,
                  });
                  setDraw("");
                }}
              >
                Apply area
              </button>
              <button onClick={() => setDraw("")}>Cancel</button>
            </div>
          </>
        ) : (
          <div className="pair">
            {["Rectangle", "Polygon"].map((v) => (
              <button key={v} onClick={() => setDraw(v)}>
                {v}
              </button>
            ))}
          </div>
        )}
      </details>
      <details>
        <summary>Saved filters</summary>
        <input
          aria-label="Filter name"
          placeholder="Filter name"
          value={name}
          onChange={(e) => title(e.target.value)}
        />
        <button
          disabled={!name.trim() || saved.some((s) => s.name === name.trim())}
          onClick={() => store([...saved, { name: name.trim(), state }])}
        >
          Save filter
        </button>
        {saved.map((s) => (
          <div className="pair" key={s.name}>
            <button onClick={() => apply(s.state)}>{s.name}</button>
            <button onClick={() => store(saved.filter((v) => v !== s))}>
              Delete
            </button>
          </div>
        ))}
        <small>Stored in this browser. Use a unique name.</small>
        {error}
      </details>
    </div>
  );
}
function rectangle(points: XY[]): XY[] {
  const [[a, b]] = points,
    [x, y] = points.at(-1)!;
  return [
    [a, b],
    [a, y],
    [x, y],
    [x, b],
  ];
}
