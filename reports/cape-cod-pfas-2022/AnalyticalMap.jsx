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

import MapControls from "./MapControls.jsx";
import {
  mapModel,
  mapViews,
  peaks,
  reading,
  band,
  selectDepths,
  commonRows,
} from "./mapModel.mjs";
export { mapViews };
const model = mapModel(sites);
const modes = ["Peak results", "Compare depths", "Multiple compounds"];

function Results({ index: i, state, info, change, focus, inspect, explore }) {
  const { chemical: k, mode, pair, step, keys, only } = state;
  const site = sites[i],
    number = site.number;
  const top = peaks(site, k);
  const pick = (row, key = k) => {
    focus(i);
    inspect({ site, row, key });
  };
  function result(r, key, hit = false) {
    const value = r.results[key];
    if (only && value[1])
      return (
        <span key={r.id} className="omitted" aria-label="Non-detect hidden">
          —
        </span>
      );
    return (
      <button
        key={r.id}
        className={"resultLink" + (hit ? " match" : "")}
        aria-label={
          "Open " +
          key +
          " at " +
          number +
          ", " +
          r.depth +
          " ft" +
          (hit ? ", maximum" : "")
        }
        onClick={() => {
          if (mode === 1) change({ step: band(r), focus: i });
          else focus(i);
          inspect({ site, row: r, key });
        }}
      >
        {hit ? "◆ " : ""}
        {reading(value)}
      </button>
    );
  }
  const rows = info.pairs.map((p) => p[pair.indexOf(i)]);
  return (
    <div
      className={
        "dataSlip slip" + number + (state.focus === i ? " chosen" : "")
      }
      data-location={number}
    >
      <div className="slipTitle">
        <strong>MA-MIW {number}</strong>
        <span>Sep {site.day}, 2022</span>
      </div>
      {!mode ? (
        top.length ? (
          <div className="peakGroup" key={k}>
            <button className="peakBtn" onClick={() => pick(top[0])}>
              <span className="peakTag">
                Peak {k}
                <ArrowUpRight size={17} />
              </span>
              <span className="peakNumber">
                {top[0].results[k][0]}{" "}
                <small>
                  ng/L
                  {top[0].results[k][2]
                    ? " (" + top[0].results[k][2] + ")"
                    : ""}
                </small>
              </span>
              <span className="slipDepth">{top[0].depth} ft below surface</span>
            </button>
            {top.slice(1).map((r) => (
              <button key={r.id} className="tieLink" onClick={() => pick(r)}>
                Also at {r.depth} ft <ArrowUpRight size={14} />
              </button>
            ))}
          </div>
        ) : (
          <button className="peakBtn noPeak" onClick={() => explore(i)}>
            <span className="peakTag">
              {k} · {site.count} samples <ArrowUpRight size={16} />
            </span>
            <strong>No detections</strong>
            <span className="slipDepth">Inspect sample limits</span>
          </button>
        )
      ) : mode === 1 ? (
        <>
          <div className="depthLine slipHead">
            <span>Depth (ft)</span>
            <span>{k} (ng/L)</span>
          </div>
          {rows.map((r) => (
            <div
              key={r.id}
              className={"depthLine" + (band(r) === step ? " match" : "")}
            >
              <button
                aria-label={"Highlight " + r.depth + " ft at " + number}
                aria-pressed={band(r) === step}
                onClick={() => change({ focus: i, step: band(r) })}
              >
                {r.depth}
              </button>
              {result(r, k)}
            </div>
          ))}
        </>
      ) : (
        <>
          <div className="chemLine slipHead">
            <span>ng/L</span>
            {info.multi.map((r) => (
              <span key={r.id}>{r.depth} ft</span>
            ))}
          </div>
          {keys.map((key) => (
            <div key={key} className="chemLine">
              <strong>{key}</strong>
              {info.multi.map((r) =>
                result(r, key, peaks(site, key).includes(r)),
              )}
            </div>
          ))}
        </>
      )}
    </div>
  );
}

