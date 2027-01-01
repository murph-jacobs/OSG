import React, { useState, useLayoutEffect, useRef } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Orbit,
  ScanLine,
  Play,
  Pause,
} from "lucide-react";
import sites from "virtual:cape-cod-pfas-2022";
import "./section.css";

export const stops = [
  {
    id: "section",
    name: "Cross-section",
    title: "Five profiles, 71 samples",
    text: "The section follows the monitoring locations from 211 to 215. Each column starts at its own land surface. Select a sample to inspect the laboratory record.",
    keys: ["211-76.32", "214-36.77"],
  },
  {
    id: "section-peaks",
    name: "Peak depths",
    title: "Similar peaks at different depths",
    text: "At 211 the highest PFOS detection occurred 39.55 feet deeper below local ground than at 214. These measurements alone cannot establish a connection between the two intervals.",
    keys: ["211-76.32", "214-36.77"],
    angle: 27,
  },
  {
    id: "section-shallow",
    name: "Shallow contrast",
    title: "A sharp change at 212",
    text: "The shallowest sample yielded the highest PFOS result in this investigation. The laboratory flagged it for dilution. About ten feet deeper, the concentration fell to 1.9 ng/L, then rose to 120 ng/L.",
    keys: ["212-26.71", "212-36.73", "212-46.74"],
    angle: 3,
  },
  {
    id: "section-limits",
    name: "Non-detects",
    title: "Two results below the reporting level",
    text: "At 215 the laboratory reported two successive results below 1.8 ng/L. Neither sample established the lower extent of PFOS.",
    keys: ["215-76.16", "215-86.17"],
    angle: 32,
  },
  {
    id: "section-deep",
    name: "Deeper samples",
    title: "PFOS appeared again at depth",
    text: "The next two samples at 215 contained PFOS. The interval between the last two samples in the profile spans 30.13 feet without measurements.",
    keys: ["215-96.18", "215-106.19"],
    angle: 12,
  },
];
// Local tangent plane in metres and the same Web Mercator imagery as the cover.
const rad = Math.PI / 180,
  R = 6378137,
  lat = 41.6376 * rad,
  cos = Math.cos(lat),
  lon = -70.50956 * rad;
const originX = (lon * R + 7851300) * cos,
  originY = (5108100 - R * Math.asinh(Math.tan(lat))) * cos;
