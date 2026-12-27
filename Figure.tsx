import { useEffect, useMemo, useRef, useState } from "react";
import type { Screen } from "./Globe";
import { inside, type XY } from "./plume";
import "./figure.css";

import { arrange, type Positions } from "./tableLayout";
import { selectSample, type Reading } from "./sampleTable";
type Site = { name: string; rows: Reading[] };
type Props = { sites: Map<string, Site>; screens: Screen[] };
const boundary: XY[] = [
  [-70.54175, 41.63522],
  [-70.54045, 41.63497],
  [-70.53874, 41.63497],
  [-70.5386, 41.63599],
  [-70.54022, 41.63662],
  [-70.54175, 41.63638],
];
const rad = Math.PI / 180,
  R = 6378137;
const north = (lat: number) =>
  R * Math.log(Math.tan(Math.PI / 4 + (lat * rad) / 2));
const cx = -70.54015 * R * rad,
  cy = north(41.63579),
  k = Math.cos(41.63579 * rad),
  scale = (1650 * k) / 440;
const xy = ([x, y]: XY): XY => [
  850 + (x * R * rad - cx) * scale,
  465 - (north(y) - cy) * scale,
];
const bbox = [
  cx - 825 / scale,
  cy - 440 / scale,
  cx + 825 / scale,
  cy + 440 / scale,
].join(",");
const url =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=" +
  bbox +
  "&bboxSR=3857&imageSR=3857&size=2475,1320&format=jpg&f=image";
