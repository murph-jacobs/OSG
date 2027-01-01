import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "../features/show.css";
import { Guide } from "../features/Guide.jsx";
import { criteria, screen } from "../pfas/core.mjs";
import { profile, pfas } from "./records.json";
import "./style.css";

const usgs = "https://doi.org/10.5066/",
  tap = criteria[0],
  compounds = ["PFNA", "HFPO-DA", "PFBA", "PFPrA"];
function Pick({ items, index, set, label }) {
  return (
    <div className="switch" role="group" aria-label={label}>
      {items.map((v, i) => (
        <button key={v} aria-pressed={i === index} onClick={() => set(i)}>
          {v}
        </button>
      ))}
    </div>
  );
}
// USGS Imagery Only, Web Mercator zoom 15. Columns 9961–9966, rows 12207–12209.
function point([lon, lat]) {
  return {
    left: ((((lon + 180) / 360) * 32768 - 9961) / 6) * 100 + "%",
    top:
      (((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) * 16384 -
        12207) /
        3) *
        100 +
      "%",
  };
}
function Level({ name, value, sign }) {
  const rsl = tap.limits[name],
    max = Math.max(+value, rsl) * 1.2;
  return (
    <div className="limitChart">
      <div>
        {sign ? "Reporting limit" : "Measured"} · {value} ng/L
      </div>
      <div className="track">
        <div
          className={sign ? "hatched" : "solid"}
          style={{ width: (100 * value) / max + "%" }}
        />
        <div className="threshold" style={{ left: (100 * rsl) / max + "%" }} />
      </div>
      <div>
        0 <b>EPA screening level · {rsl} ng/L</b>
      </div>
      {sign && (
        <p className="fine">
          Hatching spans the possible range below the laboratory limit.
        </p>
      )}
    </div>
  );
}
function Atlas() {
  const [site, choose] = useState(0),
    [depth, pick] = useState(4),
    [compound, set] = useState(0);
  const r = site === 2 ? pfas : profile[depth],
    name = site === 2 ? compounds[compound] : ["nitrate", "chloride"][site];
  const state = site === 2 ? screen(pfas, name, tap) : "Measured";
  const [value, sign] = pfas.results[name] || [];
  const shown = site === 2 ? (value ? sign + value : "—") : r[name];
  return (
    <section id="atlas">
      <small>01 / Source explorer</small>
      <h1>
        From sample to <span>evidence.</span>
      </h1>
      <p>
        Explore two USGS groundwater releases from Cape Cod. Follow a
        measurement back to its sampling interval, date and original site
        identifier.
      </p>
      <Guide target=".switch button">
        Switch analytes or select a map pin to inspect a record.
      </Guide>
      <Pick
        items={["Nitrate", "Chloride", "PFAS"]}
        index={site}
        set={choose}
        label="Dataset and analyte"
      />
      <div className="split">
        <div>
          <div className="aerial">
            <span>↑ N　 Cape Cod, MA</span>
            {[profile[depth], pfas].map((row, j) => (
              <button
                key={j}
                style={point(row.xy)}
                aria-pressed={(site === 2) === Boolean(j)}
                onClick={() => choose(j ? 2 : 0)}
              >
                <b>{j ? "MIW 346" : "SDW 475"}</b>
              </button>
            ))}
          </div>
          <figcaption>
            Two selected locations · USGS The National Map
          </figcaption>
          {site === 2 ? (
            <>
              <h3>Four compounds, one sample</h3>
              <Pick
                label="Select PFAS"
                items={compounds}
                index={compound}
                set={set}
              />
              <p className="fine">
                A less-than sign marks a nondetect. A dash means the sample has
                no reported result for that compound.
              </p>
            </>
          ) : (
            <>
              <h3>SDW 475 · Select a depth</h3>
              <div className="depths">
                {profile.map((t, i) => (
                  <button
                    key={t.id}
                    onClick={() => pick(i)}
                    aria-pressed={depth === i}
                  >
                    <span>
                      {t.top}–{t.bottom} ft
                    </span>
                    <i>
                      <em style={{ width: t[name] / 16 + "%" }} />
                    </i>
                    <b>{t[name]}</b>
                  </button>
                ))}
              </div>
              <figcaption>{name} · µmol/L · Depth below land</figcaption>
            </>
          )}
        </div>
        <article aria-live="polite">
          <small>USGS · {site === 2 ? "PFAS v2" : "Plume v1.1"}</small>
          <h3>{r.name}</h3>
          <div className="amount">
            {shown} <span>{site === 2 ? "ng/L" : "µmol/L"}</span>
          </div>
          <strong>
            {name.toUpperCase()} · {state}
          </strong>
          {site === 2 && value && <Level {...{ name, value, sign }} />}
          <dl>
            <dt>Site ID</dt>
            <dd>{r.id}</dd>
            <dt>Collected</dt>
            <dd>{site === 2 ? "12 Dec 2023" : "5 Dec 1995"}</dd>
            <dt>Depth below land</dt>
            <dd>{site === 2 ? r.depth : r.top + "–" + r.bottom} ft</dd>
            {site === 2 ? (
              <>
                <dt>Tap water RSL</dt>
                <dd>{tap.limits[name]} ng/L</dd>
              </>
            ) : (
              <>
                <dt>Sample ID</dt>
                <dd>{r.sample}</dd>
              </>
            )}
          </dl>
          {site === 2 ? (
            <p>
              {
                {
                  Unresolved:
                    "The reporting limit exceeds the screening level. The actual concentration could fall on either side.",
                  Above:
                    "The detected concentration exceeds the screening level. This calls for review and does not establish a violation.",
                  "At or below":
                    "This detection is at or below the selected screening level.",
                  "No result":
                    "No measurement is available for comparison. A missing value cannot be treated as zero.",
                }[state]
              }
            </p>
          ) : (
            <p>
              The bar lengths compare eight reported concentrations on a common
              0–1,600 µmol/L scale. Each interval has its own USGS site ID.
            </p>
          )}
          <a href={usgs + (site === 2 ? "P145WXTD" : "F7DN448N")}>
            Open the USGS release →
          </a>
          {site === 2 && (
            <a href={tap.url}>EPA tap water RSL · November 2024 →</a>
          )}
        </article>
      </div>
    </section>
  );
}
const num = (v) =>
  Number(Number(v).toFixed(2)).toLocaleString("en-US", {
    maximumFractionDigits: 2,
  });
