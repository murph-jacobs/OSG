import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Layers,
  FileText,
  ChevronLeft,
  ChevronRight,
  Printer,
  X,
} from "lucide-react";
import { StudioTabs } from "../Studio";
import { demos, inArea } from "./plan";
import { assemble, templates, summarize } from "./report.mjs";
import "./report.css";

const titles = [
  "Cover",
  "Executive summary",
  "Site overview",
  "Analytical results",
  "Screening exceedances",
  "Location map",
  "Findings and observations",
  "Methods and limitations",
  "Area profiles",
  "Contents",
  ...demos.map((a) => a.name),
];
const warning =
  "EPA tap water regional screening levels are used for groundwater screening only. An exceedance does not establish exposure, a regulatory violation or a need for cleanup.";
const brand = (
  <b className="rsBrand">
    <Layers size={26} />
    SiteLens
  </b>
);
export function ReportStudio({
  groups,
  options,
  selected,
  select,
  back,
  reset,
}) {
  const [sections, set] = useState(templates["Full investigation"]),
    [contents, include] = useState(true),
    [drafts, saveNotes] = useState({}),
    [open, show] = useState(false);
  const [title, name] = useState("PFAS investigation report");
  const areas = demos.map((a) => ({ ...a, groups: inArea(groups, a.ring) }));
  const d = summarize(
    selected.map((i) => areas[i]),
    options,
  );
  const pages = assemble(sections, selected, contents);
  const template = Object.keys(templates).find(
    (k) => templates[k].join() === sections.join(),
  );
  const scope = JSON.stringify([selected, options]);
  const notes = drafts[scope] ?? {};
  const profiles = Object.fromEntries(
    selected.map((i) => [10 + i, summarize([areas[i]], options)]),
  );
  function move(n, delta) {
    const next = [...sections];
    const i = next.indexOf(n);
    next.splice(i, 1);
    next.splice(i + delta, 0, n);
    set(next);
  }
  const supported =
    d.rule.id.startsWith("tap-") && d.stats.every((s) => s.limit != null);
  const ready =
    title.trim() &&
    d.samples &&
    sections.length &&
    supported &&
    d.areas.every((a) => a.groups.length);
  return (
    <div className="studio rsSetup">
      <div className="studioTitle">
        <StudioTabs onFigure={back} />
      </div>
      <div className="toolScroll reports">
        <div className="rsIntro">
          <FileText />
          <div>
            <strong>PFAS investigation</strong>
            <p>Cape Cod · Groundwater</p>
          </div>
        </div>
        <label>
          Report title
          <input
            maxLength={72}
            value={title}
            onChange={(e) => name(e.target.value)}
          />
        </label>
        <strong>1 · Reporting areas</strong>
        <p>
          Combine demo areas into one report. All samples matching map filters
          are included.
        </p>
        {areas.map((a, i) => (
          <label className="rsChoice" key={i}>
            <input
              type="checkbox"
              checked={selected.includes(i)}
              onChange={(e) =>
                select(
                  e.target.checked
                    ? [...selected, i].sort()
                    : selected.filter((n) => n !== i),
                )
              }
            />
            {a.name}
            <small>{a.groups.length} locations</small>
          </label>
        ))}
        <div className="rsScope">
          {d.scope}
          <br />
          EPA tap water · HQ {d.rule.hq} · {d.rule.date}
          {!supported ? (
            <p>Choose a compound with an EPA tap water level.</p>
          ) : (
            d.areas.some((a) => !a.groups.length) && (
              <p>Deselect empty areas or reset filters.</p>
            )
          )}
          <button onClick={reset}>Reset filters and screening</button>
        </div>
        <strong>2 · Report contents</strong>
        <label>
          Report template
          <select
            value={template ?? ""}
            onChange={(e) => set(templates[e.target.value])}
          >
            <option disabled value="">
              Custom order
            </option>
            {Object.keys(templates).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <p>
          The cover stays first. Area profiles add one page per selected AOC.
        </p>
        <label className="rsChoice">
          <input
            type="checkbox"
            checked={contents}
            onChange={(e) => include(e.target.checked)}
          />
          Table of contents
        </label>
        {[
          ...sections,
          ...templates["Full investigation"].filter(
            (n) => !sections.includes(n),
          ),
        ].map((n) => {
          const i = sections.indexOf(n);
          return (
            <div key={n} className="rsOrder">
              <label className="rsChoice">
                <input
                  type="checkbox"
                  checked={i >= 0}
                  onChange={(e) =>
                    set(
                      e.target.checked
                        ? [...sections, n]
                        : sections.filter((j) => j !== n),
                    )
                  }
                />
                {titles[n]}
              </label>
              {i >= 0 &&
                [-1, 1].map((dir) => (
                  <button
                    key={dir}
                    disabled={i + dir < 0 || i + dir >= sections.length}
                    aria-label={
                      "Move " + titles[n] + (dir < 0 ? " up" : " down")
                    }
                    onClick={() => move(n, dir)}
                  >
                    {dir < 0 ? "↑" : "↓"}
                  </button>
                ))}
            </div>
          );
        })}
      </div>
      <div className="studioSummary">
        <b>
          {d.groups.length} locations · {d.samples} samples · {pages.length}{" "}
          pages
        </b>
        <button
          className="studioPrimary"
          disabled={!ready}
          onClick={() => show(true)}
        >
          Generate report
        </button>
      </div>
      {open &&
        createPortal(
          <Reader
            {...{ title, d }}
            {...{ pages, profiles, notes }}
            edit={(next) => saveNotes({ ...drafts, [scope]: next })}
            close={() => show(false)}
          />,
          document.body,
        )}
    </div>
  );
}
function Network({ d }) {
  const pts = d.areas.flatMap((a) => a.ring);
  const xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs),
    y0 = Math.max(...ys),
    w = (Math.max(...xs) - x0) * 0.747,
    h = y0 - Math.min(...ys);
  const k = Math.min(525 / w, 390 / h);
  const xy = ([x, y]) => [
    290 + ((x - x0) * 0.747 - w / 2) * k,
    222 + (y0 - y - h / 2) * k,
  ];
  return (
    <svg
      className="rsMap plot"
      viewBox="0 0 580 448"
      aria-label="North-up schematic of selected locations"
    >
      <defs>
        <pattern
          id="rsGrid"
          width="32"
          height="32"
          patternUnits="userSpaceOnUse"
        >
          <path d="M32 0H0V32" stroke="#d4e4e4" fill="none" />
        </pattern>
      </defs>
      <rect width="580" height="448" fill="url(#rsGrid)" />
      {d.areas.map((a) => {
        const points = a.ring.map(xy);
        return (
          <g key={a.name}>
            <polygon
              points={points.join(" ")}
              fill="#0083770d"
              stroke="#008377"
              strokeDasharray="5 3"
            />
            <text
              x={Math.min(...points.map((p) => p[0]))}
              y={Math.min(...points.map((p) => p[1])) - 7}
              fontSize="12"
            >
              {a.name}
            </text>
          </g>
        );
      })}
      {d.groups.map((g) => {
        const [x, y] = xy(g.xy);
        return (
          <circle
            key={g.key}
            cx={x}
            cy={y}
            r="4"
            stroke="white"
            fill={d.aboveSites.has(g.key) ? "#b8324c" : "#315975"}
          >
            <title>{g.rows[0].name}</title>
          </circle>
        );
      })}
      <text x="535" y="24">
        N ↑
      </text>
    </svg>
  );
}
function Content({ id, d }) {
  const ranked = [...d.stats].sort((a, b) => b.sites - a.sites);
  const top = ranked[0];
  switch (id) {
    case 1:
      return (
        <>
          <h3>
            {d.aboveSites.size} of {d.groups.length} locations had a detection
            above a screening level.
          </h3>
          <p>
            The selected areas contain {d.samples} groundwater samples collected
            during {d.dates}. Screening covered {d.stats.length}{" "}
            {d.stats.length === 1 ? "compound" : "compounds"} and identified{" "}
            {d.above} above-level results among {d.detected} detections.
          </p>
          <div className="rsMetrics">
            {[
              [d.groups.length, "Locations"],
              [d.samples, "Samples"],
              [d.unresolved, "Unresolved limits"],
            ].map(([n, t]) => (
              <div key={t}>
                <strong>{n}</strong>
                {t}
              </div>
            ))}
          </div>
          <h4>Reading the results</h4>
          <p>
            Each location counts once, even if multiple samples or compounds
            exceeded a level. Sample counts reflect repeat visits and different
            depths.
          </p>
          <blockquote>{warning}</blockquote>
        </>
      );
    case 2:
      return (
        <>
          <p>
            These demonstration boundaries define the report footprint. They do
            not delineate a plume or an official site boundary.
          </p>
          <table>
            <thead>
              <tr>
                <th>Area</th>
                <th>Locations</th>
                <th>Samples</th>
                <th>Locations above</th>
              </tr>
            </thead>
            <tbody>
              {d.areas.map((a) => (
                <tr key={a.name}>
                  <td>{a.name}</td>
                  <td>{a.groups.length}</td>
                  <td>{a.groups.reduce((n, g) => n + g.rows.length, 0)}</td>
                  <td>
                    {a.groups.filter((g) => d.aboveSites.has(g.key)).length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h4>Selection</h4>
          <p>{d.scope}</p>
          <p>
            Combined totals count shared coordinates once. {d.unknown} samples
            lack measured depth. Unknown depths are excluded when a depth range
            is active.
          </p>
        </>
      );
    case 3:
      return (
        <>
          <p>
            Concentrations and EPA tap water levels in ng/L. Peak is the highest
            detected concentration across all included samples.
          </p>
          <table>
            <thead>
              <tr>
                {[
                  "Compound",
                  "Detected",
                  "Peak",
                  "EPA level",
                  "Above",
                  "Unresolved",
                ].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {d.stats.map((s) => (
                <tr key={s.name}>
                  <td>{s.name}</td>
                  <td>{s.detected}</td>
                  <td>{s.peak ?? "—"}</td>
                  <td>{s.limit}</td>
                  <td className={s.above ? "rsAbove" : ""}>{s.above}</td>
                  <td>{s.unresolved}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Above counts detections strictly greater than the level. Unresolved
            counts non-detects whose reporting limits exceed it. A dash
            indicates no comparable detection.
          </p>
        </>
      );
    case 4:
      return (
        <>
          <p>
            Locations with at least one detection above the compound’s level,
            out of {d.groups.length} selected coordinates. A location may
            contribute to several rows.
          </p>
          {ranked.map((s) => (
            <div key={s.name} className="rsBar">
              <b>{s.name}</b>
              <div>
                <div
                  style={{ width: (100 * s.sites) / d.groups.length + "%" }}
                />
              </div>
              {s.sites}
            </div>
          ))}
          <blockquote>{warning}</blockquote>
        </>
      );
    case 5:
      return (
        <>
          <Network d={d} />
          <p>
            <b style={{ color: "#b8324c" }}>● Above ({d.aboveSites.size})</b>　●
            No confirmed exceedance ({d.groups.length - d.aboveSites.size})
          </p>
          <p>
            North up · Approximate coordinate plot of USGS sampling locations.
            Teal outlines show demo areas. Nearby symbols can overlap.
            Unresolved results alone do not count as exceedances.
          </p>
        </>
      );
    case 6:
      return (
        <>
          <h4>Spatial coverage</h4>
          <p>
            {top.sites
              ? ranked
                  .filter((s) => s.sites === top.sites)
                  .map((s) => s.name)
                  .join(", ") +
                " had the widest footprint of above-level detections, at " +
                top.sites +
                " locations."
              : "No comparable detections exceeded the selected screening levels."}{" "}
            Sampling density and the number of visits vary by location.
          </p>
          <h4>Data review</h4>
          <p>
            {d.unresolved} non-detects had reporting limits above the applicable
            levels. {d.other} sample–compound pairs were missing or could not be
            compared. Neither category establishes a below-level concentration.
          </p>
          <h4>Next review</h4>
          <p>
            Inspect individual sample dates, qualifiers and depths before
            comparing wells. This summary cannot establish a trend or identify a
            source.
          </p>
        </>
      );
    case 7:
      return (
        <>
          <h4>Data source</h4>
          <p>
            USGS Cape Cod PFAS release v2.0 · DOI 10.5066/P145WXTD. The report
            uses groundwater records within the selected map boundaries and
            filters.
          </p>
          <h4>Screening basis</h4>
          <p>
            {d.rule.source} · {d.rule.date} · Tap water · Hazard quotient{" "}
            {d.rule.hq}. Results use ng/L. The same screening rules apply here
            and on the map.
          </p>
          <p>{d.rule.url}</p>
          <h4>Counting rules</h4>
          <p>
            All eligible depths and dates contribute. Each compound result is
            compared individually. Non-detects are never substituted with zero.
            Coordinates with no confirmed exceedance may include unresolved or
            missing results.
          </p>
          <blockquote>{warning}</blockquote>
        </>
      );
  }
}
function Profile({ area, total }) {
  const ranked = area.stats
    .filter((s) => s.sites)
    .sort((a, b) => b.sites - a.sites || b.above - a.above);
  return (
    <>
      <p>Groundwater sampling · {area.dates}</p>
      <div className="rsMetrics">
        {[
          [area.groups.length, "Locations"],
          [area.samples, "Samples"],
          [area.aboveSites.size, "Locations above"],
        ].map(([n, t]) => (
          <div key={t}>
            <strong>{n}</strong>
            {t}
          </div>
        ))}
      </div>
      <h4>Screening results</h4>
      <p>
        {area.detected
          ? area.above +
            " of " +
            area.detected +
            " detections exceeded the selected EPA levels."
          : "No comparable detections were recorded."}{" "}
        {total.aboveSites.size > 0 &&
          area.aboveSites.size +
            " of the report’s " +
            total.aboveSites.size +
            " locations with confirmed exceedances fall in this area."}
      </p>
      {ranked.length > 0 && (
        <>
          <table>
            <thead>
              <tr>
                <th>Compound</th>
                <th>Locations above</th>
                <th>Results above</th>
                <th>Peak (ng/L)</th>
              </tr>
            </thead>
            <tbody>
              {ranked.slice(0, 5).map((s) => (
                <tr key={s.name}>
                  <td>{s.name}</td>
                  <td>{s.sites}</td>
                  <td>{s.above}</td>
                  <td>{s.peak}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Showing {Math.min(5, ranked.length)} of {ranked.length} compounds
            with exceedances, ranked by location count and then result count.
          </p>
        </>
      )}
      <h4>Review flags</h4>
      <p>
        {area.unresolved} unresolved reporting limits · {area.other} missing or
        incomparable results · {area.unknown} samples without depth
      </p>
    </>
  );
}
function Reader({ title, d, pages, close, profiles, notes, edit }) {
  const ref = useRef(null),
    stage = useRef(null);
  const [index, go] = useState(0),
    [zoom, scale] = useState(0),
    [fit, resize] = useState(1);
  const id = pages[index],
    factor = zoom || fit;
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    const observer = new ResizeObserver(([e]) =>
      resize(
        Math.max(
          0.2,
          Math.min(
            1,
            (e.contentRect.width - 32) / 740,
            (e.contentRect.height - 32) / 958,
          ),
        ),
      ),
    );
    observer.observe(stage.current);
    return () => {
      observer.disconnect();
      el.close();
    };
  }, []);
  useEffect(() => {
    stage.current.scrollTop = 0;
  }, [index]);
  return (
    <dialog className="rsReader" ref={ref} onCancel={close}>
      <style>{"@page {size:letter portrait;margin:0.35in}"}</style>
      <header>
        {brand}
        <span>Report Studio</span>
        <button
          onClick={() => scale(Math.max(0.3, factor - 0.15))}
          aria-label="Zoom out"
        >
          −
        </button>
        <button onClick={() => scale(0)}>
          Fit · {Math.round(factor * 100)}%
        </button>
        <button
          onClick={() => scale(Math.min(2, factor + 0.15))}
          aria-label="Zoom in"
        >
          +
        </button>
        <button onClick={() => window.print()}>
          <Printer size={16} /> Print
        </button>
        <button onClick={close}>
          <X size={16} />
          Back to setup
        </button>
      </header>
      <nav>
        <strong>Report outline</strong>
        {pages.map((n, i) => (
          <button
            key={n}
            aria-current={i === index ? "page" : undefined}
            onClick={() => go(i)}
          >
            <small>{String(i + 1).padStart(2, "0")}</small>
            {titles[n]}
          </button>
        ))}
      </nav>
      <main ref={stage}>
        {pages.map((n, i) => (
          <article
            className={"rsPaper " + (n === 0 ? "rsCover" : "")}
            key={n}
            data-current={index === i}
            style={{ zoom: factor }}
          >
            <div className="rsMast">
              {brand}
              <span>
                Cape Cod <i /> Groundwater
              </span>
            </div>
            {n === 0 ? (
              <>
                <div className="rsHero">
                  <small>ENVIRONMENTAL INVESTIGATIONS　 /　 PFAS</small>
                  <h1>{title}</h1>
                  <p>Cape Cod, Massachusetts</p>
                </div>
                <h3>{d.areas.map((a) => a.name).join("　/　")}</h3>
                <p>
                  {d.dates} · {d.groups.length} locations · {d.samples} samples
                </p>
                <p>{d.scope}</p>
                <blockquote>{warning}</blockquote>
              </>
            ) : (
              <>
                <h2>{titles[n]}</h2>
                {n === 9 ? (
                  <div className="rsContents">
                    {pages.slice(2).map((key, j) => (
                      <button key={key} onClick={() => go(j + 2)}>
                        <span>
                          {key >= 10 ? "Area profile · " : ""}
                          {titles[key]}
                        </span>
                        <i />
                        {String(j + 3).padStart(2, "0")}
                      </button>
                    ))}
                  </div>
                ) : n >= 10 ? (
                  <Profile area={profiles[n]} total={d} />
                ) : (
                  <Content id={n} d={d} />
                )}
              </>
            )}
            {notes[n] && (
              <p className="rsNote">
                <b>Reviewer note　</b>
                {notes[n]}
              </p>
            )}
            <footer>
              USGS v2.0 · EPA tap water · {d.rule.date} · HQ {d.rule.hq}
              <b>
                DRAFT　 /　 {i + 1} of {pages.length}
              </b>
            </footer>
          </article>
        ))}
      </main>
      <aside>
        <strong>Section details</strong>
        <h3>{titles[id]}</h3>
        <label>
          Reviewer note
          <textarea
            maxLength={110}
            value={notes[id] || ""}
            onChange={(e) =>
              edit({ ...notes, [id]: e.target.value.replace(/\s+/g, " ") })
            }
          />
        </label>
        <p>
          Notes stay with this selection while Report Studio is open. They print
          with the report.
        </p>
        <hr />
        <strong>Report scope</strong>
        <p>{d.scope}</p>
        <p>
          {d.rule.source} · HQ {d.rule.hq}
        </p>
        <strong>Review flags</strong>
        <p>
          {d.unresolved} unresolved limits
          <br />
          {d.other} missing or incomparable results
          <br />
          {d.unknown} samples without depth
        </p>
      </aside>
      <footer>
        <button disabled={!index} onClick={() => go(index - 1)}>
          <ChevronLeft />
          Previous
        </button>
        Page {index + 1} of {pages.length}
        <button
          disabled={index === pages.length - 1}
          onClick={() => go(index + 1)}
        >
          Next
          <ChevronRight />
        </button>
      </footer>
    </dialog>
  );
}
