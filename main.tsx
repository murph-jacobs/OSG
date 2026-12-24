import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { Globe, type PathMode, type Screen } from "./Globe";
import { useMemo, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as maplibre from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "@fontsource-variable/inter";
import {
  Layers,
  Search,
  X,
  LocateFixed,
  FlaskConical,
  MapPin,
  ChevronDown,
  Database,
  SlidersHorizontal,
  Eye,
  EyeOff,
  Map as MapIcon,
  Satellite,
  ExternalLink,
} from "lucide-react";
import "./style.css";

maplibre.setWorkerUrl(workerUrl);
type Row = {
  site_id: string;
  interval_id: string | null;
  sample_id: string;
  sampled: string;
  analyte_id: string;
  reported: string;
  concentration: number | null;
  upper_bound: number | null;
};
type Site = {
  id: string;
  name: string;
  xy: [number, number];
  type: string;
  intervals: string[];
  rows: Row[];
};
const kinds: Record<string, string> = {
  W: "Monitoring well",
  M: "Multilevel sampler",
  D: "Direct push",
  C: "Multichannel tubing",
  A: "Gas vapor point",
  S: "Surface water",
};
const sites = new Map<string, Site>(),
  groups = new Map<string, Site[]>();
const colors = [
  "#32d6cc",
  "#9ddb62",
  "#ffda47",
  "#ff913c",
  "#fa5262",
  "#b19afb",
  "#aeb9c3",
];
const labels = [
  "< 50",
  "50 – < 100",
  "100 – < 250",
  "250 – < 500",
  "≥ 500",
  "Below limit only",
  "No result",
];
function peak(rows: Row[]) {
  return Math.max(-2, ...rows.map((r) => r.concentration ?? -1));
}
function color(n: number) {
  return colors[
    n === -2
      ? 6
      : n === -1
        ? 5
        : [50, 100, 250, 500, Infinity].findIndex((t) => n < t)
  ];
}
const format = (date: string) =>
  new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
function Chart({ rows }: { rows: Row[] }) {
  const times = rows.map((r) => Date.parse(r.sampled)),
    first = times[0],
    last = times.at(-1)!;
  const max = Math.max(
    ...rows.map((r) => r.concentration ?? r.upper_bound!),
    1,
  );
  const ceiling = Math.ceil(max / 10) * 10;
  const points = rows.map((r, i) => ({
    x: first === last ? 161 : 36 + (248 * (times[i] - first)) / (last - first),
    y: 106 - (94 * (r.concentration ?? r.upper_bound!)) / ceiling,
    r,
  }));
  return (
    <svg
      className="plot"
      viewBox="0 0 298 132"
      aria-label="Measured concentration by sampling date"
    >
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <path
            d={"M36 " + (12 + i * 47) + "h248"}
            stroke="#dce3e6"
            strokeDasharray="3 3"
          />
          <text x="30" textAnchor="end" y={16 + i * 47}>
            {(ceiling * (2 - i)) / 2}
          </text>
        </g>
      ))}
      {points.map(({ x, y, r }, i) => {
        const p = points[i - 1];
        return (
          <g key={r.sample_id}>
            {p && p.r.concentration !== null && r.concentration !== null && (
              <line
                x1={p.x}
                y1={p.y}
                x2={x}
                y2={y}
                stroke="#008986"
                strokeWidth="2"
              />
            )}
            <circle
              cx={x}
              cy={y}
              r="3.2"
              fill={r.concentration === null ? "white" : "#008986"}
              stroke={r.concentration === null ? "#8352c5" : "white"}
              strokeWidth="1.2"
            >
              <title>
                {format(r.sampled)} · {r.reported} µmol/L
              </title>
            </circle>
          </g>
        );
      })}
      {[...new Set([first, (first + last) / 2, last])].map((t, i) => (
        <text
          key={t}
          x={first === last ? 160 : 36 + 124 * i}
          y="127"
          textAnchor="middle"
        >
          {new Date(t).getUTCFullYear()}
        </text>
      ))}
    </svg>
  );
}
type Water = {
  site_id: string;
  measured: string;
  depth_ft: number;
  elevation_ft_ngvd29: number;
};
const waterBySite = new Map<string, Water[]>();

