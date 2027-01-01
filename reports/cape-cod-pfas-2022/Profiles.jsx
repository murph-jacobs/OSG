import AnalyticalMap, { mapViews } from "./AnalyticalMap.jsx";
import Section, { stops } from "./Section.jsx";
import React, { useRef, useState, useEffect } from "react";
import { X, ArrowUpRight, ArrowRight, Layers, Microscope } from "lucide-react";
import sites from "virtual:cape-cod-pfas-2022";
import "./profiles.css";

const [west, , , east, north] = sites;
const chemicals = ["PFOS", "PFOA", "PFHxS"];
const value = ([v, q, f]) => q + v + (f ? " " + f : "");
const percent = (v, max) => (100 * Number(v)) / max + "%";
function peak(site, key) {
  return site.profile
    .filter((r) => !r.results[key][1])
    .reduce((a, b) => (+a.results[key][0] > +b.results[key][0] ? a : b));
}
function Record({ item, dialog }) {
  const { site, row, key } = item;
  const result = row.results[key],
    [v, q, f, limit, level] = result;
  const status =
    f === "d"
      ? "Detected · Dilution"
      : q
        ? "Not detected"
        : f
          ? "Detected below reporting level"
          : "Detected";
  return (
    <dialog
      className="lab"
      aria-label="Laboratory result"
      ref={dialog}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current.close();
      }}
    >
      <div>
        <div className="labTop">
          <button
            aria-label="Close result"
            onClick={() => dialog.current.close()}
          >
            <X />
          </button>
          <div className="eyebrow">
            <Microscope size={20} /> Laboratory result
          </div>
          <h3>
            MA-MIW {site.number} · {key}
          </h3>
          <div className="labValue">
            {q}
            {v} <small>ng/L</small>
          </div>
          <div>
            {q ? "○" : "●"} {status}
          </div>
        </div>
        <div className="labBody">
          <b>{row.depth} ft below land surface</b>
          <div className="ruler" aria-hidden="true">
            {site.profile.map((r) => (
              <span
                key={r.id}
                className={r === row ? "here" : ""}
                style={{ left: percent(r.depth, 175) }}
              />
            ))}
          </div>
          <div className="ends">
            <span>0 ft</span>
            <span>175 ft</span>
          </div>
          <dl>
            {[
              ["Sample ID", row.id],
              [
                "September " + site.day + ", 2022",
                row.time.slice(0, 2) + ":" + row.time.slice(2) + " local",
              ],
              ["Laboratory", site.lab],
              ["Method detection limit", limit + " ng/L"],
              ["Reporting level", level ? level + " ng/L" : "Not reported"],
              [
                "Qualifier",
                q
                  ? "< · Upper bound"
                  : f === "d"
                    ? "d · Dilution"
                    : f
                      ? "n · Below reporting level"
                      : "None",
              ],
            ].map(([label, text]) => (
              <React.Fragment key={label}>
                <dt>{label}</dt>
                <dd>{text}</dd>
              </React.Fragment>
            ))}
          </dl>
          <p className="note">
            {q
              ? "The laboratory reported an upper bound. The concentration could be below that bound, including zero."
              : f === "n"
                ? "The laboratory identified " +
                  key +
                  " above the method detection limit. The concentration is less certain below the reporting level."
                : +v === +peak(site, key).results[key][0]
                  ? "This sample had the highest " +
                    key +
                    " detection in the September profile at this location."
                  : "The highest " +
                    key +
                    " detection in this profile was " +
                    value(peak(site, key).results[key]) +
                    " ng/L at " +
                    peak(site, key).depth +
                    " ft."}
          </p>
        </div>
      </div>
    </dialog>
  );
}

