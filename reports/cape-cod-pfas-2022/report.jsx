import Screening from "./Screening.jsx";
import Profiles, { exhibitAnchor } from "./Profiles.jsx";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  Download,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Menu,
  X,
  Check,
  MapPin,
} from "lucide-react";
import "@fontsource-variable/inter";
import sites from "virtual:cape-cod-pfas-2022";
import "./report.css";

const base = import.meta.env.BASE_URL;
const chapters = {
  overview: "Overview",
  findings: "Findings",
  study: "Study area",
  results: "Results",
  profiles: "Profiles",
  lower: "Depths",
  section: "Section",
  screening: "Screening",
  followup: "Follow-up",
  sources: "Sources",
};
const fromHash = () =>
  sites.find((s) => location.hash === "#location-" + s.number);
function Header() {
  const [open, setOpen] = useState(false),
    [current, setCurrent] = useState("overview");
  const toggle = useRef(null);
  useEffect(() => {
    function update() {
      const last =
        window.scrollY + innerHeight >=
        document.documentElement.scrollHeight - 3;
      setCurrent(
        last
          ? "sources"
          : Object.keys(chapters)
              .filter(
                (id) =>
                  document.getElementById(id).getBoundingClientRect().top <=
                  110,
              )
              .at(-1) || "overview",
      );
    }
    function close(e) {
      if (!e.target.closest("header")) setOpen(false);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    document.addEventListener("pointerdown", close);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.removeEventListener("pointerdown", close);
    };
  }, []);
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          toggle.current.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className="wrap header">
        <a href={base} className="brand" aria-label="SiteLens home">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M2 9 16 2l14 7-14 7zM2 16l14 7 14-7M2 23l14 7 14-7" />
          </svg>
          Site<span>Lens</span>
        </a>
        <span className="preview">
          <span>Report </span>preview
        </span>
        <button
          className="menu"
          ref={toggle}
          aria-expanded={open}
          aria-controls="chapters"
          onClick={() => setOpen(!open)}
        >
          Chapters {open ? <X /> : <Menu />}
        </button>
        <nav
          id="chapters"
          className={open ? "open" : ""}
          aria-label="Report chapters"
        >
          {Object.entries(chapters).map(([id, name]) => (
            <a
              key={id}
              href={"#" + id}
              aria-current={current === id ? "location" : undefined}
              onClick={() => setOpen(false)}
            >
              {name}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

// Same Web Mercator grid as the local print raster in sheetImagery.ts.
// Calculate the image crop and pin positions together, including on resize.
const rad = Math.PI / 180,
  R = 6378137;
const points = sites.map((s) => ({
  x: (s.lon * rad * R + 7851300) * 0.75,
  y: (5108100 - R * Math.asinh(Math.tan(s.lat * rad))) * 0.75,
}));
const dx = points[4].x - points[0].x,
  dy = points[1].y - points[4].y;
function Aerial({ site, choose }) {
  const cover = !site,
    box = useRef(null);
  const [size, setSize] = useState(null),
    [failed, setFailed] = useState(false);
  useLayoutEffect(() => {
    const obs = new ResizeObserver(([{ contentRect: r }]) =>
      setSize({ w: r.width, h: r.height }),
    );
    obs.observe(box.current);
    return () => obs.disconnect();
  }, []);
  const { w, h } = size || { w: 900, h: 520 };
  const wide = cover && w > 900;
  const x0 = wide ? Math.max(0.51 * w, 0.482 * w + 68) : Math.max(41, w * 0.11);
  const width = w - x0 - (wide ? w * 0.119 : Math.max(58, w * 0.135));
  const scale = Math.min(width / dx, (h - 228) / dy);
  const x = x0 + (width - scale * dx) / 2 - scale * points[0].x;
  const y = h * 0.49 - scale * (points[4].y + dy / 2);
  const m = scale > 1.35 ? 100 : 50;
  return (
    <div
      ref={box}
      className={"map " + (cover ? "coverMap" : "studyMap")}
      role="group"
      aria-label={
        cover
          ? "Explore the five monitoring locations"
          : "Select a monitoring location"
      }
    >
      <img
        className="photo"
        alt=""
        src={base + "pfas/naip-aoc.jpg"}
        onError={() => setFailed(true)}
        hidden={failed}
        style={{ left: x, top: y, width: 3000 * scale }}
      />
      <div className="shade" />
      <div className="north" aria-label="North is up">
        N
        <svg viewBox="0 0 16 22">
          <path d="M8 0 16 22 8 18 0 22Z" fill="white" />
        </svg>
      </div>
      {sites.map((s, i) => {
        const picked = site === s,
          pair = cover && [211, 214].includes(s.number);
        const label = (cover ? "Explore" : "Select") + " MA-MIW " + s.number;
        const props = {
          className: "pin " + (i % 2 ? "down " : "") + (pair ? "pair" : ""),
          style: {
            left: x + points[i].x * scale,
            top: y + points[i].y * scale,
          },
          "aria-label": label,
        };
        const inside = (
          <>
            <span className="stem" />
            <span className="pinLabel">
              {picked && <Check size={16} strokeWidth={3} />}
              {s.number}
            </span>
          </>
        );
        return cover ? (
          <a key={s.number} {...props} href={"#location-" + s.number}>
            {inside}
          </a>
        ) : (
          <button
            type="button"
            key={s.number}
            {...props}
            aria-pressed={picked}
            onClick={() => choose(s)}
          >
            {inside}
          </button>
        );
      })}
      <div className="mapBase">
        <span
          className="scale"
          style={{ width: (m * scale * 0.75) / Math.cos(41.637 * rad) }}
        >
          {m} m
        </span>
        <span>
          {failed
            ? "Location diagram · Imagery unavailable"
            : "USDA NAIP · USGS The National Map"}
        </span>
      </div>
    </div>
  );
}
function Cover() {
  return (
    <section id="overview" className="cover" aria-label="Overview">
      <div className="wrap coverText">
        <div className="intro">
          <div className="eyebrow">
            Cape Cod <i /> Groundwater investigation
          </div>
          <h1>PFAS at depth</h1>
          <div className="date">September 19–21, 2022</div>
          <p>
            Two monitoring locations had nearly identical peak PFOS
            concentrations. At 214, the highest result came from about 37 feet
            below land surface. At 211, it came from about 76 feet down.
          </p>
          <a className="action" href="#findings">
            Compare the two profiles <ArrowRight size={19} />
          </a>
          <a className="printLink" download href="./SiteLens-PFAS-at-Depth.pdf">
            <Download size={18} /> Download PDF
          </a>
          <div className="stats">
            5 locations <i /> 71 samples <i /> 3 days
          </div>
        </div>
        <div className="cue">
          <MapPin size={17} /> Select a location · Squares mark the pair
        </div>
      </div>
      <Aerial />
    </section>
  );
}

function Pair() {
  return (
    <div className="comparison">
      <h3>Highest PFOS detections</h3>
      <p className="meta">Depth in feet below local land surface</p>
      <div className="wells">
        <div className="axis">
          {[0, 40, 80, 120, 160].map((n) => (
            <span key={n} style={{ top: n / 1.75 + "%" }}>
              {n}
            </span>
          ))}
        </div>
        {[sites[0], sites[3]].map((s) => (
          <div className="well" key={s.number}>
            <b>MA-MIW {s.number}</b>
            <div className="wellLine">
              {s.depths.map((d) => (
                <span
                  key={d}
                  className={"dot " + (d === s.peak.depth ? "max" : "")}
                  style={{ top: d / 1.75 + "%" }}
                >
                  {d === s.peak.depth && (
                    <span className="bubble">
                      <strong>
                        {s.peak.pfos[0]} <small>ng/L</small>
                      </strong>
                      {d} ft
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="legend">
        <span>Sample depth</span>
        <span>Maximum</span>
      </div>
      <p className="note">
        The two peak samples differed by <b>39.55 feet</b> in depth below land.
        Depths are measured from the ground at each location, so this difference
        does not establish a difference in elevation.
      </p>
    </div>
  );
}
function Sequence({ deep, setDeep }) {
  return (
    <div className="sequence">
      <h3>MA-MIW 215 · September 20</h3>
      <p className="meta">6 of 13 samples · Depth below local land surface</p>
      <div role="table" aria-label="Six successive PFOS results at MA-MIW 215">
        <div role="row" className="reading">
          <span role="columnheader">Depth (ft)</span>
          <span role="columnheader">Finding</span>
          <span role="columnheader">PFOS (ng/L)</span>
        </div>
        {sites[4].sequence.map(({ depth, pfos: [v, q] }, i) => (
          <div
            role="row"
            key={depth}
            className={
              "reading " +
              ((deep ? [3, 4] : [1, 2]).includes(i) ? "emphasis" : "")
            }
          >
            <span role="rowheader">{depth}</span>
            <span role="cell" className={q ? "hollow" : ""}>
              {q ? "Not detected" : "Detected"}
            </span>
            <strong role="cell">
              {q}
              {v}
            </strong>
          </div>
        ))}
      </div>
      <button
        className="detailLink"
        onClick={() => {
          history.replaceState(null, "", deep ? "#deeper" : "#detections");
          setDeep(!deep);
        }}
      >
        {deep ? "Review the two non-detects" : "Highlight the deeper samples"}{" "}
        {deep ? <ArrowUp size={17} /> : <ChevronDown size={18} />}
      </button>
      <p className="note" aria-live="polite">
        {deep
          ? "PFOS was detected at 96.18 and 106.19 feet. The concentrations between the samples remain unknown."
          : "A non-detect describes one sample. The laboratory could not confirm PFOS at either of these two depths."}
      </p>
    </div>
  );
}
function Findings({ view, setView }) {
  const deeper = view !== "findings";
  return (
    <section id="findings" className="wrap split">
      <article>
        <div className="eyebrow">
          01 <i /> Executive summary
        </div>
        {deeper ? (
          <>
            <h2>What did the deeper samples show at 215?</h2>
            <p>
              The laboratory did not detect PFOS at 76.16 or 86.17 feet below
              land surface. It reported both results as less than 1.8 ng/L.
            </p>
            <p>
              <b>
                If sampling had ended there, the profile would have missed two
                deeper detections.
              </b>
            </p>
            <p>
              The next two samples contained 9.1 ng/L at 96.18 feet and 3 ng/L
              at 106.19 feet. Two consecutive non-detects did not establish a
              lower boundary for PFOS in groundwater.
            </p>
          </>
        ) : (
          <>
            <h2>What did the map leave out?</h2>
            <p>
              At MA-MIW 211 and 214, the highest concentrations of
              perfluorooctane sulfonic acid (PFOS) differed by just{" "}
              <b>1 nanogram per liter (ng/L)</b>. A map showing only those
              values would hide a difference of nearly 40 feet in sampling
              depth.
            </p>
            <p>
              The laboratory detected PFOS in <b>44 of 71 samples</b>, with at
              least one detection at each location. Each profile represents one
              visit. Whether those differences persist remains an open question.
            </p>
          </>
        )}
        <a className="action" href={deeper ? "#study" : "#deeper"}>
          {deeper ? "Explore the study area" : "What happened at 215?"}{" "}
          <ArrowRight size={18} />
        </a>
        <p>
          <a href={deeper ? "#lower-full" : "#profiles"}>
            {deeper
              ? "Explore all 13 depths at 215"
              : "Explore both depth profiles"}{" "}
            →
          </a>
        </p>
      </article>
      <div className="paper evidence">
        <div className="switch" aria-label="Executive findings" role="group">
          <a href="#findings" aria-current={!deeper ? "true" : undefined}>
            Peak depths
          </a>
          <a href="#deeper" aria-current={deeper ? "true" : undefined}>
            Deeper samples
          </a>
        </div>
        {deeper ? (
          <Sequence
            deep={view === "detections"}
            setDeep={(active) => setView(active ? "detections" : "deeper")}
          />
        ) : (
          <Pair />
        )}
      </div>
    </section>
  );
}

const maxValue = (s) => s.peak.pfos[0] + (s.peak.pfos[2] ? " d" : "");
function Card({ site: s, choose }) {
  const { peak: p } = s,
    [v, , flag, mdl, rl] = p.pfos;
  const index = sites.indexOf(s);
  return (
    <article className="card" id="location-card">
      <div className="controls">
        <div className="eyebrow">Monitoring location</div>
        <div>
          {[-1, 1].map((n) => (
            <button
              key={n}
              aria-label={(n === 1 ? "Next" : "Previous") + " location"}
              onClick={() =>
                choose(sites[(index + n + sites.length) % sites.length])
              }
            >
              {n === 1 ? <ChevronRight /> : <ChevronLeft />}
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <h3>MA-MIW {s.number}</h3>
        <div className="meta">M01 profile　·　September {s.day}, 2022</div>
        <div className="maxBox">
          <div>Highest PFOS detection</div>
          <strong>
            {v} <small>ng/L</small>
          </strong>
          <div>at {p.depth} ft below land surface</div>
          {flag && <b>Dilution flag (d)</b>}
        </div>
        <dl>
          <dt>Samples</dt>
          <dd>{s.count}</dd>
          <dt>Detections</dt>
          <dd>
            {s.hits} of {s.count}
          </dd>
          <dt>Depth range</dt>
          <dd>
            {s.first}–{s.last} ft
          </dd>
        </dl>
      </div>
      <details key={s.number}>
        <summary>
          Peak sample record <ChevronDown size={18} />
        </summary>
        <dl>
          <dt>USGS ID</dt>
          <dd>{p.id}</dd>
          <dt>Local time</dt>
          <dd>
            {p.time.slice(0, 2)}:{p.time.slice(2)}
          </dd>
          <dt>Laboratory</dt>
          <dd>{s.lab}</dd>
          <dt>Detection limit</dt>
          <dd>{mdl} ng/L</dd>
          <dt>Reporting level</dt>
          <dd>{rl} ng/L</dd>
          <dt>Qualifier</dt>
          <dd>{flag ? "d · Dilution" : "None"}</dd>
        </dl>
      </details>
    </article>
  );
}
function Study({ site, choose }) {
  return (
    <section className="study" id="study">
      <div className="wrap">
        <div className="eyebrow">
          02 <i /> Study area and sampling
        </div>
        <h2>Where did the samples come from?</h2>
        <p>
          The review of per- and polyfluoroalkyl substances (PFAS) covered five
          multilevel monitoring locations on western Cape Cod. The two most
          widely separated locations, 211 and 215, are about 305 meters apart.
        </p>
        <div className="paper explorer" id="locations">
          <Aerial site={site} choose={choose} />
          <Card site={site} choose={choose} />
        </div>
        <div className="caption">
          <MapPin size={18} /> Select a marker or a row in Table 1 to see the
          location summary and peak sample record.
        </div>
        <div id="results">
          <div className="eyebrow">
            Table 1 <i /> September 2022
          </div>
          <h2>Groundwater sampling and PFOS results</h2>
          <p>
            The five M01 profiles include 13 to 15 samples each, collected from
            about 26 to 167 feet below local land surface. The results describe
            a small part of a larger USGS investigation.
          </p>
          <div className="paper tableBox">
            <table aria-label="PFOS results by monitoring location">
              <thead>
                <tr>
                  {[
                    "MA-MIW",
                    "Date",
                    "Samples",
                    "Detections",
                    "Non-detects",
                    "Peak (ng/L)",
                    "Peak depth (ft)",
                  ].map((t) => (
                    <th key={t} scope="col">
                      {t}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sites.map((s) => (
                  <tr
                    key={s.number}
                    className={site === s ? "selected" : ""}
                    onClick={(e) => {
                      if (!e.target.closest("a"))
                        e.currentTarget.querySelector("a").click();
                    }}
                  >
                    <th scope="row">
                      <a
                        href={"#location-" + s.number}
                        aria-label={"Inspect MA-MIW " + s.number}
                      >
                        {site === s ? (
                          <Check size={16} />
                        ) : (
                          <MapPin size={16} />
                        )}
                        {s.number}
                      </a>
                    </th>
                    {[
                      "Sep " + s.day,
                      s.count,
                      s.hits,
                      s.count - s.hits,
                      maxValue(s),
                      s.peak.depth,
                    ].map((value, i) => (
                      <td
                        key={i}
                        data-title={
                          [
                            "Date",
                            "Samples",
                            "Detections",
                            "Non-detects",
                            "Peak (ng/L)",
                            "Peak depth (ft)",
                          ][i]
                        }
                      >
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <td></td>
                  <td data-title="Samples">71</td>
                  <td data-title="Detections">44</td>
                  <td data-title="Non-detects">27</td>
                  <td></td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="meta">
            The laboratory flagged the 475 ng/L result for dilution (d). Four
            detections were below their reporting levels. A less-than sign
            indicates a non-detect and gives its reported upper bound.
          </p>
          <h3>What did a single map value leave out?</h3>
          <p>
            At <a href="#location-212">MA-MIW 212</a>, the shallowest sample
            contained 475 ng/L of PFOS at 26.71 feet, the highest result in this
            review. The laboratory flagged this result for dilution. The next
            two samples contained 1.9 ng/L at 36.73 feet and 120 ng/L at 46.74
            feet.
          </p>
        </div>
      </div>
    </section>
  );
}
function App() {
  const [site, setSite] = useState(fromHash() || sites[0]);
  const [view, setView] = useState("findings");
  useLayoutEffect(() => {
    function route() {
      const id = location.hash.slice(1),
        next = fromHash();
      if (next) setSite(next);
      const sequence = id === "deeper" || id === "detections";
      if (sequence || id === "findings" || id === "overview")
        setView(sequence ? id : "findings");
      const target = document.getElementById(
        next ? "locations" : sequence ? "findings" : exhibitAnchor(id) || id,
      );
      if (!target) return;
      requestAnimationFrame(() => {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "start" });
      });
    }
    function repeat(e) {
      const a = e.target.closest("a");
      if (
        a?.hash &&
        a.hash === location.hash &&
        a.pathname === location.pathname
      )
        route();
    }
    route();
    window.addEventListener("hashchange", route);
    document.addEventListener("click", repeat);
    return () => {
      window.removeEventListener("hashchange", route);
      document.removeEventListener("click", repeat);
    };
  }, []);
  function choose(s) {
    setSite(s);
    history.replaceState(null, "", "#location-" + s.number);
  }
  return (
    <>
      <Header />
      <main>
        <Cover />
        <Findings view={view} setView={setView} />
        <Study site={site} choose={choose} />
        <Profiles />
        <Screening />
        <section id="sources">
          <div className="wrap">
            <div className="eyebrow">07 / Data and methods</div>
            <h2>About this investigation</h2>
            <p>
              SiteLens selected 71 groundwater samples from the U.S. Geological
              Survey’s Cape Cod PFAS release, version 2.0. The review excludes
              surface water, other visits and laboratory quality assurance
              samples. These measurements alone cannot establish exposure,
              compliance or a continuous plume.
            </p>
            <p>
              <b>Depth reference.</b> Table 1 includes the PFOS result of 168
              ng/L at 47.07 feet below land surface at MA-MIW 213. The sample
              depth and midpoint elevation imply a land elevation 9.97 feet
              below the recorded value. The analysis therefore excludes this
              sample from elevation comparisons.
            </p>
            <p>
              <b>Mixture screening.</b> The analysis applies the reference
              concentrations in EPA’s 2024 four-compound method retrospectively
              to individual groundwater samples. SiteLens retains reported
              detections and uses each non-detect’s upper bound to show the
              range consistent with laboratory reporting. In May 2026, EPA
              proposed rescinding the mixture regulation. This historical
              screening exercise cannot establish drinking water compliance,
              exposure or health risk.
            </p>
            <div className="refs">
              <a href="https://www.federalregister.gov/documents/2024/04/26/2024-07773/pfas-national-primary-drinking-water-regulation">
                2024 EPA rule <ArrowUpRight />
              </a>
              <a href="https://www.epa.gov/sdwa/proposed-pfas-rescission-rule">
                EPA rulemaking <ArrowUpRight />
              </a>
              <a href="https://doi.org/10.5066/P145WXTD">
                USGS data release <ArrowUpRight />
              </a>
              <a href={base + "methods/"}>
                Scientific methods <ArrowRight />
              </a>
              <a href={base + "evidence/"}>
                Environmental evidence <ArrowRight />
              </a>
            </div>
            <p className="meta">
              SL-CC-2022-09 · Demonstration report · Chapters 1–7
              <br />
              Prepared with AI assistance using public data. No agency
              endorsement is implied.
            </p>
            <footer>
              <a download href="./SiteLens-PFAS-at-Depth.pdf">
                Download PDF <Download size={16} />
              </a>
              <a href={base}>SiteLens home</a>
              <a href="#overview">
                Back to top <ArrowUp size={17} />
              </a>
            </footer>
          </div>
        </section>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
