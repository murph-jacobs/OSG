import { capeKey, capeClass, ConcentrationKey } from "./studio/Concentration";
import { figureDefault } from "./liveBasemap";
import { printPage, saveVector, paperSizes, type Paper } from "./studio/export";
import { FigureMark } from "./FigureMark";
import { DisplayPicker } from "./ProductionPanel";
import { Basemap } from "./Basemap";
import { useImages, covered, type Source } from "./sheetImagery";
import { type IndexMap, stationName } from "./sheetPlan";
import { SheetIndex, Locator } from "./SheetIndex";
import { useCapeEditor, type Presentation } from "./studio/Cape";
import { defaults, type Config, type Entry } from "./siteLibrary";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Screen } from "./Globe";
import { frame } from "./reportingArea";
import { type XY } from "./plume";
import "./figure.css";

import { arrange, type Positions } from "./tableLayout";
import { selectSample, type Reading } from "./sampleTable";
type Site = { name: string; rows: Reading[] };
export type Props = { sites: Map<string, Site>; screens: Screen[] };
type Station = {
  name: string;
  points: XY[];
  members: Screen[];
  x: number;
  y: number;
};
function group({ sites, screens }: Props, xy: (p: XY) => XY) {
  const groups = new Map<string, Station>();
  for (const s of screens) {
    const ll: XY = [s.longitude, s.latitude];

    const name = stationName(s, sites);
    const [x, y] = xy(ll);
    const g =
      groups.get(name) ?? ({ name, points: [], members: [], x, y } as Station);
    if (!g.points.some((p) => p[0] === x && p[1] === y)) g.points.push([x, y]);
    g.members.push(s);
    groups.set(name, g);
  }
  return [...groups.values()].sort((a, b) => a.y - b.y);
}
// Sample boundary segments more closely than the symbol clearance.
const trace = (boundary: XY[], xy: (p: XY) => XY) =>
  boundary.map(xy).flatMap(([x, y], i, points) => {
    const [a, b] = points[(i + 1) % points.length];
    const n = Math.ceil(Math.hypot(x - a, y - b) / 5);
    return Array.from({ length: n }, (_, j): XY => [
      x + ((a - x) * j) / n,
      y + ((b - y) * j) / n,
    ]);
  });