function Profile({
  site,
  depth,
  filter,
  year,
  onPick,
}: {
  site: Site;
  depth?: string;
  filter: (s: Site) => Row[];
  year: string;
  onPick: (s: Site, d: string) => void;
}) {
  const neighbors = groups.get(String(site.xy))!;
  const entries = neighbors
    .flatMap((s) => {
      const rows = filter(s);
      return (s.intervals.length ? s.intervals : [""]).map((d) => {
        const [, top, bottom] = d.split("/").map(Number);
        const value = peak(rows.filter((r) => (r.interval_id ?? "") === d));
        return {
          s,
          d,
          top,
          bottom,
          value,
          active: site === s && d === (depth ?? ""),
        };
      });
    })
    .sort((a, b) => (a.top ?? Infinity) - (b.top ?? Infinity));
  const water = waterBySite
    .get(site.id)
    ?.filter((w) => year === "All years" || w.measured.startsWith(year))
    .at(-1);
  const floor =
    Math.ceil(
      Math.max(10, water?.depth_ft ?? 0, ...entries.map((e) => e.bottom ?? 0)) /
        10,
    ) * 10;
  const selected = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const row = selected.current;
    if (row && row.parentElement)
      row.parentElement.scrollTop =
        row.offsetTop -
        row.parentElement.clientHeight / 2 +
        row.clientHeight / 2;
  }, [site, depth]);
  return (
    <div className="profile">
      <div className="row">
        <strong>Depth profile</strong>
        <small>
          {neighbors.length} {neighbors.length === 1 ? "site" : "sites"} ·{" "}
          {entries.filter((e) => e.d).length} intervals
        </small>
      </div>
      <div className="row units">
        <small>ft below land surface</small>
        <small>Peak · µmol/L</small>
      </div>
      <div className="profileBody">
        <div className="ruler">
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <span key={t} style={{ top: t * 100 + "%" }}>
              {floor * t}
            </span>
          ))}
          {entries.map(
            ({ s, d, top, bottom, value, active }) =>
              d && (
                <button
                  key={d}
                  aria-label={s.name + " " + top + " to " + bottom + " ft"}
                  title={s.name + " · " + top + "–" + bottom + " ft"}
                  aria-pressed={active}
                  onClick={() => onPick(s, d)}
                  style={{
                    top: (top / floor) * 100 + "%",
                    height: ((bottom - top) / floor) * 100 + "%",
                    background: color(value),
                  }}
                />
              ),
          )}
          {water && water.depth_ft >= 0 && (
            <div
              className="waterline"
              style={{ top: (water.depth_ft / floor) * 100 + "%" }}
            />
          )}
        </div>
        <div className="ports">
          {entries.map(({ s, d, top, bottom, value, active }) => (
            <button
              key={d || s.id}
              ref={active ? selected : null}
              aria-pressed={active}
              onClick={() => onPick(s, d)}
            >
              <i style={{ background: color(value) }} />
              <div>
                {d ? top + "–" + bottom : "Unknown depth"}
                <small>{s.name}</small>
              </div>
              <b>
                {value === -2
                  ? "No data"
                  : value === -1
                    ? "Below limit"
                    : value}
              </b>
            </button>
          ))}
        </div>
      </div>
      {water ? (
        <p className="water">
          Water level · {format(water.measured)}
          <br />
          {Math.abs(water.depth_ft)} ft {water.depth_ft < 0 ? "above" : "below"}{" "}
          land · {water.elevation_ft_ngvd29} ft NGVD29
        </p>
      ) : (
        <p>No water level for this site and period.</p>
      )}
    </div>
  );
}

