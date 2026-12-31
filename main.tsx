import { Science } from "./Science";
import { FlightStudio } from "./FlightStudio";
import {ChemistryCard, ChemistryPreview, type CardController, type CardHover} from "./ChemistryCard";
import { HeadOverlay, HeadControls } from "./GroundwaterLayer";
import { initialHeads, savedHeads, survey } from "./groundwater";
import {viewLayers, applyLayers} from "./viewLayers";
import { QualifierGuide } from "./QualifierGuide";
import { SampleKey } from "./SampleKey";
import { sampleShape, sprite } from "./sampleTypes";
import { Cutaway, useCut, drawFootprint } from "./Cutaway";
import { combined } from "./twin";
import { HeightCard } from "./HeightCard";
import { intervalHeight } from "./vertical";
import { CameraTools } from "./CameraTools";
import { setLand, useLand } from "./Land";
import { GeoSection } from "./GeoSection";
import { intervalHeight as sectionRef } from "./vertical";
import { MapStudio, OverlayBadge } from "./MapStudio";
import {
  useBasemap,
  choose as pickBasemap,
  tint,
  attribution,
  bindPlanar,
  localBox,
} from "./liveBasemap";
import { DatasetIdentity, MapHome } from "./DatasetIdentity";
import { Reports, useSelection } from "./Reports";
import { FileText } from "lucide-react";
import { Intelligence, Launcher, type Investigation } from "./Intelligence";
import { Sparkles } from "lucide-react";
import { Filters } from "./Filters";
import {
  query,
  describe,
  inPeriod,
  type Criteria,
  type Scenario,
} from "./criteria";
import { Waves, TrendingUp } from "lucide-react";
import type { IntervalSymbols } from "./trendDisplay";
import { TrendChart } from "./TrendChart";
import type { Trend } from "./trends";
import { Trends } from "./Trends";
import { Plumes } from "./Plumes";
import { Bookmark, Route, Scan, ScanLine, HelpCircle } from "lucide-react";