// Place the HTML slips and SVG leaders on the same pixel grid as the projected wells.
function Plot(props) {
  const { state, focus: setActive } = props;
  const { mode, focus: active } = state;
  const panels = [[0, 1, 2, 3, 4], state.pair, [active]];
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
      : mode === 1
        ? w * 0.32
        : Math.min(w * 0.68, ((h - 470) * dx) / dy);
  const scale = span / dx;
  const x0 =
    (small || mode !== 2 ? (w - span) / 2 : w * 0.42) - points[0].x * scale;
  const y0 =
    h * 0.5 - (!small && !mode ? 14 : 0) - (points[4].y + dy / 2) * scale;
  const pos = points.map((p) => ({ x: x0 + p.x * scale, y: y0 + p.y * scale }));
  const distance = span > 445 ? 100 : 50;
  const visible = (small && !mode ? [active] : panels[mode]).filter(
    (i) => mode || !state.only || peaks(sites[i], state.chemical).length,
  );

  const offsets = [0.155, 0.335, 0.5, 0.695, 0.823];
  function leader(i) {
    const { x, y } = pos[i];
    if (mode === 2) {
      const ty = Math.min(...pos.slice(0, i + 1).map((p) => p.y)) - 48;
      return [
        x,
        y,
        x,
        ty + 14,
        x - 14,
        ty,
        w * 0.39,
        ty,
        w * 0.39,
        h / 2,
        w * 0.3,
        h / 2,
      ];
    }
    if (mode === 1) {
      const side = i === state.pair[0] ? -1 : 1;
      const ty = side < 0 ? h * 0.28 : h * 0.72;
      return [
        x,
        y,
        x,
        ty - side * 14,
        x + side * 14,
        ty,
        w * (side < 0 ? 0.21 : 0.79),
        ty,
      ];
    }
    const down = i % 2 === 1;
    const tx = w * offsets[i];
    const ty = down ? h - 129 : 129;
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
            onClick={() => setActive(i)}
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
        {!visible.length && (
          <button
            className="emptyPeaks"
            onClick={() => props.change({ only: false })}
          >
            No detections{small ? " at " + sites[active].number : ""} · Show
            sample limits
          </button>
        )}
        {visible.map((i) => (
          <Results key={i + "-" + mode} index={i} {...props} />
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
  const [state, setState] = useState(() => model.parse(location.hash));
  const [custom, setCustom] = useState(false);
  const { mode, chemical } = state;
  const info = model.describe(state);
  const lastBox = useRef(null);
  function change(patch) {
    const next = { ...state, ...patch };
    if (next.mode === 2)
      lastBox.current = {
        focus: next.focus,
        keys: next.keys,
        depths: next.depths,
      };
    setState(next);
    history.replaceState(null, "", model.serialize(next));
  }
  function setPair(pair, focus) {
    const available = commonRows(sites, pair);
    change({
      pair,
      focus,
      step: available.some(([r]) => band(r) === state.step) ? state.step : 4,
    });
  }
  function focus(i) {
    if (mode === 1 && !state.pair.includes(i)) {
      const pair = [...state.pair];
      pair[pair.indexOf(state.focus)] = i;
      setPair(
        pair.sort((a, b) => a - b),
        i,
      );
    } else if (mode === 2 && i !== state.focus) {
      const site = sites[i];
      const target = state.depths.map(
        (d) => site.profile.find((r) => band(r) === band({ depth: d }))?.depth,
      );
      change({ focus: i, depths: selectDepths(site, target) });
    } else change({ focus: i });
  }
  function explore(i) {
    change({
      mode: 2,
      focus: i,
      depths: selectDepths(sites[i], []),
      keys: [chemical],
      only: false,
    });
    setCustom(true);
  }
  function buildBox() {
    const i = state.focus;
    change({
      mode: 2,
      depths: selectDepths(sites[i], []),
      keys: [chemical, ...state.keys.filter((k) => k !== chemical).slice(0, 4)],
    });
  }
  function choose(m) {
    if (m === mode) return;
    if (m === 2 && lastBox.current) {
      change({ mode: m, ...lastBox.current });
      return;
    }
    const i = m === 1 ? state.pair[1] : m === 2 ? 3 : 1;
    change({
      mode: m,
      focus: i,
      depths: selectDepths(sites[i], []),
      keys:
        m === 2 && !state.keys.includes(chemical)
          ? [chemical, ...state.keys.slice(0, 4)]
          : state.keys,
    });
  }
  function reset() {
    lastBox.current = null;
    change(model.initial());
    setCustom(false);
  }
  const screen = useRef(null),
    expand = useRef(null);
  const [full, setFull] = useState(false);
  useLayoutEffect(() => {
    function sync() {
      screen.current.close();
      if (mapViews.includes(location.hash.slice(1).split("?")[0])) {
        lastBox.current = null;
        setState(model.parse(location.hash));
        setCustom(false);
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
          <button aria-label="Reset map" title="Reset map" onClick={reset}>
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
      <MapControls
        {...{
          state,
          model,
          info,
          change,
          focus,
          custom,
          setCustom,
          setPair,
          buildBox,
        }}
      />
      <Plot {...{ state, info, focus, change, inspect, explore }} />
      <div className="mapNote">
        {mode === 1 && (
          <div className="pairTools">
            {info.pairs.map(([a, b]) => (
              <button
                key={a.id}
                aria-pressed={state.step === band(a)}
                onClick={() => change({ step: band(a) })}
              >
                ≈{" "}
                {{ 4: 37, 8: 76, 10: 97 }[band(a)] ??
                  Math.round((+a.depth + +b.depth) / 2)}{" "}
                ft
              </button>
            ))}
          </div>
        )}
        <div className="figureLegend">
          {mode === 2
            ? "◆ Highest detection in the location’s full profile"
            : mode === 1
              ? "Select a depth to highlight both samples. Select a marker to replace the active location."
              : model.counts[chemical]
                ? "Select a peak to inspect its laboratory record."
                : "Select a location box to compare the reported upper bounds."}
          {info.flags.map((f) => (
            <span key={f}>{f}</span>
          ))}
        </div>
        <div className="finding62" aria-live="polite" aria-atomic="true">
          <div className="findingHeading">
            <span>What the results show</span>
            <strong>{info.title}</strong>
          </div>
          <div>{info.story}</div>
        </div>
      </div>
    </div>
  );
  return (
    <section id="analytical-map" className="wrap analytical">
      <div className="eyebrow">02 / Analytical results map</div>
      <h2>
        {mode === 2
          ? "How did the compounds vary with depth?"
          : "How did " + chemical + " vary across the study area?"}
      </h2>
      <p>
        {mode === 2
          ? "The table compares two samples from the selected location. Diamonds mark the highest detected concentration of each compound across the full profile."
          : mode === 1
            ? "Each row pairs samples collected at similar depths below local land surface. The highlighted row compares the two locations at the selected depths."
            : chemical === "PFOS"
              ? "At four of the five locations, peak PFOS concentrations ranged from 173 to 343 ng/L. At 212, the peak reached 475 ng/L. The laboratory flagged that result for dilution (d)."
              : "The map shows the highest detection of " +
                chemical +
                " at each monitoring location. Where the laboratory reported only upper bounds, the box identifies the samples with no detections."}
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
