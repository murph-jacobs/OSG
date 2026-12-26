import { useEffect, useMemo, useRef, useState } from "react";
import type { Map as MapGL } from "maplibre-gl";
import { bandLabel, type Band } from "./Explore";
import { levels, inside, contours, type Grid, type XY } from "./plume";
import { color, palettes, type Display, usePlumeMap } from "./PlumeMap";
import "./plumes.css";

type Observation = {
  name: string;
  sample_id: string;
  sampled: string;
  reported: string;
  interval_id: string | null;
  concentration: number | null;
};
type Location = {
  key: string;
  xy: XY;
  name: string;
  value: number | null;
  row?: Observation;
  reason: string;
};
type Context = { year: string; band: Band; analyte: string };
type Saved = Context & {
  name: string;
  keys: string[];
  style: Display;
  radius: number;
  cuts: number[];
};
type Props = {
  active: boolean;
  map: MapGL | null;
  blocked: boolean;
  year: string;
  band?: Band;
  analyte: string;
  locations: Location[];
  apply: (p: Context) => void;
  planar: boolean;
  switchMap: () => void;
};
const storage = "sitelens.idw.v1";
const defaults: Display = {
  fill: true,
  lines: true,
  labels: true,
  wells: true,
  values: false,
  opacity: 72,
  palette: "Viridis",
};
const preset = { axis: "elevation", low: 0, high: 5 } as const;
export function Plumes(p: Props) {
  const [mode, setMode] = useState("Manual"),
    [path, setPath] = useState<XY[]>([]);
  const [keys, select] = useState<string[]>([]),
    [hover, mark] = useState("");
  const [radius, search] = useState(500),
    [grid, show] = useState<Grid>(),
    [busy, working] = useState(false);
  const [cuts, setCuts] = useState<number[]>([]),
    [text, type] = useState(""),
    [style, paint] = useState(defaults);
  const [name, rename] = useState(""),
    [error, warn] = useState(""),
    [saved, store] = useState<Saved[]>([]);
  const review = useRef<HTMLDialogElement>(null),
    job = useRef<Worker | null>(null);
  const pending = useRef<Saved | null>(null);
  const selected = useMemo(() => new Set(keys), [keys]);
  const points = p.locations.filter((d) => selected.has(d.key)),
    inputs = points.filter((d) => d.value !== null);
  const curves = useMemo(
    () => (grid ? contours(grid, cuts) : []),
    [grid, cuts],
  );
  const map = p.active ? p.map : null;
  const ready = !!p.band && p.year !== "All years" && !p.blocked;
  function updateCuts(a: number[]) {
    setCuts(a);
    type(a.join(", "));
  }
  function choose(k: string[]) {
    job.current?.terminate();
    working(false);
    select(k);
    setMode("Manual");
    setPath([]);
    warn("");
    show(undefined);
  }
  function finish(poly: XY[]) {
    const hits = p.locations
      .filter((d) => inside(d.xy, poly))
      .map((d) => d.key);
    choose([...new Set([...keys, ...hits])]);
    if (!hits.length)
      warn("No locations inside. Zoom in or select a wider area.");
  }
  function toggle(key: string) {
    choose(selected.has(key) ? keys.filter((k) => k !== key) : [...keys, key]);
  }
  usePlumeMap({
    map,
    dots: p.locations,
    selected,
    mode,
    path,
    grid,
    cuts,
    curves,
    style,
    hover,
    add: (xy) => setPath([...path, xy]),
    finish,
    toggle: ready ? toggle : () => {},
  });
  function fit(g: Grid) {
    const [[w, n], [e, s]] = g.bounds;
    p.map?.fitBounds(
      [
        [w, s],
        [e, n],
      ],
      { padding: 40, maxZoom: 18, duration: 320 },
      { fromViewer: true },
    );
  }
  function run(rows: Location[], r: number, custom?: number[]) {
    if (rows.length < 3) {
      warn("Select at least three locations with detections.");
      return;
    }
    job.current?.terminate();
    working(true);
    warn("");
    setPath([]);
    setMode("Manual");
    const worker = new Worker(new URL("./plume.worker.ts", import.meta.url), {
      type: "module",
    });
    job.current = worker;
    function end() {
      worker.terminate();
      working(false);
      job.current = null;
    }
    worker.onerror = () => {
      end();
      warn("Calculation failed. Reload and retry.");
    };
    worker.onmessage = ({ data }) => {
      end();
      if (data.error) {
        warn(data.error);
        return;
      }
      show(data.grid);
      updateCuts(custom ?? levels(data.grid));
      fit(data.grid);
    };
    worker.postMessage({
      inputs: rows.map(({ xy, value }) => ({ xy, value })),
      radius: r,
    });
  }
  useEffect(() => {
    try {
      const a = JSON.parse(localStorage.getItem(storage) ?? "[]");
      if (Array.isArray(a)) store(a);
    } catch {
      warn("Local saves are unavailable.");
    }
    return () => job.current?.terminate();
  }, []);
  useEffect(() => {
    job.current?.terminate();
    working(false);
    setPath([]);
    show(undefined);
    warn("");
    mark("");
    setMode("Manual");
    const prior = pending.current;
    if (
      prior &&
      ready &&
      prior.year === p.year &&
      prior.analyte === p.analyte &&
      JSON.stringify(prior.band) === JSON.stringify(p.band)
    ) {
      pending.current = null;
      select(prior.keys);
      rename(prior.name);
      paint(prior.style);
      search(prior.radius);
      run(
        p.locations.filter(
          (d) => prior.keys.includes(d.key) && d.value !== null,
        ),
        prior.radius,
        prior.cuts,
      );
    } else {
      select((old) => old.filter((k) => p.locations.some((d) => d.key === k)));
      rename("");
    }
  }, [p.locations, p.blocked, p.band, p.year, p.analyte]);
  useEffect(() => {
    if (!map) {
      job.current?.terminate();
      working(false);
      setPath([]);
      setMode("Manual");
      review.current?.close();
    }
  }, [map]);
  function persist(next: Saved[]) {
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      store(next);
      warn("");
    } catch {
      warn("Unable to write to this browser’s storage.");
    }
  }
  function save() {
    const title = name.trim();
    if (!title || !p.band) return;
    if (
      saved.some((m) => m.name === title) &&
      !confirm("Replace this saved plume?")
    )
      return;
    persist([
      {
        name: title,
        band: p.band,
        year: p.year,
        analyte: p.analyte,
        keys,
        radius,
        style,
        cuts,
      },
      ...saved.filter((m) => m.name !== title),
    ]);
  }
  function download() {
    const metadata = {
      source: "https://doi.org/10.5066/F7DN448N",
      version: "1.1",
      extent: "Convex hull and local support mask",
      non_detects: "Excluded",
      grid_nodes: [grid?.cols, grid?.rows],
      analyte: p.analyte,
      year: p.year,
      band: p.band,
      unit: "µmol/L",
      method: "IDW power 2",
      radius_m: radius,
      min_neighbors: 3,
      max_neighbors: 12,
      aggregation: "Highest detection per coordinate",
      cuts,
      style,
    };
    const features = [
      ...points.map((d) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: d.xy },
        properties: {
          ...d.row,
          status: d.reason,
          site: d.name,
          analyte: p.analyte,
          unit: metadata.unit,
        },
      })),
      ...curves.flatMap((c) =>
        c.lines.map((coordinates) => ({
          type: "Feature",
          geometry: { type: "LineString", coordinates },
          properties: {
            prediction: c.level,
            analyte: p.analyte,
            unit: metadata.unit,
          },
        })),
      ),
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [JSON.stringify({ type: "FeatureCollection", metadata, features })],
        { type: "application/geo+json" },
      ),
    );
    a.download = "SiteLens-" + p.analyte + "-" + p.year + ".geojson";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  const manual = text.split(",").map((v) => (v.trim() ? Number(v) : NaN));
  const valid =
    manual.length <= 12 &&
    manual.every(
      (n, i) => Number.isFinite(n) && n > 0 && (!i || n > manual[i - 1]),
    );
  const eligible = p.locations.filter((d) => d.value !== null).length;
  if (!p.planar)
    return (
      <button className="action" onClick={p.switchMap}>
        Open Plumes in 2D
      </button>
    );
  return (
    <div className={"plume" + (grid ? " built" : "")}>
      <strong>
        {p.analyte === "nitrate" ? "Nitrate" : "Chloride"} · {p.year}
      </strong>
      <p>{bandLabel(p.band)} · Peak detection per coordinate</p>
      {!ready && (
        <>
          <p>
            Choose a sampling year and a depth or elevation band.
            {p.blocked ? " The location class filter will be cleared." : ""}
          </p>
          <button
            className="action"
            onClick={() =>
              p.apply({
                year: p.year === "All years" ? "2016" : p.year,
                band: p.band ?? preset,
                analyte: p.analyte,
              })
            }
          >
            Use {p.year === "All years" ? "2016" : p.year} ·{" "}
            {bandLabel(p.band ?? preset)}
          </button>
          <small>Change the year above or set a band in Filters.</small>
        </>
      )}
      {ready && !grid && (
        <>
          <h3>Select locations</h3>
          <div className="pickModes">
            {["Polygon", "Rectangle", "Manual", "All"].map((m) => (
              <button
                key={m}
                aria-pressed={mode === m}
                onClick={() => {
                  warn("");
                  setPath([]);
                  if (m === "All") choose(p.locations.map((d) => d.key));
                  else setMode(m);
                }}
              >
                {m}
              </button>
            ))}
          </div>
          <p>
            {mode === "Manual"
              ? "Click a dot to add or remove it. Gray dots have no eligible detection."
              : mode === "Rectangle"
                ? "Click two opposite corners to add locations."
                : "Click the vertices, then click Finish or return to the first point."}
          </p>
          {mode !== "Manual" && (
            <div className="pickModes">
              <button onClick={() => choose(keys)}>Cancel</button>
              {mode === "Polygon" && (
                <button disabled={path.length < 3} onClick={() => finish(path)}>
                  Finish
                </button>
              )}
            </div>
          )}
          <strong>
            {points.length} selected · {inputs.length} eligible
          </strong>
          <small>{eligible} eligible in the network</small>
          {eligible < 3 && (
            <p role="alert">
              Too few detections. Choose another year or a wider band.
            </p>
          )}
        </>
      )}
      {ready && (
        <div className="plumeLinks">
          <button
            disabled={!points.length}
            onClick={() => review.current?.showModal()}
          >
            Review data
          </button>
          {grid ? (
            <button onClick={() => choose(keys)}>Edit locations</button>
          ) : (
            <button onClick={() => choose([])}>Clear</button>
          )}
        </div>
      )}
      {ready && !grid && (
        <>
          <p>Inverse distance weighting (IDW) · automatic extent</p>
          <details>
            <summary>Model settings</summary>
            <label>
              Search radius (m)
              <select
                disabled={busy}
                value={radius}
                onChange={(e) => search(+e.target.value)}
              >
                {[100, 250, 500, 750, 1000].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <p>
              Power 2 · nearest 3–12 detections within radius · convex hull
              mask. At most 280 cells on the long side.
            </p>
          </details>
          <button
            className="action"
            disabled={!map || inputs.length < 3 || busy || mode !== "Manual"}
            onClick={() => run(inputs, radius)}
          >
            {busy ? "Calculating…" : "Generate plume"}
          </button>
        </>
      )}
      {grid && (
        <>
          <strong>
            IDW · {inputs.length} locations · {radius} m
          </strong>
          <p>
            Modeled estimate · {grid.count.toLocaleString()} supported grid
            nodes. Blank areas lack support.
          </p>
          <button className="fitPlume" onClick={() => fit(grid)}>
            Fit plume
          </button>
          <div className="plumeRamp">
            {[...cuts, Infinity].map((v, i) => (
              <span key={i}>
                <i style={{ background: color(style, i, cuts.length) }} />
                {!cuts.length
                  ? "Single band"
                  : !i
                    ? "< " + v
                    : v === Infinity
                      ? "≥ " + cuts[i - 1]
                      : cuts[i - 1] + " – < " + v}
              </span>
            ))}
          </div>
          <small>Predicted {p.analyte} · µmol/L</small>
          {(["fill", "lines", "labels", "wells", "values"] as const).map(
            (k, i) => (
              <label className="plCheck" key={k}>
                <input
                  type="checkbox"
                  disabled={k === "labels" && !style.lines}
                  checked={style[k]}
                  onChange={() => paint({ ...style, [k]: !style[k] })}
                />
                {
                  [
                    "Filled surface",
                    "Contour lines",
                    "Contour labels",
                    "Sampling locations",
                    "Analytical results",
                  ][i]
                }
              </label>
            ),
          )}
          <label>
            Opacity · {style.opacity}%
            <input
              type="range"
              min={0}
              max={100}
              value={style.opacity}
              onChange={(e) => paint({ ...style, opacity: +e.target.value })}
            />
          </label>
          <label>
            Palette
            <select
              value={style.palette}
              onChange={(e) => paint({ ...style, palette: e.target.value })}
            >
              {Object.keys(palettes).map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label>
            Contour levels · µmol/L
            <input value={text} onChange={(e) => type(e.target.value)} />
          </label>
          {!valid && (
            <small>
              Use up to 12 increasing positive levels separated by commas.
            </small>
          )}
          <div className="plumeLinks">
            <button disabled={!valid} onClick={() => updateCuts(manual)}>
              Apply levels
            </button>
            <button onClick={() => updateCuts(levels(grid))}>Automatic</button>
          </div>
          {!curves.some((c) => c.lines.length) && (
            <p>No contours cross these levels.</p>
          )}
          <label>
            Plume name
            <input
              maxLength={64}
              value={name}
              onChange={(e) => rename(e.target.value)}
            />
          </label>
          <button className="action" disabled={!name.trim()} onClick={save}>
            Save plume
          </button>
          <button className="action" onClick={download}>
            Export GeoJSON
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {!!saved.length && (
        <>
          <h3>Saved in this browser</h3>
          {saved.map((m) => (
            <div className="plumeLinks" key={m.name}>
              <button
                disabled={!map}
                onClick={() => {
                  pending.current = m;
                  p.apply({ ...m, band: { ...m.band } });
                }}
              >
                {m.name}
              </button>
              <button
                onClick={() => {
                  if (confirm("Delete this plume?"))
                    persist(saved.filter((v) => v !== m));
                }}
              >
                Delete
              </button>
            </div>
          ))}
        </>
      )}
      <p>
        Exploratory only. Non-detects and missing results are excluded. The
        prediction extent is not a contamination boundary.
      </p>
      <dialog
        aria-label="Review plume inputs"
        className="reviewPlume"
        ref={review}
        onClose={() => mark("")}
      >
        <div className="row">
          <h2>Model inputs · {inputs.length} eligible</h2>
          <button onClick={() => review.current?.close()}>Done</button>
        </div>
        <p>
          {p.analyte} · {p.year} · {bandLabel(p.band)} · µmol/L. One peak
          detection per coordinate, latest date for ties. Only groundwater
          screens intersecting the band qualify. Exclusions can bias predictions
          high.
        </p>
        <table>
          <thead>
            <tr>
              {[
                "Select",
                "Site",
                "Depth (ft bgs)",
                "Sample",
                "Date",
                "Result",
                "Status",
              ].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {p.locations
              .filter((d) => selected.has(d.key) || !grid)
              .sort(
                (a, b) =>
                  Number(selected.has(b.key)) - Number(selected.has(a.key)),
              )
              .map((d) => (
                <tr
                  key={d.key}
                  onMouseEnter={() => mark(d.key)}
                  onMouseLeave={() => mark("")}
                >
                  <td>
                    <input
                      aria-label={"Include " + d.name}
                      type="checkbox"
                      disabled={!!grid}
                      checked={selected.has(d.key)}
                      onChange={() => toggle(d.key)}
                    />
                  </td>
                  <td>{d.name}</td>
                  <td>
                    {d.row?.interval_id?.split("/").slice(1).join("–") ?? "—"}
                  </td>
                  <td>{d.row?.sample_id ?? "—"}</td>
                  <td>{d.row?.sampled ?? "—"}</td>
                  <td>{d.row?.reported ?? "—"}</td>
                  <td>{selected.has(d.key) ? d.reason : "Not selected"}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </dialog>
    </div>
  );
}
