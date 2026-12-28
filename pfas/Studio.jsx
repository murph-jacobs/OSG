import React, { useState, useEffect } from "react";
import { Studio } from "../Studio";
import { contains, rectangle, valid } from "../reportingArea";
import { panel, screen } from "./core.mjs";
import { Proof } from "./Proof";
import "../figure.css";
import "./studio.css";

const presets = ["MA-MIW 211-M01", "MA-FSW 631-M01", "MA-MIW 340"];
const key = "sitelens.pfas.figures.v1";
function library() {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}
const norm = (s) => s.replace(/\s+/g, " ");
export function PFStudio({ data, groups, report, rule, options, reset, fit }) {
  const [keys, pick] = useState([]),
    [ring, bound] = useState([]),
    [draft, draw] = useState([]),
    [mode, tool] = useState("");
  const [names, choose] = useState(panel),
    [date, when] = useState(""),
    [capacity, size] = useState(4),
    [padding, pad] = useState(1);
  const [saved, store] = useState(library),
    [proof, preview] = useState(false),
    [title, name] = useState("Cape Cod PFAS"),
    [limits, show] = useState(false);
  const active = groups.filter((g) => keys.includes(g.key));
  const rows = active.flatMap((g) => g.rows),
    dates = [...new Set(rows.map((s) => s.date))].sort();
  const samples = rows.filter((s) => !date || s.date === date);
  const sheets =
    Math.ceil(samples.length / capacity) * Math.ceil(names.length / 13);
  const above = samples.reduce(
    (n, s) => n + names.filter((c) => screen(s, c, rule) === "Above").length,
    0,
  );
  const ready = sheets > 0 && !mode && title.trim() && options.medium === "GW";
  function clear() {
    tool("");
    draw([]);
  }
  function apply(r) {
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
      mode
        ? point(g.xy)
        : pick(
            keys.includes(g.key)
              ? keys.filter((k) => k !== g.key)
              : [...keys, g.key],
          );
    const map = api.map;
    if (!map) return;
    const line = mode ? draft : ring;
    const host = map.getContainer();
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.classList.add("pfBoundary", "plot");
    host.append(svg);
    function render() {
      const pts = line.map((xy) => map.project(xy));
      svg.innerHTML =
        '<polygon stroke="#00ffe4" stroke-width="3" fill="#00cfbc25" points="' +
        pts.map((p) => p.x + "," + p.y).join(" ") +
        '"/>' +
        pts
          .map(
            (p) =>
              '<circle r="5" fill="white" cx="' + p.x + '" cy="' + p.y + '"/>',
          )
          .join("");
    }
    render();
    map.on("move", render);
    host
      .querySelectorAll(".pfMark")
      .forEach((el) =>
        el.classList.toggle("included", keys.includes(el.dataset.coord)),
      );
    return () => {
      svg.remove();
      map.off("move", render);
    };
  });
  function save() {
    const item = { keys, ring, names, date, capacity, padding, title, limits };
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
            {active.length} locations · {samples.length} samples · {sheets}{" "}
            sheets
          </b>
          <br />
          {above} results above · EPA tap water HQ {rule.hq} ·{" "}
          {year || "All years"}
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
        Choose a demo area or click map points to include or remove locations.
        Teal rings show your selection.
      </p>
      <div className="areaButtons">
        {presets.map((id, i) => {
          const gs = groups.filter((g) =>
            g.rows.some((s) => norm(s.name).includes(id)),
          );
          return (
            <button
              key={id}
              disabled={!gs.length}
              onClick={() => {
                const xs = gs.map((g) => g.xy[0]),
                  ys = gs.map((g) => g.xy[1]);
                const r = rectangle(
                  [Math.min(...xs) - 0.0003, Math.min(...ys) - 0.00025],
                  [Math.max(...xs) + 0.0003, Math.max(...ys) + 0.00025],
                );
                apply(r);
                fit([...gs, ...r.map((xy) => ({ xy }))]);
                name("PFAS AOC " + (i + 1));
              }}
            >
              AOC {i + 1} · {id.slice(3)}
            </button>
          );
        })}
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
              size(s.capacity);
              pad(s.padding);
              name(s.title);
              show(s.limits);
              fit(groups.filter((g) => s.keys.includes(g.key)));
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
        Sampling date
        <select value={date} onChange={(e) => when(e.target.value)}>
          <option value="">All matching dates and depths</option>
          {[...new Set([...dates, ...(date ? [date] : [])])].map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </label>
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
        Each sample gets its own table. Gray shading marks detections above the
        selected EPA tap water screening level. Change HQ in Analysis.
      </p>
      <strong data-stage="2">3 · Layout</strong>
      <label>
        Tables per sheet
        <select value={capacity} onChange={(e) => size(+e.target.value)}>
          {[1, 2, 4].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <label>
        Map context
        <select value={padding} onChange={(e) => pad(+e.target.value)}>
          <option value="1">Fit area</option>
          <option value="1.5">50% wider</option>
        </select>
      </label>
      <strong data-stage="3">4 · Review &amp; export</strong>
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
          {...{ samples, names, title, limits, rule, capacity, padding, ring }}
          close={() => preview(false)}
        />
      )}
    </Studio>
  );
}