import {
  Depth,
  Views,
  overlaps,
  bandLabel,
  type Band,
  type BookmarkView,
  type CameraLink,
} from "./Explore";
import { Library, defaults, type Pin, type Snapshot } from "./SavedSections";
import { Section } from "./Section";
import { projectSection, type XY } from "./sectionData";
import { Transect } from "./Transect";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { Globe, type PathMode, type Screen } from "./Globe";
import { useMemo, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as maplibre from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "@fontsource-variable/inter";
import {
  Link2,
  Link2Off,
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
import "./explore.css";
import "./shell.css";
import { classify, initialStyle, Symbology } from "./Symbology";
import {
  Maximize,
  Minimize,
  PanelRightOpen,
  PanelRightClose,
} from "lucide-react";

maplibre.setWorkerUrl(workerUrl);
type Row = {
  site_id: string;
  interval_id: string | null;
  sample_id: string;
  sample_time: string | null;
  event_id: string;
  sampled: string;
  analyte_id: string;
  reported: string;
  qualifier: string | null;
  reporting_limit: number | null;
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
function labDetails(r: Row) {
  const status = r.upper_bound !== null ? "Non-detect" : "Detected";
  const limit = r.reporting_limit === null ? "not provided" : r.reporting_limit + " µmol/L";
  return status + (r.qualifier ? " (" + r.qualifier + ")" : "") + " · RL " + limit;
}

function bounds(rows: Row[]) {
  return [...new Set(rows.map((r) => r.reported))].join(" / ");
}

const demoLegend = classify([], initialStyle);
function peak(rows: Row[]) {
  return Math.max(-2, ...rows.map((r) => r.concentration ?? -1));
}
const format = (date: string) =>
  new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
function Stats({ rows }: { rows: Row[] }) {
  const v = rows
      .flatMap((r) => (r.concentration === null ? [] : [r.concentration]))
      .sort((a, b) => a - b),
    n = v.length;
  return (
    <div className="stats">
      {["Detections", "Min", "Median", "Peak"].map((label, i) => (
        <div key={label}>
          <small>{label}</small>
          <b>
            {[
              n + " / " + rows.length,
              v[0],
              n
                ? +(
                    0.5 *
                    (v[Math.floor(n / 2)] + v[Math.floor((n - 1) / 2)])
                  ).toPrecision(6)
                : null,
              v.at(-1),
            ][i] ?? "—"}
          </b>
        </div>
      ))}
      <small>Detected concentrations only · µmol/L</small>
    </div>
  );
}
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
                {format(r.sampled)} · {r.reported} µmol/L · {labDetails(r)}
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
  preview,
  symbols,
  rate,
  eligible,
  color,
  site,
  depth,
  filter,
  year,
  onPick,
}: {
  preview?: CardHover;
  symbols?: IntervalSymbols;
  rate: boolean;
  site: Site;
  eligible?: Set<string>;
  depth?: string;
  color: (n: number) => string;
  filter: (s: Site) => Row[];
  year: string;
  onPick: (s: Site, d: string) => void;
}) {
  function cardEvents(s: Site,d:string){
    return preview ? {
      onPointerEnter:(e:React.PointerEvent)=>{if(e.pointerType!=="touch")preview(e,s.id,d)},
      onPointerLeave:()=>preview(),
      onBlur:()=>preview(),
      onFocus:(e:React.FocusEvent)=>{if(e.target.matches(":focus-visible")){
        const r=e.target.getBoundingClientRect();
        preview({clientX:r.left,clientY:r.top},s.id,d);
      }},
    } : {};
  }
  const neighbors = groups
    .get(String(site.xy))!
    .filter((s) => !eligible || s.intervals.some((d) => eligible.has(d)));
  const entries = neighbors
    .flatMap((s) => {
      const rows = filter(s);
      return (s.intervals.length ? s.intervals : [""])
        .filter((d) => !eligible || eligible.has(d))
        .map((d) => {
          const [, top, bottom] = d.split("/").map(Number);
          const interval = rows.filter((r) => (r.interval_id ?? "") === d);
          const value = peak(interval);
          return {
            s,
            d,
            top,
            bottom,
            value,
            limitText: value === -1 ? bounds(interval) : "",
            active: site === s && d === (depth ?? ""),
          };
        });
    })
    .sort((a, b) => (a.top ?? Infinity) - (b.top ?? Infinity));
  const water = waterBySite
    .get(site.id)
    ?.filter((w) => inPeriod(w.measured, year))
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
        <small>
          {symbols ? (rate ? "µmol/L/year" : "Trend") : "Peak or bound · µmol/L"}
        </small>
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
                  title={preview?undefined:s.name + " · " + top + "–" + bottom + " ft"}
                  aria-pressed={active}
                  {...cardEvents(s,d)} onClick={() => {preview?.();onPick(s, d)}}
                  style={{
                    top: (top / floor) * 100 + "%",
                    height: ((bottom - top) / floor) * 100 + "%",
                    background: symbols
                      ? (symbols.get(d)?.color ?? "#cfd8dd")
                      : color(value),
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
          {entries.map(({ s, d, top, bottom, value, limitText, active }) => (
            <button
              key={d || s.id}
              ref={active ? selected : null}
              aria-pressed={active}
              {...cardEvents(s,d)} onClick={() => {preview?.();onPick(s, d)}}
            >
              <i
                style={{
                  background: symbols
                    ? (symbols.get(d)?.color ?? "#cfd8dd")
                    : color(value),
                }}
              />
              <div>
                {d ? top + "–" + bottom : "Unknown depth"}
                <small>{s.name}</small>
              </div>
              <b>
                {symbols
                  ? (symbols.get(d)?.short ?? "Off")
                  : value === -2
                    ? "No data"
                    : value === -1
                      ? limitText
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
const noSurfaceSites: Site[] = [];
function App() {
  const baseState = useBasemap();
  const sat = baseState.choice !== "carto" && baseState.choice !== "street";
  const [pathMode, setPathMode] = useState<PathMode>("uniform");
  const [measured, setMeasured] = useState(false);
  const [width, setWidth] = useState(1.5),
    [alpha, setAlpha] = useState(28),
    [missing, setMissing] = useState(false),
    [censored, setCensored] = useState(true),
    [markers, setMarkers] = useState(false),
    [grid, setGrid] = useState(true);
  const [labelMode, setLabelMode] = useState("Selected only");
  const [gridMode, setGridMode] = useState("depth-ft");

  const [layout, mode] = useState("2D");
  const split = layout === "Split",
    three = layout !== "2D",
    planar = layout !== "3D";
  const [linked, link] = useState(true);
  const [investigation, startInvestigation] = useState<Investigation>();
  const tools = [
    "Map",
    "Filters",
    "Sections",
    "Analysis",
    "Intelligence",
    "Reports",
    "Views",
  ] as const;
  const [trending, setTrending] = useState(false);
  const [tool, setTool] = useState<(typeof tools)[number]>(() => {
    try {
      if (localStorage.getItem("sitelens.tool") === "Plumes") return "Analysis";
      return (
        tools.find((t) => t === localStorage.getItem("sitelens.tool")) ?? "Map"
      );
    } catch {
      return "Map";
    }
  });
  const [quiet, setQuiet] = useState(false);
  const help = useRef<HTMLDialogElement>(null);
  const [details, inspect] = useState(innerWidth >= 1100);
  const [ratio, divide] = useState(50);
  const [aim, point] = useState<{
    xy: [number, number];
    zoomFactor?: number;
    survey?: boolean;
    spotlight?: boolean;
  }>();
  const [scale, stretch] = useState(6),
    [opacity, fade] = useState(53),
    [levels, showWater] = useState(false),
    [view, setView] = useState("Oblique"),
    [focus, move] = useState(0);
  const previousLand = useRef<{ markers: boolean; opacity: number } | null>(
    null,
  );
  const lastSurface = useRef(53);
  const landSettings = useLand();
  const [heads, setHeads] = useState(initialHeads);
  const [locateSurvey, locate] = useState<string>();
  function leaveSurface() {
    const old = previousLand.current;
    if (old) {
      if (opacity === 100) fade(old.opacity || 53);
      setMarkers(old.markers);
      previousLand.current = null;
    }
    if (view === "Surface" || combined(view)) setView("Oblique");
  }
  function openSurface() {
    previousLand.current ??= { markers, opacity };
    if (!three) {
      edit(false);
      loaded(false);
      mode("3D");
    }
    point(undefined);
    setView("Surface");
    move((x) => x + 1);
    setMarkers(true);
    fade(100);
  }
  function perspective(name: string) {
    if (name === "Surface") {
      setLand({ terrain: true });
      openSurface();
      return;
    }
    if (combined(name)) {
      if (name === "Cutaway" && !cut.active) beginCut();
      if (view === "Surface") leaveSurface();
      setLand({ terrain: true });
      setGridMode("navd88-" + gridMode.split("-")[1]);
      point(undefined);
      setView(name);
      move((x) => x + 1);
      fade(name === "Cutaway" ? 100 : 35);
      return;
    }
    camera(name === "Overview" ? "Network" : name);
  }
  function frameSurvey() {
    camera("Oblique");
    fade(15);
    point({ xy: [survey[0].xy[0], survey[0].xy[1]], survey: true });
  }
  function camera(v: string) {
    if (combined(view) && !combined(v)) setLand({ terrain: false });
    if (view === "Surface") {
      leaveSurface();
      setLand({ terrain: false });
    }
    point(undefined);
    setView(v);
    move((x) => x + 1);
    if (v === "Underground") {
      if (view !== "Underground" && view !== "Surface" && opacity > 0)
        lastSurface.current = opacity;
      fade(0);
    } else if (opacity === 0) fade(lastSurface.current);
  }

  const [id, select] = useState("413818070323706"),
    [interval, setIntervalId] = useState(""),
    [analyte, setAnalyte] = useState("nitrate"),
    [year, setYear] = useState("All years"),
    [search, setSearch] = useState(""),
    [visible, show] = useState(true),
    [grayBase, setGrayBase] = useState(false),
    [open, toggle] = useState(() => {
      try {
        return (
          innerWidth > 760 && localStorage.getItem("sitelens.tool") !== "closed"
        );
      } catch {
        return innerWidth > 760;
      }
    }),
    [ready, loaded] = useState(false),
    [error, warn] = useState("");
  const [sectionName, setSectionName] = useState("");
  const [settings, setSettings] = useState(defaults);
  const [pins, setPins] = useState<Pin[]>([]);
  const [line, saveLine] = useState<XY[]>([]);
  const [section, showSection] = useState(false);
  const [radius, setRadius] = useState(100);
  const [band, setBand] = useState<Band>();
  const [criteria, setCriteria] = useState<Criteria>({});
  const [paused, pause] = useState<Scenario>();
  const [draw, setDraw] = useState("");
  const matchesData = useMemo(
    () => query(sites, criteria, year, analyte),
    [criteria, year, analyte],
  );
  const limited = year !== "All years" || describe(criteria).some(Boolean);
  const network = useMemo(
    () => (band ? screens.filter((s) => overlaps(band, s)) : screens),
    [band],
  );
  const sliced = useMemo(
    () =>
      limited
        ? network.filter((s) => matchesData.intervals.has(s.interval_id))
        : network,
    [limited, network, matchesData],
  );
  const eligible = useMemo(
    () =>
      band || limited ? new Set(sliced.map((s) => s.interval_id)) : undefined,
    [sliced, band, limited],
  );
  const bandIds = useMemo(
    () => new Set(network.map((s) => s.interval_id)),
    [network],
  );
  const projected = useMemo(() => projectSection(line, sliced), [line, sliced]);
  const included = useMemo(
    () => projected.rows.filter((s) => s.offset <= radius),
    [projected, radius],
  );
  const corridor = useMemo(
    () => (line.length ? new Set(included.map((s) => s.site_id)) : undefined),
    [included, line],
  );
  const [editing, edit] = useState(false);
  const panel = open && !quiet && !editing;
  const [trendResults, setTrendResults] = useState<Trend[]>();
  const [rate, setRate] = useState(false);
  const [symbols, setSymbols] = useState<IntervalSymbols>();
  const trendActive =
    !!trendResults && tool === "Analysis" && trending && !editing;
  useEffect(() => {
    if (!panel || tool !== "Filters" || !planar) setDraw("");
  }, [panel, tool, planar]);
  const trendMap = trendActive && planar;
  const intervalSymbols = trendActive ? symbols : undefined;
  const modeling =
    tool === "Analysis" && !trending && (panel || quiet) && planar;
  const showTrendMethod=trendActive || (tool==="Analysis" && panel && trending);
  function activate(next: typeof tool) {
    setQuiet(false);
    setTool(next);
    const expand = quiet || !open || next !== tool;
    toggle(expand);
    try {
      localStorage.setItem("sitelens.tool", expand ? next : "closed");
    } catch {}
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        editing ||
        document.querySelector(".fullscreen") ||
        document.querySelector("dialog[open]") ||
        (e.target as Element)?.closest("input,select,textarea")
      )
        return;
      if (e.key === "Escape") {
        if (quiet) setQuiet(false);
        else if (!aim?.spotlight) toggle(false);
      }
      if (e.key.toLowerCase() === "f") setQuiet((v) => !v);
      if (e.key === "/") {
        e.preventDefault();
        document.querySelector<HTMLInputElement>(".search input")?.focus();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [quiet, editing, aim]);

  const map = useRef<maplibre.Map | null>(null);
  const site = sites.get(id);
  const selectable = trendActive ? bandIds : eligible;
  const depth =
    interval && (!selectable || selectable.has(interval))
      ? interval
      : site?.intervals.find((i) => !selectable || selectable.has(i));
  const outside =
    !!site && !!band && !site.intervals.some((d) => bandIds.has(d));
  const filter = (s: Site) =>
    s.rows.filter(
      (r) =>
        matchesData.rows.has(r) &&
        (!band || (!!r.interval_id && bandIds.has(r.interval_id))),
    );
  const [style, changeStyle] = useState(initialStyle);
  const [active, isolate] = useState<number | null>(null);
  const [hover, highlight] = useState<number | null>(null);
  const [pane, resizePane] = useState(0),
    [full, fullscreen] = useState(false);
  const expanded = full || pane > 0;
  useEffect(() => {
    if (!site || editing || (split && !details)) fullscreen(false);
  }, [site, editing, split, details]);
  const coordinates = useMemo(
    () =>
      Array.from(groups.values())
        .map((g) =>
          eligible
            ? g.filter(
                (s) =>
                  s.intervals.some((d) => eligible.has(d)) ||
                  (!band &&
                    !s.intervals.length &&
                    matchesData.locations.has(s.id)),
              )
            : g,
        )
        .filter((g) => g.length)
        .map((g) => ({
          g,
          best: g
            .map((s) => ({ s, n: peak(filter(s)) }))
            .sort((a, b) => b.n - a.n)[0],
        })),
    [eligible, matchesData, band],
  );
  const plumeData = useMemo(
    () =>
      Array.from(groups.values())
        .map((g) =>
          band ? g.filter((s) => s.intervals.some((d) => bandIds.has(d))) : g,
        )
        .filter((g) => g.length)
        .map((g) => {
          const ground = g.filter((s) => ["W", "M", "C", "D"].includes(s.type));
          const row = ground
            .flatMap((s) =>
              s.rows
                .filter(
                  (r) =>
                    r.analyte_id === analyte &&
                    inPeriod(r.sampled, year) &&
                    r.interval_id &&
                    bandIds.has(r.interval_id),
                )
                .map((r) => ({ name: s.name, ...r })),
            )
            .sort(
              (a, b) =>
                (b.concentration ?? -1) - (a.concentration ?? -1) ||
                b.sampled.localeCompare(a.sampled),
            )[0];
          const xy = g[0].xy;
          return {
            xy,
            key: String(xy),
            name: row?.name ?? g[0].name,
            value: row?.concentration ?? null,
            row,
            reason: !ground.length
              ? "Not groundwater"
              : !row
                ? "No result"
                : row.concentration === null
                  ? "Below limit only"
                  : "Included",
          };
        }),
    [band, bandIds, year, analyte],
  );
  const legend = useMemo(
    () =>
      classify(
        coordinates.map((c) => c.best.n),
        style,
      ),
    [coordinates, style],
  );
  const { labels, colors, color } = legend;
  const allowed = useMemo(
    () =>
      active === null && !eligible
        ? null
        : new Set(
            coordinates.flatMap(({ g, best }) =>
              active === null || legend.index(best.n) === active
                ? g.map((s) => s.id)
                : [],
            ),
          ),
    [coordinates, legend, active, eligible],
  );
  const nearby =
    outside &&
    coordinates.find(({ g }) => String(g[0].xy) === String(site.xy))?.best.s;
  const filtered = !!site && !!allowed && !allowed.has(site.id);
  const sectionRows = useMemo(
    () => (allowed ? included.filter((s) => allowed.has(s.site_id)) : included),
    [included, allowed],
  );
  const locationScreens = useMemo(
    () => (allowed ? sliced.filter((s) => allowed.has(s.site_id)) : sliced),
    [allowed, sliced],
  );
  const shownSurface = useMemo(
    () =>
      allowed ? surfaceSites.filter((s) => allowed.has(s.id)) : surfaceSites,
    [allowed],
  );
  useEffect(() => {
    if (!open) highlight(null);
  }, [open]);
  useEffect(() => {
    if (!full) return;
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") fullscreen(false);
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [full]);
  const results = useMemo(
    () =>
      new Map(
        network.map((i) => {
          const s = sites.get(i.site_id)!;
          const interval = filter(s).filter((r) => r.interval_id === i.interval_id);
          const value = peak(interval);
          return [
            i.interval_id,
            {
              value,
              limitText: value === -1 ? bounds(interval) + " µmol/L" : undefined,
              factor: legend.factor(legend.index(value)),
              color: color(value),
              name: s.name,
            },
          ];
        }),
      ),
    [legend, network, matchesData],
  );
  // Keep the coordinate-derived breaks fixed. A location peak must never
  // decide which intervals qualify for the depth view.
  const byInterval = three && view !== "Surface" && !trendActive && !modeling;
  const intervalScale = useMemo(() => {
    const counts = legend.labels.map(() => 0);
    for (const s of sliced)
      counts[legend.index(results.get(s.interval_id)!.value)]++;
    return { ...legend, counts };
  }, [legend, sliced, results]);
  const intervalFilter = byInterval ? active : null;
  const shownScreens = useMemo(
    () =>
      intervalFilter === null
        ? locationScreens
        : sliced.filter(
            (s) =>
              legend.index(results.get(s.interval_id)!.value) ===
              intervalFilter,
          ),
    [intervalFilter, locationScreens, sliced, legend, results],
  );
  const matchingIds = useMemo(
    () =>
      intervalFilter === null
        ? undefined
        : new Set(shownScreens.map((s) => s.interval_id)),
    [intervalFilter, shownScreens],
  );
  const intervalSites = useMemo(
    () => new Set(shownScreens.map((s) => s.site_id)),
    [shownScreens],
  );
  const coordinateCount =
    active === null ? coordinates.length : (legend.counts[active] ?? 0);
  const waterRecords = useMemo(() => {
    const values = new Map<string, Water>();
    for (const [id, rows] of waterBySite) {
      const w = rows.filter((r) => inPeriod(r.measured, year)).at(-1);
      if (w) values.set(id, w);
    }
    return values;
  }, [year]);
  const waters = useMemo(
    () =>
      new Map([...waterRecords].map(([id, w]) => [id, w.elevation_ft_ngvd29])),
    [waterRecords],
  );
  const history = site
    ? filter(site).filter((r) => !depth || r.interval_id === depth)
    : [];
  const latest = history.at(-1);
  const terrain = aim?.spotlight ? Math.min(12, opacity) : opacity;
  const trend = trendActive
    ? trendResults?.find((t) => t.id === depth)
    : undefined;
  const selectedScreen = screens.find((s) => s.interval_id === depth);
  const cut = useCut(three && view === "Cutaway", site?.xy);
  function beginCut() {
    const xy =
      (three ? cut.read.current?.() : undefined) ??
      map.current?.getCenter().toArray() ??
      site?.xy;
    cut.begin(xy);
  }
  useEffect(() => {
    const m = map.current;
    if (!split || !ready || !m || !cut.active) return;
    return drawFootprint(m, cut);
  }, [split, ready, cut.active, cut.opening, cut.placing]);
  useEffect(() => {
    if (!split || !ready || !cut.active) return;
    const m = map.current;
    if (!m) return;
    const size = Math.max(
      cut.opening.width,
      cut.opening.shape === "Rectangle" ? cut.opening.height : 0,
    );
    const box = m.getContainer();
    m.jumpTo(
      {
        center: cut.opening.xy,
        zoom: Math.log2(
          (58500 * Math.min(box.clientWidth, box.clientHeight)) / (size * 1.8),
        ),
      },
      { fromViewer: true },
    );
  }, [split, ready, cut.active, cut.opening]);
  function bestInterval(s?: Site) {
    const best = s
      ? filter(s).sort(
          (a, b) => (b.concentration ?? -1) - (a.concentration ?? -1),
        )[0]
      : undefined;
    return best?.interval_id || "";
  }
  const title = analyte === "nitrate" ? "Nitrate" : "Chloride";
  const reporting = panel && tool === "Reports";
  const [flight, setFlight] = useState(false);
  const [cards,setCards]=useState(true);
  const cardRef=useRef<CardController["current"]>(null);
  const previewRef=useRef<CardHover>(()=>{});
  const cardsOn=cards&&!editing&&!modeling&&!draw&&!reporting&&!trendActive;
  function cardData(s:Site,d?:string) {
    return {name:s.name,kind:kinds[s.type],title,interval:d,
      rows:filter(s).filter(r=>!d||r.interval_id===d),water:waterRecords.get(s.id),color};
  }
  previewRef.current=(e,id,d)=>{
    const s=id?sites.get(id):undefined;
    if(!cardsOn||!s||!e){cardRef.current?.(null);return}
    const target=d??bestInterval(s);
    cardRef.current?.({x:e.clientX,y:e.clientY,data:cardData(s,target||s.intervals.find(i=>!selectable||selectable.has(i)))});
  };
  function choose(s?: Site, fly = false) {
    select(s?.id || "");
    setIntervalId(bestInterval(s));
    setSearch("");
    if (three && fly && !cut.active)
      camera(
        (view === "Underground" || combined(view)) && s?.intervals.length
          ? view
          : "Oblique",
      );
    if (s && fly && !cut.active)
      map.current?.flyTo(
        {
          center: s.xy,
          zoom: 15,
          duration: 700,
          offset:
            !split && innerWidth <= 760 ? [0, -innerHeight * 0.15] : [0, 0],
        },
        { fromViewer: true },
      );
    if (split || innerWidth < 1120) toggle(false);
    setQuiet(false);
  }
  // MapLibre installs listeners once. Always use the current year and analyte.
  const pickMap = useRef<(s: Site) => void>(() => {});
  pickMap.current = (s) => {
    if (editing || modeling || draw) return;
    choose(s);
    if(cardsOn&&split)inspect(true);
    if (split && linked && !cut.active)
      point({ xy: s.xy, spotlight: !!s.intervals.length });
  };
  function fromGlobe(id: string, d: string) {
    if (trendActive || (cardsOn&&split)) inspect(true);
    select(id);
    setIntervalId(d);
    const s = sites.get(id);
    if (split && linked && s && !cut.active)
      map.current?.easeTo(
        { center: s.xy, duration: 300 },
        { fromViewer: true },
      );
    if (split || innerWidth < 1120) toggle(false);
    setQuiet(false);
  }
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    const resize = new ResizeObserver(() => m.resize({ fromViewer: true }));
    resize.observe(m.getContainer());
    // Follow gestures at the user's current 3D scale. Camera moves caused
    // by search, resize or a 3D pick must never echo back into Cesium.
    let lastZoom = m.getZoom();
    let lastCenter = m.getCenter();
    const track = (e: maplibre.MapLibreEvent) => {
      const center = m.getCenter();
      const current = m.getZoom();
      if (
        current === lastZoom &&
        center.lng === lastCenter.lng &&
        center.lat === lastCenter.lat
      )
        return;
      lastCenter = center;
      const zoomFactor = 2 ** (lastZoom - current);
      lastZoom = current;
      if (
        split &&
        linked &&
        !("fromViewer" in e) &&
        !(
          "originalEvent" in e &&
          e.originalEvent instanceof Event &&
          e.originalEvent.type === "resize"
        )
      ) {
        point({ xy: center.toArray(), zoomFactor });
      }
    };
    if (split) m.on("move", track);
    return () => {
      resize.disconnect();
      m.off("move", track);
    };
  }, [split, ready, linked, view]);
  useEffect(() => {
    if (ready) map.current?.resize();
  }, [split, ready, details, pane, full, site]);
  useEffect(() => {
    if (!planar) return;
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
    let releaseBase: (() => void) | undefined;
    m.on("load", () => {
      m.addSource("network", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });
      m.addLayer({
        id: "dots",
        filter: ["==", ["get", "shape"], "circle"],
        source: "network",
        type: "circle",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            11,
            ["*", 3, ["get", "factor"]],
            15,
            ["*", 7, ["get", "factor"]],
          ],
          "circle-color": ["get", "color"],
          "circle-opacity": ["get", "opacity"],
          "circle-stroke-opacity": ["get", "opacity"],
          "circle-stroke-width": [
            "case",
            ["get", "inside"],
            3,
            ["get", "stroke"],
          ],
          "circle-stroke-color": [
            "case",
            ["get", "inside"],
            "#ffe385",
            ["get", "outline"],
          ],
        },
      });
      // Signed-distance icon keeps class colors and halos data-driven at every zoom.
      for (const shape of [
        "square",
        "diamond",
        "triangle",
        "cross",
        "other",
      ] as const)
        m.addImage("well-" + shape, sprite(shape), { sdf: true });
      m.addLayer({
        id: "squares",
        filter: ["!=", ["get", "shape"], "circle"],
        source: "network",
        type: "symbol",
        layout: {
          visibility: "none",
          "icon-image": ["concat", "well-", ["get", "shape"]],
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
          "icon-size": [
            "interpolate",
            ["linear"],
            ["zoom"],
            11,
            ["*", 3 / 16, ["get", "factor"]],
            15,
            ["*", 7 / 16, ["get", "factor"]],
          ],
        },
        paint: {
          "icon-color": ["get", "color"],
          "icon-opacity": ["get", "opacity"],
          "icon-halo-color": [
            "case",
            ["get", "inside"],
            "#ffe385",
            ["get", "outline"],
          ],
          "icon-halo-width": ["case", ["get", "inside"], 3, ["get", "stroke"]],
        },
      });
      m.on("mousemove",["dots","squares"],e=>{
        if(!e.originalEvent.buttons)previewRef.current(e.originalEvent,e.features?.[0].properties.id);
      });
      m.on("mouseleave",["dots","squares"],()=>previewRef.current());
      m.on("movestart",()=>previewRef.current());
      m.on("click", ["dots", "squares"], (e) =>
        pickMap.current(sites.get(e.features![0].properties.id)!),
      );
      m.on(
        "mouseenter",
        ["dots", "squares"],
        () => (m.getCanvas().style.cursor = "pointer"),
      );
      m.on(
        "mouseleave",
        ["dots", "squares"],
        () => (m.getCanvas().style.cursor = ""),
      );
      releaseBase = bindPlanar(m, false);
      loaded(true);
    });
    return () => {
      releaseBase?.();
      m.remove();
      map.current = null;
    };
  }, [planar]);
  useEffect(() => {
    const m = map.current;
    if (!ready || !m?.getLayer("base")) return;
    tint(m, modeling && grayBase, sat);
  }, [ready, sat, modeling, grayBase, baseState.revision, baseState.tone]);
  useEffect(() => {
    if (!ready) return;
    const source = map.current!.getSource("network") as maplibre.GeoJSONSource;
    const features = coordinates
      .filter(({ best }) => !allowed || allowed.has(best.s.id))
      .map(({ g, best }) => {
        const index = legend.index(best.n);
        const inside =
          !!corridor && !editing && g.some((s) => corridor.has(s.id));
        return {
          type: "Feature" as const,
          geometry: { type: "Point" as const, coordinates: best.s.xy },
          properties: {
            id: best.s.id,
            shape:
              baseState.points.shape === "type"
                ? sampleShape(best.s.type)
                : baseState.points.shape,
            color: color(best.n),
            inside,
            index,
            factor:
              (legend.factor(index) * style.size * baseState.points.size) /
              10000,
            stroke: style.stroke,
            outline: style.outline,
            opacity:
              (style.opacity / 100) *
              (corridor && !editing && !inside ? 0.25 : 1),
          },
        };
      });
    source.setData({
      type: "FeatureCollection",
      features: visible ? features : [],
    });
  }, [
    ready,
    coordinates,
    legend,
    allowed,
    visible,
    corridor,
    editing,
    baseState.points.size,
    baseState.points.shape,
  ]);
  useEffect(() => {
    if (!ready) return;
    for (const prop of [
      "circle-opacity",
      "circle-stroke-opacity",
      "icon-opacity",
    ] as const)
      map.current!.setPaintProperty(
        prop === "icon-opacity" ? "squares" : "dots",
        prop,
        hover === null || active !== null
          ? ["get", "opacity"]
          : ["case", ["==", ["get", "index"], hover], 1, 0.12],
      );
  }, [ready, hover, active]);
  const selection = useSelection();
  useEffect(() => {
    if (!ready) return;
    for (const id of ["dots", "squares"])
      map.current!.setLayoutProperty(
        id,
        "visibility",
        reporting || modeling || trendMap ? "none" : "visible",
      );
    if (reporting || modeling || trendMap || !site || !visible || filtered)
      return;
    const el = document.createElement("div");
    el.className = "selected";
    const pin = new maplibre.Marker({ element: el })
      .setLngLat(site.xy)
      .addTo(map.current!);
    return () => {
      pin.remove();
    };
  }, [
    ready,
    site,
    visible,
    filtered,
    reporting,
    modeling,
    trendMap,
    baseState.points.shape,
  ]);
  const matches = search
    ? [...sites.values()]
        .filter((s) =>
          (s.name + " " + s.id).toLowerCase().includes(search.toLowerCase()),
        )
        .slice(0, 8)
    : [];
  const showMissing =
    criteria.status === "Missing" || missing || active === labels.length - 1;
  const showCensored =
    criteria.status === "Non-detect" ||
    censored ||
    active === labels.length - 2;
  const chemistry = (
    <>
      {" "}
      <div className="tabs">
        {["nitrate", "chloride"].map((a) => (
          <button
            key={a}
            className={a === analyte ? "active" : ""}
            onClick={() => {
              setAnalyte(a);
              isolate(null);
            }}
          >
            {a}
          </button>
        ))}
      </div>
      <label>
        <select
          aria-label="Sampling year"
          value={year}
          onChange={(e) => {
            setYear(e.target.value);
            isolate(null);
          }}
        >
          {[
            "All years",
            ...(year.includes("–") ? [year] : []),
            ...Array.from({ length: 24 }, (_, i) => String(2017 - i)),
          ].map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </label>
    </>
  );
  const analysisInputs = (
    <div className="analysisInputs">
      <h3>{trending ? "Mann–Kendall" : "Plume modeling"}</h3>
      <label>
        Contaminant
        <select
          value={analyte}
          onChange={(e) => {
            setAnalyte(e.target.value);
            isolate(null);
          }}
        >
          <option value="nitrate">Nitrate</option>
          <option value="chloride">Chloride</option>
        </select>
      </label>
      {trending ? (
        <div>
          Time span <strong>Full history</strong>
        </div>
      ) : (
        <label>
          Sampling year
          <select
            aria-label="Model year"
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              isolate(null);
            }}
          >
            {[
              "All years",
              ...(year.includes("–") ? [year] : []),
              ...Array.from({ length: 24 }, (_, i) => String(2017 - i)),
            ].map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
      )}
      <span>Vertical range</span>
      <Depth
        analysis
        band={band}
        change={slice}
        count={network.length}
        screens={screens}
      />
    </div>
  );
  const clamp = (x: number) => divide(Math.max(30, Math.min(70, x)));
  const stacked = () => window.matchMedia("(max-width: 760px)").matches;
  const globe: CameraLink = useRef({});
  const pending = useRef<BookmarkView["map"]>(undefined);
  const [restores, refresh] = useState(0);
  useEffect(() => {
    if (ready && pending.current && map.current) {
      map.current.jumpTo(pending.current, { fromViewer: true });
      pending.current = undefined;
    }
  }, [ready, restores]);
  useEffect(() => {
    const m = map.current;
    if (!locateSurvey || !ready || !planar || !m) return;
    const target = survey.find(w => w.id === locateSurvey);
    if (target) {
      m.jumpTo({ center: [target.xy[0], target.xy[1]], zoom: 17.5 });
      locate(undefined);
      return;
    }
    const bounds = new maplibre.LngLatBounds();
    for (const w of survey) bounds.extend([w.xy[0], w.xy[1]]);
    const pad = Math.min(55, m.getContainer().clientWidth / 6, m.getContainer().clientHeight / 7);
    m.fitBounds(bounds, { duration: 0, padding: { top: pad, bottom: pad*2, left: pad, right: pad }, maxZoom: 17 }, { fromViewer: true });
    locate(undefined);
  }, [locateSurvey, ready, planar]);
  const [homeFocus, setHomeFocus] = useState(-1);
  function recoverMap() {
    // Navigation only. In particular, leave class isolation, criteria,
    // sampling period and any paused filter scenario intact.
    pending.current = undefined;
    globe.current.pending = undefined;
    previousLand.current = null;
    lastSurface.current = 53;
    cut.reset();
    setLand({ terrain: false });
    point(undefined);
    setView("Network");
    setHomeFocus(focus + 1);
    move(focus + 1);
    stretch(6);
    fade(53);
    show(true);
    setMarkers(true);
    setCensored(true);
    link(true);
    divide(50);
    fullscreen(false);
    setQuiet(false);
    const m = map.current;
    if (m) {
      m.stop();
      m.fitBounds(
        [
          [-70.574, 41.577],
          [-70.533, 41.647],
        ],
        { padding: 25, bearing: 0, pitch: 0, duration: 0, linear: true },
        { fromViewer: true },
      );
    }
  }
  function capture(): BookmarkView {
    const m = map.current;
    return {
      layout,
      view,
      scale,
      opacity: terrain,
      linked,
      ratio,
      id,
      interval: depth ?? "",
      criteria,
      paused,
      year,
      analyte,
      style,
      active,
      band,
      sat,
      basemap: baseState.choice,
      baseOpacity: baseState.opacity,
      map: m
        ? {
            center: m.getCenter().toArray(),
            zoom: m.getZoom(),
            pitch: m.getPitch(),
            bearing: m.getBearing(),
          }
        : undefined,
      display: {
        heads,
        context: viewLayers(landSettings, baseState, cut),
        visible, grayBase, levels, markers, grid, gridMode, labelMode,
        pathMode, measured, width, alpha, missing, censored,
      },
      pose: three ? globe.current.capture?.() : undefined,
    };
  }
  function restoreView(v: BookmarkView) {
    if (v.layout === "3D" || !planar) loaded(false);
    locate(undefined);
    setHeads(savedHeads(v.display?.heads));
    pending.current = v.map;
    globe.current.pending = v.pose;
    refresh((n) => n + 1);
    mode(v.layout);
    if (v.display) {
      const d = v.display;
      previousLand.current = null;
      applyLayers(d.context, cut);
      show(d.visible);
      setGrayBase(d.grayBase);
      showWater(d.levels);
      setMarkers(d.markers);
      setGrid(d.grid);
      setGridMode(d.gridMode);
      setLabelMode(d.labelMode);
      setPathMode(d.pathMode);
      setMeasured(d.measured);
      setWidth(d.width);
      setAlpha(d.alpha);
      setMissing(d.missing);
      setCensored(d.censored);
    } else if (combined(v.view)) {
      setLand({ terrain: true });
    } else if (v.view === "Surface") {
      setLand({ terrain: true });
      setMarkers(true);
    } else if (view === "Surface" || combined(view)) {
      leaveSurface();
      setLand({ terrain: false });
    }
    setView(v.view);
    stretch(v.scale);
    fade(v.opacity);
    link(v.linked);
    divide(v.ratio);
    select(v.id);
    setIntervalId(v.interval);
    setYear(v.year);
    setCriteria(v.criteria ?? {});
    pause(v.paused);
    setAnalyte(v.analyte);
    changeStyle(v.style);
    isolate(v.active);
    setBand(v.band);
    if (!v.display) {
      pickBasemap(v.basemap ?? (v.sat ? "esri" : "carto"), v.baseOpacity ?? 100);
      show(true);
    }
    point(undefined);
    move((n) => n + 1);
    toggle(false);
    fullscreen(false);
  }
  function slice(v?: Band) {
    setBand(v);
    isolate(null);
    point(undefined);
    highlight(null);
  }
  function resetFilters() {
    slice();
    setCriteria({});
    pause(undefined);
    setDraw("");
    setYear("All years");
    show(true);
  }
  const scenario: Scenario = { criteria, year, band, active, style, analyte };
  function applyFilters(v: Scenario) {
    setDraw("");
    pause(undefined);
    setYear(v.year);
    setBand(v.band);
    setCriteria(v.criteria);
    setAnalyte(v.analyte);
    changeStyle(v.style);
    isolate(v.active);
    point(undefined);
  }
  function review() {
    showSection(false);
    edit(false);
    inspect(false);
    setQuiet(false);
    setTool("Filters");
    toggle(true);
  }
  const patch = (v: Criteria) => {
    setCriteria(v);
    isolate(null);
  };
  const chips = describe(criteria);
  const clearParts = [
    { min: undefined, max: undefined },
    { status: undefined },
    { samples: undefined },
    { wells: undefined },
    { area: undefined, shape: undefined },
  ];
  const count =
    chips.filter(Boolean).length +
    Number(!!band) +
    Number(active !== null) +
    Number(year !== "All years");
  const locations = matchingIds
    ? new Set(shownScreens.map((s) => s.longitude + "," + s.latitude)).size
    : coordinateCount;
  const observations = useMemo(
    () =>
      [...sites.values()].reduce(
        (n, s) =>
          n +
          (matchingIds
            ? filter(s).filter(
                (r) => r.interval_id && matchingIds.has(r.interval_id),
              ).length
            : !allowed || allowed.has(s.id)
              ? filter(s).length
              : 0),
        0,
      ),
    [allowed, matchesData, bandIds, matchingIds],
  );
  const totals =
    shownScreens.length.toLocaleString() +
    " of " +
    screens.length.toLocaleString() +
    " intervals";
  const indicator = (count > 0 || paused) && (
    <div className="filterStrip" role="region" aria-label="Filter status">
      <button onClick={review}>
        <b>
          {count
            ? trendActive || modeling
              ? "Exploration filtered"
              : "Filtered"
            : "Filters paused"}
        </b>{" "}
        · {totals}
      </button>
      <div className="filterChips">
        {!section && trendActive && (
          <strong>Trends · full history · {bandLabel(band)}</strong>
        )}
        {!section && modeling && (
          <strong>Plumes · year & vertical range only</strong>
        )}
        {band && (
          <button
            className="chip"
            title="Clear depth band"
            onClick={() => slice()}
          >
            {bandLabel(band)} ×
          </button>
        )}
        {year !== "All years" && (
          <button
            onClick={() => {
              setYear("All years");
              isolate(null);
            }}
          >
            {year} ×
          </button>
        )}
        {active !== null && (
          <button title="Show all classes" onClick={() => isolate(null)}>
            {byInterval ? "Interval peak" : "Peak"} {labels[active]} ×
          </button>
        )}
        {chips.map(
          (label, i) =>
            label && (
              <button
                key={i}
                onClick={() => patch({ ...criteria, ...clearParts[i] })}
              >
                {label} ×
              </button>
            ),
        )}
        {paused && (
          <span>
            Paused · {paused.analyte} · {paused.year} · {bandLabel(paused.band)}{" "}
            {describe(paused.criteria).filter(Boolean).join(" · ")}
            {paused.active !== null ? " · Peak class" : ""}
          </span>
        )}
      </div>
      <button
        onClick={() => {
          if (paused) applyFilters(paused);
          else {
            resetFilters();
            pause(scenario);
          }
        }}
      >
        {paused
          ? count
            ? "Restore paused filters"
            : "Resume filters"
          : "Pause filters"}
      </button>
      <button onClick={resetFilters}>Clear all</button>
    </div>
  );
  const scope = (
    <div className="filterScope">
      <b>{trending ? "Trend inputs" : "Model inputs"}</b>
      <br />
      {trending
        ? "Full histories"
        : year.includes("–")
          ? "Choose one year"
          : year === "All years"
            ? "Choose one year"
            : year}{" "}
      · {bandLabel(band)}
      <br />
      {trending
        ? "Map dates and all other exploration filters are ignored."
        : "Uses detected peaks only. Other exploration filters are ignored."}{" "}
      {!trending && band && /^\d{4}$/.test(year) && (
        <div>
          {plumeData.filter((r) => r.value !== null).length} of{" "}
          {plumeData.length} locations have detections
        </div>
      )}
      {count > 0 && <button onClick={review}>Review filters</button>}
    </div>
  );
  const filteredSource = useMemo(
    () =>
      new Map(
        [...sites].map(([id, s]) => [id, { name: s.name, rows: filter(s) }]),
      ),
    [matchesData, bandIds],
  );
  const snapshot: Snapshot = {
    criteria,
    paused,
    style,
    band,
    isolate: active,
    name: sectionName,
    line,
    radius,
    settings,
    pins,
    site: id,
    selected: depth,
    analyte,
    year,
  };
  function openSaved(next: Snapshot | null) {
    if (next) {
      setBand(next.band);
      setCriteria(next.criteria ?? {});
      pause(next.paused);
      isolate(next.isolate ?? null);
      changeStyle(next.style ?? initialStyle);
    }
    point(undefined);
    toggle(false);
    show(true);
    saveLine(next?.line ?? []);
    setSectionName(next?.name ?? "");
    setPins(next?.pins ?? []);
    setSettings(next?.settings ?? defaults);
    setRadius(next?.radius ?? 100);
    if (!next) {
      if (!planar) mode("2D");
      edit(true);
      return;
    }
    select(next.site);
    setIntervalId(next.selected ?? "");
    setYear(next.year);
    setAnalyte(next.analyte);
    const bounds = new maplibre.LngLatBounds();
    next.line.forEach((v) => bounds.extend(v));
    map.current?.fitBounds(
      bounds,
      { padding: 55, duration: 0, maxZoom: 18 },
      { fromViewer: true },
    );
    showSection(true);
  }
  const profileButton = (custom = false) => (
    <GeoSection
      custom={custom}
      path={line}
      radius={radius}
      caption={analyte + " · Peak µmol/L · " + (year || "All years")}
      read={() =>
        locationScreens.map((s) => {
          const r = results.get(s.interval_id)!;
          return {
            longitude: s.longitude,
            latitude: s.latitude,
            top: s.top_ft,
            bottom: s.bottom_ft,
            name: r.name,
            color: r.color,
            keyLabel: labels[legend.index(r.value)] ?? "No result",
            detail:
              r.value === -2
                ? "No result"
                : r.value === -1
                  ? "Below limit"
                  : r.value + " µmol/L",
            ref: sectionRef(s),
          };
        })
      }
    />
  );

  return (
    <>
      {flight && (
        <FlightStudio
          scale={labels.slice(0, -1).map((label, i) => ({
            label: label === "Below limit only" ? "Nondetect" : label.replaceAll(" ", ""),
            color: colors[i],
          }))}
          close={() => setFlight(false)}
          title={title}
          presetScale={demoLegend.labels.slice(0,-1).map((label,i)=>({
            label:label==="Below limit only"?"Nondetect":label.replaceAll(" ",""),color:demoLegend.colors[i],
          }))}
          observations={(demo,compound,preset) => (demo ? screens : sliced).flatMap((screen) => {
            const key=preset?demoLegend:legend;
            const s = sites.get(screen.site_id)!;
            const rows = (demo ? s.rows : filter(s)).filter((r) =>
              r.interval_id === screen.interval_id &&
              (!demo || (r.event_id === "QW2016" && r.analyte_id === compound.toLowerCase())));
            const value = peak(rows);
            if (!rows.length || (!demo && active !== null && legend.index(value) !== active)) return [];
            const sample = rows.slice().sort((a,b) =>
              (b.concentration ?? -1) - (a.concentration ?? -1) || (b.sampled+(b.sample_time??"")).localeCompare(a.sampled+(a.sample_time??"")))[0];
            return [{ ...screen, name: s.name, band: key.index(value), color: key.color(value), sample, history: rows }];
          })}
        />
      )}
      {cardsOn&&<ChemistryPreview controller={cardRef} key={layout+analyte+year+depth}/>}
      <header>
        <DatasetIdentity />
        <div className="tabs modes">
          {["2D", "3D", "Split"].map((v) => (
            <button
              key={v}
              className={layout === v ? "active" : ""}
              onClick={() => {
                if (layout !== v) {
                  if (v === "3D") edit(false);
                  if (v === "3D" || !planar) loaded(false);
                  if (v === "Split") {
                    toggle(false);
                    if (linked && site && view !== "Cutaway")
                      map.current?.jumpTo(
                        { center: site.xy },
                        { fromViewer: true },
                      );
                    if (
                      linked &&
                      site &&
                      view !== "Underground" &&
                      view !== "Cutaway"
                    )
                      point({ xy: site.xy });
                  } else {
                    point(undefined);
                    if (split) toggle(innerWidth > 760);
                  }
                  warn("");
                  mode(v);
                  if (heads.enabled && v !== "2D") {
                    frameSurvey();
                    if (v === "Split") locate("survey");
                  }
                }
              }}
            >
              {v}
            </button>
          ))}
        </div>
        <MapHome recover={recoverMap} />
        <Science topic={showTrendMethod ? "trends" : modeling ? "plume" : heads.enabled ? "water" : "map"}
          context={heads.enabled && !showTrendMethod && !modeling
            ? layout+" · "+heads.step+" ft contours"
            : title+" · "+layout+" · "+(showTrendMethod ? "Full history" : year)} />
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
        <button
          className="helpBtn"
          aria-label="Help"
          onClick={() => help.current?.showModal()}
        >
          <HelpCircle />
        </button>
      </header>
      <dialog ref={help} className="library helpSheet">
        <div className="row">
          <strong>SiteLens</strong>
          <button onClick={() => help.current?.close()} aria-label="Close help">
            <X />
          </button>
        </div>
        <h2>One site. Multiple perspectives.</h2>
        <p>
          Choose a location to inspect its depths and chemistry. Use Split to
          see the selected interval in 3D. <b>Home</b> restores the map and
          camera without clearing filters.
        </p>
        <p>
          <b>Map</b> controls symbols and visibility. <b>Filters</b> selects
          depth or elevation. Change analyte and year above the map.
        </p>
        <p>
          <b>Sections</b> lets you draw, reopen and report a transect.{" "}
          <b>Analysis → Plumes</b> interpolates selected locations on the 2D
          map. <b>Views</b> saves cameras and filters locally in this browser.
        </p>
        <p>Press F to focus the map, / to search and Esc to close a panel.</p>
        <a
          href="https://doi.org/10.5066/F7DN448N"
          target="_blank"
          rel="noreferrer"
        >
          USGS Cape Cod data · v1.1
        </a>
      </dialog>
      {indicator}
      <main
        className={[
          "workspace",
          split ? "split" : "",
          full ? "fullPane" : "",
          panel ? "hasPanel" : "",
          modeling ? "modeling" : "",
          quiet ? "quiet" : "",
          editing ? "sketch" : "",
          draw ? "areaDrawing" : "",
        ].join(" ")}
        style={
          { "--pane": pane ? pane + "vw" : undefined } as React.CSSProperties
        }
      >
        <div className="syncbar">
          {chemistry}
          {!trendActive && !reporting && !modeling && !editing && !draw && (
            <button className="chip" onClick={() => setFlight(true)}>✈ Flight Studio</button>
          )}
          {!trendActive&&!reporting&&!modeling&&<button className="chip" aria-pressed={cards} onClick={()=>setCards(!cards)}>Sample cards {cards?"✓":"+"}</button>}
          {!visible && (
            <button className="chip" onClick={() => show(true)}>
              Show network
            </button>
          )}
          {split && (
            <>
              <button
                aria-pressed={linked}
                aria-label="Link cameras"
                title="Follow 2D navigation in 3D and center picks across views. Underground shares pan and zoom in both directions."
                onClick={() => {
                  link(!linked);
                  point(undefined);
                  if (
                    !linked &&
                    site &&
                    view !== "Underground" &&
                    view !== "Cutaway"
                  )
                    point({ xy: site.xy });
                }}
              >
                {linked ? <Link2 /> : <Link2Off />}
                <span>{linked ? "Cameras linked" : "Link cameras"}</span>
              </button>
              {site && (
                <button
                  className="summary"
                  aria-label={"Details for " + site.name}
                  aria-expanded={details}
                  onClick={() => inspect(!details)}
                >
                  <MapPin />
                  <span>{site.name}</span>
                  <ChevronDown />
                </button>
              )}
            </>
          )}
          {trendActive && (
            <small className="trendScope">
              Trend display · {intervalSymbols?.size ?? 0} intervals · Full
              history
            </small>
          )}
          {!reporting && !modeling && !trendActive && (
            <SampleKey
              borings={landSettings.borings && (planar || cut.active)}
              codes={
                visible
                  ? [
                      ...(planar && baseState.points.shape === "type"
                        ? coordinates
                            .filter(
                              ({ best }) => !allowed || allowed.has(best.s.id),
                            )
                            .map(({ best }) => best.s.type)
                        : []),
                      ...(three
                        ? shownScreens
                            .filter((s) => {
                              const value = results.get(s.interval_id)?.value;
                              return (
                                (value !== -2 || showMissing) &&
                                (value !== -1 || showCensored)
                              );
                            })
                            .map((s) => s.site_type)
                        : []),
                      ...(three &&
                      !matchingIds &&
                      markers &&
                      terrain > 0 &&
                      showMissing
                        ? shownSurface.map((s) => s.type)
                        : []),
                    ]
                  : []
              }
            />
          )}
          <small className="totals">
            {split && byInterval ? "2D · " : ""}
            {split ? coordinateCount : locations} locations ·{" "}
            {split && byInterval ? "3D · " : ""}
            {shownScreens.length.toLocaleString()} intervals
          </small>
        </div>
        {!locations && count > 0 && !modeling && !trendActive && (
          <div className="emptyFilters">
            {matchingIds
              ? "No 3D intervals match this class."
              : "No monitoring locations match your filters."}{" "}
            <button onClick={review}>Review filters</button>
            <button onClick={resetFilters}>Clear all</button>
          </div>
        )}
        <nav className="rail" aria-label="Workspace">
          {tools.map((name, i) => {
            const Icon = [
              Layers,
              SlidersHorizontal,
              Route,
              Waves,
              Sparkles,
              FileText,
              Bookmark,
            ][i];
            return (
              <button
                key={name}
                aria-label={name}
                aria-pressed={panel && tool === name}
                onClick={() => activate(name)}
              >
                <Icon />
                {name === "Map" && <OverlayBadge heads={heads.enabled} />}
                {name === "Filters" && (count > 0 || paused) && (
                  <b aria-hidden className="filterBadge">
                    {count || "Ⅱ"}
                  </b>
                )}
                {name}
              </button>
            );
          })}
          <button
            className="quietBtn"
            title="Focus map (F)"
            aria-label={quiet ? "Exit focus map" : "Focus map"}
            aria-pressed={quiet}
            onClick={() => setQuiet(!quiet)}
          >
            {quiet ? <ScanLine /> : <Scan />}
            {quiet ? "Restore" : "Focus"}
          </button>
        </nav>
        <div
          className="panes"
          style={{ "--ratio": ratio + "%" } as React.CSSProperties}
        >
          {planar && <div id="map" />}
          {planar && ready && map.current && heads.enabled && (
            <HeadOverlay map={map.current} value={heads} light={!sat}
              markers={visible ? coordinates.map(c => c.best.s.xy) : []} />
          )}
          {split && (
            <>
              <div className="mapBadge">
                2D ·{" "}
                {trendMap
                  ? rate
                    ? "Sen’s slope"
                    : "Trend direction"
                  : "Peak by location"}{" "}
                <span title="3D camera direction">↑</span>
              </div>
              <div
                role="separator"
                aria-label="Resize views"
                tabIndex={0}
                aria-orientation={stacked() ? "horizontal" : "vertical"}
                aria-valuemin={30}
                aria-valuemax={70}
                aria-valuenow={Math.round(ratio)}
                className="divider"
                onDoubleClick={() => divide(50)}
                onPointerDown={(e) =>
                  e.currentTarget.setPointerCapture(e.pointerId)
                }
                onPointerMove={(e) => {
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  const box =
                    e.currentTarget.parentElement!.getBoundingClientRect();
                  clamp(
                    100 *
                      (stacked()
                        ? (e.clientY - box.top) / box.height
                        : (e.clientX - box.left) / box.width),
                  );
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") divide(50);
                  if (e.key.startsWith("Arrow")) {
                    e.preventDefault();
                    clamp(ratio + (/Right|Down/.test(e.key) ? 5 : -5));
                  }
                }}
              />
            </>
          )}
          {three && (
            <div className="scene">
              <CameraTools
                labelMode={labelMode}
                setLabelMode={setLabelMode}
                perspective={view === "Network" ? "Overview" : view}
                loading={landSettings.terrain && landSettings.loading}
                choose={perspective}
                terrain={view === "Surface"}
                focus={
                  depth && site
                    ? () => {
                        if (view === "Surface") camera("Oblique");
                        point({ xy: site.xy, spotlight: true });
                      }
                    : undefined
                }
                reset={() => perspective(view)}
                underground={!!depth}
                selected={!!depth}
                surface={terrain}
                scale={scale}
                exaggerate={stretch}
                units={gridMode.split("-")[1]}
                reference={gridMode.split("-")[0]}
                grid={grid}
                hasPhoto
                display={(patch) => {
                  if (patch.surface !== undefined) {
                    if (aim?.spotlight) point(undefined);
                    fade(patch.surface);
                  }
                  if (patch.grid !== undefined) setGrid(patch.grid);
                  if (patch.units || patch.reference)
                    setGridMode(
                      (patch.reference ?? gridMode.split("-")[0]) +
                        "-" +
                        (patch.units ?? gridMode.split("-")[1]),
                    );
                }}
              />
              {cut.active && <Cutaway cut={cut} />}
              <Globe
                preview={cardsOn?previewRef:undefined}
                heads={heads}
                cut={cut}
                labelMode={labelMode}
                bookmark={globe}
                surfaceSites={matchingIds ? noSurfaceSites : shownSurface}
                screens={trendActive ? network : shownScreens}
                trends={intervalSymbols}
                rate={rate}
                transect={line}
                corridor={editing ? undefined : corridor}
                site={id}
                selected={depth}
                scale={scale}
                opacity={terrain}
                analyte={analyte}
                clearFocus={() => point(undefined)}
                levels={levels}
                visible={trendActive || visible}
                results={results}
                pathMode={pathMode}
                measured={measured}
                width={width}
                alpha={alpha}
                missing={showMissing}
                censored={showCensored}
                markers={!trendActive && markers}
                grid={grid}
                gridMode={gridMode}
                water={waters}
                view={view}
                focus={focus}
                home={homeFocus === focus}
                aim={split || aim?.survey || aim?.spotlight ? aim : undefined}
                split={split}
                onUndergroundMove={split && linked ? (center, zoomDelta) => {
                  const m = map.current;
                  if (m) m.jumpTo(
                    { center, zoom: m.getZoom() + zoomDelta },
                    { fromViewer: true },
                  );
                } : undefined}
                onPick={fromGlobe}
              />
            </div>
          )}
        </div>
        <aside className="toolPanel" hidden={!panel} aria-label={tool}>
          <div className="panelHead">
            <strong>
              {
                {
                  Map: "Map Studio",
                  Filters: "Data filters",
                  Sections: "Cross sections",
                  Analysis: "Analysis",
                  Intelligence: "Intelligence",
                  Reports: "Reports",
                  Views: "Saved views",
                }[tool]
              }
            </strong>
            <button aria-label="Close panel" onClick={() => activate(tool)}>
              <X />
            </button>
          </div>
          <MapStudio
            heads={{
              active: heads.enabled,
              clear: () => setHeads(initialHeads),
              controls: <HeadControls value={heads} set={setHeads} three={three}
                zoom={(id) => {
                  if (three && !id) frameSurvey();
                  if (three && id) {
                    const w = survey.find(w => w.id === id)!;
                    point({xy:[w.xy[0],w.xy[1]], spotlight:true});
                  }
                  if (id) {
                    select(id);
                    setIntervalId(sites.get(id)?.intervals[0] ?? "");
                  }
                  if (planar) locate(id ?? "survey");
                  if (innerWidth <= 760) {
                    toggle(false);
                    // A docked inspector would cover the southern survey wells.
                    if (!id && !split) {
                      select("");
                      setIntervalId("");
                    }
                  }
                }} />,
            }}
            profile={profileButton()}
            clearSelection={() => choose()}
            cut={cut}
            dataset="cape"
            sceneStyle={{
              layout,
              perspective: view === "Network" ? "Overview" : view,
              scale,
              opacity,
              grid,
              units: gridMode,
            }}
            present={() => {
              inspect(false);
              toggle(false);
              setQuiet(true);
            }}
            applyScene={(s) => {
              if (s.perspective === "Cutaway") beginCut();
              if (s.layout !== layout) {
                if (s.layout === "3D" || !planar) loaded(false);
                mode(s.layout);
              }
              if (s.layout === "2D") {
                if (view === "Surface" || combined(view)) leaveSurface();
                point(undefined);
                setView("Oblique");
              } else if (s.perspective === "Surface") {
                previousLand.current ??= { markers, opacity };
                point(undefined);
                setMarkers(true);
                setView("Surface");
                move((x) => x + 1);
              } else
                camera(
                  s.perspective === "Overview" ? "Network" : s.perspective,
                );
              stretch(s.scale);
              fade(s.opacity);
              setGrid(s.grid);
              setGridMode(s.units);
            }}
            hidden={tool !== "Map"}
            title="Monitoring locations"
            description={analyte + " · " + coordinates.length + " coordinates"}
            visible={visible}
            toggle={() => show(!visible)}
            three={three}
            underground={!!depth}
            perspective={view === "Network" ? "Overview" : view}
            leave={leaveSurface}
            choose={(name) => {
              if (!three && name !== "Surface") {
                edit(false);
                loaded(false);
                mode("3D");
              }
              perspective(name);
            }}
            focus={() => {
              const [w, s, e, n] = localBox;
              map.current?.fitBounds(
                [
                  [w, s],
                  [e, n],
                ],
                { padding: 24 },
              );
              if (three) point({ xy: [(w + e) / 2, (s + n) / 2] });
            }}
            scene={
              <div className="controls">
                <label>
                  Terrain opacity · {terrain}%
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={terrain}
                    onChange={(e) => {
                      if (aim?.spotlight) point(undefined);
                      fade(+e.target.value);
                    }}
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
                      checked={missing || active === labels.length - 1}
                      disabled={active === labels.length - 1}
                      onChange={(e) => setMissing(e.target.checked)}
                    />{" "}
                    Show missing results
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={censored || active === labels.length - 2}
                      disabled={active === labels.length - 2}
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
                    Underground grid
                  </label>
                  {grid && (
                    <label>
                      Grid reference
                      <select
                        value={gridMode}
                        onChange={(e) => setGridMode(e.target.value)}
                      >
                        <option value="navd88-m">Elevation (m NAVD88)</option>
                        <option value="navd88-ft">Elevation (ft NAVD88)</option>
                        <option value="elevation-m">
                          Elevation (m NGVD29)
                        </option>
                        <option value="elevation-ft">
                          Elevation (ft NGVD29)
                        </option>
                        <option value="depth-ft">
                          Depth below ground (ft)
                        </option>
                        <option value="depth-m">Depth below ground (m)</option>
                      </select>
                    </label>
                  )}
                </details>
                <p>
                  Drag to pan · right-drag or Shift + drag to orbit · scroll to
                  zoom
                </p>
                <hr />
              </div>
            }
          >
            <strong>
              Peak {analyte} <small>µmol/L</small>
            </strong>
            <Symbology
              key={analyte + "-" + year + "-" + sectionName}
              style={style}
              change={(v) => {
                if (
                  v.method !== style.method ||
                  v.classes !== style.classes ||
                  v.threshold !== style.threshold ||
                  v.custom !== style.custom
                )
                  isolate(null);
                changeStyle(v);
              }}
              scale={byInterval ? intervalScale : legend}
              intervals={byInterval}
              active={active}
              isolate={(i) => {
                isolate(i);
                highlight(null);
                if (i !== null) {
                  point(undefined);
                  if (view === "Underground") camera("Oblique");
                }
              }}
              highlight={highlight}
            />
            <p>
              {byInterval
                ? split
                  ? "Counts use 3D intervals. The same class filters 2D by location peak and 3D by interval peak. The two views can show different wells."
                  : "Each interval uses its own peak for the selected period. Counts include hidden classes. Water levels are blue."
                : "Highest detection across included depths at each coordinate."}
            </p>
            <hr />
            <div className="count">
              <MapPin />
              {(matchingIds
                ? intervalSites.size
                : (allowed?.size ?? sites.size)
              ).toLocaleString()}{" "}
              sites · {locations} coordinates
            </div>
          </MapStudio>
          <div className="toolScroll" hidden={tool !== "Filters"}>
            <div className="filterStats" aria-live="polite">
              <strong>{totals}</strong>
              <progress max={screens.length} value={shownScreens.length} />
              <small>
                {locations} locations · {observations.toLocaleString()}{" "}
                observations
              </small>
            </div>
            <Filters
              state={scenario}
              apply={applyFilters}
              update={patch}
              map={ready && planar ? map.current : null}
              sites={sites}
              draw={draw}
              setDraw={setDraw}
            >
              <Depth
                band={band}
                change={slice}
                count={network.length}
                screens={screens}
              />
            </Filters>
            <button className="action" onClick={resetFilters}>
              Reset filters
            </button>
          </div>
          <div className="toolScroll sections" hidden={tool !== "Sections"}>
            {profileButton(line.length > 1)}
            {line.length > 0 && (
              <>
                <strong>{sectionName || "Current transect"}</strong>
                <p>
                  {Math.round(projected.length)} m · {sectionRows.length}{" "}
                  intervals
                </p>
                <button className="action" onClick={() => showSection(true)}>
                  Open cross section
                </button>
              </>
            )}
            {!planar && (
              <button className="action" onClick={() => mode("2D")}>
                Switch to 2D to draw
              </button>
            )}
            <Transect
              saved={line}
              radius={radius}
              save={(path) => {
                if (!path.length) {
                  setPins([]);
                  setSectionName("");
                  setSettings(defaults);
                }
                saveLine(path);
                showSection(!!path.length);
                if (path.length) {
                  point(undefined);
                  show(true);
                  toggle(false);
                }
              }}
              map={ready && planar ? map.current : null}
              editing={editing}
              edit={edit}
            />

            {panel && tool === "Sections" && (
              <Library snapshot={snapshot} open={openSaved} />
            )}
          </div>
          {tool === "Analysis" && (
            <div
              className="analysisTools"
              role="group"
              aria-label="Analysis tools"
            >
              <button
                aria-pressed={!trending}
                onClick={() => setTrending(false)}
              >
                <Waves aria-hidden size={22} />
                Plumes
              </button>
              <button
                aria-label="Trend analysis"
                aria-pressed={trending}
                onClick={() => setTrending(true)}
              >
                <TrendingUp aria-hidden size={22} />
                Trends
              </button>
            </div>
          )}
          <div className="toolScroll" hidden={tool !== "Analysis" || !trending}>
            {tool === "Analysis" && trending && (
              <>
                {analysisInputs}
                {count > 0 && scope}
              </>
            )}
            {three && trendActive && (
              <div className="trendCamera">
                <label>
                  3D view{" "}
                  <select
                    aria-label="3D view"
                    value={view}
                    onChange={(e) => camera(e.target.value)}
                  >
                    {["Network", "Oblique", "Underground"].map((v) => (
                      <option
                        key={v}
                        value={v}
                        disabled={!depth && v === "Underground"}
                      >
                        {v === "Network" ? "Overview" : v}
                      </option>
                    ))}
                  </select>
                </label>
                <p>
                  {intervalSymbols?.size ?? 0} matching intervals · Each depth
                  uses its own trend.
                </p>
              </div>
            )}
            {trending && (
              <Trends
                key={JSON.stringify([analyte, band])}
                map={trendMap && ready ? map.current : null}
                onSymbols={setSymbols}
                onResults={setTrendResults}
                rate={rate}
                setRate={setRate}
                screens={network}
                sites={sites}
                analyte={analyte}
                depth={depth}
                focus={(s) => {
                  select(s.site_id);
                  if (split && linked)
                    point({ xy: [s.longitude, s.latitude], spotlight: true });
                  setIntervalId(s.interval_id);
                  inspect(!split || innerWidth >= 1120);
                  if (three && !split && view !== "Underground")
                    camera("Oblique");
                }}
              />
            )}
          </div>
          <div className="toolScroll" hidden={tool !== "Analysis" || trending}>
            {tool === "Analysis" && !trending && planar && (
              <>
                {analysisInputs}
                {count > 0 && scope}
              </>
            )}
            <Plumes
              setGrayBase={setGrayBase}
              active={modeling}
              planar={planar}
              switchMap={() => mode("2D")}
              map={ready && planar ? map.current : null}
              locations={plumeData}
              blocked={false}
              year={year.includes("–") ? "All years" : year}
              band={band}
              analyte={analyte}
              apply={(v) => {
                slice(v.band);
                setYear(v.year);
                setAnalyte(v.analyte);
                show(true);
              }}
            />
          </div>
          {panel && tool === "Intelligence" && (
            <Launcher
              selected={selectedScreen}
              sites={sites}
              analyte={analyte}
              start={startInvestigation}
            />
          )}
          {panel && tool === "Reports" && (
            <Reports
              selection={selection}
              map={ready && planar ? map.current : null}
              switchMap={() => mode("2D")}
              screens={screens}
              sites={sites}
              eligible={eligible}
              allowed={allowed}
              filters={[
                analyte,
                year,
                bandLabel(band),
                ...chips,
                active === null ? "" : "Legend class " + (active + 1),
              ]
                .filter(Boolean)
                .join(" · ")}
            />
          )}
          {panel && tool === "Views" && (
            <div className="toolScroll">
              <Views capture={capture} restore={restoreView} />
            </div>
          )}
        </aside>
        <div className="base">
          <button onClick={() => pickBasemap(sat ? "carto" : "esri")}>
            {sat ? <MapIcon /> : <Satellite />}
            {sat ? "Street map" : "Satellite"}
          </button>
          <button
            title="Fit monitoring network"
            onClick={() => {
              if (three) camera("Network");
              map.current?.fitBounds(
                [
                  [-70.574, 41.577],
                  [-70.513, 41.697],
                ],
                { padding: 50 },
                { fromViewer: true },
              );
            }}
          >
            <LocateFixed />
          </button>
        </div>
        {error && <div className="error">{error}</div>}
        {site &&
          !reporting &&
          !modeling &&
          !quiet &&
          !editing &&
          (!split || details) && (
            <section
              key={String(site.xy)}
              className={
                "info" + (expanded ? " wide" : "") + (full ? " fullscreen" : "")
              }
            >
              {!full && (
                <button
                  className="grip"
                  aria-label="Resize inspector"
                  title="Drag to resize · double-click to reset"
                  onDoubleClick={() => resizePane(0)}
                  onPointerDown={(e) =>
                    e.currentTarget.setPointerCapture(e.pointerId)
                  }
                  onPointerMove={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId))
                      resizePane(
                        Math.min(
                          60,
                          Math.max(
                            25,
                            ((innerWidth - e.clientX - (split ? 0 : 20)) *
                              100) /
                              innerWidth,
                          ),
                        ),
                      );
                  }}
                  onKeyDown={(e) => {
                    if (["ArrowLeft", "ArrowRight"].includes(e.key))
                      resizePane(
                        Math.max(
                          25,
                          Math.min(
                            60,
                            (pane || 30) + (e.key === "ArrowLeft" ? 5 : -5),
                          ),
                        ),
                      );
                  }}
                />
              )}
              <div className="row">
                <strong>
                  <MapPin />
                  {kinds[site.type]}
                </strong>
                {!full && (
                  <button
                    title={pane ? "Compact inspector" : "Expand inspector"}
                    aria-label={pane ? "Compact inspector" : "Expand inspector"}
                    onClick={() => resizePane(pane ? 0 : 43)}
                  >
                    {pane ? <PanelRightClose /> : <PanelRightOpen />}
                  </button>
                )}
                <button
                  title={full ? "Exit full screen" : "Full screen inspector"}
                  aria-label={
                    full ? "Exit full screen" : "Full screen inspector"
                  }
                  onClick={() => fullscreen(!full)}
                >
                  {full ? <Minimize /> : <Maximize />}
                </button>
                <button
                  aria-label="Close inspector"
                  onClick={() => {
                    fullscreen(false);
                    split ? inspect(false) : choose();
                  }}
                >
                  <X />
                </button>
              </div>
              <h2>{site.name}</h2>
              <small>USGS {id}</small>
              {selectedScreen && (
                <button
                  className="investigate"
                  onClick={() =>
                    startInvestigation({
                      id: selectedScreen.interval_id,
                      analyte,
                    })
                  }
                >
                  <Sparkles size={15} />
                  Investigate this well
                </button>
              )}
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
              {selectedScreen && (
                <HeightCard value={intervalHeight(selectedScreen)} />
              )}
              {trendActive && depth && !intervalSymbols?.has(depth) && (
                <p className="notice">
                  Selected interval outside trend display.
                </p>
              )}
              {three &&
                !trendActive &&
                depth &&
                ((!history.length &&
                  !missing &&
                  criteria.status !== "Missing") ||
                  (!censored &&
                    criteria.status !== "Non-detect" &&
                    peak(history) === -1)) && (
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
              {outside && (
                <button className="restore" onClick={() => slice()}>
                  Outside depth band · All depths
                </button>
              )}
              {nearby && (
                <button className="restore" onClick={() => choose(nearby)}>
                  Inspect matching depths here
                </button>
              )}
              {(matchingIds ? !intervalSites.has(site.id) : filtered) &&
                !outside &&
                !trendActive && (
                  <button className="restore" onClick={review}>
                    Outside current filters · Review filters
                  </button>
                )}
              {matchingIds &&
                intervalSites.has(site.id) &&
                depth &&
                !matchingIds.has(depth) && (
                  <p className="notice">
                    Selected interval outside the 3D class.
                  </p>
                )}
              {!outside &&
                (matchingIds
                  ? intervalSites.has(site.id)
                  : !filtered || trendActive) && (
                  <>
                    {trend && selectedScreen && (
                      <TrendChart
                        key={trend.id + analyte}
                        trend={trend}
                        analyte={analyte}
                        label={
                          site.name +
                          " · " +
                          selectedScreen.top_ft +
                          "–" +
                          selectedScreen.bottom_ft +
                          " ft below land"
                        }
                        rows={site.rows.filter(
                          (r) =>
                            r.analyte_id === analyte && r.interval_id === depth,
                        )}
                      />
                    )}
                    {cardsOn&&<ChemistryCard data={cardData(site,depth)}/>}
        <Science label="Lab results & limits" topic="lab" context={site.name+" · "+title+" · µmol/L"} />
                    <div className="siteBody">
                      <div>
                        <Profile
                          preview={cardsOn?previewRef.current:undefined}
                          symbols={intervalSymbols}
                          rate={rate}
                          eligible={
                            trendActive ? bandIds : (matchingIds ?? eligible)
                          }
                          color={color}
                          site={site}
                          depth={depth}
                          filter={filter}
                          year={year}
                          onPick={(s, d) => {
                            select(s.id);
                            setIntervalId(d);
                          }}
                        />
                      </div>
                      <div>
                        <hr />
                        {!trend && (
                          <>
                            {" "}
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
                                <small>
                                  Latest result {format(latest.sampled)}
                                </small>
                                <p>{labDetails(latest)}</p>
                                <QualifierGuide />
                                {expanded && <Stats rows={history} />}
                                <Chart rows={history} />
                                {history.some(
                                  (r) => r.upper_bound !== null,
                                ) && (
                                  <p>○ Open circles show reported upper bounds.</p>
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
                                        {labDetails(r)}
                                        <br />
                                        Sample {r.sample_id}
                                      </p>
                                    ))}
                                </details>
                              </>
                            ) : (
                              <p>No {analyte} result for this selection.</p>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </>
                )}
            </section>
          )}
        {section && (
          <Section
            profileButton={profileButton(true)}
            snapshot={snapshot}
            source={sites}
            changePins={setPins}
            changeSettings={setSettings}
            saved={setSectionName}
            network={network}
            indicator={indicator}
            filteredSource={filteredSource}
            rows={sectionRows}
            length={projected.length}
            nearest={Math.min(...projected.rows.map((s) => s.offset))}
            radius={radius}
            setRadius={setRadius}
            results={results}
            water={waterRecords}
            records={waterBySite}
            year={year}
            chemistry={chemistry}
            analyte={analyte}
            colors={colors}
            labels={labels}
            factors={labels.map((_, i) => legend.factor(i))}
            locationClass={active === null ? undefined : labels[active]}
            clearClass={() => isolate(null)}
            clearDepth={() => slice()}
            selected={depth}
            close={() => showSection(false)}
            edit={
              planar
                ? () => {
                    showSection(false);
                    edit(true);
                  }
                : undefined
            }
            pick={(s) => {
              select(s.site_id);
              setIntervalId(s.interval_id);
              const xy: XY = [s.longitude, s.latitude];
              map.current?.jumpTo({ center: xy }, { fromViewer: true });
              if (three && (!split || linked)) point({ xy, spotlight: true });
            }}
          />
        )}
        <footer>
          {attribution[baseState.active]}
          {baseState.failed ? " · Unavailable" : ""} ·{" "}
          {split ? "MapLibre + CesiumJS" : three ? "CesiumJS" : "MapLibre"}
        </footer>
      </main>
      {investigation && (
        <Intelligence
          start={investigation}
          screens={screens}
          sites={sites}
          close={() => startInvestigation(undefined)}
        />
      )}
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
