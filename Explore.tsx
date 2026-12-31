import "./annotations.css";
import { useEffect, useState, type RefObject } from "react";
import type { Screen } from "./Globe";
import type { Style } from "./Symbology";
import { Bookmark, X } from "lucide-react";

export type Band = { axis: "depth" | "elevation"; low: number; high: number };
export function limits(axis: Band["axis"], s: Screen) {
  return axis === "depth"
    ? [s.top_ft, s.bottom_ft]
    : [s.bottom_m_ngvd29, s.top_m_ngvd29];
}
export function overlaps(b: Band, s: Screen) {
  const [a, z] = limits(b.axis, s);
  return a <= b.high && z >= b.low;
}
export function bandLabel(b?: Band) {
  return b
    ? b.low + " to " + b.high + (b.axis === "depth" ? " ft bgs" : " m NGVD29")
    : "All depths";
}
export function Depth({
  band,
  change,
  screens,
  count,
  analysis,
}: {
  band?: Band;
  change: (v?: Band) => void;
  screens: Screen[];
  count: number;
  analysis?: boolean;
}) {
  function extent(axis: Band["axis"]) {
    const bounds = screens.map((s) => limits(axis, s));
    return {
      axis,
      low: Math.min(0, Math.floor(Math.min(...bounds.map((a) => a[0])))),
      high: Math.ceil(Math.max(...bounds.map((a) => a[1]))),
    };
  }
  const range = band && extent(band.axis);
  return (
    <details className="depthFilter">
      <summary>{analysis ? bandLabel(band) : "Depth filter"}</summary>
      <select
        aria-label={analysis ? "Analysis depth reference" : "Depth reference"}
        value={band?.axis ?? "all"}
        onChange={(e) =>
          change(
            e.target.value === "all"
              ? undefined
              : extent(e.target.value as Band["axis"]),
          )
        }
      >
        <option value="all">All depths</option>
        <option value="depth">Below ground · ft</option>
        <option value="elevation">Elevation · m NGVD29</option>
      </select>
      {band && range && (
        <>
          {(["low", "high"] as const).map((k) => {
            const name = k === "low" ? "Minimum" : "Maximum";
            function update(n: number) {
              if (Number.isFinite(n))
                change({
                  ...band!,
                  [k]:
                    k === "low"
                      ? Math.max(range!.low, Math.min(n, band!.high))
                      : Math.min(range!.high, Math.max(n, band!.low)),
                });
            }
            return (
              <div key={k} className="bound">
                <label>
                  {name}
                  <input
                    type="number"
                    step="any"
                    aria-label={name + " value"}
                    key={band.axis + band[k]}
                    defaultValue={band[k]}
                    onBlur={(e) => {
                      update(e.target.valueAsNumber);
                      e.target.value = String(band[k]);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                    }}
                  />
                </label>
                <input
                  type="range"
                  aria-label={name + " slider"}
                  min={range.low}
                  max={range.high}
                  step={0.1}
                  value={band[k]}
                  onChange={(e) => update(e.target.valueAsNumber)}
                />
              </div>
            );
          })}
          <small>
            {count.toLocaleString()} intervals overlap this band before other
            filters.
          </small>
          <button onClick={() => change()}>All depths</button>
        </>
      )}
    </details>
  );
}
export type Pose = {
  position: number[];
  direction: number[];
  up: number[];
  pivot: number[];
};
export type CameraLink = RefObject<{ capture?: () => Pose; pending?: Pose }>;
export type BookmarkView = {
  display?: {
    heads?: import("./groundwater").HeadLayer;
    context: ReturnType<typeof import("./viewLayers").viewLayers>;
    visible: boolean;
    grayBase: boolean;
    levels: boolean;
    markers: boolean;
    grid: boolean;
    gridMode: string;
    labelMode: string;
    pathMode: import("./Globe").PathMode;
    measured: boolean;
    width: number;
    alpha: number;
    missing: boolean;
    censored: boolean;
  };
  criteria?: import("./criteria").Criteria;
  paused?: import("./criteria").Scenario;
  layout: string;
  view: string;
  scale: number;
  opacity: number;
  linked: boolean;
  ratio: number;
  id: string;
  interval: string;
  year: string;
  analyte: string;
  style: Style;
  active: number | null;
  band?: Band;
  sat: boolean;
  basemap?: import("./liveBasemap").Choice;
  baseOpacity?: number;
  map?: {
    center: [number, number];
    pitch: number;
    bearing: number;
    zoom: number;
  };
  pose?: Pose;
};
export function Views<
  T extends {
    layout: string;
    pose?: unknown;
    analyte: string;
    year: string;
    band?: Band;
  },
>({
  capture,
  restore,
  pfas = false,
}: {
  capture: () => T;
  restore: (v: T) => void;
  pfas?: boolean;
}) {
  const storage = pfas ? "osg.pfas.views.1" : "osg.cape.views.1";
  type Entry = { name: string; data: T };
  const [readable, setReadable] = useState(false);
  const [items, list] = useState<Entry[]>([]),
    [name, rename] = useState(""),
    [error, warn] = useState("");
  function write(next: Entry[]) {
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      list(next);
      warn("");
      return true;
    } catch {
      warn("Browser storage unavailable. Could not save changes.");
      return false;
    }
  }
  useEffect(() => {
    rename("");
    warn("");
    try {
      const data = JSON.parse(localStorage.getItem(storage) ?? "[]");
      if (
        !Array.isArray(data) ||
        data.some((i) => typeof i?.name !== "string" || !i.data?.layout)
      )
        throw Error();
      list(data);
      setReadable(true);
    } catch {
      warn("Cannot read saved views in this browser.");
    }
  }, [storage]);
  return (
    <div className="library inlineLibrary views">
      {" "}
      <p>
        Save the camera, filters, layers and {pfas ? "compound" : "analyte"} for
        this dataset in this browser.
        {!pfas && " Save lines and callouts separately in Sections."}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const title = name.trim();
          if (!readable || !title) return;
          if (
            items.some((i) => i.name === title) &&
            !confirm("Replace this saved view?")
          )
            return;
          const data = capture();
          if (data.layout !== "2D" && !data.pose) {
            warn("Wait for the 3D camera to finish loading.");
            return;
          }
          if (
            write([
              { name: title, data },
              ...items.filter((i) => i.name !== title),
            ])
          )
            rename("");
        }}
      >
        <label>
          View name
          <input
            maxLength={64}
            value={name}
            onChange={(e) => rename(e.target.value)}
          />
        </label>
        <button disabled={!readable || !name.trim()}>Save view</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {items.map((i) => (
        <div className="savedItem" key={i.name}>
          <button
            onClick={() => {
              restore(i.data);
            }}
          >
            {i.name}
            <small>
              {i.data.layout} · {i.data.analyte} · {i.data.year || "All years"}
              {!pfas && " · " + bandLabel(i.data.band)}
            </small>
          </button>
          <button
            onClick={() => {
              if (confirm("Delete this saved view?"))
                write(items.filter((v) => v !== i));
            }}
          >
            Delete
          </button>
        </div>
      ))}
    </div>
  );
}