function Validation({ data }) {
  const [chem, setChem] = useState(0),
    [mode, setMode] = useState(0),
    [sel, select] = useState(null);
  const limit = chem ? 100 : 500;
  const rows = data.filter(
    (d) =>
      d[0] === (chem ? "nitrate" : "chloride") &&
      d[1] === (mode ? "pairs" : "single"),
  );
  const supported = rows.filter((d) => d[7] !== ""),
    high = supported.filter((d) => +d[6] >= limit);
  const hits = high.filter((d) => +d[7] >= limit);
  const focus =
    sel ??
    rows.findIndex((d) => +d[6] >= limit && d[7] !== "" && +d[7] < limit);
  const row = rows[focus];
  const scroll = React.useRef(null);
  useEffect(() => {
    const el = scroll.current;
    if (el.scrollWidth > el.clientWidth)
      el.scrollLeft = (x(row) * el.scrollWidth) / 720 - el.clientWidth / 2;
  }, [row]);
  function change(fn) {
    return (i) => {
      select(null);
      fn(i);
    };
  }
  const color = (d) =>
    d[7] === ""
      ? "#637f92"
      : +d[6] >= limit
        ? +d[7] >= limit
          ? "#60ebd7"
          : "#ffac61"
        : "#89bbff";
  const x = (d) => 46 + Number(d[4]) * 0.8,
    y = (d) => 32 + (20 - Number(d[5])) * 6;
  return (
    <section id="validation">
      <small>02 / Flight Studio · QW2016</small>
      <h2>Can the model find a missing peak?</h2>
      <p>
        Hide all depths at one group of wells, then ask the model to estimate
        those measurements from nearby wells. Withhold two adjacent groups to
        see what happens across a wider gap.
      </p>
      <Guide target=".switch button">
        Change the test, then select a point or move the interval slider.
      </Guide>
      <div className="tools">
        <Pick
          label="Test chemical"
          items={["Chloride", "Nitrate"]}
          index={chem}
          set={change(setChem)}
        />
        <Pick
          label="Withhold"
          items={["One group", "Adjacent pairs"]}
          index={mode}
          set={change(setMode)}
        />
      </div>
      <div className="split">
        <div className="plot">
          <small>Distance along transect · m</small>
          <div className="scroll" ref={scroll}>
            <svg
              viewBox="0 0 720 400"
              aria-label="Withheld intervals by station and elevation in metres NGVD29"
            >
              {[0, 200, 400, 600, 800].map((m) => (
                <g key={m}>
                  <path d={"M" + (46 + m * 0.8) + " 32v330"} />
                  <text x={46 + m * 0.8} y="21" textAnchor="middle">
                    {m}
                  </text>
                </g>
              ))}
              {[20, 10, 0, -10, -20, -30].map((z) => (
                <g key={z}>
                  <path d={"M46 " + (152 - z * 6) + "h640"} />
                  <text x="35" y={157 - z * 6} textAnchor="end">
                    {z}
                  </text>
                </g>
              ))}
              {rows.map((d, i) => (
                <circle
                  key={i}
                  cx={x(d)}
                  cy={y(d)}
                  r={+d[6] >= limit && d[7] !== "" ? 5.2 : 3.3}
                  fill={color(d)}
                  onClick={() => select(i)}
                >
                  <title>
                    {d[3]} · {d[6]} µmol/L
                  </title>
                </circle>
              ))}
              <g
                pointerEvents="none"
                transform={"translate(" + x(row) + " " + y(row) + ")"}
              >
                <circle
                  r="14"
                  fill="#61f4dc24"
                  stroke="white"
                  strokeWidth="2"
                />
                <circle r="5" fill={color(row)} stroke="white" />
              </g>
              <text x="46" y="388">
                Elevation · m NGVD29
              </text>
            </svg>
          </div>
          <div className="key">
            {[
              ["High found", "#60ebd7"],
              ["High missed", "#ffac61"],
              ["Below high threshold", "#89bbff"],
              ["Unsupported", "#637f92"],
            ].map(([text, c]) => (
              <span key={text}>
                <i style={{ background: c }} />
                {text}
              </span>
            ))}
          </div>
          <input
            type="range"
            min="0"
            max={rows.length - 1}
            value={focus}
            aria-label="Withheld interval"
            onChange={(e) => select(+e.target.value)}
          />
          <div className="scores">
            <div>
              <b>
                {supported.length} / {rows.length}
              </b>
              Intervals with estimates
            </div>
            <div>
              <b>
                {hits.length} / {high.length}
              </b>
              Supported highs found
            </div>
          </div>
        </div>
        <article aria-live="polite">
          <small>
            Station {num(row[4])} m · Test {focus + 1} of {rows.length}
          </small>
          <h3>
            {row[7] === ""
              ? "No model support"
              : +row[6] >= limit
                ? +row[7] >= limit
                  ? "High found"
                  : "High missed"
                : +row[7] >= limit
                  ? "High overprediction"
                  : "Below high threshold"}
          </h3>
          <small>{chem ? "Nitrate" : "Chloride"} · µmol/L</small>
          <div className="bars">
            {["Reported", "Estimated"].map((label, i) => (
              <div key={label}>
                {label}{" "}
                <b>
                  {row[i + 6] === "" ? "Unavailable" : i ? num(row[7]) : row[6]}
                </b>
                <div>
                  <i
                    style={{
                      width:
                        (row[i + 6] === "" || row[i + 6].startsWith("<")
                          ? 0
                          : (+row[i + 6] /
                              Math.max(
                                +row[7],
                                Number.parseFloat(row[6]) || 0,
                                limit,
                              )) *
                            100) + "%",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p>
            High = ≥{limit} µmol/L for this test. This threshold describes the
            visualization, not a regulatory limit.
          </p>
          <p className="fine">
            Interval · {row[3]}
            <br />
            Elevation · {num(row[5])} m NGVD29
          </p>
          <a href="../methods/holdouts.csv" download>
            Download all 1,072 tests ↓
          </a>
        </article>
      </div>
      <p>
        Only supported intervals count toward peak recovery. Chloride tests use
        sample coordinates and nitrate tests use the route centerline. These
        internal tests reuse one campaign. Chloride interpolation remains
        experimental, and nitrate flights show measurements only.
      </p>
      <a href="../methods/#validation">Review validation methods →</a>
    </section>
  );
}
function Evidence() {
  const [data, load] = useState(null);
  useEffect(() => {
    fetch("../methods/holdouts.csv")
      .then((r) => r.text())
      .then((text) => {
        const rows = text
          .trim()
          .split(/\r?\n/)
          .slice(1)
          .map((line) => line.split(","));
        if (rows.length !== 1072) throw Error();
        load(rows);
      })
      .catch(() => load(false));
  }, []);
  useEffect(() => {
    if (data && location.hash)
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [data]);
  return (
    <>
      <header>
        <a className="brand" href="../">
          <img alt="" src="../sitelens.svg" />
          Site<span>Lens</span>
        </a>
        <a href="../#sources">← Under the hood</a>
      </header>
      <nav>
        <a href="#atlas">Samples</a>
        <a href="#validation">Model tests</a>
        <a href="#register">Sources</a>
      </nav>
      <main>
        <Atlas />
        {data ? (
          <Validation data={data} />
        ) : (
          <section id="validation">
            {data === false ? (
              <a href="../methods/#validation">
                Test rows unavailable · Read published results →
              </a>
            ) : (
              "Loading model tests…"
            )}
          </section>
        )}
        <section id="register">
          <small>03 / Evidence register</small>
          <h2>What supports each view?</h2>
          <div className="register">
            {[
              [
                usgs + "F7DN448N",
                "USGS · Plume v1.1",
                "Nitrate and chloride measurements, sampling intervals and well locations.",
              ],
              [
                usgs + "P145WXTD",
                "USGS · PFAS v2",
                "Reported concentrations, laboratory qualifiers and detection limits.",
              ],
              [
                tap.url,
                "EPA · November 2024",
                "Historical tap water screening levels, table 405272. Check current criteria before use.",
              ],
              [
                usgs + "P1MZH3RJ",
                "USGS · Quashnet",
                "Water levels and stream stages used in the groundwater examples.",
              ],
              [
                "../methods/#sources",
                "Terrain & positioning",
                "USGS 3DEP surfaces and NOAA vertical shifts. MassGIS and Esri provide map context in the apps.",
              ],
              [
                "https://github.com/murph-jacobs/OSG/blob/main/scripts/methods-validation.py",
                "Reproduce the tests",
                "Inspect how the test groups, estimates and unsupported intervals were generated.",
              ],
            ].map(([url, label, desc]) => (
              <a key={label} href={url}>
                {label} →<p>{desc}</p>
              </a>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <a href="../methods/">Scientific methods →</a>
        <a href="../architecture/">Architecture →</a>
        <a href="../capabilities/analyze/">Analyze →</a>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")).render(<Evidence />);
