import React, { useState, useLayoutEffect, useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Maximize2,
  Minimize2,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from "lucide-react";
import sites from "virtual:cape-cod-pfas-2022";
import { points, dx, dy, rad } from "./aerial.mjs";
import "./analytical.css";

export const mapViews = ["analytical-map", "map-depths", "map-compounds"];
const modes = ["Peak results", "Compare depths", "Multiple compounds"];
const depthPairs = [
  ["36.28", "36.77"],
  ["76.32", "76.85"],
  ["96.37", "96.94"],
];
const compounds = ["PFOS", "PFOA", "PFHxS"];
const reading = ([v, q, f]) => q + v + (f ? " " + f : "");
const currentMode = () => mapViews.indexOf(location.hash.slice(1));
const panels = [[0, 1, 2, 3, 4], [0, 3], [3]];
const focusDefault = [1, 3, 3];

function Results({ index: i, mode, active, pair, selectPair, focus, inspect }) {
  const site = sites[i];
  const pick = (row, key = "PFOS") => {
    focus(i);
    inspect({ site, row, key });
  };
  const peak = site.profile.find((r) => r.id === site.peak.id);
  const number = site.number;
  const depths =
    mode === 1
      ? depthPairs.map((pair) => pair[i === 0 ? 0 : 1])
      : ["36.77", "56.82"];
  const rows = depths.map((d) => site.profile.find((r) => r.depth === d));
  return (
    <div
      className={"dataSlip slip" + number + (active ? " chosen" : "")}
      data-location={number}
    >
      <div className="slipTitle">
        <strong>MA-MIW {number}</strong>
        <span>Sep {site.day}, 2022</span>
      </div>
      {!mode ? (
        <button className="peakBtn" onClick={() => pick(peak)}>
          <span className="peakTag">
            Peak PFOS <ArrowUpRight size={17} />
          </span>
          <span className="peakNumber">
            {peak.pfos[0]}{" "}
            <small>ng/L{peak.pfos[2] ? " (" + peak.pfos[2] + ")" : ""}</small>
          </span>
          <span className="slipDepth">{peak.depth} ft below surface</span>
        </button>
      ) : mode === 1 ? (
        <>
          <div className="depthLine slipHead">
            <span>Depth (ft)</span>
            <span>PFOS (ng/L)</span>
          </div>
          {rows.map((r, j) => (
            <div
              key={r.id}
              className={"depthLine" + (j === pair ? " match" : "")}
            >
              <button
                aria-label={"Highlight " + r.depth + " ft at " + number}
                aria-pressed={pair === j}
                onClick={() => {
                  focus(i);
                  selectPair(j);
                }}
              >
                {r.depth}
              </button>
              <button
                className="resultLink"
                aria-label={"Open PFOS at " + number + ", " + r.depth + " ft"}
                onClick={() => {
                  selectPair(j);
                  pick(r);
                }}
              >
                {reading(r.pfos)}
              </button>
            </div>
          ))}
        </>
      ) : (
        <>
          <div className="chemLine slipHead">
            <span>ng/L</span>
            {depths.map((d) => (
              <span key={d}>{d} ft</span>
            ))}
          </div>
          {compounds.map((key) => {
            const max = Math.max(
              ...site.profile
                .filter((r) => !r.results[key][1])
                .map((r) => +r.results[key][0]),
            );
            return (
              <div key={key} className="chemLine">
                <strong>{key}</strong>
                {rows.map((r) => {
                  const hit = +r.results[key][0] === max;
                  return (
                    <button
                      key={r.id}
                      className={"resultLink" + (hit ? " match" : "")}
                      aria-label={
                        "Open " +
                        key +
                        " at " +
                        r.depth +
                        " ft" +
                        (hit ? ", maximum" : "")
                      }
                      onClick={() => pick(r, key)}
                    >
                      {hit ? "◆ " : ""}
                      {reading(r.results[key])}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

// Place the HTML slips and SVG leaders on the same pixel grid as the projected wells.
function Plot({ mode, active, setActive, pair, selectPair, inspect, choose }) {
  const ref = useRef(null);
  const [size, resize] = useState([1000, 650]);
  const [failed, fail] = useState(false);
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([{ contentRect: r }]) =>
      resize([r.width, r.height]),
    );
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const [w, h] = size,
    small = w < 790;
  const span = small
    ? w - 78
    : mode === 2
      ? w * 0.5
      : Math.min(w * 0.68, ((h - (mode === 0 ? 470 : 395)) * dx) / dy);
  const scale = span / dx;
  const x0 =
    (small || mode !== 2 ? (w - span) / 2 : w * 0.42) - points[0].x * scale;
  const y0 =
    h * 0.5 - (!small && !mode ? 14 : 0) - (points[4].y + dy / 2) * scale;
  const pos = points.map((p) => ({ x: x0 + p.x * scale, y: y0 + p.y * scale }));
  const distance = span > 445 ? 100 : 50;
  const visible = small && !mode ? [active] : panels[mode];
  const offsets = [0.155, 0.335, 0.5, 0.695, 0.823];
  function leader(i) {
    const { x, y } = pos[i];
    if (mode === 2) return [x, y, x - 36, y - 36, w * 0.3, y - 36];
    const down = mode === 1 ? i === 3 : i % 2 === 1;
    const tx = w * (mode === 1 ? (down ? 0.814 : 0.186) : offsets[i]);
    const ty = down ? h - (mode === 1 ? 174 : 129) : mode === 1 ? 174 : 129;
    const bend = down ? y + 32 : y - 32;
    const turn = tx + (x - tx) * 0.4;
    return [x, y, turn, bend, tx, bend, tx, ty];
  }
  return (
    <div className={"mapLayout mode" + mode}>
      <div className="plotFrame" ref={ref}>
        {!failed && (
          <img
            src={import.meta.env.BASE_URL + "pfas/naip-aoc.jpg"}
            alt=""
            onError={() => fail(true)}
            style={{ left: x0, top: y0, width: 3000 * scale }}
          />
        )}
        <div className="plotTint" />
        <svg className="leaders" width="100%" height="100%" aria-hidden="true">
          {!small &&
            visible.map((i) => (
              <g key={i}>
                {[5, 2.2].map((n) => (
                  <polyline
                    key={n}
                    points={leader(i).join(" ")}
                    fill="none"
                    strokeLinejoin="round"
                    strokeWidth={n}
                    stroke={
                      n === 5 ? "#061824d9" : active === i ? "#60ebd7" : "white"
                    }
                  />
                ))}
              </g>
            ))}
        </svg>
        {pos.map(({ x, y }, i) => (
          <button
            key={i}
            aria-label={"Focus MA-MIW " + sites[i].number}
            aria-pressed={i === active}
            className={
              "wellTag" + (panels[mode].includes(i) ? " included" : "")
            }
            style={{ left: x, top: y }}
            onClick={() =>
              panels[mode].includes(i) ? setActive(i) : choose(0, i)
            }
          >
            {sites[i].number}
          </button>
        ))}
        <div className="arrowN" aria-label="North is up">
          N
          <svg viewBox="0 0 16 22">
            <path d="M8 0 16 22 8 17 0 22Z" fill="white" />
          </svg>
        </div>
        <div
          className="mapScale"
          style={{ width: (distance * scale * 0.75) / Math.cos(41.637 * rad) }}
        >
          {distance} m
        </div>
        <div className="mapCredit">
          {failed ? "Location diagram" : "USDA NAIP · USGS The National Map"}
        </div>
      </div>
      <div className="slipLayer">
        {small && !mode && (
          <button
            className="stepPeak"
            aria-label="Previous peak"
            onClick={() => setActive((active + 4) % 5)}
          >
            <ChevronLeft />
          </button>
        )}
        {visible.map((i) => (
          <Results
            key={i + "-" + mode}
            index={i}
            mode={mode}
            active={active === i}
            pair={pair}
            focus={setActive}
            selectPair={selectPair}
            inspect={inspect}
          />
        ))}
        {small && !mode && (
          <button
            className="stepPeak"
            aria-label="Next peak"
            onClick={() => setActive((active + 1) % 5)}
          >
            <ChevronRight />
          </button>
        )}
      </div>
    </div>
  );
}

export default function AnalyticalMap({ inspect }) {
  const initial = Math.max(0, currentMode());
  const [mode, setMode] = useState(initial),
    [active, setActive] = useState(focusDefault[initial]),
    [pair, selectPair] = useState(0);
  const screen = useRef(null),
    expand = useRef(null);
  const [full, setFull] = useState(false);
  function choose(m, i = focusDefault[m]) {
    setMode(m);
    setActive(i);
    selectPair(0);
    history.replaceState(null, "", "#" + mapViews[m]);
  }
  useLayoutEffect(() => {
    function sync() {
      screen.current.close();
      const m = currentMode();
      if (m >= 0) {
        setMode(m);
        setActive(focusDefault[m]);
        selectPair(0);
      }
    }
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useLayoutEffect(() => {
    if (full) screen.current.showModal();
  }, [full]);
  const figure = (
    <div className="mapSheet">
      <div className="mapTools">
        <div className="mapHeading">
          <MapPin size={18} /> Figure 1A <span>September 2022</span>
        </div>
        <div className="mapModes">
          {modes.map((m, i) => (
            <button key={m} aria-pressed={mode === i} onClick={() => choose(i)}>
              {m}
            </button>
          ))}
        </div>
        <div className="mapActions">
          <button
            aria-label="Reset map"
            title="Reset map"
            onClick={() => choose(0)}
          >
            <RotateCcw size={18} />
          </button>
          <button
            ref={full ? undefined : expand}
            aria-label={full ? "Exit full screen" : "Full screen map"}
            title={full ? "Exit full screen" : "Full screen map"}
            onClick={() => (full ? screen.current.close() : setFull(true))}
          >
            {full ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
          </button>
        </div>
      </div>
      <Plot
        {...{ mode, active, setActive, pair, selectPair, inspect, choose }}
      />
      <div className="mapNote" aria-live="polite">
        {mode === 0 ? (
          <>
            <b>Select a location or open a peak result.</b> Each box shows the
            highest PFOS detection at that location. The laboratory flagged the
            result at 212 for dilution (d).
          </>
        ) : mode === 1 ? (
          <>
            <div className="pairTools">
              {[37, 76, 97].map((n, j) => (
                <button
                  key={n}
                  aria-pressed={pair === j}
                  onClick={() => selectPair(j)}
                >
                  ≈ {n} ft
                </button>
              ))}
            </div>
            <b>
              {
                [
                  "Near 37 feet, the higher result came from 214.",
                  "Near 76 feet, the higher result came from 211.",
                  "At 214, the laboratory detected PFOS below the reporting level (n).",
                ][pair]
              }
            </b>{" "}
            Select a depth to compare both locations or a concentration to
            inspect the record.
          </>
        ) : (
          <>
            <b>◆ Highest detection for each compound across 15 samples.</b> At
            214, the PFOA and PFHxS peaks occurred 20.05 feet deeper than the
            PFOS peak. Select a concentration to inspect its record.
          </>
        )}
      </div>
    </div>
  );
  return (
    <section id="analytical-map" className="wrap analytical">
      <div className="eyebrow">02 / Analytical results map</div>
      <h2>How did PFOS vary across the study area?</h2>
      <p>
        At four of the five locations, peak PFOS concentrations ranged from 173
        to 343 ng/L. At 212, the peak reached 475 ng/L. The map places each
        result at its monitoring location and shows how far below land surface
        the sample came from.
      </p>
      {!full ? figure : <div className="mapSpace" />}
      <dialog
        ref={screen}
        className="mapDialog"
        aria-label="Groundwater analytical results"
        onClose={() => {
          setFull(false);
          requestAnimationFrame(() =>
            expand.current?.focus({ preventScroll: true }),
          );
        }}
      >
        {full && figure}
      </dialog>
      <p className="meta">
        Depths are measured below local land surface. The symbols mark sampling
        locations. No concentrations were estimated between locations.
      </p>
      <a className="action" href="#profiles">
        Compare the complete profiles <ArrowRight size={18} />
      </a>
    </section>
  );
}
