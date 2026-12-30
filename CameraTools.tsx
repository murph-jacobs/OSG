import { modes } from "./wellLabels";
import { combined, perspectives } from "./twin";
import React, { useState, useEffect, useRef } from "react";
import {
  SlidersHorizontal,
  X,
  Crosshair,
  LocateFixed,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  RotateCw,
  Plus,
  Minus,
} from "lucide-react";
import "./cameraTools.css";

type Options = {
  surface: number;
  grid: boolean;
  units: string;
  contrast?: boolean;
  reference?: string;
  aligned?: boolean;
};
type Props = Options & {
  labelMode: string;
  setLabelMode: (s: string) => void;
  display: (patch: Partial<Options>) => void;
  scale: number;
  exaggerate: (value: number) => void;
  hasPhoto: boolean;
  selected: boolean;
  perspective: string;
  choose: (name: string) => void;
  focus?: () => void;
  reset: () => void;
  underground: boolean;
  terrain?: boolean;
  loading?: boolean;
};
export function CameraTools(view: Props) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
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
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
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
    <>
      <nav className="cameraMenu" aria-label="Camera presets">
        <select
          aria-label="Camera perspective"
          disabled={view.loading}
          value={view.perspective}
          onChange={(e) => view.choose(e.target.value)}
        >
          {perspectives.map((name) => (
            <option
              key={name}
              value={name}
              disabled={
                (name === "Underground" || name === "X-ray") &&
                !view.underground
              }
            >
              {name === view.perspective && view.loading ? "Loading…" : name}
            </option>
          ))}
        </select>
        <button
          aria-label="Focus well"
          disabled={!view.focus}
          title={
            view.focus ? "Focus well" : "Select a monitoring well to focus"
          }
          onClick={view.focus}
        >
          <LocateFixed size={16} />
          <span>Focus well</span>
        </button>
        <button aria-label="Reset" title="Reset camera" onClick={view.reset}>
          <Crosshair size={16} />
          <span>Reset</span>
        </button>
      </nav>
      <div ref={box} className="depthTools">
        <button
          className="depthToggle"
          aria-expanded={open}
          aria-label="3D display"
          onClick={() => setOpen(!open)}
        >
          <SlidersHorizontal size={15} />
          3D · {scale}×{" "}
          {combined(view.perspective)
            ? "LiDAR + wells"
            : view.terrain
              ? "terrain"
              : "depth"}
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
              Well labels
              <select
                style={{ width: 128 }}
                value={view.labelMode}
                onChange={(e) => view.setLabelMode(e.target.value)}
              >
                {modes.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            {combined(view.perspective) && (
              <small>
                {view.perspective === "Cutaway"
                  ? "Adjust the opening with Cutaway settings"
                  : "LiDAR + samples · NAVD88"}{" "}
                · shared vertical scale
              </small>
            )}
            {view.aligned && !view.terrain && !combined(view.perspective) ? (
              <small>
                Elevation view · flat surface hidden. Choose Surface for LiDAR.
              </small>
            ) : (
              <>
                {" "}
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
                      key={String(n)}
                      aria-pressed={n === surface}
                      onClick={() => display({ surface: Number(n) })}
                    >
                      {title}
                    </button>
                  ))}
                </div>
                {!hasPhoto && (
                  <small>
                    Choose a visible basemap in Map to see the surface.
                  </small>
                )}
              </>
            )}
            <label>
              Vertical scale{" "}
              <select
                aria-label="Vertical scale"
                value={scale}
                onChange={(e) => exaggerate(+e.target.value)}
              >
                {Array.from(
                  {
                    length:
                      view.terrain && view.reference === undefined ? 15 : 20,
                  },
                  (_, i) => i + 1,
                ).map((n) => (
                  <option key={String(n)} value={n}>
                    {n}×
                  </option>
                ))}
              </select>
            </label>
            {view.terrain && view.reference === undefined ? (
              <small>
                LiDAR surface · metres NAVD88. Choose Underground to inspect
                local depths.
              </small>
            ) : (
              <>
                {view.reference !== undefined && (
                  <label>
                    Reference
                    <select
                      aria-label="Vertical reference"
                      value={view.reference}
                      onChange={(e) => display({ reference: e.target.value })}
                    >
                      <option value="depth">Depth</option>
                      <option value="elevation">NGVD29</option>
                      <option value="navd88">NAVD88</option>
                    </select>
                  </label>
                )}
                {view.aligned !== undefined && !combined(view.perspective) && (
                  <label>
                    Reference
                    <select
                      aria-label="Vertical reference"
                      value={view.aligned ? "navd88" : "depth"}
                      onChange={(e) =>
                        display({ aligned: e.target.value === "navd88" })
                      }
                    >
                      <option value="depth">Local depth</option>
                      <option value="navd88">NAVD88</option>
                    </select>
                  </label>
                )}
                <label>
                  {view.aligned ||
                  view.reference === "navd88" ||
                  view.reference === "elevation"
                    ? "Elevation units"
                    : "Depth units"}{" "}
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
                {contrast !== undefined && (
                  <label>
                    <input
                      type="checkbox"
                      checked={contrast}
                      onChange={(e) => display({ contrast: e.target.checked })}
                    />
                    Highlight selected well
                  </label>
                )}
                <small>
                  {view.reference !== undefined
                    ? (view.reference === "depth"
                        ? "Depth increases below land at the selected well."
                        : view.reference === "navd88"
                          ? "Converted elevation relative to NAVD88."
                          : "Elevation is relative to NGVD29.") +
                      " Use Focus well or Underground for the grid."
                    : view.aligned
                      ? "NAVD88 elevations. Review source and terrain in the inspector."
                      : (view.selected
                          ? ""
                          : "Select a sample for depth guides. ") +
                        "Zero is local land at each well."}{" "}
                  Vertical scale changes spacing only.
                </small>
              </>
            )}
          </section>
        )}
      </div>
    </>
  );
}

export function Navigation({
  move,
}: {
  move: (turn: number, factor: number, tilt?: number, north?: boolean) => void;
}) {
  return (
    <nav className="cameraMove" aria-label="3D navigation">
      <button title="Zoom in" onClick={() => move(0, 1 / 1.4)}>
        <Plus size={17} />
      </button>
      <button title="Zoom out" onClick={() => move(0, 1.4)}>
        <Minus size={17} />
      </button>
      <button
        aria-label="Orbit left"
        title="Orbit left 15° · Shift for 5°"
        onClick={(e) => move(-Math.PI / (e.shiftKey ? 36 : 12), 1)}
      >
        <RotateCcw size={17} />
      </button>
      <button
        aria-label="Orbit right"
        title="Orbit right 15° · Shift for 5°"
        onClick={(e) => move(Math.PI / (e.shiftKey ? 36 : 12), 1)}
      >
        <RotateCw size={17} />
      </button>
      <button
        title="Face north"
        aria-label="Face north"
        onClick={() => move(0, 1, 0, true)}
      >
        N
      </button>
      <button
        title="Tilt up toward the horizon"
        onClick={() => move(0, 1, Math.PI / 36)}
      >
        <ChevronUp />
      </button>
      <button
        title="Tilt down toward the ground"
        onClick={() => move(0, 1, -Math.PI / 36)}
      >
        <ChevronDown />
      </button>
    </nav>
  );
}