let distance = 0;
const pts = sites.map((site, i) => {
  const x = (site.lon * rad - lon) * R * cos,
    y = (site.lat * rad - lat) * R;
  if (i) {
    const prev = sites[i - 1];
    distance += Math.hypot(
      (site.lon - prev.lon) * rad * R * cos,
      (site.lat - prev.lat) * rad * R,
    );
  }
  return { site, x, y, d: distance };
});
const samples = sites.flatMap((site, i) =>
  site.profile.map((row) => ({
    site,
    row,
    i,
    key: site.number + "-" + row.depth,
  })),
);
const fmt = ({
  row: {
    pfos: [v, q, f],
  },
}) => q + v + (f ? " " + f : "");
const initial = () => stops.findIndex((s) => "#" + s.id === location.hash);
export default function Section({ inspect }) {
  const [index, setIndex] = useState(Math.max(0, initial())),
    [angle, setAngle] = useState(stops[index].angle ?? 0),
    [playing, play] = useState(false);
  const box = useRef(),
    [w, setW] = useState(900);
  const stop = stops[index],
    section = index === 0;
  function go(i, auto = false) {
    if (!auto) play(false);
    setIndex(i);
    history.replaceState(null, "", "#" + stops[i].id);
  }
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setW(entry.contentRect.width),
    );
    observer.observe(box.current);
    function sync() {
      play(false);
      if (initial() >= 0) setIndex(initial());
    }
    window.addEventListener("hashchange", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("hashchange", sync);
    };
  }, []);
  useLayoutEffect(() => {
    const target = stop.angle ?? 0,
      start = performance.now();
    let frame;
    function tick(t) {
      const u = Math.min(1, (t - start) / 1100);
      setAngle(angle + ((target - angle) * (1 - Math.cos(Math.PI * u))) / 2);
      if (u < 1) frame = requestAnimationFrame(tick);
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      setAngle(target);
    else frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [index]);
  useLayoutEffect(() => {
    if (!playing) return;
    const visibility = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) play(false);
    });
    visibility.observe(box.current.parentElement);
    const timer = setTimeout(
      () => (index === 4 ? play(false) : go(index + 1, true)),
      8500,
    );
    return () => {
      clearTimeout(timer);
      visibility.disconnect();
    };
  }, [playing, index]);
  const c = Math.cos(angle * rad),
    s = Math.sin(angle * rad),
    mix = Math.min(1, angle / 3);
  const X = (p) => p.x * c + p.y * s,
    Y = (p) => p.x * s - p.y * c;
  const pad = w < 550 ? 38 : 76,
    span = w - pad - (w < 550 ? 29 : 70);
  const scale = span / (X(pts[4]) - X(pts[0])),
    left = pad - X(pts[0]) * scale,
    top = 79 + mix * 59;
  const vertical = Math.min(0.32 * scale, 0.66) * mix;
  const pos = pts.map((p) => ({
    x:
      pad +
      ((span * p.d) / distance) * (1 - mix) +
      (X(p) - X(pts[0])) * scale * mix,
    y: top + Y(p) * vertical,
  }));
  const floor = top + 370;
  function open(item) {
    play(false);
    inspect({ ...item, key: "PFOS" });
  }
  return (
    <section id="section" className="cut">
      <div className="wrap">
        <div className="eyebrow">04 / Underground · Figure 04</div>
        <h2>What lies between the profiles?</h2>
        <p>
          The five profiles trace a path across western Cape Cod. They show
          where the laboratory detected PFOS and where sampling left gaps. The
          measurements alone cannot define a continuous plume or a groundwater
          flow path.
        </p>
        <div className="theatre">
          <div className="stops">
            {stops.map((o, i) => (
              <button
                key={o.id}
                aria-pressed={index === i}
                onClick={() => {
                  go(i);
                  box.current.parentElement.scrollIntoView({ block: "start" });
                }}
              >
                {i === 0 ? (
                  <ScanLine size={17} />
                ) : i === 1 ? (
                  <Orbit size={17} />
                ) : null}{" "}
                {o.name}
              </button>
            ))}
          </div>
          <div className="underground" ref={box}>
            <svg width="100%" height="570" aria-hidden="true">
              <defs>
                <pattern
                  id="floorGrid"
                  width="40"
                  height="40"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M40 0H0V40"
                    fill="none"
                    stroke="#91ede7"
                    strokeOpacity=".35"
                    strokeWidth="1"
                  />
                </pattern>
                <linearGradient id="shaft">
                  <stop stopColor="#295267" />
                  <stop offset=".45" stopColor="#9bc8ce" />
                  <stop offset="1" stopColor="#16394f" />
                </linearGradient>
                <clipPath id="extent">
                  <rect x="-176" y="-96" width="352" height="192" rx="5" />
                </clipPath>
              </defs>
              <text x="16" y="24" fontWeight="600">
                Depth (ft)
              </text>
              <text x={w - 15} y="24" textAnchor="end">
                PFOS · ng/L
              </text>
              {mix > 0 && (
                <g opacity={mix}>
                  <g
                    transform={`matrix(${scale * c} ${vertical * s} ${-scale * s} ${vertical * c} ${left} ${top + 350})`}
                  >
                    <rect
                      x="-176"
                      y="-96"
                      width="352"
                      height="192"
                      fill="url(#floorGrid)"
                      stroke="#8bc9cf66"
                    />
                  </g>
                  {[-176, 176].flatMap((x) =>
                    [-96, 96].map((y) => (
                      <path
                        key={x + ":" + y}
                        d={`M${left + scale * (x * c - y * s)} ${top + vertical * (x * s + y * c)}v350`}
                        stroke="#80c5cb66"
                        strokeDasharray="4 6"
                      />
                    )),
                  )}
                </g>
              )}
              {mix > 0 && (
                <g
                  transform={`matrix(${scale * c} ${vertical * s} ${-scale * s} ${vertical * c} ${left} ${top})`}
                  opacity={mix}
                >
                  <rect
                    x="-176"
                    y="-96"
                    width="352"
                    height="192"
                    fill="#225464"
                  />
                  <image
                    href={import.meta.env.BASE_URL + "pfas/naip-aoc.jpg"}
                    x={-originX}
                    y={-originY}
                    width={4000 * cos}
                    height={2400 * cos}
                    clipPath="url(#extent)"
                    opacity=".78"
                  />
                  <rect
                    x="-176"
                    y="-96"
                    width="352"
                    height="192"
                    fill="none"
                    stroke="#abede4"
                    strokeWidth="1.5"
                  />
                </g>
              )}
              {[0, 40, 80, 120, 160].map((d) => (
                <g key={d}>
                  <polyline
                    points={pos.map((p) => p.x + "," + (p.y + d * 2)).join(" ")}
                    stroke={d ? "#c1e1ef44" : "#97e9dd"}
                    strokeDasharray={d ? "4 5" : ""}
                    fill="none"
                  />
                  <text x={pad - 14} y={pos[0].y + d * 2 + 5} textAnchor="end">
                    {d}
                  </text>
                </g>
              ))}
              {pos.map(({ x, y }, i) => (
                <g key={i}>
                  <rect
                    x={x - 4}
                    y={y}
                    width="8"
                    height={2 * sites[i].last + 10}
                    rx="4"
                    fill="url(#shaft)"
                  />
                  <ellipse
                    cx={x}
                    cy={y}
                    rx="12"
                    ry="5"
                    fill="#0a2d39"
                    stroke="#83e2d5"
                    strokeWidth="2"
                  />
                  <path d={`M${x} ${y} V${y - 18}`} stroke="white" />
                  <rect
                    x={x - 20}
                    y={y - 42}
                    width="40"
                    height="24"
                    rx="6"
                    fill="#13394b"
                    stroke="#b1dfde"
                  />
                  <text textAnchor="middle" x={x} y={y - 25} fontWeight="700">
                    {sites[i].number}
                  </text>
                  {section && (
                    <text x={x} y={floor} textAnchor="middle">
                      {Math.round(pts[i].d)}
                    </text>
                  )}
                </g>
              ))}
              {section && (
                <text textAnchor="middle" x={w / 2} y={floor + 29}>
                  Distance along section (m)
                </text>
              )}
            </svg>
            {samples.map((item) => {
              const { row, i, key } = item,
                hot = stop.keys.includes(key),
                [v, q] = row.pfos;
              const label =
                sites[i].number +
                " · " +
                row.depth +
                " ft · " +
                fmt(item) +
                " ng/L";
              return (
                <button
                  key={key}
                  aria-label={label}
                  data-tip={label}
                  className={
                    "bead " + (hot ? "halo " : "") + (q ? "empty" : "")
                  }
                  style={{
                    left: pos[i].x,
                    top: pos[i].y + 2 * row.depth,
                    "--diam": (q ? 9 : 9 + 7 * Math.sqrt(v / 475)) + "px",
                  }}
                  onClick={() => open(item)}
                >
                  <span />
                  {hot && w >= 560 && (
                    <b
                      aria-hidden="true"
                      className={i >= 3 ? "westLabel" : "eastLabel"}
                    >
                      {fmt(item)}
                    </b>
                  )}
                </button>
              );
            })}
          </div>
          <div className="keyline">
            ● Detected　 ○ Non-detect　 ◎ Focus　 ·　 PFOS (ng/L)
          </div>
          <div className="sceneFoot" aria-live="polite">
            <div>
              <div className="eyebrow">
                View {index + 1} of 5 ·{" "}
                {section ? "Measured section" : "Underground"}
              </div>
              <h3>{stop.title}</h3>
              <p>{stop.text}</p>
            </div>
            <div className="picks">
              {stop.keys.map((k) => {
                const item = samples.find((o) => o.key === k);
                return (
                  <button key={k} onClick={() => open(item)}>
                    <span>
                      MA-MIW {item.site.number} · {item.row.depth} ft
                    </span>
                    <strong>
                      {fmt(item)} <small>ng/L</small>
                    </strong>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="tour">
            <button
              onClick={() => go((index + 4) % 5)}
              aria-label="Previous view"
            >
              <ChevronLeft />
            </button>
            <button
              onClick={() => {
                if (playing) play(false);
                else {
                  box.current.parentElement.scrollIntoView({ block: "start" });
                  if (!index || index === 4) go(1, true);
                  play(true);
                }
              }}
            >
              {playing ? <Pause /> : <Play />}{" "}
              {playing ? "Pause tour" : "Play tour"}
            </button>
            <button onClick={() => go((index + 1) % 5)} aria-label="Next view">
              <ChevronRight />
            </button>
          </div>
        </div>
        <p className="meta">
          Depth in feet below local land surface. Vertical spacing is
          exaggerated for readability. The underground views use a flattened
          aerial surface and preserve local depths. Symbol size increases with
          detected concentration. The section follows the five locations in
          order. Imagery USDA NAIP via USGS The National Map.
        </p>
        <a className="action" href="#screening">
          Explore mixture screening <ArrowRight />
        </a>
      </div>
    </section>
  );
}
