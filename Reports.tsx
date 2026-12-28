import { PresentationPicker } from "./studio/Presentation";
import type { Presentation } from "./studio/Cape";
import { Studio } from "./Studio";
import { Book } from "./Book";
import { clusters } from "./sheetPlan";
import { SiteLayer } from "./SiteLayer";
import {
  demos,
  defaults,
  storage,
  readLibrary,
  type Entry,
} from "./siteLibrary";
import { LngLatBounds as Bounds } from "maplibre-gl";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { Map as CanvasMap, MapMouseEvent } from "maplibre-gl";
import type { Screen } from "./Globe";
import type { XY } from "./plume";
import { central, rectangle, valid, contains } from "./reportingArea";
import { Figure, type Props } from "./Figure";

type Inputs = Props & {
  selection: ReturnType<typeof useSelection>;
  map: CanvasMap | null;
  switchMap: () => void;
  eligible?: Set<string>;
  allowed: Set<string> | null;
  filters: string;
};
const point = (s: Screen): XY => [s.longitude, s.latitude];
const key = (s: Screen) => String(point(s));
export function useSelection() {
  const ring = useState<XY[]>(central),
    changes = useState<Record<string, boolean>>({}),
    filtered = useState(false);
  return { ring, changes, filtered };
}
export function Reports(props: Inputs) {
  const { map, sites, screens, eligible, allowed } = props;
  const [ring, setRing] = props.selection.ring,
    [draft, draw] = useState<XY[]>([]),
    [mode, tool] = useState("Select"),
    [changes, edit] = props.selection.changes,
    [filtered, limit] = props.selection.filtered,
    [context, show] = useState(true),
    [boundary, outline] = useState(true),
    [labels, label] = useState(true),
    [padding, pad] = useState(1),
    [corner, moveCorner] = useState(-1),
    [revision, refresh] = useState(0);
  const [library, libraryMode] = useState(false),
    [saved, store] = useState(readLibrary),
    [template, reuse] = useState("");
  const [presentation, setPresentation] = useState<Presentation["style"]>();
  const initial = saved.find((e) => e.name === template)?.config;
  function persist(next: Entry[]) {
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      store(next);
      return true;
    } catch {
      return false;
    }
  }
  function save(e: Entry) {
    if (demos.some((d) => d.name === e.name))
      return "Choose a new name for your copy.";
    const existing = saved.find((d) => d.name === e.name);
    if (existing && !confirm("Replace saved setup " + e.name + "?"))
      return "Save cancelled.";
    const next = existing
      ? saved.map((d) => (d === existing ? e : d))
      : [...saved, e];
    return persist(next)
      ? "Saved on this browser."
      : "Browser storage unavailable.";
  }
  const pool = useMemo(
    () =>
      screens.filter(
        (s) =>
          ["W", "M", "C", "D"].includes(s.site_type) &&
          (!filtered ||
            ((!eligible || eligible.has(s.interval_id)) &&
              (!allowed || allowed.has(s.site_id)))),
      ),
    [screens, filtered, allowed, eligible],
  );
  const points = useMemo(
    () => [...new Map(pool.map((s) => [key(s), point(s)])).values()],
    [pool],
  );
  const shape = mode === "Select" ? ring : valid(draft) ? draft : [];
  const overrides = mode === "Polygon" || mode === "Rectangle" ? {} : changes;
  const area = useMemo(() => {
    const selected = pool.filter(
      (s) => overrides[key(s)] ?? contains(shape, point(s)),
    );
    const ids = new Set(selected.map((s) => s.interval_id));
    const coords = new Set(selected.map(key));
    const results = selected.reduce(
      (n, s) =>
        n +
        sites
          .get(s.site_id)!
          .rows.filter(
            (r) =>
              r.interval_id === s.interval_id &&
              r.sampled >= "1994" &&
              r.sampled < "2018",
          ).length,
      0,
    );
    return {
      source: "USGS Cape Cod v1.1",
      boundary: shape,
      changes,
      intervals: ids,
      selected,
      coords,
      results,
      filters: filtered ? props.filters : "",
      figure: { boundary, labels, padding },
    };
  }, [
    pool,
    changes,
    mode,
    shape,
    sites,
    filtered,
    props.filters,
    boundary,
    labels,
    padding,
  ]);
  function apply(r: XY[]) {
    setRing(r);
    draw([]);
    edit({});
    tool("Select");
  }
  const drawing = mode !== "Select";
  useEffect(() => {
    if (!map || library) return;
    const move = () => refresh((n) => n + 1);
    const click = (e: MapMouseEvent) => {
      const p = e.lngLat.toArray() as XY;
      if (mode === "Edit") {
        if (corner === -1)
          moveCorner(draft.findIndex((q) => map.project(q).dist(e.point) < 16));
        else {
          draw(draft.map((q, i) => (i === corner ? p : q)));
          moveCorner(-1);
        }
      } else if (mode === "Rectangle") {
        if (!draft.length) draw([p]);
        else {
          const r = rectangle(draft[0], p);
          if (valid(r)) apply(r);
        }
      } else if (mode === "Polygon") {
        draw([...draft, p]);
      } else {
        let nearest = "",
          distance = 14;
        for (const q of points) {
          if (!context && !area.coords.has(String(q))) continue;
          const d = map.project(q).dist(e.point);
          if (d < distance) {
            distance = d;
            nearest = String(q);
          }
        }
        if (nearest) edit({ ...changes, [nearest]: !area.coords.has(nearest) });
      }
    };
    map.on("move", move);
    map.on("resize", move);
    map.on("click", click);
    const canvas = map.getCanvas();
    canvas.style.cursor = "crosshair";
    const dbl = map.doubleClickZoom.isEnabled();
    map.doubleClickZoom.disable();
    return () => {
      map.off("move", move);
      map.off("resize", move);
      map.off("click", click);
      canvas.style.cursor = "";
      if (dbl) map.doubleClickZoom.enable();
    };
  }, [map, mode, draft, points, area, changes, corner, context, library]);
  const preset = ring === central && !Object.keys(changes).length && !filtered;
  function view() {
    if (!map) return;
    const { clientWidth: w, clientHeight: h } = map.getCanvas();
    apply(
      (
        [
          [0, 0],
          [w, 0],
          [w, h],
          [0, h],
        ] as XY[]
      ).map((p) => map.unproject(p).toArray() as XY),
    );
  }
  const project = (p: XY) => map!.project(p);
  const line = (drawing ? draft : ring)
    .map((p) => (map ? project(p) : null))
    .filter((p) => !!p);
  return (
    <Studio
      library={library}
      summary={
        library
          ? "Site layer · Saved settings and batch production"
          : area.coords.size +
            " locations · " +
            area.intervals.size +
            " intervals · " +
            (filtered ? "Map filters on" : "All records")
      }
    >
      <div className="areaButtons layerTabs">
        <button aria-pressed={!library} onClick={() => libraryMode(false)}>
          Draw & pick
        </button>
        <button aria-pressed={library} onClick={() => libraryMode(true)}>
          Site layer
        </button>
      </div>
      {saved.length > 0 && (
        <label>
          Reuse settings
          <select
            value={template}
            onChange={(e) => {
              const name = e.target.value;
              reuse(name);
              const c =
                saved.find((item) => item.name === name)?.config ?? defaults;
              setPresentation(
                saved.find((item) => item.name === name)?.config?.presentation,
              );
              label(c.labels);
              outline(c.boundary);
              pad(c.padding);
            }}
          >
            <option value="">Area defaults</option>
            {saved.map((e) => (
              <option key={e.name}>{e.name}</option>
            ))}
          </select>
        </label>
      )}
      {library ? (
        <SiteLayer
          map={map}
          sites={sites}
          screens={screens}
          initial={initial}
          saved={saved}
          save={save}
          remove={(name) => {
            if (!persist(saved.filter((e) => e.name !== name)))
              alert("Browser storage unavailable.");
            else if (name === template) reuse("");
          }}
        />
      ) : (
        <>
          <strong>1 · Reporting area</strong>
          {map ? (
            <>
              <div className="areaButtons">
                {["Rectangle", "Polygon"].map((m) => (
                  <button
                    key={m}
                    aria-pressed={mode === m}
                    onClick={() => {
                      draw([]);
                      tool(m);
                    }}
                  >
                    {m}
                  </button>
                ))}
                <button onClick={view}>Map view</button>
                <button
                  aria-pressed={!drawing && !ring.length}
                  onClick={() => apply([])}
                >
                  Pick wells
                </button>
                <button
                  aria-pressed={preset && !drawing}
                  onClick={() => {
                    limit(false);
                    apply(central);
                    map.fitBounds(
                      [central[0], central[3], central[4]].reduce(
                        (b, p) => b.extend(p),
                        new Bounds(),
                      ),
                      { padding: 65, maxZoom: 16 },
                    );
                  }}
                >
                  Central preset
                </button>
                <button
                  onClick={() => {
                    limit(true);
                    apply([]);
                    edit(
                      Object.fromEntries(
                        screens
                          .filter(
                            (s) =>
                              (!eligible || eligible.has(s.interval_id)) &&
                              (!allowed || allowed.has(s.site_id)),
                          )
                          .map((s) => [key(s), true]),
                      ),
                    );
                  }}
                >
                  Filter results
                </button>
                {!drawing && ring.length > 0 && (
                  <button
                    onClick={() => {
                      draw(ring);
                      moveCorner(-1);
                      tool("Edit");
                    }}
                  >
                    Edit boundary
                  </button>
                )}
              </div>
              {drawing ? (
                <>
                  <p>
                    {mode === "Edit"
                      ? corner < 0
                        ? "Click a vertex to move it."
                        : "Click its new position."
                      : mode === "Rectangle"
                        ? "Click two opposite corners."
                        : "Click vertices on the map. Finish to edit individual wells."}
                  </p>
                  {draft.length >= 3 && !valid(draft) && (
                    <p>Check for crossing edges or duplicate points.</p>
                  )}
                  <div className="areaButtons">
                    {mode === "Edit" ? (
                      <button
                        disabled={!valid(draft) || corner !== -1}
                        onClick={() => {
                          setRing(draft);
                          tool("Select");
                          draw([]);
                        }}
                      >
                        Apply edits
                      </button>
                    ) : (
                      <button onClick={() => draw(draft.slice(0, -1))}>
                        Undo point
                      </button>
                    )}
                    <button
                      onClick={() => {
                        draw([]);
                        tool("Select");
                      }}
                    >
                      Cancel
                    </button>
                    {mode === "Polygon" && (
                      <button
                        disabled={!valid(draft)}
                        onClick={() => apply(draft)}
                      >
                        Finish polygon
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <p>
                  {preset ? "Central monitoring area · " : ""}Click a well to
                  add or remove its coordinate. Zoom in for nearby wells.
                </p>
              )}
              {createPortal(
                <svg className="areaOverlay plot" data-revision={revision}>
                  {line.length > 1 && (
                    <polygon
                      points={line.map((p) => p.x + "," + p.y).join(" ")}
                      fill="#00cfbc24"
                      stroke="#00ffe4"
                      strokeWidth="3"
                      strokeDasharray="8 4"
                    />
                  )}
                  {points.map((p) => {
                    const on = area.coords.has(String(p));
                    if (!on && !context) return null;
                    const { x, y } = project(p);
                    return (
                      <circle
                        key={String(p)}
                        cx={x}
                        cy={y}
                        r={on ? 7 : 4}
                        fill={on ? "#00847b" : "#456073"}
                        stroke="white"
                        strokeWidth={on ? 2 : 1}
                        opacity={on ? 1 : 0.68}
                      />
                    );
                  })}
                  {drawing &&
                    line.map((p, i) => (
                      <circle
                        key={i}
                        cx={p.x}
                        cy={p.y}
                        r={mode === "Edit" && corner === i ? 10 : 5}
                        stroke="#007d78"
                        fill="white"
                      />
                    ))}
                </svg>,
                map.getContainer(),
              )}
            </>
          ) : (
            <button className="action" onClick={props.switchMap}>
              Select area in 2D
            </button>
          )}
          <label>
            <input
              type="checkbox"
              checked={filtered}
              onChange={(e) => limit(e.target.checked)}
            />{" "}
            Limit eligible intervals to map filters
          </label>
          <p>
            {filtered
              ? props.filters + " · Figure dates and chemistry are independent."
              : "All groundwater intervals · Map filters off"}
          </p>
          <label>
            <input
              type="checkbox"
              checked={context}
              onChange={(e) => show(e.target.checked)}
            />{" "}
            Show other wells while selecting
          </label>
          <div className="filterStats">
            <b>
              {area.coords.size}{" "}
              {area.coords.size === 1 ? "coordinate" : "coordinates"} ·{" "}
              {area.intervals.size}{" "}
              {area.intervals.size === 1 ? "interval" : "intervals"}
            </b>
            {area.results.toLocaleString()} results · 1994–2017
          </div>
          <strong data-stage="1">2 · Figure content</strong>
          <label>
            <input
              type="checkbox"
              checked={labels}
              onChange={(e) => label(e.target.checked)}
            />{" "}
            Analytical callouts
          </label>
          {!!ring.length && (
            <label>
              <input
                type="checkbox"
                checked={boundary}
                onChange={(e) => outline(e.target.checked)}
              />{" "}
              Reporting boundary
            </label>
          )}
          <strong data-stage="2">3 · Layout</strong>
          {labels && (
            <PresentationPicker value={presentation} change={setPresentation} />
          )}
          <label>
            Map context
            <select
              value={padding}
              onChange={(e) => pad(Number(e.target.value))}
            >
              <option value="1">Fit selection</option>
              <option value="1.25">25% wider</option>
              <option value="1.5">50% wider</option>
            </select>
          </label>
          <strong data-stage="3">4 · Review &amp; export</strong>
          {drawing ? (
            <p>Finish or cancel drawing to preview.</p>
          ) : !area.selected.length ? (
            <p>Select at least one groundwater location.</p>
          ) : (
            <Book
              sites={sites}
              save={save}
              areas={[
                {
                  name: "Selected area",
                  ring,
                  screens: area.selected,
                  filtered,
                  ids: [...area.intervals],
                  config: {
                    ...(initial ?? defaults),
                    ...area.figure,
                    presentation,
                  },
                },
              ]}
            >
              {labels &&
              clusters(area.selected, sites).length >
                ((initial?.analyte ?? "Both") === "Both" ? 12 : 15) ? null : (
                <Figure
                  key={template + JSON.stringify(presentation)}
                  initial={{ ...(initial ?? defaults), presentation }}
                  save={save}
                  sites={sites}
                  screens={area.selected}
                  boundary={ring}
                  preset={preset}
                  settings={area.figure}
                  filtered={filtered}
                />
              )}
            </Book>
          )}
        </>
      )}{" "}
    </Studio>
  );
}