type Station = {
  name: string;
  points: XY[];
  members: Screen[];
  x: number;
  y: number;
};
function group({ sites, screens }: Props) {
  const groups = new Map<string, Station>();
  for (const s of screens) {
    const ll: XY = [s.longitude, s.latitude];
    if (!"WMCD".includes(s.site_type) || !inside(ll, boundary)) continue;
    const name =
      sites
        .get(s.site_id)!
        .name.match(/MA-\w+\s+\d+/)?.[0]
        .replace(/\s+/g, " ") ?? s.site_id;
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
const outline = boundary.map(xy).flatMap(([x, y], i, points) => {
  const [a, b] = points[(i + 1) % points.length];
  const n = Math.ceil(Math.hypot(x - a, y - b) / 5);
  return Array.from({ length: n }, (_, j): XY => [
    x + ((a - x) * j) / n,
    y + ((b - y) * j) / n,
  ]);
});
const baseKey = "sitelens.figure.564.v1";
export function Reports(props: Props) {
  const groups = useMemo(() => group(props), [props.sites, props.screens]);
  const dialog = useRef<HTMLDialogElement>(null),
    svg = useRef<SVGSVGElement>(null);
  const [opened, open] = useState(false),
    [image, setImage] = useState(""),
    [retry, reload] = useState(0),
    [analyte, choose] = useState("Both"),
    [year, setYear] = useState(""),
    [deep, setDeep] = useState(false),
    [compare, setCompare] = useState(false),
    [shade, setShade] = useState(true),
    [number, numbering] = useState("2-3"),
    [busy, work] = useState(false),
    [message, warn] = useState("");
  const dual = analyte === "Both",
    W = dual ? (compare ? 300 : 222) : 200,
    H = dual ? 124 : 68;
  const stations = useMemo(
    () =>
      groups.map((s) => {
        const sample = dual
          ? selectSample(s.members, props.sites, year, deep)
          : undefined;
        const [x, y] = sample
          ? xy([sample.screen.longitude, sample.screen.latitude])
          : [s.x, s.y];
        return { ...s, x, y, sample };
      }),
    [groups, props.sites, dual, year, deep],
  );
  const key = dual ? baseKey + ".table." + W : baseKey;
  const [layouts, setLayouts] = useState<Record<string, Positions>>(() =>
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
  const locked = layouts[key];
  const lock = (p: Positions) => setLayouts((old) => ({ ...old, [key]: p }));
  const drag = useRef<{ name: string; dx: number; dy: number } | null>(null);
  const { positions, issues, crossings } = useMemo(
    () => arrange(stations, locked, W, H, outline),
    [stations, locked, W, H],
  );
  const count = stations.reduce((n, s) => n + s.members.length, 0),
    locations = stations.reduce((n, s) => n + s.points.length, 0);
  useEffect(() => {
    if (!opened) return;
    const abort = new AbortController();
    setImage("");
    fetch(url, { signal: abort.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const blob = await r.blob();
        const bitmap = await createImageBitmap(blob);
        bitmap.close();
        const reader = new FileReader();
        reader.onload = () => {
          if (!abort.signal.aborted) setImage(String(reader.result));
        };
        reader.readAsDataURL(blob);
      })
      .catch(() => {
        if (!abort.signal.aborted) setImage("failed");
      });
    return () => abort.abort();
  }, [opened, retry]);
  function update(p: Positions) {
    lock(p);
    try {
      localStorage.setItem(key, JSON.stringify(p));
    } catch {
      warn("Layout could not be saved in this browser.");
    }
  }
  function cursor(e: React.PointerEvent) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current!.getScreenCTM()!.inverse(),
    );
  }
  async function download(pdf: boolean) {
    work(true);
    warn("");
    try {
      const sheet = svg.current!.cloneNode(true) as SVGSVGElement;
      sheet.removeAttribute("class");
      sheet.setAttribute("width", "17in");
      sheet.setAttribute("height", "11in");
      const file = "SiteLens-" + analyte + "-564";
      if (pdf) {
        const { jsPDF } = await import("jspdf"),
          { svg2pdf } = await import("svg2pdf.js");
        const doc = new jsPDF({
          orientation: "landscape",
          unit: "pt",
          format: [1224, 792],
        });
        sheet.setAttribute("width", "1224");
        sheet.setAttribute("height", "792");
        await svg2pdf(sheet, doc, { width: 1224, height: 792 });
        doc.save(file + ".pdf");
      } else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([new XMLSerializer().serializeToString(sheet)], {
            type: "image/svg+xml",
          }),
        );
        link.download = file + ".svg";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 5000);
      }
    } catch {
      warn("Export failed. Retry or use the other format.");
    } finally {
      work(false);
    }
  }
  return (
    <div className="toolScroll reports">
      <h3>Figure Studio</h3>
      <strong>Central monitoring area</strong>
      <p>Cape Cod · Station 564 and nearby wells</p>
      <div className="filterStats">
        <b>{stations.length} station groups</b>
        {locations} coordinates · {count} intervals
      </div>
      <p>
        Fixed reporting polygon · All depths · 1994–2017. Map filters excluded.
      </p>
      <button
        className="action"
        onClick={() => {
          open(true);
          dialog.current!.showModal();
        }}
      >
        Create map figure
      </button>
      <dialog ref={dialog} className="figureStudio" onClose={() => open(false)}>
        {opened && (
          <>
            <div className="figBar">
              <strong>Figure Studio</strong>
              <label>
                Figure{" "}
                <input
                  aria-label="Figure number"
                  maxLength={12}
                  value={number}
                  onChange={(e) => numbering(e.target.value)}
                />
              </label>
              <select
                aria-label="Figure analyte"
                value={analyte}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="Both">Nitrate + Chloride</option>
                <option value="Nitrate">Nitrate peak</option>
                <option value="Chloride">Chloride peak</option>
              </select>
              {dual && (
                <>
                  <select
                    aria-label="Sampling period"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                  >
                    <option value="">Latest per station</option>
                    {Array.from({ length: 24 }, (_, i) => 2017 - i).map((y) => (
                      <option key={y}>{y}</option>
                    ))}
                  </select>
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
              <button onClick={() => update({})}>Auto layout</button>
              {["SVG", "PDF"].map((t) => (
                <button
                  key={t}
                  disabled={
                    busy ||
                    !image ||
                    image === "failed" ||
                    !!issues.length ||
                    !number.trim()
                  }
                  onClick={() => download(t === "PDF")}
                >
                  Export {t}
                </button>
              ))}
              <button onClick={() => dialog.current!.close()}>
                Close figure
              </button>
            </div>
            <div className="figStatus" role="status">
              {!image ? (
                "Loading Esri imagery…"
              ) : image === "failed" ? (
                <button onClick={() => reload(retry + 1)}>
                  Imagery unavailable · Retry
                </button>
              ) : issues.length ? (
                "Resolve label or symbol overlaps at " +
                issues.map((i) => i.name).join(", ")
              ) : (
                stations.length + " labels · No box or symbol overlaps"
              )}{" "}
              · Drag to lock · Double-click to release ·{" "}
              {Object.keys(locked).length} locked · {crossings} leader
              conflicts.{" "}
              {dual &&
                "Depth shown for the selected sample. Previous date uses the same interval."}{" "}
              {message}
            </div>
            <div className="figSheet">
              <svg
                ref={svg}
                viewBox="0 0 1700 1100"
                xmlns="http://www.w3.org/2000/svg"
                className="plot"
                fontFamily="Arial, Helvetica, sans-serif"
                fontSize="16"
                fill="#102c3e"
                onPointerMove={(e) => {
                  if (!drag.current) return;
                  const p = cursor(e),
                    { name, dx, dy } = drag.current;
                  lock({
                    ...locked,
                    [name]: [
                      Math.max(36, Math.min(1664 - W, p.x - dx)),
                      Math.max(36, Math.min(894 - H, p.y - dy)),
                    ],
                  });
                }}
                onLostPointerCapture={() => {
                  drag.current = null;
                  update(locked);
                }}
              >
                <rect width="1700" height="1100" fill="white" />
                <rect x="25" y="25" width="1650" height="880" fill="#b9c9ce" />
                {image.startsWith("data:") && (
                  <image href={image} x="25" y="25" width="1650" height="880" />
                )}
                <polygon
                  points={boundary.map((p) => xy(p).join(",")).join(" ")}
                  fill="#00cebc"
                  fillOpacity=".08"
                  stroke="#00ffe4"
                  strokeWidth="4"
                  strokeDasharray="14 6"
                />
                {stations.map((s) => {
                  const [x, y] = positions[s.name];
                  return (
                    <g key={s.name}>
                      {[6, 2].map((w) => (
                        <line
                          key={w}
                          x1={s.x}
                          y1={s.y}
                          x2={x + W / 2}
                          y2={y + H / 2}
                          stroke={w === 6 ? "white" : "#132d41"}
                          strokeWidth={w}
                        />
                      ))}
                      {s.points.map(([a, b], i) => (
                        <circle
                          key={i}
                          cx={a}
                          cy={b}
                          r="8"
                          fill="#ffc14c"
                          stroke="#112739"
                          strokeWidth="3"
                        />
                      ))}
                    </g>
                  );
                })}
                {stations.map((s) => {
                  const [x, y] = positions[s.name];
                  const samples = s.members.flatMap((m) =>
                    props.sites
                      .get(m.site_id)!
                      .rows.filter(
                        (r) =>
                          r.interval_id === m.interval_id &&
                          r.analyte_id === analyte.toLowerCase() &&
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
                  return (
                    <g
                      key={s.name}
                      className="stationBox"
                      transform={`translate(${x},${y})`}
                      onDoubleClick={() => {
                        const next = { ...locked };
                        delete next[s.name];
                        update(next);
                      }}
                      onPointerDown={(e) => {
                        const p = cursor(e);
                        drag.current = {
                          name: s.name,
                          dx: p.x - x,
                          dy: p.y - y,
                        };
                        e.currentTarget.setPointerCapture(e.pointerId);
                      }}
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
                            x={W / 2}
                            y="19"
                            fontWeight="bold"
                            textAnchor="middle"
                            fontSize={W === 222 ? 14 : 17}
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
                            fontSize="15"
                          >
                            {s.sample
                              ? s.sample.screen.top_ft +
                                "–" +
                                s.sample.screen.bottom_ft +
                                " ft bgs"
                              : "No sample in " + (year || "period")}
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
                          <text x="10" y="63" fontWeight="bold" fontSize="15">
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
                                <text y="63" fontWeight="bold" fontSize="15">
                                  {col?.date ?? "—"}
                                </text>
                                {[0, 1].map((i) => {
                                  const v = col?.values[i];
                                  return (
                                    <text
                                      key={i}
                                      y={90 + i * 26}
                                      fontSize="17"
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
                          <text x="16" y="26" fontSize="19" fontWeight="bold">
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
                    </g>
                  );
                })}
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
                <g fontWeight="bold" fontSize="18">
                  <text x="45" y="938">
                    Legend
                  </text>
                  <text x="350" y="938">
                    Groundwater monitoring
                  </text>
                </g>
                <circle
                  cx="56"
                  cy="969"
                  r="8"
                  strokeWidth="3"
                  stroke="#112739"
                  fill="#ffc14c"
                />
                <text x="79" y="975">
                  Sampling position
                </text>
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
                <text x="45" y="1046">
                  Demonstration figure
                </text>
                <text x="350" y="968">
                  {dual
                    ? (deep ? "Deepest" : "Shallowest") +
                      " interval on latest sampling date per station"
                    : locations +
                      " coordinates · " +
                      count +
                      " intervals · All depths"}
                </text>
                <text x="350" y="994">
                  {dual
                    ? "Bold = detected · < = below limit · — = unavailable"
                    : "Labels show peak detection and year by station group."}
                </text>
                <text x="350" y="1020">
                  {dual
                    ? "ft bgs = feet below ground · Boundary = report extent"
                    : "The reporting area does not define a plume boundary."}
                </text>
                <text x="350" y="1046">
                  USGS Cape Cod v1.1 · Imagery © Esri and contributors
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
                      x={i * 71.4375}
                      width="71.4375"
                      height="10"
                      fill={i % 2 ? "white" : "#102c3e"}
                      stroke="#102c3e"
                    />
                  ))}
                  <text y="-7">0</text>
                  <text x="142.875" y="-7" textAnchor="middle">
                    125
                  </text>
                  <text x="285.75" y="-7" textAnchor="end">
                    250 ft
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
                    {dual
                      ? "Nitrate and Chloride in Groundwater"
                      : analyte + " in Groundwater"}
                  </text>
                  <text x="1655" y="987">
                    Central Monitoring Area ·{" "}
                    {dual && year ? year : "1994–2017"}
                    {dual && compare ? " + prior dates" : ""}
                  </text>
                  <text x="1655" y="1011">
                    Cape Cod, Massachusetts
                  </text>
                  <text
                    x="1655"
                    y="1056"
                    fontWeight="bold"
                    fontSize="32"
                    fill="#007e78"
                  >
                    SiteLens
                  </text>
                </g>
                <path
                  d="M1483 1034l17 -8 17 8 -17 8Z M1483 1042l17 8 17 -8 M1483 1050l17 8 17 -8"
                  fill="none"
                  stroke="#007e78"
                  strokeWidth="3"
                />
              </svg>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
