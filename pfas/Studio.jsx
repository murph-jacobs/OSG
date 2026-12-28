import React, { useState, useEffect } from "react";
import { Studio } from "../Studio";
import { contains, rectangle, valid } from "../reportingArea";
import { panel, screen } from "./core.mjs";
import { Proof } from "./Proof";
import "../figure.css";
import "./studio.css";

import { plan, demos, inArea } from "./plan";
import { initial, interval, papers } from "./production.mjs";
const key = "sitelens.pfas.figures.v1";
function library() {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}
export function PFStudio({ data, groups, report, rule, options, reset, fit }) {
  const [keys, pick] = useState([]),
    [ring, bound] = useState([]),
    [draft, draw] = useState([]),
    [mode, tool] = useState("");
  const [names, choose] = useState(panel),
    [date, when] = useState(""),
    [o, configure] = useState(initial),
    [batch, setBatch] = useState([]),
    [padding, pad] = useState(1);
  const [saved, store] = useState(library),
    [proof, preview] = useState(false),
    [title, name] = useState("Cape Cod PFAS"),
    [limits, show] = useState(false);
  const patch = (x) => configure({ ...o, ...x });
  const areas = React.useMemo(
    () =>
      batch.length
        ? batch.map((i) => ({
            ...demos[i],
            groups: inArea(groups, demos[i].ring),
          }))
        : [
            {
              name: "Selected area",
              ring,
              groups: groups.filter((g) => keys.includes(g.key)),
            },
          ],
    [groups, keys, batch, ring],
  );
  const active = areas.flatMap((a) => a.groups);
  const rows = active.flatMap((g) => g.rows),
    dates = [...new Set(rows.map((s) => s.date))].sort().reverse();
  const annual = o.format === "Annual comparison";
  const events = annual ? [...new Set(dates.map((d) => d.slice(0, 4)))] : dates;
  const { pages, records } = React.useMemo(
    () => plan(areas, o, names, limits, padding, date),
    [areas, o, names, limits, padding, date],
  );
  const samples = records.flatMap((r) => r.cols.filter(Boolean)),
    sheets = pages.length;
  const warnings = records.filter((r) => r.issues.length);
  const above = samples.reduce(
    (n, s) => n + names.filter((c) => screen(s, c, rule) === "Above").length,
    0,
  );
  const ready =
    sheets > 0 &&
    (o.depth !== "Nearest target" || o.target !== "") &&
    (!(annual || o.format === "Two dates") ||
      !date ||
      !o.prior ||
      o.prior < date) &&
    !mode &&
    title.trim() &&
    options.medium === "GW";
  function clear() {
    tool("");
    draw([]);
  }
  function apply(r) {
    setBatch([]);
    bound(r);
    pick(groups.filter((g) => contains(r, g.xy)).map((g) => g.key));
    when("");
    clear();
  }
  function point(xy) {
    if (!mode) return;
    const next = [...draft, xy];
    if (mode === "Rectangle" && draft.length) {
      const r = rectangle(draft[0], xy);
      if (valid(r)) apply(r);
    } else draw(next);
  }
  useEffect(() => {
    const api = report.current;
    api.point = point;
    api.toggle = (g) =>
      batch.length && !mode
        ? null
        : mode
          ? point(g.xy)
          : pick(
              keys.includes(g.key)
                ? keys.filter((k) => k !== g.key)
                : [...keys, g.key],
            );
    const map = api.map;
    if (!map) return;
    const lines = mode ? [draft] : areas.map((a) => a.ring);
    const host = map.getContainer();
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("pfBoundary", "plot");
    host.append(svg);
    function render() {
      svg.innerHTML = lines
        .map((line) => {
          const pts = line.map((xy) => map.project(xy));
          return (
            '<polygon stroke="#00ffe4" stroke-width="3" fill="#00cfbc25" points="' +
            pts.map((p) => p.x + "," + p.y).join(" ") +
            '"/>' +
            pts
              .map(
                (p) =>
                  '<circle r="5" fill="white" cx="' +
                  p.x +
                  '" cy="' +
                  p.y +
                  '"/>',
              )
              .join("")
          );
        })
        .join("");
    }
    render();
    map.on("move", render);
    host.querySelectorAll(".pfMark").forEach((el) =>
      el.classList.toggle(
        "included",
        active.some((g) => g.key === el.dataset.coord),
      ),
    );
    return () => {
      svg.remove();
      map.off("move", render);
    };
  });
  function save() {
    const item = { keys, ring, names, date, o, batch, padding, title, limits };
    const next = [item, ...saved.filter((s) => s.title !== title)];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      store(next);
    } catch {
      alert("Browser storage unavailable");
    }
  }
  if (options.medium !== "GW")
    return (
      <div className="toolScroll">
        PFAS figures use groundwater samples.
        <button className="pfAction" onClick={reset}>
          Open groundwater and reset filters
        </button>
      </div>
    );
  const { year, min, max, search, filter } = options;
  return (
    <Studio
      summary={
        <>
          <b>
            {records.filter((r) => r.cols[0]).length} of {active.length}{" "}
            locations · {samples.length} samples · {sheets}{" "}
            {sheets === 1 ? "sheet" : "sheets"}
          </b>
          <br />
          {warnings.length} to review · {above} above · EPA tap water HQ{" "}
          {rule.hq} · {year || "All years"}
          {min || max || search || filter ? " · Filtered" : ""}
        </>
      }
      actions={
        <button
          className="studioPrimary"
          disabled={!ready}
          onClick={() => preview(true)}
        >
          Generate preview
        </button>
      }
    >
      <strong>1 · Reporting area</strong>
      <p>
        Select one or more demo areas for separate figures. Clear areas to pick
        individual map points. Teal rings mark included locations.
      </p>
      <div className="areaButtons">
        {demos.map((a, i) => (
          <button
            key={i}
            aria-pressed={batch.includes(i)}
            disabled={!inArea(groups, a.ring).length}
            onClick={() => {
              const next = batch.includes(i)
                ? batch.filter((j) => j !== i)
                : [...batch, i].sort();
              clear();
              bound([]);
              pick([]);
              setBatch(next);
              if (next.length)
                fit(next.flatMap((j) => demos[j].ring.map((xy) => ({ xy }))));
            }}
          >
            {a.name} · {inArea(groups, a.ring).length}
          </button>
        ))}
        <button onClick={() => apply([])}>Clear area</button>
      </div>
      <div className="areaButtons">
        {["Rectangle", "Polygon"].map((m) => (
          <button
            key={m}
            aria-pressed={mode === m}
            onClick={() => {
              tool(m);
              draw([]);
            }}
          >
            {m}
          </button>
        ))}
        <button
          onClick={() => {
            const b = report.current.map?.getBounds();
            if (b)
              apply(
                rectangle(
                  b.getSouthWest().toArray(),
                  b.getNorthEast().toArray(),
                ),
              );
          }}
        >
          Map view
        </button>
      </div>
      {mode && (
        <>
          <p>
            {mode === "Rectangle"
              ? "Click opposite corners."
              : "Click at least three vertices."}{" "}
            {draft.length} placed.
          </p>
          <div className="areaButtons">
            <button onClick={clear}>Cancel</button>
            {mode === "Polygon" && (
              <button disabled={!valid(draft)} onClick={() => apply(draft)}>
                Finish polygon
              </button>
            )}
          </div>
        </>
      )}
      <p>
        Map filters apply, including to saved locations. {groups.length}{" "}
        eligible · {year || "All years"} · {min || 0}–{max || "any"} ft below
        land {search} {filter}
      </p>
      {!!saved.length && (
        <label>
          Reuse area and settings
          <select
            value=""
            onChange={(e) => {
              if (!e.target.value) return;
              const s = saved[+e.target.value];
              clear();
              pick(s.keys);
              bound(s.ring);
              choose(s.names);
              when(s.date);
              configure(
                s.o
                  ? {
                      ...s.o,
                      placement:
                        s.o.placement === "Automatic"
                          ? "Balanced"
                          : s.o.placement,
                    }
                  : initial,
              );
              setBatch(s.batch ?? []);
              pad(s.padding);
              name(s.title);
              show(s.limits);
              fit(
                s.batch?.length
                  ? s.batch.flatMap((i) => demos[i].ring.map((xy) => ({ xy })))
                  : groups.filter((g) => s.keys.includes(g.key)),
              );
            }}
          >
            <option value="">Choose saved setup</option>
            {saved.map((s, i) => (
              <option key={i} value={i}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
      )}
      <strong data-stage="1">2 · Figure content</strong>
      <label>
        Figure title
        <input
          className="pfTitle"
          maxLength={40}
          value={title}
          onChange={(e) => name(e.target.value)}
        />
      </label>
      <label>
        Table format
        <select
          value={o.format}
          onChange={(e) => {
            patch({ format: e.target.value, prior: "" });
            when("");
          }}
        >
          {["Single event", "Two dates", "Annual comparison", "Two depths"].map(
            (x) => (
              <option key={x}>{x}</option>
            ),
          )}
        </select>
      </label>
      <label>
        Interval per location
        <select
          value={o.depth}
          onChange={(e) => patch({ depth: e.target.value })}
        >
          {["Shallowest", "Deepest", "Nearest target", "Range"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      {Object.entries({
        ...(o.depth === "Nearest target"
          ? { target: "Nearest depth" }
          : o.depth === "Range"
            ? { from: "Minimum", to: "Maximum" }
            : {}),
        ...(o.format === "Two depths"
          ? { second: "Second target · blank for farthest" }
          : {}),
      }).map(([k, t]) => (
        <label key={k}>
          {t} (ft)
          <input
            className="pfTitle"
            type="number"
            step="any"
            value={o[k]}
            onChange={(e) => patch({ [k]: e.target.value })}
          />
        </label>
      ))}
      <label>
        {annual ? "Year" : "Sampling date"}
        <select value={date} onChange={(e) => when(e.target.value)}>
          <option value="">Latest at selected interval</option>
          {[...new Set([...events, ...(date ? [date] : [])])].map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </label>
      {(annual || o.format === "Two dates") && (
        <label>
          Earlier {annual ? "year" : "date"}
          <select
            value={o.prior}
            onChange={(e) => patch({ prior: e.target.value })}
          >
            <option value="">Previous at same site and depth</option>
            {[...new Set([...events, ...(o.prior ? [o.prior] : [])])].map(
              (d) => (
                <option key={d} disabled={!!date && d >= date}>
                  {d}
                </option>
              ),
            )}
          </select>
        </label>
      )}
      <details>
        <summary>
          Override intervals ·{" "}
          {Object.values(o.manual).filter(Boolean).length +
            Object.values(o.other ?? {}).filter(Boolean).length}
        </summary>
        <button onClick={() => patch({ manual: {}, other: {} })}>
          Reset overrides
        </button>
        {active.map((g) => (
          <label key={g.key}>
            {g.rows[0].name}
            <select
              value={o.manual[g.key] || ""}
              onChange={(e) =>
                patch({ manual: { ...o.manual, [g.key]: e.target.value } })
              }
            >
              <option value="">Use depth rule</option>
              {[...new Set(g.rows.map(interval))].map((id) => (
                <option key={id}>{id}</option>
              ))}
            </select>
            {o.format === "Two depths" && (
              <select
                aria-label={"Second interval " + g.rows[0].name}
                value={o.other?.[g.key] || ""}
                onChange={(e) =>
                  patch({ other: { ...o.other, [g.key]: e.target.value } })
                }
              >
                <option value="">Use second depth rule</option>
                {[...new Set(g.rows.map(interval))].map((id) => (
                  <option key={id}>{id}</option>
                ))}
              </select>
            )}
          </label>
        ))}
      </details>
      <p>
        Depth is selected first within eligible dates, then the latest sample.
        Two depths use one date. A lone interval with unknown depth can appear
        in a single event and is flagged.
      </p>
      <div className="areaButtons">
        <button onClick={() => choose(panel)}>Standard 8</button>
        <button onClick={() => choose(Object.keys(rule.limits))}>EPA 13</button>
        <button onClick={() => choose(data.compounds)}>All 50</button>
        <button onClick={() => choose([])}>Clear compounds</button>
      </div>
      <details>
        <summary>Customize · {names.length} compounds</summary>
        <div className="pfChem">
          {data.compounds.map((c) => (
            <label key={c}>
              <input
                type="checkbox"
                checked={names.includes(c)}
                onChange={(e) =>
                  choose(
                    e.target.checked
                      ? [...names, c]
                      : names.filter((n) => n !== c),
                  )
                }
              />{" "}
              {c}
            </label>
          ))}
        </div>
      </details>
      <label>
        <input
          type="checkbox"
          checked={limits}
          onChange={(e) => show(e.target.checked)}
        />{" "}
        Include lab reporting limits
      </label>
      <p>
        One table per location. Gray shading marks detections above the selected
        EPA tap water screening level. Change HQ in Analysis.
      </p>
      <strong data-stage="2">3 · Layout</strong>
      <label>
        Landscape paper · inches
        <select
          value={o.paper}
          onChange={(e) => patch({ paper: e.target.value })}
        >
          {Object.keys(papers).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <p>Table placement</p>
      <span className="previews9">
        {["Perimeter", "Proximity", "Balanced"].map((m, i) => (
          <button
            key={m}
            type="button"
            aria-pressed={m === o.placement}
            onClick={() => patch({ placement: m })}
          >
            <svg viewBox="0 0 100 58" className="plot" aria-hidden="true">
              <path
                d="M0 35L30 24L55 30L100 4"
                stroke="#d2e2df"
                strokeWidth="7"
                fill="none"
              />
              {[
                [38, 24],
                [61, 21],
                [52, 38],
                [68, 34],
              ].map(([x, y], j) => {
                const X = [
                    [3, 77, 3, 77],
                    [13, 48, 30, 75],
                    [3, 73, 28, 77],
                  ][i][j],
                  Y = [
                    [3, 3, 43, 43],
                    [14, 5, 40, 26],
                    [3, 3, 39, 43],
                  ][i][j];
                return (
                  <g key={j}>
                    <line
                      x1={x}
                      y1={y}
                      x2={X + 10}
                      y2={Y + 6}
                      stroke="#203e52"
                    />
                    <rect
                      x={X}
                      y={Y}
                      width="20"
                      height="12"
                      rx="2"
                      fill="white"
                      stroke="#007973"
                    />
                    <circle cx={x} cy={y} r="3" fill="#007973" />
                  </g>
                );
              })}
            </svg>
            {m}
          </button>
        ))}
      </span>
      <label>
        Map context
        <select value={padding} onChange={(e) => pad(+e.target.value)}>
          <option value="1">Fit area</option>
          <option value="1.5">50% wider</option>
        </select>
      </label>
      <strong data-stage="3">4 · Review &amp; export</strong>
      {areas.map((a) => (
        <p key={a.name}>
          {a.name} · {a.groups.length} locations ·{" "}
          {pages.filter((p) => p.area === a.name).length} sheet(s)
        </p>
      ))}
      <details>
        <summary>{warnings.length} locations to review</summary>
        {warnings.map((r) => (
          <p key={r.key}>
            {r.rows[0].name} · {r.issues.join(" · ")}
          </p>
        ))}
      </details>
      <p>
        {ready
          ? "Review each sheet before exporting. Groups of up to 13 compounds appear on separate sheets."
          : "Finish drawing and select samples, a title and compounds. Check active filters and date."}
      </p>
      <button className="pfAction" disabled={!ready} onClick={save}>
        {saved.some((s) => s.title === title)
          ? "Update saved setup"
          : "Save setup in this browser"}
      </button>
      {proof && ready && (
        <Proof
          {...{ pages, records, o, title, limits, rule }}
          close={() => preview(false)}
        />
      )}
    </Studio>
  );
}
