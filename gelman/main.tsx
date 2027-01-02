import { createRoot } from "react-dom/client";
import { useState, useMemo, useEffect, useRef } from "react";
import "@fontsource-variable/inter";
import {
  Activity,
  BookOpen,
  Search,
  List,
  X,
  Bookmark,
  ChevronDown,
  RotateCcw,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { DatasetIdentity, MapHome } from "../DatasetIdentity";
import { MapView } from "./MapView";
import { Inspector, Section, Brief } from "./Analysis";
import {
  modes,
  type Mode,
  type Site,
  type Snapshot,
  display,
  statusLabels,
  summary,
} from "./model";
import "./style.css";

const storage = "sitelens.gelman.di4.";
const intro = ["MW-96", "MW-53s", "MW-53i", "MW-53d"];
function Workspace({ data }: { data: Snapshot }) {
  const [year, period] = useState(""),
    [kind, type] = useState(""),
    [status, filter] = useState("");
  const [mode, view] = useState<Mode>("2D"),
    [selection, select] = useState(863),
    [active, highlight] = useState<number | null>(null);
  const [query, search] = useState(""),
    [list, browse] = useState(false);
  const [pins, pin] = useState<number[]>([]),
    [fence, show] = useState(false),
    [panel, open] = useState(innerWidth >= 760);
  const [reset, refresh] = useState(0),
    [wide, expand] = useState(false),
    [notice, message] = useState("");
  const [saved, save] = useState(() => {
    try {
      return localStorage.getItem(storage + data.revision);
    } catch {
      return null;
    }
  });
  const stations = useMemo(
    () => data.rows.map((s) => ({ ...s, mark: display(s, year) })),
    [year, data],
  );
  const sites = useMemo(
    () =>
      stations.filter(
        (s) =>
          (!kind || s.kind === kind) && (!status || s.mark.status === status),
      ),
    [stations, kind, status],
  );
  const allPins = useMemo(
    () =>
      pins
        .map((id) => stations.find((s) => s.station_id === id)!)
        .filter(Boolean),
    [stations, pins],
  );
  const s = sites.find((r) => r.station_id === selection) ?? sites[0] ?? null;
  const matches = sites.filter((v) =>
    (v.name + " #" + v.station_id)
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  const holder = useRef<HTMLDivElement>(null);
  const inspector = useRef<HTMLElement>(null);
  const briefing = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const mobile = matchMedia("(max-width:759px)");
    const adapt = () => {
      open(!mobile.matches);
      expand(false);
    };
    mobile.addEventListener("change", adapt);
    return () => mobile.removeEventListener("change", adapt);
  }, []);
  const [inspection, request] = useState(0);
  useEffect(() => {
    function dismiss(e: PointerEvent) {
      if (!holder.current?.contains(e.target as Node)) browse(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => message(""), 3500);
      return () => clearTimeout(t);
    }
  }, [notice]);
  useEffect(() => {
    highlight(null);
    inspector.current?.scrollTo(0, 0);
  }, [year, status, kind]);
  function pick(t: Site, id?: number) {
    if (!sites.includes(t)) {
      type("");
      filter("");
    }
    select(t.station_id);
    highlight(id ?? null);
    if (id != null) request((i) => i + 1);
    search("");
    browse(false);
    open(true);
    inspector.current?.scrollTo(0, 0);
  }
  function toggle(t: Site) {
    if (pins.includes(t.station_id)) {
      const remaining = pins.filter((id) => id !== t.station_id);
      pin(remaining);
      if (remaining.length < 2) show(false);
    } else if (pins.length < 6) {
      pin([...pins, t.station_id]);
      message(
        "Pinned " +
          t.name +
          " · " +
          (pins.length
            ? "Open Section to compare"
            : "Pin another station or open Section"),
      );
    }
  }
  function section() {
    if (fence) {
      show(false);
      return;
    }
    if (pins.length < 2) {
      const candidates = [
        ...pins,
        ...(s ? [s.station_id] : []),
        ...intro.map((n) => stations.find((t) => t.name === n)!.station_id),
      ];
      pin([...new Set(candidates)]);
      type("");
      filter("");
    }
    show(true);
    if (innerWidth < 760) open(false);
  }
  function clear() {
    period("");
    type("");
    filter("");
    search("");
    browse(false);
    refresh(reset + 1);
  }
  function saveView() {
    try {
      const next = JSON.stringify({
        year,
        kind,
        status,
        mode,
        pins,
        selection: s?.station_id ?? 863,
        fence,
      });
      localStorage.setItem(storage + data.revision, next);
      save(next);
      message("Saved selection, filters, layout and pins on this device.");
    } catch {
      message("This browser blocked local storage.");
    }
  }
  function restore() {
    if (!saved) return;
    try {
      const r = JSON.parse(saved);
      if (
        !modes.includes(r.mode) ||
        !Array.isArray(r.pins) ||
        r.pins.length > 6 ||
        !r.pins.every((id: number) =>
          stations.some((x) => x.station_id === id),
        ) ||
        ![r.year, r.kind, r.status].every((v) => typeof v === "string")
      )
        throw Error();
      clear();
      period(r.year);
      type(r.kind);
      filter(r.status);
      view(r.mode);
      pin(r.pins);
      select(r.selection);
      show(!!r.fence && r.pins.length >= 2);
      highlight(null);
      open(innerWidth >= 760);
    } catch {
      message("Saved selection unavailable. Save a new view.");
    }
  }
  const change = (v: Mode) => {
    view(v);
    if (innerWidth < 760) open(false);
  };
  return (
    <>
      <main
        className={
          (panel && s ? "panel " : "") +
          (wide ? "expanded " : "") +
          (fence ? "sectionOpen" : "")
        }
      >
        <header>
          <DatasetIdentity third />
          <div className="modes">
            {modes.map((m) => (
              <button
                aria-pressed={m === mode}
                key={m}
                onClick={() => change(m)}
              >
                {m}
              </button>
            ))}
          </div>
          <MapHome recover={() => refresh(reset + 1)} />
          <div className="find" ref={holder}>
            <Search />
            <input
              type="search"
              aria-label="Find station"
              placeholder="Find well or boring"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                browse(true);
              }}
              onFocus={() => browse(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && matches[0])
                  pick(
                    matches.find(
                      (r) =>
                        r.name.toLowerCase() === query.trim().toLowerCase() ||
                        "#" + r.station_id === query.trim(),
                    ) || matches[0],
                  );
                if (e.key === "Escape") browse(false);
              }}
            />
            <button aria-label="Browse stations" onClick={() => browse(!list)}>
              <List />
            </button>
            {list && (
              <div className="results">
                <small>{matches.length} stations · current filters</small>
                {(!query
                  ? matches
                      .slice()
                      .sort(
                        (a, b) =>
                          Number(intro.includes(b.name)) -
                          Number(intro.includes(a.name)),
                      )
                  : matches
                ).map((t) => (
                  <button key={t.station_id} onClick={() => pick(t)}>
                    <b>{t.name}</b>
                    <small>{summary(t)}</small>
                  </button>
                ))}
                {!matches.length && (
                  <button onClick={clear}>Clear search and filters</button>
                )}
              </div>
            )}
          </div>
          <button
            className="guide"
            title="Guide and data notes"
            aria-label="Guide and data notes"
            onClick={() => briefing.current?.showModal()}
          >
            <BookOpen />
            <span>Guide</span>
          </button>
        </header>
        <div className="filters">
          <div className="chem">
            <span className="dot" />
            1,4-Dioxane <small>ppb</small>
          </div>
          <select
            aria-label="Observation year"
            value={year}
            onChange={(e) => period(e.target.value)}
          >
            <option value="">All years</option>
            {Array.from({ length: 40 }, (_, i) => (
              <option key={i}>{2025 - i}</option>
            ))}
          </select>
          <select
            aria-label="Station type"
            value={kind}
            onChange={(e) => type(e.target.value)}
          >
            <option value="">All station types</option>
            {[...new Set(stations.map((t) => t.kind))].sort().map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          <select
            aria-label="Latest result status"
            value={status}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All results</option>
            {Object.entries(statusLabels).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
          <button
            title="Reset filters"
            aria-label="Reset filters"
            onClick={clear}
          >
            <RotateCcw />
          </button>
          <strong className="totals">{sites.length} stations</strong>
          <button
            className="toggleSection"
            aria-pressed={fence}
            title="Compare pinned stations, or start with MW-96 and MW-53"
            onClick={section}
          >
            <Activity />
            Section {pins.length || ""}
          </button>
          <button
            title="Save filters, selection, mode and pins locally"
            aria-label="Save view"
            onClick={saveView}
          >
            <Bookmark />
            Save
          </button>
          {saved && <button onClick={restore}>Recall</button>}
        </div>
        <div className="body">
          <div className="left">
            <div className={"maps " + (mode === "Split" ? "dual" : "")}>
              {modes
                .slice(0, 2)
                .filter((m) => mode === m || mode === "Split")
                .map((m) => (
                  <MapView
                    key={m}
                    snapshot={data}
                    three={m === "3D"}
                    sites={sites}
                    selected={s}
                    active={active}
                    reset={reset}
                    pins={allPins}
                    onSelect={pick}
                  />
                ))}
              {!sites.length && (
                <div className="emptyMap">
                  No stations match these filters.
                  <button onClick={clear}>Show all stations</button>
                </div>
              )}
            </div>
            {s && !panel && (
              <button className="mini" onClick={() => open(true)}>
                <strong>{s.name}</strong>
                {s.mark.label} · Open card <ChevronDown />
              </button>
            )}
            <div className="legend">
              <b>{year || "1986–2025"} · Latest per station</b>
              {Object.entries(statusLabels).map(([k, v]) => (
                <button
                  key={k}
                  aria-pressed={status === k}
                  onClick={() => filter(status === k ? "" : k)}
                >
                  <span className={"symbol " + k}>
                    {k === "CONFLICT" ? "!" : k === "Multiple" ? "+" : ""}
                  </span>
                  {v}
                </button>
              ))}
            </div>
            {mode !== "2D" && (
              <div className="matkey">
                Columns · <i />
                Sand <i />
                Gravel <i />
                Clay <i />
                Diamicton <i />
                Screen <span>◇ Approx. detection</span>{" "}
                <small>Roads on reference plane · widths symbolic</small>
              </div>
            )}
            {pins.length > 0 && !fence && (
              <div className="tray">
                {allPins.map((t) => (
                  <div key={t.station_id}>
                    <button onClick={() => pick(t)}>{t.name}</button>
                    <button
                      aria-label={"Unpin " + t.name}
                      onClick={() => toggle(t)}
                    >
                      <X />
                    </button>
                  </div>
                ))}
                <button onClick={section}>Compare</button>
                <button onClick={() => pin([])}>Clear pins</button>
              </div>
            )}
            {fence && allPins.length > 1 && (
              <Section
                pins={allPins}
                active={active}
                choose={pick}
                remove={toggle}
                close={() => show(false)}
              />
            )}
            <footer>
              Ann Arbor, MI · EGLE 2025 · U.S. Census TIGER/Line 2024 · Current
              locations <b>Demonstration</b>
            </footer>
          </div>
          {panel && s && (
            <aside ref={inspector}>
              <div className="inspectHead">
                Station inspector{" "}
                <button
                  title="Expand inspector"
                  aria-label="Expand inspector"
                  onClick={() => expand(!wide)}
                >
                  {wide ? <Minimize2 /> : <Maximize2 />}
                </button>
                <button
                  aria-label="Close inspector"
                  onClick={() => open(false)}
                >
                  <X />
                </button>
              </div>
              <Inspector
                inspection={inspection}
                key={s.station_id}
                s={s}
                year={year}
                active={active}
                selectInterval={highlight}
                pinned={pins.includes(s.station_id)}
                pin={() => toggle(s)}
                full={pins.length >= 6}
                print={() => window.print()}
              />
            </aside>
          )}
        </div>
        {notice && (
          <div className="notice" role="status">
            {notice}
          </div>
        )}
        <dialog ref={briefing}>
          <button
            aria-label="Close guide"
            onClick={() => briefing.current?.close()}
          >
            <X />
          </button>
          <h2>Explore Gelman Sciences</h2>
          <p>
            Select a station on the map or search by name or #ID. Use Chemistry,
            Water and Geology to switch records. A hollow diamond marks the
            approximate midpoint for a selected detection where a single
            suitable interval exists. The map shows the latest chemistry day in
            the chosen period. A plus means multiple results on that day. Year
            filters apply to both histories. Geology is independent of year.
          </p>
          <p>
            Focus a well with the target control. Drag in 3D to orbit or hold
            Shift to pan. Zoom with the wheel or + / −. Click a column to
            inspect its log. Vertical exaggeration and symbolic column widths
            aid comparison. Map context is projected beneath the logs in 3D.
          </p>
          <p>
            Pin two to six stations in sequence and select Section. With fewer
            pins, Section adds MW-96 and the MW-53 cluster. Pinned comparisons
            stay visible across filters. No geology is inferred between columns.
          </p>
          <p>
            Reported detections use ppb. Open circles identify non-detects
            without a verified bound. Conflicts have no assigned numeric value.
            Screen midpoints are approximate display positions. Flagged water
            depths retain source context. No flow, plume or risk interpretation
            is implied.
          </p>
          <p>
            Demonstration ·{" "}
            <a
              href="https://www.arcgis.com/home/item.html?id=7b30bbde36384b218f074b6b2c91c6a3"
              target="_blank"
              rel="noreferrer"
            >
              Michigan EGLE 2025 data and terms
            </a>
            , The Mannik and Smith Group and RockWare. Michigan South, EPSG
            2253. Base layers from the U.S. Census Bureau. Revision{" "}
            {data.revision.slice(0, 12)}.
          </p>
        </dialog>
      </main>
      {s && <Brief s={s} year={year} revision={data.revision} />}
    </>
  );
}

const root = createRoot(document.getElementById("root")!);
async function load() {
  const res = await fetch("./snapshot.bin", { cache: "no-store" });
  if (!res.ok || !res.body) throw Error();
  const snap: Snapshot = await new Response(
    res.body.pipeThrough(new DecompressionStream("gzip")),
  ).json();
  if (!snap.rows?.length) throw Error();
  root.render(<Workspace data={snap} />);
}
load().catch(() =>
  root.render(
    <div className="failure">
      <h1>Gelman data unavailable</h1>Check your connection and reload in a
      current browser. <a href="../app.html">Return to Cape Cod</a>
    </div>,
  ),
);