let screens: Screen[] = [];
let surfaceSites: Site[] = [];
function App() {
  const [pathMode, setPathMode] = useState<PathMode>("uniform");
  const [measured, setMeasured] = useState(false);
  const [width, setWidth] = useState(1.5),
    [alpha, setAlpha] = useState(28),
    [missing, setMissing] = useState(false),
    [censored, setCensored] = useState(true),
    [markers, setMarkers] = useState(false),
    [grid, setGrid] = useState(true);

  const [three, mode] = useState(false),
    [scale, stretch] = useState(6),
    [opacity, fade] = useState(53),
    [levels, showWater] = useState(false),
    [view, setView] = useState("Oblique"),
    [focus, move] = useState(0);
  function camera(v: string) {
    setView(v);
    move((x) => x + 1);
    if (v === "Underground") fade(0);
    else if (opacity === 0) fade(53);
  }

  const [id, select] = useState("413818070323706"),
    [interval, setIntervalId] = useState(""),
    [analyte, setAnalyte] = useState("nitrate"),
    [year, setYear] = useState("All years"),
    [search, setSearch] = useState(""),
    [visible, show] = useState(true),
    [sat, setSat] = useState(true),
    [open, toggle] = useState(innerWidth > 760),
    [ready, loaded] = useState(false),
    [error, warn] = useState("");
  const map = useRef<maplibre.Map | null>(null);
  const site = sites.get(id);
  const depth = interval || site?.intervals[0];
  const filter = (s: Site) =>
    s.rows.filter(
      (r) =>
        r.analyte_id === analyte &&
        (year === "All years" || r.sampled.startsWith(year)),
    );
  const results = useMemo(
    () =>
      new Map(
        screens.map((i) => {
          const s = sites.get(i.site_id)!;
          const value = peak(
            filter(s).filter((r) => r.interval_id === i.interval_id),
          );
          return [i.interval_id, { value, color: color(value), name: s.name }];
        }),
      ),
    [year, analyte],
  );
  const waters = useMemo(() => {
    const values = new Map<string, number>();
    for (const [id, rows] of waterBySite) {
      const w = rows
        .filter((r) => year === "All years" || r.measured.startsWith(year))
        .at(-1);
      if (w) values.set(id, w.elevation_ft_ngvd29);
    }
    return values;
  }, [year]);
  const history = site
    ? filter(site).filter((r) => !depth || r.interval_id === depth)
    : [];
  const latest = history.at(-1);
  const selectedScreen = screens.find((s) => s.interval_id === depth);
  function choose(s?: Site, fly = false) {
    select(s?.id || "");
    const best = s
      ? filter(s).sort(
          (a, b) => (b.concentration ?? -1) - (a.concentration ?? -1),
        )[0]
      : undefined;
    setIntervalId(best?.interval_id || "");
    setSearch("");
    if (three && fly)
      camera(view === "Underground" && s?.intervals.length ? view : "Oblique");
    if (s && fly)
      map.current?.flyTo({
        center: s.xy,
        zoom: 15,
        duration: 700,
        offset: innerWidth <= 760 ? [0, -innerHeight * 0.15] : [0, 0],
      });
    if (innerWidth <= 760) toggle(false);
  }
  useEffect(() => {
    if (three) return;
    let m: maplibre.Map;
    try {
      m = new maplibre.Map({
        container: "map",
        center: site?.xy ?? [-70.542, innerWidth <= 760 ? 41.63 : 41.636],
        zoom: 12.85,
        maxZoom: 19,
        style: {
          version: 8,
          sources: {},
          layers: [
            {
              id: "ground",
              type: "background",
              paint: { "background-color": "#354f54" },
            },
          ],
        },
        attributionControl: false,
      });
    } catch {
      warn("WebGL unavailable. Enable hardware acceleration to use the map.");
      return;
    }
    map.current = m;
    m.addControl(
      new maplibre.NavigationControl({ showCompass: false }),
      "bottom-right",
    );
    m.addControl(new maplibre.ScaleControl(), "bottom-left");
    m.on("load", () => {
      m.addSource("network", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      m.addLayer({
        id: "dots",
        source: "network",
        type: "circle",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 3, 15, 7],
          "circle-color": ["get", "color"],
          "circle-stroke-width": 1.2,
          "circle-stroke-color": "white",
        },
      });
      m.on("click", "dots", (e) =>
        choose(sites.get(e.features![0].properties.id)),
      );
      m.on(
        "mouseenter",
        "dots",
        () => (m.getCanvas().style.cursor = "pointer"),
      );
      m.on("mouseleave", "dots", () => (m.getCanvas().style.cursor = ""));
      loaded(true);
    });
    m.on("error", (e) => {
      if ("sourceId" in e && e.sourceId === "base")
        warn("Some basemap tiles failed. Try switching basemaps.");
    });
    return () => {
      m.remove();
      map.current = null;
    };
  }, [three]);
  useEffect(() => {
    if (!ready) return;
    const m = map.current!;
    warn("");
    if (m.getLayer("base")) {
      m.removeLayer("base");
      m.removeSource("base");
    }
    m.addSource("base", {
      type: "raster",
      tiles: [
        import.meta.env.DEV
          ? "/tiles/" + (sat ? "sat" : "street") + "/{z}/{x}/{y}"
          : sat
            ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            : "https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
      ],
      tileSize: 256,
      maxzoom: 18,
    });
    m.addLayer(
      {
        id: "base",
        type: "raster",
        source: "base",
        paint: {
          "raster-brightness-max": sat ? 0.84 : 1,
          "raster-saturation": sat ? -0.28 : 0,
        },
      },
      "dots",
    );
  }, [ready, sat]);
  useEffect(() => {
    if (!ready) return;
    const source = map.current!.getSource("network") as maplibre.GeoJSONSource;
    const features = Array.from(groups.values(), (g) => {
      const best = g
        .map((s) => ({ s, n: peak(filter(s)) }))
        .sort((a, b) => b.n - a.n)[0];
      return {
        type: "Feature" as const,
        geometry: { type: "Point" as const, coordinates: best.s.xy },
        properties: { id: best.s.id, color: color(best.n) },
      };
    });
    source.setData({
      type: "FeatureCollection",
      features: visible ? features : [],
    });
  }, [ready, analyte, year, visible]);
  useEffect(() => {
    if (!ready || !site || !visible) return;
    const el = document.createElement("div");
    el.className = "selected";
    const pin = new maplibre.Marker({ element: el })
      .setLngLat(site.xy)
      .addTo(map.current!);
    return () => {
      pin.remove();
    };
  }, [ready, site, visible]);
  const matches = search
    ? [...sites.values()]
        .filter((s) =>
          (s.name + " " + s.id).toLowerCase().includes(search.toLowerCase()),
        )
        .slice(0, 8)
    : [];
  const title = analyte === "nitrate" ? "Nitrate" : "Chloride";
  return (
    <>
      <header>
        <b className="brand">
          <Layers size={31} />
          OSG
        </b>
        <span className="project">
          Cape Cod <small>Massachusetts</small>
        </span>
        <div className="tabs modes">
          {["2D", "3D"].map((v, i) => (
            <button
              key={v}
              className={three === !!i ? "active" : ""}
              onClick={() => {
                if (three !== !!i) {
                  loaded(false);
                  warn("");
                  mode(!!i);
                }
              }}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="search">
          <Search />
          <input
            aria-label="Find site"
            placeholder="Search site name or ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches.length) choose(matches[0], true);
              if (e.key === "Escape") setSearch("");
            }}
          />
          {search && (
            <>
              <button onClick={() => setSearch("")}>
                <X />
              </button>
              <section>
                {matches.map((s) => (
                  <button key={s.id} onClick={() => choose(s, true)}>
                    {s.name}
                    <small>{s.id}</small>
                  </button>
                ))}
                {!matches.length && "No matching sites"}
              </section>
            </>
          )}
        </div>
        <a
          href="https://doi.org/10.5066/F7DN448N"
          target="_blank"
          rel="noreferrer"
        >
          <Database />
          USGS data
          <ExternalLink size={14} />
        </a>
      </header>
      <main>
        {three ? (
          <Globe
            surfaceSites={surfaceSites}
            screens={screens}
            site={id}
            selected={depth}
            scale={scale}
            opacity={opacity}
            levels={levels}
            visible={visible}
            sat={sat}
            results={results}
            pathMode={pathMode}
            measured={measured}
            width={width}
            alpha={alpha}
            missing={missing}
            censored={censored}
            markers={markers}
            grid={grid}
            water={waters}
            view={view}
            focus={focus}
            onPick={(s, d) => {
              select(s);
              setIntervalId(d);
              if (innerWidth <= 760) toggle(false);
            }}
          />
        ) : (
          <div id="map" />
        )}
        <section className="filters">
          <div className="row">
            <button onClick={() => toggle(!open)}>
              <SlidersHorizontal />
              Map layers <ChevronDown />
            </button>
            <button aria-label="Toggle network" onClick={() => show(!visible)}>
              {visible ? <Eye /> : <EyeOff />}
            </button>
          </div>
          {open && (
            <>
              <hr />
              {three && (
                <div className="controls">
                  <div className="tabs">
                    {["Network", "Oblique", "Underground"].map((v) => (
                      <button
                        key={v}
                        disabled={!depth && v === "Underground"}
                        className={view === v ? "active" : ""}
                        onClick={() => camera(v)}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                  <label>
                    Terrain opacity · {opacity}%
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={opacity}
                      onChange={(e) => fade(+e.target.value)}
                    />
                  </label>
                  <label>
                    Vertical scale · {scale}×
                    <input
                      type="range"
                      min="1"
                      max="20"
                      value={scale}
                      onChange={(e) => stretch(+e.target.value)}
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={levels}
                      onChange={(e) => showWater(e.target.checked)}
                    />{" "}
                    Water levels · latest per well
                  </label>
                  <label>
                    Interval display
                    <select
                      value={measured ? "length" : "symbol"}
                      onChange={(e) => setMeasured(e.target.value === "length")}
                    >
                      <option value="symbol">Uniform markers</option>
                      <option value="length">Measured lengths</option>
                    </select>
                  </label>
                  <p>
                    {measured
                      ? "Screen lengths follow the vertical scale."
                      : "Markers show interval centers."}
                  </p>
                  <label>
                    Path display
                    <select
                      value={pathMode}
                      onChange={(e) => setPathMode(e.target.value as PathMode)}
                    >
                      <option value="uniform">Uniform</option>
                      <option value="scientific">Scientific</option>
                      <option value="chemistry">Chemistry only</option>
                    </select>
                  </label>
                  <p>
                    {pathMode === "uniform"
                      ? "Solid guides group depths at each location. They don’t indicate casing."
                      : pathMode === "scientific"
                        ? "Solid paths show wells. Dashes group other sampling depths."
                        : "Sampling intervals shown without paths."}
                  </p>
                  <details className="geometry">
                    <summary>Well display</summary>
                    <label>
                      Symbol width · {width}×
                      <input
                        type="range"
                        min=".5"
                        max="5"
                        step=".25"
                        value={width}
                        onChange={(e) => setWidth(+e.target.value)}
                      />
                    </label>
                    <label>
                      Path opacity · {alpha}%
                      <input
                        type="range"
                        min="0"
                        max="100"
                        disabled={pathMode === "chemistry"}
                        value={alpha}
                        onChange={(e) => setAlpha(+e.target.value)}
                      />
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={missing}
                        onChange={(e) => setMissing(e.target.checked)}
                      />{" "}
                      Show missing results
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={censored}
                        onChange={(e) => setCensored(e.target.checked)}
                      />{" "}
                      Include non-detects
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={markers}
                        onChange={(e) => setMarkers(e.target.checked)}
                      />{" "}
                      Surface markers
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={grid}
                        onChange={(e) => setGrid(e.target.checked)}
                      />{" "}
                      Underground elevation grid
                    </label>
                  </details>
                  <p>
                    {view === "Underground" && depth
                      ? "Drag to orbit the interval · scroll to zoom"
                      : "Drag to pan · scroll to zoom · Ctrl + drag to orbit"}
                  </p>
                  <hr />
                </div>
              )}
              <div className="label">Analyte</div>
              <div className="tabs">
                {["nitrate", "chloride"].map((a) => (
                  <button
                    key={a}
                    className={a === analyte ? "active" : ""}
                    onClick={() => setAnalyte(a)}
                  >
                    {a}
                  </button>
                ))}
              </div>
              <label>
                Sampling year
                <select value={year} onChange={(e) => setYear(e.target.value)}>
                  {[
                    "All years",
                    ...Array.from({ length: 24 }, (_, i) => String(2017 - i)),
                  ].map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              </label>
              <hr />
              <strong>
                Peak {analyte} <small>µmol/L</small>
              </strong>
              {labels.map((l, i) => (
                <div className="legend" key={l}>
                  <i style={{ background: colors[i] }} />
                  {l}
                </div>
              ))}
              <p>
                {three
                  ? "Peak per interval · blue water levels"
                  : "Highest detection across all depths at each coordinate."}
              </p>
              <hr />
              <div className="count">
                <MapPin />
                1,735 sites · 376 coordinates
              </div>
            </>
          )}
        </section>
        <div className="base">
          <button onClick={() => setSat(!sat)}>
            {sat ? <MapIcon /> : <Satellite />}
            {sat ? "Street map" : "Satellite"}
          </button>
          <button
            title="Fit monitoring network"
            onClick={() =>
              three
                ? camera("Network")
                : map.current?.fitBounds(
                    [
                      [-70.574, 41.577],
                      [-70.513, 41.697],
                    ],
                    { padding: 50 },
                  )
            }
          >
            <LocateFixed />
          </button>
        </div>
        {error && <div className="error">{error}</div>}
        {site && (
          <section key={String(site.xy)} className="info">
            <div className="row">
              <strong>
                <MapPin />
                {kinds[site.type]}
              </strong>
              <button aria-label="Close inspector" onClick={() => choose()}>
                <X />
              </button>
            </div>
            <h2>{site.name}</h2>
            <small>USGS {id}</small>
            {three && (
              <p>
                {selectedScreen
                  ? "Elevation · " +
                    selectedScreen.top_m_ngvd29.toFixed(2) +
                    " to " +
                    selectedScreen.bottom_m_ngvd29.toFixed(2) +
                    " m NGVD29"
                  : "Surface only · interval unavailable"}
              </p>
            )}
            {three &&
              depth &&
              ((!history.length && !missing) ||
                (!censored && peak(history) === -1)) && (
                <p className="notice">
                  Interval hidden ·{" "}
                  {history.length
                    ? "Non-detects disabled"
                    : "No " +
                      analyte +
                      " result for " +
                      (year === "All years" ? "any year" : year)}
                  .{" "}
                  <button
                    onClick={() =>
                      history.length ? setCensored(true) : setMissing(true)
                    }
                  >
                    Show {history.length ? "non-detects" : "missing results"}
                  </button>
                </p>
              )}
            <Profile
              site={site}
              depth={depth}
              filter={filter}
              year={year}
              onPick={(s, d) => {
                select(s.id);
                setIntervalId(d);
                if (three && view === "Network") camera("Oblique");
              }}
            />
            <hr />
            <div className="row">
              <strong>
                <FlaskConical />
                {title}
              </strong>
              <small>{history.length} results</small>
            </div>
            {latest ? (
              <>
                <h1>
                  {latest.reported} <small>µmol/L</small>
                </h1>
                <small>Latest result {format(latest.sampled)}</small>
                <Chart rows={history} />
                {history.some((r) => r.upper_bound !== null) && (
                  <p>○ Open circles show reporting limits.</p>
                )}
                <details>
                  <summary>Sample records</summary>
                  {history
                    .slice()
                    .reverse()
                    .map((r) => (
                      <p key={r.sample_id}>
                        {r.sampled} · {r.reported} µmol/L
                        <br />
                        Sample {r.sample_id}
                      </p>
                    ))}
                </details>
              </>
            ) : (
              <p>No {analyte} result for this selection.</p>
            )}
          </section>
        )}
        <footer>
          {sat
            ? "Imagery © Esri and contributors"
            : "© OpenStreetMap contributors © CARTO"}{" "}
          · {three ? "CesiumJS" : "MapLibre"}
        </footer>
      </main>
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
async function start() {
  const [geo, intervals, rows, water] = await Promise.all(
    [
      "locations.geojson",
      "screen_interval.json",
      "result.json",
      "water_level.json",
    ].map(async (f) =>
      (await fetch(import.meta.env.BASE_URL + "cape/" + f)).json(),
    ),
  );
  for (const f of geo.features) {
    const s: Site = {
      id: f.id,
      name: f.properties.name.replace(/ +/g, " "),
      type: f.properties.site_type,
      xy: f.geometry.coordinates,
      intervals: [],
      rows: [],
    };
    sites.set(s.id, s);
    const key = String(s.xy);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(s);
  }
  for (const w of water) {
    if (!waterBySite.has(w.site_id)) waterBySite.set(w.site_id, []);
    waterBySite.get(w.site_id)!.push(w);
  }
  screens = intervals;
  for (const i of intervals)
    sites.get(i.site_id)!.intervals.push(i.interval_id);
  for (const r of rows) sites.get(r.site_id)!.rows.push(r);
  surfaceSites = Array.from(sites.values()).filter((s) => !s.intervals.length);
  root.render(<App />);
}
start().catch(() =>
  root.render("Unable to load Cape Cod data. Check the ingestion build."),
);
