import {figureDefault} from "../liveBasemap";
import { Basemap } from "../Basemap";
import { useImages, covered } from "../sheetImagery";
import { ShieldCheck } from "lucide-react";
import { ReportQA } from "./ReportQA";
import { validateReport } from "./reportQA.mjs";
import { supportsBriefing } from "./briefing.mjs";
import { criteria } from "./core.mjs";
import { FieldBrief, SamplingBrief } from "./Briefing";
import { narrative } from "./narrative.mjs";
import { Passage, ReviewNarrative } from "./Narrative";
import { useReportViewport } from "./ReportViewport";
import {
  exhibits,
  FigurePage,
  FigureDetails,
  DepthPage,
  FigureEditor,
} from "./ReportFigures";
import { frame } from "../reportingArea";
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

import { analysisPages } from "./AnalysisPages";
const titles = {
  fieldBrief: "AI investigation briefing",
  samplingBrief: "How sampling changes the picture",
  figures: "Figure Studio maps",
  depths: "Subsurface profiles",
  ...[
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
  ],
  ...Object.fromEntries(
    Object.entries(analysisPages).map(([key, item]) => [key, item.title]),
  ),
};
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
  const [depth, chooseDepth] = useState("Shallowest"),
    [all, chooseAll] = useState(false);
  const [changes, update] = useState({});
  const appendix = React.useMemo(
    () => exhibits(d.areas, options, depth, all),
    [groups, selected, options, depth, all],
  );
  const [mode, changeMode] = useState(figureDefault);
  const [brief, setBrief] = useState(true);
  const eligible = supportsBriefing(d, options, criteria[0]);
  const template = Object.keys(templates).find(
    (k) => templates[k].join() === sections.join(),
  );
  const scope = JSON.stringify([selected, options]);
  const notes = drafts[scope] ?? {};
  const [audience, chooseAudience] = useState("Project manager");
  const pages = assemble(sections, selected, contents, appendix);
  if (brief && eligible && audience !== "Data only" && pages.includes(1))
    pages.splice(pages.indexOf(1) + 1, 0, "fieldBrief", "samplingBrief");
  const [revisions, revise] = useState({});
  const narrativeKey = JSON.stringify([scope, audience]);
  const edits = revisions[narrativeKey] ?? {};
  const signature = JSON.stringify([scope, depth, all]);
  const overrides = changes[signature] ?? {};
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
        <label>
          Report basemap
          <Basemap mode={mode} change={changeMode} />
        </label>
        <label>
          Narrative style
          <select
            value={audience}
            onChange={(e) => chooseAudience(e.target.value)}
          >
            <option>Project manager</option>
            <option>Technical</option>
            <option>Data only</option>
          </select>
        </label>
        {audience !== "Data only" && (
          <p>
            AI-assisted drafts use prepared text and current calculations.
            Review and edit the executive summary, area profiles and findings in
            preview.
          </p>
        )}
        {audience !== "Data only" &&
          sections.includes(1) &&
          (eligible ? (
            <label className="rsChoice">
              <input
                type="checkbox"
                checked={brief}
                onChange={(e) => setBrief(e.target.checked)}
              />
              AI investigation briefing · 2 prepared pages
            </label>
          ) : (
            <p>
              For the AI investigation briefing, select all three AOCs with the
              original USGS release, default EPA HQ 0.1 and all compounds, dates
              and depths. Clear map filters.
            </p>
          ))}
        <p>
          The cover stays first. Area profiles add one page per selected AOC.
        </p>
        {sections.includes("figures") && (
          <div className="rsFigureOptions">
            <label>
              Figure sample depth
              <select
                value={depth}
                onChange={(e) => chooseDepth(e.target.value)}
              >
                <option>Shallowest</option>
                <option>Deepest</option>
              </select>
            </label>
            {!options.compound && (
              <label className="rsChoice">
                <input
                  type="checkbox"
                  checked={all}
                  onChange={(e) => chooseAll(e.target.checked)}
                />
                Include all screened compounds
              </label>
            )}
            <p>
              {options.compound ||
                (all
                  ? "All screened compounds"
                  : "Standard eight compounds")}{" "}
              · Latest sample at the chosen depth. Use Edit figure in preview.
              Print maps on 11 × 17 landscape paper. Depth profiles include all
              measured depths and selected compounds.
            </p>
          </div>
        )}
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
            {...{ title, d, audience, edits, mode, changeMode }}
            revise={(next) => revise({ ...revisions, [narrativeKey]: next })}
            {...{ pages, profiles, notes, appendix, overrides }}
            change={(v) => update({ ...changes, [signature]: v })}
            edit={(next) => saveNotes({ ...drafts, [scope]: next })}
            close={() => show(false)}
          />,
          document.body,
        )}
    </div>
  );
}
function Network({ d, background }) {
  const map = frame(
    d.areas.flatMap((a) => a.ring),
    1,
    false,
  );
  const aerial = background?.image.startsWith("data:");
  const red = "#ce2848",
    blue = "#155486";
  return (
    <>
      <svg
        className="plot rsMap"
        viewBox="190 25 1320 880"
        aria-label="Groundwater sampling locations by EPA tap water screening status"
      >
        <defs>
          <pattern
            id="rsGrid"
            width="70"
            height="70"
            patternUnits="userSpaceOnUse"
          >
            <path d="M70 0H0V70" stroke="#b8d0d6" fill="none" />
          </pattern>
        </defs>
        <rect x="190" y="25" width="1320" height="880" fill="url(#rsGrid)" />
        {aerial && (
          <image
            href={background.image}
            x="25"
            y="25"
            width="1650"
            height="880"
            preserveAspectRatio="none"
          />
        )}
        {aerial && (
          <rect
            x="190"
            y="25"
            width="1320"
            height="880"
            fill="#071d30"
            opacity=".24"
          />
        )}
        {d.areas.map((a) => {
          const points = a.ring.map(map.xy);
          const x = points.reduce((n, p) => n + p[0], 0) / points.length;
          const y = Math.min(...points.map((p) => p[1]));
          return (
            <g key={a.name}>
              <polygon
                points={points.join(" ")}
                stroke={aerial ? "#74ffea" : "#007972"}
                strokeWidth="4"
                strokeDasharray="14 7"
                fill="#16bdb4"
                fillOpacity=".08"
              />
              <g transform={`translate(${x},${y - 33})`}>
                <rect
                  x="-101"
                  y="-23"
                  width="202"
                  height="46"
                  rx="5"
                  fill="#0a3042"
                />
                <text
                  fill="white"
                  textAnchor="middle"
                  y="8"
                  fontSize="23"
                  fontWeight="bold"
                >
                  {a.name}
                </text>
              </g>
            </g>
          );
        })}
        {[...d.groups]
          .sort(
            (a, b) =>
              Number(d.aboveSites.has(b.key)) - Number(d.aboveSites.has(a.key)),
          )
          .map((g) => {
            const [x, y] = map.xy(g.xy);
            return (
              <circle
                key={g.key}
                cx={x}
                cy={y}
                r="10"
                stroke="#fff"
                strokeWidth="3.2"
                fill={d.aboveSites.has(g.key) ? red : blue}
              >
                <title>{g.rows[0].name}</title>
              </circle>
            );
          })}
        <g transform="translate(1447 90)" fill="#103448">
          <circle r="47" fill="white" opacity=".94" />
          <text textAnchor="middle" y="-12" fontSize="23" fontWeight="bold">
            N
          </text>
          <path d="M0 -7L-16 30L0 20L16 30Z" />
        </g>
        <g transform="translate(224 862)">
          <rect
            x="-12"
            y="-28"
            width={map.bar + 140}
            height="52"
            fill="white"
            rx="4"
            opacity=".94"
          />
          <path
            d={`M0 -9v15h${map.bar}v-15`}
            fill="none"
            stroke="#113547"
            strokeWidth="5"
          />
          <text x={map.bar + 14} y="7" fill="#113547" fontSize="23">
            {map.feet} ft
          </text>
        </g>
      </svg>
      <div className="rsKey">
        <b style={{ color: red }}>
          ● EPA screening level exceeded ({d.aboveSites.size})
        </b>
        <b style={{ color: blue }}>
          ● No confirmed exceedance ({d.groups.length - d.aboveSites.size})
        </b>
      </div>
      <p className="rsSource">
        {aerial
          ? background.credit
          : !background
            ? "Loading aerial imagery…"
            : background.image === "none"
              ? "Coordinate grid · No basemap"
              : "Aerial imagery unavailable · Coordinate grid"}{" "}
        · USGS sampling locations · Dashed lines mark demo areas
      </p>
      <p>
        Red marks locations where at least one PFAS detection exceeded its EPA
        tap water screening level. Blue includes locations with inconclusive
        results. Nearby symbols may overlap.
      </p>
    </>
  );
}
function Highlights({ d, story }) {
  const ratio = d.aboveSites.size / d.groups.length;
  const fmt = (n) => n.toLocaleString("en-US");
  return (
    <>
      <div className="rsLead">
        <svg
          className="plot"
          viewBox="0 0 120 120"
          aria-label="Share of sampled locations with exceedances"
        >
          <circle
            cx="60"
            cy="60"
            r="51"
            fill="none"
            stroke="#355669"
            strokeWidth="10"
          />
          <circle
            cx="60"
            cy="60"
            r="51"
            fill="none"
            stroke="#54e3cd"
            strokeWidth="10"
            pathLength="100"
            strokeDasharray={ratio * 100 + " 100"}
            transform="rotate(-90 60 60)"
          />
          <text
            x="60"
            y="69"
            fill="white"
            fontSize="27"
            fontWeight="bold"
            textAnchor="middle"
          >
            {(ratio * 100).toFixed(1)}%
          </text>
        </svg>
        <div>
          <small>GROUNDWATER SCREENING</small>
          <strong>
            {d.aboveSites.size} of {d.groups.length} locations
          </strong>
          had at least one PFAS detection above its EPA tap water screening
          level.
        </div>
      </div>
      <div className="rsMetrics">
        {[
          [d.groups.length, "Locations sampled"],
          [d.samples, "Groundwater samples"],
          [d.stats.length, "PFAS screened"],
        ].map(([n, t]) => (
          <div key={t}>
            <strong>{fmt(n)}</strong>
            {t}
          </div>
        ))}
      </div>
      {story && <Passage story={story} />}
      <h4>Locations exceeding an EPA screening level</h4>
      {d.areas.map((a) => {
        const count = a.groups.filter((g) => d.aboveSites.has(g.key)).length;
        return (
          <div className="rsAreaRow" key={a.name}>
            <b>{a.name}</b>
            <div>
              <div style={{ width: (100 * count) / a.groups.length + "%" }} />
            </div>
            <b>
              {count} of {a.groups.length}
            </b>
          </div>
        );
      })}
      <p>
        Sampling period　{d.dates}
        <br />
        {d.detected
          ? fmt(d.above) +
            " of " +
            fmt(d.detected) +
            " detections exceeded EPA screening levels."
          : "No comparable detections were recorded."}{" "}
        Each location counts once per area across all included depths and dates.
      </p>
      <blockquote>{warning}</blockquote>
    </>
  );
}
function Content({ id, d, background, story }) {
  const ranked = [...d.stats].sort((a, b) => b.sites - a.sites);
  const top = ranked[0];
  switch (id) {
    case 1:
      return <Highlights d={d} story={story} />;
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
                <th>Locations exceeding EPA screening levels</th>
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
            lack depth below land. These samples are excluded when a depth range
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
                  "Exceeds EPA level",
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
            Exceedances count detections above the EPA tap water screening
            level. Unresolved counts non-detects whose reporting limits exceed
            it. A dash indicates no comparable detection.
          </p>
        </>
      );
    case 4:
      return (
        <>
          <p>
            Locations with at least one detection above the compound’s EPA tap
            water screening level, out of {d.groups.length} selected
            coordinates. A location may contribute to several rows.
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
      return <Network d={d} background={background} />;
    case 6:
      return (
        <>
          {story ? (
            <>
              <h4>What the samples show</h4>
              <Passage story={story} />
            </>
          ) : (
            <>
              {" "}
              <h4>Spatial coverage</h4>
              <p>
                {top.sites
                  ? ranked
                      .filter((s) => s.sites === top.sites)
                      .map((s) => s.name)
                      .join(", ") +
                    " exceeded EPA screening levels at " +
                    top.sites +
                    " locations, the highest count for any screened compound."
                  : "No comparable detections exceeded the selected screening levels."}{" "}
                Sampling density and the number of visits vary by location.
              </p>
            </>
          )}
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
function Profile({ area, total, story }) {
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
          [area.aboveSites.size, "Locations exceeding EPA screening levels"],
        ].map(([n, t]) => (
          <div key={t}>
            <strong>{n}</strong>
            {t}
          </div>
        ))}
      </div>
      {story ? (
        <Passage story={story} />
      ) : (
        <>
          {" "}
          <h4>Screening results</h4>
          <p>
            {area.detected
              ? area.above +
                " of " +
                area.detected +
                " detections exceeded the selected EPA screening levels."
              : "No comparable detections were recorded."}{" "}
            {total.aboveSites.size > 0 &&
              area.aboveSites.size +
                " of the report’s " +
                total.aboveSites.size +
                " locations with confirmed exceedances fall in this area."}
          </p>
        </>
      )}
      {ranked.length > 0 && (
        <>
          <table>
            <thead>
              <tr>
                <th>Compound</th>
                <th>Locations with exceedances</th>
                <th>Results exceeding EPA levels</th>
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
        incomparable results · {area.unknown} samples without land depth
      </p>
    </>
  );
}

function Reader({
  mode,
  changeMode,
  audience,
  edits,
  revise,
  title,
  d,
  pages,
  close,
  profiles,
  notes,
  edit,
  appendix,
  overrides,
  change,
}) {
  const [validation, setValidation] = useState(null);
  const [reviewing, review] = useState(false);
  const stories = {};
  if (audience !== "Data only")
    for (const n of pages) {
      const area = profiles[n];
      if (!area && n !== 1 && n !== 6) continue;
      const section = area ? "area" : n === 1 ? "executive" : "findings";
      const { text, facts } = narrative(area ?? d, section, audience);
      stories[n] = {
        original: text,
        text: edits[n] ?? text,
        edited: edits[n] != null,
        audience,
        facts,
        limit: Math.max(text.length, n === 6 ? 440 : 210),
      };
    }
  const [editing, openEditor] = useState(false);
  const { figures, profiles: depths } = appendix;
  const overview = frame(
    d.areas.flatMap((a) => a.ring),
    1,
    false,
  ).url;
  const urls = pages
    .map((k) => (k === 5 ? overview : figures[k]?.sheet?.map.url))
    .filter(Boolean);
  const { images, pending, failed, repeat } = useImages(urls, mode);
  const label = (key) =>
    figures[key]?.title ?? depths[key]?.title ?? titles[key];

  const ref = useRef(null),
    stage = useRef(null);
  const [index, go] = useState(0);
  const id = pages[index],
    figure = figures[id];
  const { factor, expanded, controls, handlers } = useReportViewport(
    stage,
    index,
    !!figure?.sheet,
  );
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    // Chromium ignores named page sizes for modal top-layer content.
    function beforePrint() {
      el.close();
      el.show();
    }
    function afterPrint() {
      el.close();
      el.showModal();
    }
    window.addEventListener("beforeprint", beforePrint);
    window.addEventListener("afterprint", afterPrint);
    return () => {
      window.removeEventListener("beforeprint", beforePrint);
      window.removeEventListener("afterprint", afterPrint);

      el.close();
    };
  }, []);

  return (
    <dialog
      className={expanded ? "rsReader rsExpanded" : "rsReader"}
      ref={ref}
      onCancel={close}
    >
      <style>
        {
          "@page {size:letter portrait;margin:0.35in} @page rsPlate {size:17in 11in;margin:0}"
        }
      </style>
      <header>
        {brand}
        <span>Report Studio</span>
        {controls}
        {failed && (
          <button onClick={repeat} disabled={pending}>
            Retry missing imagery
          </button>
        )}
        {stories[id] && (
          <button className="rsStoryBtn" onClick={() => review(true)}>
            Review narrative
          </button>
        )}
        {figures[id]?.sheet && (
          <button className="rsEditFigure" onClick={() => openEditor(true)}>
            Edit figure
          </button>
        )}
        <button
          className="qaRun"
          disabled={pending}
          onClick={() =>
            setValidation(
              validateReport({
                d,
                pages,
                stage: stage.current,
                stories,
                notes,
                figures,
                overrides,
                profiles,
                images,
                overview,
                label,
              }),
            )
          }
        >
          <ShieldCheck size={16} /> Validate report
        </button>
        <button disabled={pending} onClick={() => window.print()}>
          <Printer size={16} /> {!pending ? "Print" : "Loading map…"}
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
            {label(n)}
          </button>
        ))}
      </nav>
      <main ref={stage} {...handlers}>
        {pages.map((n, i) => (
          <article
            className={
              "rsPaper " +
              (n === 0 ? "rsCover" : figures[n]?.sheet ? "rsPlate" : "")
            }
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
                <h2>{label(n)}</h2>
                {n === 9 ? (
                  <div className="rsContents">
                    {pages.slice(2).map((key, j) => (
                      <button key={key} onClick={() => go(j + 2)}>
                        <span>
                          {profiles[key] ? "Area profile · " : ""}
                          {label(key)}
                        </span>
                        <i />
                        {String(j + 3).padStart(2, "0")}
                      </button>
                    ))}
                  </div>
                ) : n === "fieldBrief" ? (
                  <FieldBrief d={d} />
                ) : n === "samplingBrief" ? (
                  <SamplingBrief />
                ) : figures[n] ? (
                  <FigurePage
                    figure={figures[n]}
                    rule={d.rule}
                    background={images[figures[n].sheet?.map.url]}
                    override={overrides[n]}
                  />
                ) : depths[n] ? (
                  <DepthPage profile={depths[n]} />
                ) : Object.hasOwn(analysisPages, n) ? (
                  React.createElement(analysisPages[n].component, {
                    d,
                    areas: Object.values(profiles),
                  })
                ) : profiles[n] ? (
                  <Profile area={profiles[n]} total={d} story={stories[n]} />
                ) : (
                  <Content
                    id={n}
                    d={d}
                    background={images[overview]}
                    story={stories[n]}
                  />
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
        {!!urls.length && (
          <div className="rsBasemap">
            <strong>Report basemap</strong>
            <Basemap
              mode={mode}
              change={changeMode}
              local={urls.every(covered)}
            />
            <p>
              {pending
                ? "Loading backgrounds…"
                : failed
                  ? "Missing imagery · see Validate report"
                  : "Source details in Validate report"}
            </p>
          </div>
        )}
        <strong>Section details</strong>
        <h3>{label(id)}</h3>
        {figure?.sheet && (
          <FigureDetails
            figure={figure}
            background={images[figure.sheet.map.url]}
            rule={d.rule}
            onEdit={() => openEditor(true)}
          />
        )}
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
          {d.unknown} samples without land depth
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
      {validation && (
        <ReportQA
          results={validation}
          close={() => setValidation(null)}
          go={go}
        />
      )}
      {reviewing && (
        <ReviewNarrative
          title={label(id)}
          story={stories[id]}
          close={() => review(false)}
          save={(text) => {
            revise({
              ...edits,
              [id]: text === stories[id].original ? undefined : text,
            });
            review(false);
          }}
        />
      )}
      {editing && (
        <FigureEditor
          background={images[figure.sheet.map.url]}
          figure={figures[id]}
          rule={d.rule}
          override={overrides[id]}
          close={() => openEditor(false)}
          apply={(v) => {
            change({ ...overrides, [id]: v });
            openEditor(false);
          }}
        />
      )}
    </dialog>
  );
}