export function Figure(
  props: Props & {
    boundary: XY[];
    initial?: Config;
    entry?: Entry;
    save: (data: Entry) => string;
    embedded?: boolean;
    paper?: Paper;
    active?: boolean;
    shared?: Presentation;
    applyAll?: (v: Presentation) => void;
    indexMap?: IndexMap;
    fit?: XY[];

    preset: boolean;
    filtered: boolean;
    settings: { boundary: boolean; labels: boolean; padding: number };
  },
) {
  const { settings, preset, entry, embedded, indexMap } = props;
  const detail = indexMap && indexMap.detail >= 0;
  const overview = indexMap?.detail === -1;
  const config: Config = props.initial ?? entry?.config ?? defaults;
  const [size, setSize] = useState<Paper>(config.paper ?? "11 × 17");
  const paper = props.paper ?? size;
  const [title, titleChange] = useState(
    entry?.ids && !detail ? entry.name : "",
  );
  const [notice, say] = useState("");
  const boundary = props.boundary;
  const showBoundary = settings.boundary && boundary.length > 0;
  const { xy, url, feet, bar } = useMemo(
    () =>
      frame(
        [
          ...boundary,
          ...(props.fit ?? []),
          ...props.screens.map((s): XY => [s.longitude, s.latitude]),
        ],
        settings.padding,
        preset,
      ),
    [boundary, props.screens, settings.padding, preset, props.fit],
  );
  const outline = useMemo(
    () => (showBoundary ? trace(boundary, xy) : []),
    [xy, boundary, showBoundary],
  );
  const groups = useMemo(
    () => group(props, xy),
    [props.sites, props.screens, xy],
  );
  const labels = settings.labels;
  const dense = labels && groups.length > 30;
  const baseKey =
    preset && settings.padding === 1
      ? "sitelens.figure.564.v1"
      : "custom." + url;
  const [dates, showDates] = useState(config.dates),
    [depth, showDepth] = useState(config.depth);
  const dialog = useRef<HTMLDialogElement>(null),
    svg = useRef<SVGSVGElement>(null);
  const [opened, open] = useState(!!embedded),
    [mode, changeMode] = useState<Source>(figureDefault),
    [analyte, choose] = useState(config.analyte),
    [year, setYear] = useState(config.year),
    [deep, setDeep] = useState(config.deep),
    [compare, setCompare] = useState(config.compare),
    [shade, setShade] = useState(config.shade),
    [number, numbering] = useState(config.number),
    [busy, work] = useState(false),
    [message, warn] = useState("");
  const { images, repeat } = useImages(opened ? [url] : [], mode);
  const background = images[url],
    image = background?.image ?? "";
  const dual = analyte === "Both",
    W = dual ? (compare ? 300 : 222) : 200,
    H = dual ? 124 : 68;
  const [display, setDisplay] = useState(config.display ?? "all");
  const allStations = useMemo(
    () =>
      groups.map((s) => {
        const sample = dual
          ? selectSample(s.members, props.sites, year, deep)
          : undefined;
        const samples =
          dual || !labels
            ? []
            : s.members.flatMap((m) =>
                props.sites
                  .get(m.site_id)!
                  .rows.filter(
                    (r) =>
                      r.interval_id === m.interval_id &&
                      r.analyte_id === analyte.toLowerCase() &&
                      r.sampled.startsWith(year) &&
                      r.sampled >= "1994" &&
                      r.sampled < "2018",
                  ),
              );
        const best = samples
          .filter((r) => r.concentration !== null)
          .sort(
            (a, b) =>
              b.concentration! - a.concentration! ||
              b.sampled.localeCompare(a.sampled),
          )[0];
        const anchor =
          sample?.screen ??
          s.members.find((m) => m.interval_id === best?.interval_id);
        const [x, y] = anchor
          ? xy([anchor.longitude, anchor.latitude])
          : [s.x, s.y];
        return { ...s, x, y, sample, best, samples };
      }),
    [groups, props.sites, dual, year, deep, labels, analyte, xy],
  );
  const diagnostics = useMemo(() => {
    const missing: string[] = [],
      empty: string[] = [],
      previous: string[] = [];
    let invalid = false;
    if (labels)
      for (const station of allStations) {
        const rows = dual
          ? (station.sample?.columns[0].values ?? [])
          : station.samples;
        const has = rows.some((r) => r?.reported?.trim());
        if (!has) empty.push(station.name);
        if (dual) {
          for (const [i, a] of ["Nitrate", "Chloride"].entries())
            if (!rows[i]?.reported?.trim())
              missing.push(station.name + " · " + a);
        } else if (!has) missing.push(station.name);
        const prior =
          dual && compare && has
            ? station.sample?.columns[1].values
            : undefined;
        if (prior?.some((r) => !r?.reported?.trim()))
          previous.push(station.name);
        if ([...rows, ...(prior ?? [])].some((r) => r && r.unit !== "µmol/L"))
          invalid = true;
      }
    return {
      missing: JSON.stringify(missing),
      empty: new Set(empty),
      previous,
      units: invalid ? "invalid" : "ok",
    };
  }, [allStations, dual, compare, labels]);
  const stations = useMemo(
    () =>
      display === "all"
        ? allStations
        : allStations.filter((s) => !diagnostics.empty.has(s.name)),
    [display, allStations, diagnostics],
  );
  const context = useMemo(
    () =>
      display === "context"
        ? allStations.filter((s) => diagnostics.empty.has(s.name))
        : [],
    [display, allStations, diagnostics],
  );
  const key = dual ? baseKey + ".table." + W : baseKey;
  const [layouts] = useState<Record<string, Positions>>(
    () =>
      entry?.locks ??
      Object.fromEntries(
        [baseKey, baseKey + ".table.222", baseKey + ".table.300"].map((k) => {
          try {
            return [k, JSON.parse(localStorage.getItem(k) ?? "{}")];
          } catch {
            return [k, {}];
          }
        }),
      ),
  );
  const [editing, edit] = useState(false),
    [review, report] = useState(false);
  const enabled = opened && labels && !dense;
  const positions = useMemo(
    () =>
      enabled
        ? arrange(stations, layouts[key] ?? {}, W, H, outline, context)
            .positions
        : {},
    [enabled, stations, layouts, key, W, H, outline, context],
  );
  const analytes = dual ? ["Nitrate", "Chloride"] : [analyte];
  const editor = useCapeEditor({
    analytes,
    stations: enabled ? stations : [],
    context,
    w: W,
    h: H,
    url,
    positions,
    locks: layouts[key] ?? {},
    bends: entry?.bends?.[key] ?? {},
    saved: entry?.studio?.[key],
    presentation: config.presentation,
    busy,
    enabled,
    active: opened && (props.active ?? true),
    shared: props.shared,
    applyAll: props.applyAll,
    photo: image,
    editing,
    storage: !entry && !key.startsWith("custom.") ? key : undefined,
  });
  const { score, findings, issues, locked, manual, crossings, style } = editor;
  const colorBy =
    enabled && style.concentration
      ? dual
        ? style.concentration
        : analyte
      : undefined;
  const classes = colorBy
    ? new Map(
        stations.map((s) => {
          const row = dual
            ? s.sample?.columns[0].values[colorBy === "Nitrate" ? 0 : 1]
            : (s.best ?? s.samples.find((r) => r.reported?.trim()));
          return [s.name, capeClass(row)] as const;
        }),
      )
    : undefined;
  const numbered = style.marker === "Numbered";
  const font = (n: number) => (n * style.font) / 100;
  const count = stations.reduce((n, s) => n + s.members.length, 0),
    locations = stations.reduce((n, s) => n + s.points.length, 0);
  async function download(pdf: boolean) {
    work(true);
    warn("");
    try {
      const file =
        "SiteLens-" +
        number.replace(/[^a-z0-9.-]+/gi, "-") +
        "-" +
        (labels ? analyte : "Locations") +
        (entry
          ? "-" + entry.name.replace(/[^a-z0-9]+/gi, "-")
          : preset
            ? "-564"
            : "-Area");
      if (pdf) (await printPage(svg.current!, paper)).save(file + ".pdf");
      else saveVector(svg.current!, file, paper);
    } catch {
      warn("Export failed. Retry or use the other format.");
    } finally {
      work(false);
    }
  }
  if (embedded && dense)
    return <p>Too many groups for analytical tables. Use a location setup.</p>;
  const content = opened && (
    <>
      <div className="figBar">
        <strong>{entry?.name ?? "Figure Studio"}</strong>
        <label>
          Figure{" "}
          <input
            aria-label="Figure number"
            maxLength={12}
            value={number}
            onChange={(e) => numbering(e.target.value)}
          />
        </label>
        {labels && (
          <>
            <DisplayPicker value={display} change={setDisplay} />
            <select
              aria-label="Figure analyte"
              value={analyte}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="Both">Nitrate + Chloride</option>
              <option value="Nitrate">Nitrate peak</option>
              <option value="Chloride">Chloride peak</option>
            </select>
            <select
              aria-label="Sampling period"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              <option value="">
                {dual ? "Latest per station" : "All years"}
              </option>
              {Array.from({ length: 24 }, (_, i) => 2017 - i).map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
            {dual && (
              <>
                {" "}
                <select
                  aria-label="Depth on latest date"
                  value={deep ? "deep" : "shallow"}
                  onChange={(e) => setDeep(e.target.value === "deep")}
                >
                  <option value="shallow">Shallowest sampled</option>
                  <option value="deep">Deepest sampled</option>
                </select>
                <label>
                  <input
                    type="checkbox"
                    checked={compare}
                    onChange={(e) => setCompare(e.target.checked)}
                  />{" "}
                  Previous date
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={shade}
                    onChange={(e) => setShade(e.target.checked)}
                  />{" "}
                  Shading
                </label>
              </>
            )}
            {dual && (
              <>
                <label>
                  <input
                    type="checkbox"
                    checked={dates}
                    onChange={(e) => showDates(e.target.checked)}
                  />
                  Dates
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={depth}
                    onChange={(e) => showDepth(e.target.checked)}
                  />
                  Depths
                </label>
              </>
            )}
            <button aria-pressed={editing} onClick={() => edit(!editing)}>
              {editing ? "Done editing" : "Edit leaders"}
            </button>
            <button
              onClick={() => {
                editor.reset();
              }}
            >
              Auto layout
            </button>
          </>
        )}
        {!embedded && (
          <select
            aria-label="Landscape paper"
            value={paper}
            onChange={(e) => setSize(e.target.value as Paper)}
          >
            {Object.keys(paperSizes).map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        )}
        {["SVG", "PDF"].map((t) => (
          <button
            key={t}
            disabled={
              busy ||
              !image ||
              image === "failed" ||
              diagnostics.units !== "ok" ||
              !!issues.length ||
              !number.trim()
            }
            onClick={() => download(t === "PDF")}
          >
            Export {t}
          </button>
        ))}
        {!embedded && (
          <button onClick={() => dialog.current!.close()}>Close figure</button>
        )}
      </div>
      <div className="figStatus" role="status">
        <div className="saveArea">
          <input
            maxLength={24}
            value={title}
            placeholder="Name this setup"
            aria-label="Save area as"
            onChange={(e) => {
              titleChange(e.target.value);
              say("");
            }}
          />
          <button
            disabled={!title.trim() || !number.trim()}
            onClick={() =>
              say(
                props.save({
                  name: title.trim(),
                  ring: boundary,
                  capacity: overview ? indexMap.capacity : undefined,
                  ids: props.screens.map((s) => s.interval_id),
                  preset,
                  filtered: props.filtered,
                  config: {
                    ...settings,
                    paper,
                    presentation: style,
                    display,
                    labels: overview || labels,
                    dates,
                    depth,
                    analyte,
                    year,
                    deep,
                    compare,
                    shade,
                    number,
                  },
                  studio: { ...entry?.studio, [key]: editor.snapshot },
                  bends: Object.fromEntries(
                    Object.entries({ ...entry?.bends, [key]: manual }).filter(
                      ([k]) => k.startsWith(baseKey),
                    ),
                  ),
                  locks: Object.fromEntries(
                    Object.entries({ ...layouts, [key]: locked }).filter(
                      ([k]) => k.startsWith(baseKey),
                    ),
                  ),
                }),
              )
            }
          >
            {overview ? "Save area set" : detail ? "Save detail" : "Save setup"}
          </button>
          {notice}
        </div>
        <Basemap
          mode={mode}
          change={changeMode}
          local={covered(url)}
          disabled={busy}
        />
        {!image ? (
          "Loading basemap…"
        ) : image === "failed" ? (
          <button title={background?.trace} onClick={repeat}>
            Imagery unavailable · Retry
          </button>
        ) : !labels ? (
          locations + " sampling positions"
        ) : issues.length ? (
          "Resolve label or symbol overlaps at " +
          issues.map((i) => i.name).join(", ")
        ) : (
          stations.length + " labels · No box or symbol overlaps"
        )}{" "}
        {labels && (
          <>
            <button
              className={findings.length ? "needsReview" : ""}
              aria-expanded={review}
              onClick={() => report(!review)}
            >
              Layout {score}/100 ·{" "}
              {findings.length
                ? findings.length +
                  (findings.length === 1 ? " issue" : " issues")
                : "Checks"}
            </button>{" "}
            · {style.leaders ? "Leaders on" : "Numbers only"} ·{" "}
            {Object.keys(locked).length} locked · {crossings} leader conflicts.{" "}
            {Object.keys(manual).length > 0 && (
              <span>{Object.keys(manual).length} edited</span>
            )}{" "}
            {dual && compare && "Previous date uses the same interval."}
          </>
        )}{" "}
        {labels && diagnostics.empty.size > 0 && (
          <span className="coverageNote">
            {diagnostics.empty.size === allStations.length
              ? "Review · No results on this sheet"
              : diagnostics.empty.size +
                " of " +
                allStations.length +
                " groups without results"}
          </span>
        )}
        {diagnostics.units !== "ok" && "Invalid source units. "}
        {message}
      </div>
      {labels && (review || editing) && (
        <div className="leaderNotes">
          {editing && (
            <>
              <span>
                Drag a hollow handle to add a bend or a solid one to move it.
                Double-click a solid handle to restore that leader.
              </span>
              <button onClick={editor.clearPaths}>Reset leaders</button>
            </>
          )}
          {review && (
            <>
              <span>
                Start at 100. Deduct 25 per table overlap or covered station and
                10 per leader conflict. Minimum 0. Geometry only.
              </span>
              {findings.map((f, i) => (
                <span key={i}>
                  −{f.cost} {f.reason} · {[...new Set(f.names)].join(" / ")}
                </span>
              ))}
            </>
          )}
        </div>
      )}
      {opened &&
        editor.wrap(
          <svg
            ref={svg}
            data-paper={paper}
            data-analyte={analyte}
            data-year={year}
            data-number={number}
            data-score={score}
            data-missing={diagnostics.missing}
            data-empty={JSON.stringify([...diagnostics.empty])}
            data-previous={JSON.stringify(diagnostics.previous)}
            data-display={labels ? display : "all"}
            data-units={diagnostics.units}
            data-overlaps={issues.map((i) => i.name).join(", ")}
            data-leaders={findings
              .filter((f) => !f.names.length)
              .map((f) => f.reason)
              .join(", ")}
            data-credit={background?.credit ?? ""}
            data-image={
              !image
                ? "loading"
                : image === "failed"
                  ? "failed"
                  : image === "none"
                    ? "none"
                    : "ready"
            }

            data-ready={
              (image.startsWith("data:") || image === "none") &&
              !issues.length &&
              !!number.trim()
                ? "yes"
                : "no"
            }
            viewBox="0 0 1700 1100"
            xmlns="http://www.w3.org/2000/svg"
            className="plot"
            fontFamily="Arial, Helvetica, sans-serif"
            fontSize="16"
            fill="#102c3e"
          >
            <rect width="1700" height="1100" fill="white" />
            <rect x="25" y="25" width="1650" height="880" fill="#b9c9ce" />
            {image.startsWith("data:") && (
              <image href={image} x="25" y="25" width="1650" height="880" />
            )}
            {overview && <SheetIndex index={indexMap} xy={xy} />}
            {showBoundary && (
              <polygon
                points={boundary.map((p) => xy(p).join(",")).join(" ")}
                fill="#00cebc"
                fillOpacity=".08"
                stroke="#00ffe4"
                strokeWidth="4"
                strokeDasharray="14 6"
              />
            )}
            {[...context, ...stations].map((s) => {
              const muted =
                display === "context" && diagnostics.empty.has(s.name);
              return (
                <g
                  key={s.name}
                  data-group={labels && !muted ? undefined : s.name}
                  data-context={muted ? "yes" : "no"}
                >
                  {s.points.map(([a, b], i) =>
                    labels && !muted && a === s.x && b === s.y ? null : (
                      <circle
                        key={i}
                        cx={a}
                        cy={b}
                        r={muted ? 6 : 8}
                        fill={muted ? "#778591" : colorBy ? "white" : "#ffc14c"}
                        stroke={muted ? "#fff" : "#112739"}
                        strokeWidth="3"
                      />
                    ),
                  )}
                </g>
              );
            })}
            {labels && editor.links(classes)}
            {enabled &&
              stations.map((s) => {
                const { x, y, events, badge } = editor.table(s.name);
                const { samples, best } = s;
                return (
                  <g
                    key={s.name}
                    className="stationBox"
                    data-station={s.name}
                    transform={`translate(${x},${y})`}
                    {...events}
                    fontSize={font(16)}
                  >
                    <rect
                      width={W}
                      height={H}
                      fill="white"
                      stroke="#112c3d"
                      strokeWidth="2"
                    />
                    {dual ? (
                      <g className="analytical">
                        <rect
                          x="1"
                          y="1"
                          width={W - 2}
                          height="43"
                          fill="#f2f8f8"
                        />
                        <text
                          x={W / 2 + (numbered ? 11 : 0)}
                          y="19"
                          fontWeight="bold"
                          textAnchor="middle"
                          fontSize={font(W === 222 ? 13 : 16)}
                        >
                          {s.sample
                            ? props.sites
                                .get(s.sample.screen.site_id)!
                                .name.split(" (")[0]
                                .replace(/\s+/g, " ")
                            : s.name}
                        </text>
                        <text
                          x={W / 2}
                          y="38"
                          textAnchor="middle"
                          fontSize={font(15)}
                        >
                          {s.sample
                            ? depth
                              ? s.sample.screen.top_ft +
                                "–" +
                                s.sample.screen.bottom_ft +
                                " ft bgs"
                              : "Selected interval"
                            : "No result in " + (year || "period")}
                        </text>
                        {shade && (
                          <rect
                            x="1"
                            y="71"
                            width={W - 2}
                            height="26"
                            fill="#dfeff7"
                          />
                        )}
                        <path
                          d={
                            `M0 44H${W} M0 71H${W} M0 97H${W} M94 44V124` +
                            (compare ? " M197 44V124" : "")
                          }
                          fill="none"
                          stroke="#223e4c"
                          strokeWidth="1.3"
                        />
                        <text
                          x="10"
                          y="63"
                          fontWeight="bold"
                          fontSize={font(15)}
                        >
                          µmol/L
                        </text>
                        <text x="10" y="90">
                          Nitrate
                        </text>
                        <text x="10" y="116">
                          Chloride
                        </text>
                        {Array.from({ length: compare ? 2 : 1 }, (_, j) => {
                          const col = s.sample?.columns[j];
                          return (
                            <g
                              key={j}
                              textAnchor="middle"
                              transform={`translate(${94 + ((j + 0.5) * (W - 94)) / (compare ? 2 : 1)} 0)`}
                            >
                              <text
                                y="63"
                                fontWeight="bold"
                                fontSize={font(15)}
                              >
                                {dates
                                  ? (col?.date ?? "—")
                                  : j
                                    ? "Previous"
                                    : "Latest"}
                              </text>
                              {[0, 1].map((i) => {
                                const v = col?.values[i];
                                return (
                                  <text
                                    key={i}
                                    y={90 + i * 26}
                                    fontSize={font(17)}
                                    fill={
                                      v?.concentration == null
                                        ? "#536571"
                                        : "#0e2836"
                                    }
                                    fontWeight={
                                      v?.concentration == null
                                        ? "normal"
                                        : "bold"
                                    }
                                  >
                                    {v?.reported ?? "—"}
                                  </text>
                                );
                              })}
                            </g>
                          );
                        })}
                      </g>
                    ) : (
                      <>
                        <rect width="6" height={H} fill="#007d78" />
                        <text
                          x={numbered ? 30 : 16}
                          y="26"
                          fontSize={font(17)}
                          fontWeight="bold"
                        >
                          {s.name}
                        </text>
                        <text x="16" y="51">
                          {best ? best.reported + " µmol/L" : " "}
                          {!best
                            ? samples.length
                              ? "Below limit only"
                              : "No result"
                            : ""}
                        </text>
                        <text textAnchor="end" x="188" y="51">
                          {best?.sampled.slice(0, 4)}
                        </text>
                      </>
                    )}
                    {badge}
                  </g>
                );
              })}
            {enabled && editor.handles}
            <rect
              x="25"
              y="25"
              width="1650"
              height="1050"
              fill="none"
              stroke="#122a37"
              strokeWidth="2"
            />
            <path d="M25 905H1675" stroke="#122a37" strokeWidth="2" />
            {detail ? (
              <>
                <Locator index={indexMap} />
                {!colorBy && (
                  <>
                    <circle
                      cx="334"
                      cy="932"
                      r="8"
                      stroke="#112739"
                      fill="#ffc14c"
                      strokeWidth="2"
                    />
                    <text x="350" y="938" fontWeight="bold">
                      Sampling position · {groups.length} groups on this sheet
                    </text>
                  </>
                )}
              </>
            ) : (
              <>
                {" "}
                <g fontWeight="bold" fontSize="18">
                  <text x="45" y="938">
                    Legend
                  </text>
                  {!colorBy && (
                    <text x="350" y="938">
                      Groundwater monitoring
                    </text>
                  )}
                </g>
                <circle
                  cx="56"
                  cy="969"
                  r="8"
                  strokeWidth="3"
                  stroke="#112739"
                  fill={colorBy && !numbered ? "white" : "#ffc14c"}
                />
                <text x="79" y="975">
                  {labels && numbered
                    ? "Number = station table"
                    : "Sampling position"}
                </text>
                {showBoundary && (
                  <>
                    <rect
                      x="46"
                      y="994"
                      width="21"
                      height="17"
                      fill="#e4fcf9"
                      stroke="#008d83"
                      strokeDasharray="5 2"
                      strokeWidth="2"
                    />
                    <text x="79" y="1009">
                      Reporting area
                    </text>
                  </>
                )}
                <text x="45" y="1046">
                  {props.filtered
                    ? "Filtered intervals"
                    : "Demonstration figure"}
                </text>
              </>
            )}
            {colorBy && (
              <ConcentrationKey
                entries={capeKey}
                title={
                  colorBy +
                  " (µmol/L) · " +
                  (dual ? "First column" : "Station peak") +
                  " · White = other sampling position"
                }
              />
            )}
            <text x="350" y="968">
              {!labels
                ? locations + " sampling positions"
                : dual
                  ? (deep ? "Deepest" : "Shallowest") +
                    " interval on latest sampling date per station"
                  : locations + " coordinates · " + count + " intervals"}
            </text>
            <text x="350" y="994">
              {!labels
                ? overview
                  ? "Numbered frames show detail map extents."
                  : "Groundwater network"
                : dual
                  ? "µmol/L · Bold = detected · < = limit · — = unavailable"
                  : "Peak detection (µmol/L) and year by station group."}
            </text>
            <text x="350" y="1020">
              {labels && diagnostics.empty.size > 0
                ? (dual && depth ? "ft bgs · " : "") +
                  (display === "context"
                    ? "Gray = no result"
                    : display === "sampled"
                      ? "No result · hidden"
                      : "No result") +
                  " · " +
                  diagnostics.empty.size +
                  " of " +
                  allStations.length +
                  " groups"
                : labels && dual && depth
                  ? "ft bgs = feet below ground"
                  : overview
                    ? "Frames may overlap. Each group is listed once."
                    : "Reporting selection only"}
            </text>
            <text x="350" y="1046">
              USGS Cape Cod v1.1 · {background?.credit}
            </text>
            <g
              transform="translate(1020 955)"
              textAnchor="middle"
              fontWeight="bold"
            >
              <text y="-23">N</text>
              <path
                d="M0 -17L-11 14 0 8 11 14Z"
                fill="white"
                stroke="#102c3e"
                strokeWidth="2"
              />
              <path d="M0 -17V8L-11 14Z" />
            </g>
            <g transform="translate(877.125 1006)">
              {[0, 1, 2, 3].map((i) => (
                <rect
                  key={i}
                  x={(i * bar) / 4}
                  width={bar / 4}
                  height="10"
                  fill={i % 2 ? "white" : "#102c3e"}
                  stroke="#102c3e"
                />
              ))}
              <text y="-7">0</text>
              <text x={bar / 2} y="-7" textAnchor="middle">
                {feet / 2}
              </text>
              <text x={bar} y="-7" textAnchor="end">
                {feet} ft
              </text>
              <text x="143" y="40" textAnchor="middle">
                Web Mercator · North up
              </text>
            </g>
            <g textAnchor="end">
              <text x="1655" y="934" fontWeight="bold">
                Figure {number}
              </text>
              <text x="1655" y="962" fontSize="22" fontWeight="bold">
                {!labels
                  ? overview
                    ? "Sheet Index · " + (dual ? "Nitrate + Chloride" : analyte)
                    : "Groundwater Monitoring Locations"
                  : dual
                    ? "Nitrate and Chloride in Groundwater"
                    : analyte + " in Groundwater"}
              </text>
              <text x="1655" y="987">
                {detail && entry
                  ? entry.name.slice(0, -5).slice(0, 19) + entry.name.slice(-5)
                  : (entry?.name ??
                    (preset
                      ? "Central Monitoring Area"
                      : "Selected locations"))}{" "}
                · {(labels || overview) && year ? year : "1994–2017"}
                {labels && dual && compare ? " + prior dates" : ""}
              </text>
              <text x="1655" y="1011">
                {detail
                  ? "Cape Cod · " + indexMap.total + " groups in set"
                  : entry && !entry.ids
                    ? "Cape Cod · Demo boundary"
                    : "Cape Cod, Massachusetts"}
              </text>
            </g>
            <FigureMark />
          </svg>,
        )}
    </>
  );
  if (embedded) return content;
  return (
    <>
      <p>
        {labels
          ? groups.length +
            " station groups · Choose chemistry and sampling dates in preview."
          : "Location map · No analytical tables"}
      </p>
      {dense && (
        <p>
          Over 30 station groups. Narrow the area or turn off analytical
          callouts for a location map.
        </p>
      )}
      <button
        disabled={dense}
        data-generate=""
        className="action"
        onClick={() => {
          open(true);
          dialog.current!.showModal();
        }}
      >
        Create map figure
      </button>
      <dialog ref={dialog} className="figureStudio" onClose={() => open(false)}>
        {content}
      </dialog>
    </>
  );
}
