import { useEffect, useRef, useState } from "react";
import type { Map as Plan } from "maplibre-gl";
import {
  dimensions,
  footprint,
  inArea,
  initial,
  type XY,
  type Opening,
} from "./cutGeometry";
import "./cutaway.css";
import { makeProbe } from "./logProbe";
import { LogInspector } from "./LogInspector";
import { setLand, useLand } from "./Land";
export function useCut(active: boolean, well?: XY) {
  const [guide] = useState(makeProbe);
  const [opening, set] = useState(initial),
    [placing, place] = useState(false),
    [locked, lock] = useState(true),
    [warning, warn] = useState("");
  const read = useRef<((x?: number, y?: number) => XY | undefined) | null>(
    null,
  );
  function move(xy?: XY) {
    if (!xy || !inArea(xy)) {
      warn("Outside LiDAR coverage. Pick a point within Cape Cod terrain.");
      return;
    }
    warn("");
    place(false);
    set((o) => ({ ...o, xy }));
  }
  function begin(xy?: XY) {
    if (!xy) return;
    if (inArea(xy)) move(xy);
    else {
      set((o) => ({
        ...o,
        xy: [
          Math.max(-70.629, Math.min(-70.491, xy[0])),
          Math.max(41.571, Math.min(41.699, xy[1])),
        ],
      }));
      warn("View center outside LiDAR. Opening moved to coverage edge.");
    }
  }
  useEffect(() => {
    if (!active) {
      place(false);
      warn("");
    }
  }, [active]);
  useEffect(() => {
    if (active && !locked && well) move(well);
  }, [locked, well?.[0], well?.[1]]);
  useEffect(() => {
    if (!placing) return;
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        place(false);
        warn("");
      }
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [placing]);
  return {
    guide,
    reset() {
      place(false);
      lock(true);
      warn("");
      set(initial);
      guide.update(makeProbe().read());
    },
    active,
    opening,
    read,
    placing,
    place,
    locked,
    lock,
    well,
    move,
    begin,
    warning,
    change: (patch: Partial<Opening>) => set((o) => ({ ...o, ...patch })),
  };
}
export type Cut = ReturnType<typeof useCut>;
function Size({
  label,
  value,
  apply,
}: {
  label: string;
  value: number;
  apply: (n: number) => void;
}) {
  return (
    <label>
      {label} (m)
      <input
        key={value}
        type="number"
        min="25"
        max="3000"
        defaultValue={value}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        onBlur={(e) => {
          const el = e.currentTarget;
          if (el.value && el.checkValidity()) apply(+el.value);
          else el.value = String(value);
        }}
      />
    </label>
  );
}
export function Cutaway({ cut }: { cut: Cut }) {
  const land = useLand();
  const [open, toggle] = useState(false);
  const { opening: o, placing, place, change, well } = cut;
  const [w, h] = dimensions(o);
  const edge = footprint(o).some((p) => !inArea(p));
  return (
    <>
      {!placing && !open && <LogInspector cut={cut} />}
      {placing && (
        <div
          className="cutPick"
          onClick={(e) => {
            const b = e.currentTarget.getBoundingClientRect();
            cut.move(cut.read.current?.(e.clientX - b.left, e.clientY - b.top));
          }}
        />
      )}
      <div className="cutTools" data-center={o.xy.join(",")}>
        {open && !placing && (
          <section aria-label="Cutaway settings">
            <strong>Cutaway footprint</strong>
            <label>
              <input
                type="checkbox"
                checked={land.borings}
                onChange={() => setLand({ borings: !land.borings })}
              />
              Show boring logs
            </label>
            <label>
              Shape
              <select
                value={o.shape}
                onChange={(e) => change({ shape: e.target.value })}
              >
                {["Square", "Circle", "Rectangle"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <div className="cutSizes">
              {[100, 300, 500, 1000].map((n) => (
                <button
                  key={n}
                  aria-pressed={n === w}
                  onClick={() => change({ width: n, height: n / 2 })}
                >
                  {n} m
                </button>
              ))}
            </div>
            <Size
              label={o.shape === "Circle" ? "Diameter" : "Width"}
              value={w}
              apply={(width) => change({ width })}
            />
            {o.shape === "Rectangle" && (
              <Size
                label="Height"
                value={h}
                apply={(height) => change({ height })}
              />
            )}
            <small>25–3,000 m · aligned to north</small>
            <label>
              <input
                type="checkbox"
                checked={cut.locked}
                onChange={(e) => cut.lock(e.target.checked)}
              />
              Lock cutaway location
            </label>
            <small>
              {cut.locked
                ? "Selecting wells leaves the opening in place."
                : "Opening follows new well selections."}
            </small>
            <button disabled={!well} onClick={() => cut.move(well)}>
              Center on selected well
            </button>
            <button onClick={() => cut.move(cut.read.current?.())}>
              Center on view
            </button>
          </section>
        )}
        {(cut.warning || placing || edge) && (
          <div role="status">
            {cut.warning ||
              (placing
                ? "Click terrain or the Split map · Esc cancels"
                : "Footprint extends beyond LiDAR coverage")}
          </div>
        )}
        <div className="cutRow">
          <button
            aria-pressed={placing}
            onClick={() => {
              toggle(false);
              place(!placing);
            }}
          >
            {placing ? "Cancel" : "Place cutaway"}
          </button>
          {!placing && (
            <button
              aria-label="Cutaway settings"
              aria-expanded={open}
              onClick={() => toggle(!open)}
            >
              {o.shape} · {w}
              {o.shape === "Rectangle" ? " × " + h : ""} m {open ? "▾" : "▴"}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
export function drawFootprint(map: Plan, cut: Cut) {
  const box = map.getContainer();
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const poly = document.createElementNS(svg.namespaceURI, "polygon");
  svg.setAttribute("class", "cutOutline");
  svg.append(poly);
  box.append(svg);
  const pts = footprint(cut.opening);
  const paint = () =>
    poly.setAttribute(
      "points",
      pts
        .map((xy) => {
          const p = map.project(xy);
          return p.x + "," + p.y;
        })
        .join(" "),
    );
  paint();
  map.on("move", paint);
  map.on("resize", paint);
  const pick = document.createElement("div");
  if (cut.placing) {
    pick.className = "cutPick";
    pick.onclick = (e) => {
      e.stopPropagation();
      cut.move(map.unproject([e.offsetX, e.offsetY]).toArray());
    };
    box.append(pick);
  }
  return () => {
    svg.remove();
    pick.remove();
    map.off("move", paint);
    map.off("resize", paint);
  };
}