const figures = [
  {
    id: "profiles",
    label: "03   /   Comparing the profiles",
    title: "Where did the higher concentration change sides?",
    body: "Near 37 feet, MA-MIW 214 had the higher PFOS concentration. Near 76 feet, the higher result came from 211. The two profiles were sampled one day apart.",
    options: ["Peak concentrations", "≈ 37 ft", "≈ 76 ft", "≈ 97 ft"],
    notes: [
      "The maxima differed by just 1 ng/L, yet occurred 39.55 feet apart in depth below their respective land surfaces.",
      "Near 37 feet, the result at 214 was more than twice the result at 211.",
      "Near 76 feet, the result at 211 exceeded the result at 214 by 205 ng/L.",
      "At 214, 1.3 ng/L exceeded the method detection limit of 0.93 ng/L but fell below the reporting level of 1.9 ng/L. The detection stands, with greater uncertainty in its concentration.",
    ],
  },
  {
    id: "compounds",
    label: "03   /   MA-MIW 214",
    title: "Did the other compounds peak at the same depth?",
    body: "Perfluorooctanoic acid (PFOA) and perfluorohexane sulfonic acid (PFHxS) both peaked 20.05 feet below the PFOS maximum. Sampling only the PFOS peak would have missed both maxima.",
    options: ["Compare all", ...chemicals],
    notes: [
      "All three columns show the same 15 samples from September 20. The highlighted values mark the highest detection of each compound.",
      "PFOS peaked at 36.77 feet. At 56.82 feet, its concentration was still 317 ng/L.",
      "PFOA increased from 49.9 ng/L at 36.77 feet to 53.6 ng/L at 56.82 feet.",
      "PFHxS increased from 289 ng/L at 36.77 feet to 318 ng/L at 56.82 feet.",
    ],
  },
  {
    id: "lower",
    label: "04   /   Beneath the non-detects",
    title: "How far down did the investigation go at 215?",
    body: "The laboratory reported two consecutive PFOS results below 1.8 ng/L. The next two samples contained PFOS. Stopping at the second non-detect would have missed both detections.",
    options: ["Two non-detects", "Deeper samples", "Full profile"],
    notes: [
      "Neither sample established a lower boundary for PFOS in groundwater.",
      "PFOS was detected again at 96.18 and 106.19 feet. The concentrations between samples remain unknown.",
      "The final two samples were 30.13 feet apart. No measurements describe the intervening groundwater.",
    ],
  },
];
const views = [
  ["profiles", "profiles-37", "profiles-76", "profiles-97"],
  ["compounds", "compounds-pfos", "compounds-pfoa", "compounds-pfhxs"],
  ["lower", "lower-deeper", "lower-full"],
];
export function exhibitAnchor(id) {
  if (mapViews.includes(id.split("?")[0])) return "analytical-map";
  if (stops.some((s) => s.id === id)) return "section";
  return views.find((group) => group.includes(id))?.[0];
}
function Exhibit({ index, inspect }) {
  const { id, title, body, label, options, notes } = figures[index];
  const group = views[index];
  const readMode = () => group.indexOf(location.hash.slice(1));
  const [mode, setMode] = useState(() => Math.max(0, readMode()));
  useEffect(() => {
    function sync() {
      const i = readMode();
      if (i >= 0) setMode(i);
    }
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [group]);
  const paired = index === 0,
    lower = index === 2;
  const cols = paired
    ? [
        [west, "PFOS"],
        [east, "PFOS"],
      ]
    : lower
      ? [[north, "PFOS"]]
      : (mode ? [chemicals[mode - 1]] : chemicals).map((k) => [east, k]);
  const rows = cols[0][0].profile;
  const shown = lower && mode !== 2 ? rows.slice(4, 10) : rows;
  const max = lower ? 250 : 350;
  const focus = cols.map(([site, key]) =>
    lower
      ? rows.slice(mode === 1 ? 7 : 5, mode === 0 ? 7 : 9)
      : [paired && mode ? site.profile[[0, 1, 5, 7][mode]] : peak(site, key)],
  );
  const name = (site, key) => (paired || lower ? "MA-MIW " + site.number : key);
  function cell([site, key], j, i) {
    const row = site.profile[i],
      tuple = row.results[key],
      [v, q] = tuple;
    const hot = focus[j].includes(row);
    return (
      <button
        key={j}
        className={"assay " + (hot ? "picked" : "")}
        aria-label={
          site.number +
          " " +
          key +
          " at " +
          row.depth +
          " ft, " +
          value(tuple) +
          " ng/L"
        }
        onClick={() => inspect({ site, row, key })}
      >
        {paired && <span>{row.depth}</span>}
        <span className="rail">
          {!q && <span style={{ width: percent(v, max) }} />}
        </span>
        <b>{value(tuple)}</b>
      </button>
    );
  }
  return (
    <div id={id} className={"exhibit " + (lower ? "deepPlot" : "")}>
      <div className="wrap">
        <div className="eyebrow">{label}</div>
        <h2>{title}</h2>
        <p>{body}</p>
        <div className="paper plate" style={{ "--cols": cols.length }}>
          <div className="plateHead">
            <div className="eyebrow">
              <Layers size={18} /> Figure 0{index + 1} ·{" "}
              {index === 1 ? "MA-MIW 214" : "PFOS"} · {shown.length} depths
              {paired ? " per location" : ""}
            </div>
            <div className="choices">
              {options.map((o, i) => (
                <button
                  key={o}
                  aria-pressed={mode === i}
                  onClick={() => {
                    setMode(i);
                    history.replaceState(null, "", "#" + group[i]);
                  }}
                >
                  {o}
                </button>
              ))}
            </div>
            <div className="readouts" aria-live="polite">
              {cols.map(([site, key], j) =>
                focus[j].map((r) => (
                  <button
                    key={key + r.id}
                    onClick={() => inspect({ site, row: r, key })}
                  >
                    <span>{name(site, key)}</span>
                    <strong>
                      {r.results[key][1]}
                      {r.results[key][0]} <small>ng/L</small>
                    </strong>
                    <span>
                      {r.depth} ft <ArrowUpRight size={16} />
                    </span>
                  </button>
                )),
              )}
            </div>
          </div>
          <div className="plateBody">
            <p className="interpret" aria-live="polite">
              {notes[mode]}
            </p>
            <div className="plotGuide">
              Depth below local land surface (ft) · Concentration scale 0–{max}{" "}
              ng/L
              <br />
              Select any result for its laboratory record.
            </div>
            <div className={"lanes " + (paired ? "paired" : "")}>
              <div className="band legendRow">
                {!paired && <span>Depth</span>}
                {cols.map(([site, key], j) => (
                  <b key={j}>
                    {name(site, key)}
                    {paired ? " · PFOS" : ""}
                  </b>
                ))}
              </div>
              {shown.map((row) => {
                const i = rows.indexOf(row);
                return (
                  <React.Fragment key={row.id}>
                    {lower && i === 12 && (
                      <div className="gap">30.13 ft between samples</div>
                    )}
                    <div className="band">
                      {!paired && <span>{row.depth}</span>}
                      {cols.map((col, j) => cell(col, j, i))}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
            <div className="plotGuide">
              ◆ Highlighted detection　 ○ &lt; Non-detect, reported upper bound
              {!lower && "　 n Detection below reporting level"}
            </div>
          </div>
        </div>
        <a
          className="action"
          href={"#" + (figures[index + 1]?.id || "section")}
        >
          {
            [
              "Compare compounds at 214",
              "Explore deeper samples at 215",
              "Explore the cross-section",
            ][index]
          }
          <ArrowRight size={18} />
        </a>
      </div>
    </div>
  );
}
export default function Profiles() {
  const dialog = useRef(null);
  const [item, setItem] = useState(null);
  function inspect(selection) {
    setItem(selection);
    requestAnimationFrame(() => dialog.current.showModal());
  }
  return (
    <>
      <AnalyticalMap inspect={inspect} />
      {figures.map((f, i) => (
        <Exhibit key={f.id} index={i} inspect={inspect} />
      ))}
      <Section inspect={inspect} />
      {item && <Record dialog={dialog} item={item} />}
    </>
  );
}
