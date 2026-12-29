import React, { useState, useEffect, useRef } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import "./depthDisplay.css";

export function DepthDisplay({ view }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const {
    surface,
    grid,
    units,
    contrast,
    display,
    scale,
    exaggerate,
    hasPhoto,
  } = view;
  useEffect(() => {
    if (!open) return;
    const outside = (e) => {
      if (!box.current.contains(e.target)) setOpen(false);
    };
    const key = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <div ref={box} className="depthTools">
      <button
        className="depthToggle"
        aria-expanded={open}
        aria-label="3D display"
        onClick={() => setOpen(!open)}
      >
        <SlidersHorizontal size={15} />
        3D · {scale}× depth
      </button>
      {open && (
        <section aria-label="Subsurface display">
          <header>
            <strong>3D display</strong>
            <button aria-label="Close display" onClick={() => setOpen(false)}>
              <X size={16} />
            </button>
          </header>
          <label>
            Surface opacity <b>{surface}%</b>
            <input
              type="range"
              aria-label="Surface opacity"
              value={surface}
              min="0"
              max="100"
              onChange={(e) => display({ surface: +e.target.value })}
            />
          </label>
          <div className="depthStops">
            {[
              [0, "Hide"],
              [38, "Fade"],
              [100, "Solid"],
            ].map(([n, title]) => (
              <button
                key={n}
                aria-pressed={n === surface}
                onClick={() => display({ surface: n })}
              >
                {title}
              </button>
            ))}
          </div>
          {!hasPhoto && (
            <small>Choose a visible basemap in Map to see the surface.</small>
          )}
          <label>
            Vertical scale{" "}
            <select
              aria-label="Vertical scale"
              value={scale}
              onChange={(e) => exaggerate(+e.target.value)}
            >
              {[1, 3, 5, 10, 20].map((n) => (
                <option key={n} value={n}>
                  {n}×
                </option>
              ))}
            </select>
          </label>
          <label>
            Depth units{" "}
            <select
              value={units}
              onChange={(e) => display({ units: e.target.value })}
            >
              <option value="ft">Feet</option>
              <option value="m">Meters</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={grid}
              onChange={(e) => display({ grid: e.target.checked })}
            />
            Selected well ruler
          </label>
          <label>
            <input
              type="checkbox"
              checked={contrast}
              onChange={(e) => display({ contrast: e.target.checked })}
            />
            Highlight selected well
          </label>
          <small>
            {view.key ? "" : "Select a sample for depth guides. "}Zero is local
            land at each well. Vertical scale changes spacing only.
          </small>
        </section>
      )}
    </div>
  );
}
