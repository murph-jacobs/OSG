import { Guide } from "../../features/Guide.jsx";
import React, { useState, useMemo, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { median } from "simple-statistics";
import { Layout } from "../layout.jsx";
import { criteria, screen } from "../../pfas/core.mjs";
import { predict, contours, validCell, plane } from "../../plume.ts";
import { Mixture } from "../../pfas/Mixture.jsx";
import { inputs, examples, sample } from "./data.json";
import "./analyze.css";

const media = import.meta.env.BASE_URL + "analyze/";
function Choices({ label, items, index, set }) {
  return (
    <div className="switch" role="group" aria-label={label}>
      {items.map((item, i) => (
        <button key={item} aria-pressed={i === index} onClick={() => set(i)}>
          {item}
        </button>
      ))}
    </div>
  );
}
function Metric({ label, children }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <b>{children}</b>
    </div>
  );
}
const palette = [
  [65, 45, 125],
  [42, 98, 173],
  [22, 176, 172],
  [142, 220, 121],
  [255, 220, 91],
];
function renderGrid(canvas, g) {
  const ctx = canvas.getContext("2d"),
    n = 4;
  canvas.width = (g.rows - 1) * n;
  canvas.height = (g.cols - 1) * n;
  const frame = ctx.createImageData(canvas.width, canvas.height);
  for (let j = 0; j < g.rows - 1; j++)
    for (let i = 0; i < g.cols - 1; i++) {
      const k = j * g.cols + i;
      if (!validCell(g, k)) continue;
      for (let v = 0; v < n; v++)
        for (let u = 0; u < n; u++) {
          const value = plane(g, k, (u + 0.5) / n, (v + 0.5) / n);
          const t = Math.min(3.999, value / 80),
            m = Math.floor(t);
          const offset =
            4 * ((i * n + u) * canvas.width + canvas.width - 1 - j * n - v);
          for (let c = 0; c < 3; c++)
            frame.data[offset + c] =
              palette[m][c] + (palette[m + 1][c] - palette[m][c]) * (t - m);
          frame.data[offset + 3] = 255;
        }
    }
  ctx.putImageData(frame, 0, 0);
  ctx.strokeStyle = "#ebffffa6";
  ctx.lineWidth = 1.2;
  for (const { lines } of contours(g, [40, 80, 160, 240])) {
    for (const line of lines) {
      ctx.beginPath();
      line.forEach((xy, i) => {
        const [x, y] = pos(g, xy);
        ctx[i ? "lineTo" : "moveTo"](x * canvas.width, y * canvas.height);
      });
      ctx.stroke();
    }
  }
}
function pos({ bounds: [[w, n], [e, s]] }, [x, y]) {
  return [(y - s) / (n - s), (x - w) / (e - w)];
}
function Plume() {
  const [radius, change] = useState(1),
    [index, select] = useState(0),
    [show, set] = useState(true);
  const g = useMemo(() => predict(inputs, [250, 500, 750][radius]), [radius]);
  const canvas = useRef();
  useEffect(() => renderGrid(canvas.current, g), [g]);
  const well = inputs[index];
  return (
    <section id="plume">
      <small>01 / Nitrate plume modeling</small>
      <h2>What happens between wells?</h2>
      <p>
        Start with 55 measured peaks. See how the search radius changes the extent of the estimates.
      </p>
      <Guide target=".switch button[aria-pressed=false]">Change the search radius or select a well.</Guide>
      <div className="analysisGrid">
        <div className="instrument">
          <div className="instrumentHead">
            <b>2016 · Nitrate</b>
            <button aria-pressed={show} onClick={() => set(!show)}>
              {show ? "Hide estimates" : "Show estimates"}
            </button>
          </div>
          <div className="field">
            <canvas
              ref={canvas}
              hidden={!show}
              aria-label="Inverse distance weighted estimate, north to the right"
            />
            {inputs.map((p, i) => {
              const [x, y] = pos(g, p.xy);
              return (
                <button
                  key={p.name + i}
                  className="well"
                  aria-pressed={i === index}
                  aria-label={p.name + " · " + p.value + " µmol/L"}
                  title={p.name + " · " + p.value + " µmol/L"}
                  style={{ left: x * 100 + "%", top: y * 100 + "%" }}
                  onClick={() => select(i)}
                />
              );
            })}
          </div>
          <div className="scale">
            <span>South</span>
            <span>North →</span>
          </div>
          {show && (
            <>
              <div className="ramp" />
              <div className="scale">
                <span>0</span>
                <span>80</span>
                <span>160</span>
                <span>240</span>
                <span>320+</span>
              </div>
            </>
          )}
          <div className="hint">
            {show
              ? "Estimated nitrate · µmol/L · White lines are contours"
              : "Measured locations only"}{" "}
            · Dots mark inputs
          </div>
          <Choices
            label="Search radius"
            items={["250 m", "500 m", "750 m"]}
            index={radius}
            set={(i) => {
              change(i);
              set(true);
            }}
          />
          <div className="hint" aria-live="polite">
            Search radius · {g.radius} m · {g.count.toLocaleString("en-US")}{" "}
            estimated grid points
          </div>
        </div>
        <article className="reader" aria-live="polite">
          <small>Measured peak · Nitrate</small>
          <h3>{well.name}</h3>
          <div className="big">
            {well.value} <span>µmol/L</span>
          </div>
          <Metric label="Sample date">{well.date}</Metric>
          <Metric label="Depth below land">{well.depth} ft</Metric>
          <label>
            Inspect a location
            <select value={index} onChange={(e) => select(+e.target.value)}>
              {inputs.map((r, i) => (
                <option key={i} value={i}>
                  {r.name} · {r.value} µmol/L
                </option>
              ))}
            </select>
          </label>
        </article>
      </div>
      <p className="context">
        The model uses each location’s highest 2016 nitrate detection from
        intervals overlapping 0–5 m elevation (NGVD29). Nearby wells carry more
        weight. Blank areas lack model support. Samples can differ in depth and
        date.
      </p>
      <a className="more" href="../../methods/#plume">
        How the model works →
      </a>
    </section>
  );
}
const fmt = (n) => Number(n.toPrecision(3)).toString();
// USGS Imagery Only, zoom 16, tiles x19924–19928 and y24415–24417.
// The 1152 × 640 crop starts 18 px east and 88 px south of the NW corner.
function TrendMap({active, choose}) {
  return <>
    <div className="trendMap" role="group" aria-label="Cape Cod nitrate trends by sampling depth">
      <span className="northMark">↑ N</span>
      {[0,1].map(k=>{
        const [lon,lat]=examples[k].xy;
        const x=((lon+180)/360*65536-19924)*256-18;
        const y=((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*32768-24415)*256-88;
        return <div key={k} className={'trendPin '+(k?'westLabel':'')} style={{
          left:`calc(50% + ${x-576} * var(--px))`,
          top:`calc(50% + ${y-320} * var(--px))`
        }}>
          <div className="pinLabel">
            <b>{examples[k].name.split('-')[1]}</b>
            {examples.map(({xy,id,status},j)=>String(xy)===String(examples[k].xy) &&
              <button key={id} aria-pressed={active===j} onClick={()=>choose(j)}>
                <strong aria-hidden="true">{status==='Increasing'?'↑':status==='Decreasing'?'↓':'–'}</strong>
                <span>{status}<br/>{id.split('/').slice(1).join('–')} ft</span>
              </button>)}
          </div>
        </div>
      })}
      <span className="mapSource">USGS · The National Map</span>
    </div>
    <p className="context">Arrows show nitrate change over time. Depths are in feet below land surface.</p>
  </>
}
function History() {
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
  const [i, set] = useState(0),
    [selected, pick] = useState(0);
  const t = examples[i],
    rows = t.series;
  const time = (d) =>
    (Date.parse(d) - Date.parse(rows[0][0])) / 86400000 / 365.2425;
  const span = time(rows.at(-1)[0]);
  const a = median(rows.map(([d, v]) => v - t.slope * time(d))),
    b = a + t.slope * span;
  const max = Math.max(...rows.map((r) => r[1]), a, b) * 1.08,
    min = Math.min(0, a, b);
  const x = (d) => 60 + (time(d) * 540) / span,
    y = (v) => 255 - (220 * (v - min)) / (max - min);
  const [date, value] = rows[selected];
  return (
    <section id="trends">
      <small>02 / Mann–Kendall trends</small>
      <h2>Is nitrate changing over time?</h2>
      <p>
        Nitrate fell at one well and rose at another about 570 metres away.
        At the deeper interval in SDW 473, there was no significant trend.
      </p>
      <Guide target=".westLabel button">Select a depth on the map to update the chart.</Guide>
      <TrendMap active={i} choose={n=>{set(n);pick(0)}} />
      <Choices
        label="Trend examples"
        items={examples.map((r) => r.status)}
        index={i}
        set={(n) => {
          set(n);
          pick(0);
        }}
      />
      <div className="analysisGrid">
        <div className="instrument">
          <div className="instrumentHead">
            <b>Nitrate · µmol/L</b>
            <span>┄ Sen’s slope</span>
          </div>
          <svg
            viewBox="0 0 640 310"
            aria-label="Daily median measurements and fitted Sen slope"
            className="history"
          >
            {[0, 1, 2, 3, 4].map((j) => {
              let v = min + (j * (max - min)) / 4;
              return (
                <g key={j}>
                  <path d={"M60 " + y(v) + "H600"} stroke="#365667" />
                  <text x="51" y={y(v) + 6} textAnchor="end">
                    {fmt(v)}
                  </text>
                </g>
              );
            })}
            <path
              d={"M60 " + y(a) + "L600 " + y(b)}
              stroke="#ffcf73"
              strokeWidth="3"
              strokeDasharray="9 6"
            />
            <path
              d={"M" + x(date) + " 26V255"}
              stroke="#9edee5"
              strokeDasharray="3 4"
            />
            {rows.map(([d, v], j) => (
              <circle
                key={d}
                cx={x(d)}
                cy={y(v)}
                r={j === selected ? 10 : 6}
                stroke={j === selected ? "white" : "#092536"}
                strokeWidth="2"
                fill="#56ead7"
                onPointerEnter={() => pick(j)}
                onClick={() => pick(j)}
              >
                <title>
                  {d} · {v} µmol/L
                </title>
              </circle>
            ))}
            <text x="60" y="292">
              {rows[0][0]}
            </text>
            <text x="600" y="292" textAnchor="end">
              {rows.at(-1)[0]}
            </text>
          </svg>
          <Guide target="input[type=range]">Slide through sampling dates.</Guide>
          <input
            type="range"
            aria-label="Sampling date"
            min="0"
            max={rows.length - 1}
            value={selected}
            aria-valuetext={date}
            onChange={(e) => pick(+e.target.value)}
          />
          <div className="instrumentHead" aria-live="polite">
            <span>{date}</span>
            <b>{value} µmol/L</b>
          </div>
        </div>
        <article className="reader">
          <small>{t.status}</small>
          <h3>{t.name}</h3>
          <div className="big">
            {t.slope > 0 ? "+" : ""}
            {fmt(t.slope)} <span>µmol/L per year</span>
          </div>
          <Metric label="Depth below land">
            {t.id.split("/").slice(1).join("–")} ft
          </Metric>
          <Metric label="Sampling dates">{rows.length}</Metric>
          <Metric label="Adjusted p">{fmt(t.adjusted)}</Metric>
          <p>
            {i === 2
              ? "The evidence does not establish a consistent direction."
              : "The measured series shows a significant " +
                (i ? "increase" : "decrease") +
                " over this period."}
          </p>
        </article>
      </div>
      <p className="context">
        These examples use full interval histories. Of 2,211 nitrate intervals,
        379 qualified for testing. SiteLens adjusts for multiple comparisons
        across that network. A trend alone cannot explain its cause.
      </p>
      <a className="more" href="../../methods/#trends">
        Review the trend test →
      </a>
    </section>
  );
}
const rule = criteria[0],
  compounds = Object.keys(rule.limits).sort(
    (a, b) =>
      Number(sample.results[b]?.[0] || 0) / rule.limits[b] -
      Number(sample.results[a]?.[0] || 0) / rule.limits[a],
  );
function Screening() {
  const [c, set] = useState("PFOS");
  const [v, remark, flag] = sample.results[c] || [],
    status = screen(sample, c, rule),
    limit = rule.limits[c];
  const above = compounds.filter(
    (n) => screen(sample, n, rule) === "Above",
  ).length;
  return (
    <section id="screening">
      <small>03 / PFAS screening</small>
      <h2>Which results need a closer look?</h2>
      <p>
        At MIW 340, {above} of the {compounds.length} listed compounds exceeded
        their EPA tapwater screening levels.
      </p>
      <Guide target="button.compound">Choose a compound to compare its result with the threshold.</Guide>
      <div className="analysisGrid">
        <div className="instrument screening">
          <div className="instrumentHead">
            <b>MIW 340 · 2022-11-28</b>
            <span>ng/L</span>
          </div>
          <div className="compound head">
            <span>Compound</span>
            <span>Result</span>
            <span>RSL</span>
            <span>Screen</span>
          </div>
          {compounds.map((k) => {
            const r = sample.results[k],
              state = screen(sample, k, rule);
            return (
              <button
                key={k}
                className="compound"
                data-state={state}
                aria-pressed={c === k}
                onClick={() => set(k)}
              >
                <b>{k}</b>
                <span>{r ? r[1] + r[0] : "—"}</span>
                <span>{rule.limits[k]}</span>
                <span>{state}</span>
              </button>
            );
          })}
        </div>
        <div className="cards27">
          <article className="reader" data-state={status} aria-live="polite">
            <small>{status} · Tapwater RSL</small>
            <h3>{c}</h3>
            <div className="big">
              {v ? remark + v : "—"} <span>ng/L</span>
            </div>
            <Metric label="Screening level">{limit} ng/L</Metric>
            {flag && <Metric label="USGS flag">{flag}</Metric>}
            <p>
              {status === "Above"
                ? Number((+v / limit).toPrecision(4)).toLocaleString("en-US") +
                  " times the screening level."
                : status === "Unresolved"
                  ? "The reporting bound exceeds the screening level. The actual concentration could fall on either side."
                  : status === "No result"
                    ? "No result is available for this compound."
                    : status === "Non-detect"
                      ? "The nondetect bound is at or below the screening level."
                      : "The detected concentration is at or below the screening level."}
            </p>
          </article>
          <div className="hiClose">
            <small>Same sample · Four-compound mixture</small>
            <Mixture sample={sample} />
          </div>
        </div>
      </div>
      <p className="context">
        {sample.name} · {sample.depth} ft below land. EPA November 2024 regional
        screening levels (HQ 0.1) flag individual compounds for review. The
        Hazard Index uses a separate four-compound formula. Neither determines
        compliance.
      </p>
      <div className="links">
        <a href="../../features/hazard-index/">
          Compare Hazard Index examples →
        </a>
        <a href="../../methods/#screen">Screening methods →</a>
      </div>
    </section>
  );
}
function Analyze() {
  return (
    <Layout active="Analyze">
      <section className="lead">
        <div>
          <small>Analyze / Cape Cod, MA</small>
          <h1>
            Follow the <span>evidence.</span>
          </h1>
          <p>
            Model the gaps between wells, test a trend and inspect a PFAS
            result. Start with the measurements behind each finding.
          </p>
          <a href="#plume" className="cta">
            Explore the model ↓
          </a>
        </div>
        <figure>
          <Guide />
          <video
            aria-label="SiteLens analysis walkthrough"
            muted
            controls
            playsInline
            preload="none"
            poster={media + "cover.webp"}
            src={media + "analysis.mp4"}
          />
          <figcaption>
            Silent tour · 43 seconds · Plumes, trends and PFAS
          </figcaption>
        </figure>
      </section>
      <nav aria-label="Analysis examples">
        <a href="#plume">Plume model</a>
        <a href="#trends">Trends</a>
        <a href="#screening">PFAS screening</a>
      </nav>
      <Plume />
      <History />
      <Screening />
      <section className="try">
        <div>
          <h2>Try it in SiteLens</h2>
          <p>
            Open Analysis in the nitrate workspace or inspect a groundwater
            sample in PFAS.
          </p>
        </div>
        <div>
          <a href="../../app.html" className="cta">
            Nitrate / chloride →
          </a>
          <a href="../../pfas/" className="cta">
            PFAS →
          </a>
        </div>
      </section>
    </Layout>
  );
}
createRoot(document.getElementById("root")).render(<Analyze />);
