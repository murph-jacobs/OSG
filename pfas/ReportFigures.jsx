import React, { useState, useEffect, useMemo } from "react";
import { panel } from "./core.mjs";
import { underground } from "./model.mjs";
import { plan } from "./plan";
import { initial } from "./production.mjs";
import { layout, standard } from "../studio/leaders.mjs";
import { imagery } from "../sheetImagery";
import { Sheet, Proof } from "./Proof";
import "./reportFigures.css";

export function exhibits(areas, options, depth, all) {
  const names = options.compound
    ? [options.compound]
    : all
      ? Object.keys(options.rule.limits)
      : panel;
  const o = { ...initial, depth };
  const { pages, records } = plan(areas, o, names, false, 1, "");
  const figures = {},
    profiles = {};
  for (const a of areas) {
    const items = pages
      .filter((p) => p.area === a.name)
      .flatMap((p) => p.items);
    const numbers = new Map(items.map((t) => [t.key, t.num]));
    profiles["depth-" + a.name] = {
      title: "Depth · " + a.name,
      area: a,
      numbers,
      points: underground(a.groups, options.compound, options.rule),
    };
    const sheets = pages.filter((p) => p.area === a.name);
    if (!sheets.length)
      figures["map-" + a.name] = { title: "Map · " + a.name, area: a };
    sheets.forEach((sheet, i) => {
      const id = "map-" + a.name + "-" + i;
      figures[id] = {
        title: "Map · " + a.name + (sheets.length > 1 ? " · " + (i + 1) : ""),
        sheet,
        area: a,
        o,
        records: records.filter((r) => r.area === a.name),
        page: pages.indexOf(sheet),
        total: pages.length,
      };
    });
  }
  return { figures, profiles };
}

export function usePhotos(figures) {
  const [photos, save] = useState({});
  const urls = useMemo(
    () => [
      ...new Set(
        Object.values(figures)
          .map((f) => f.sheet?.map.url)
          .filter(Boolean),
      ),
    ],
    [figures],
  );
  useEffect(() => {
    const jobs = urls.map((url) => {
      let timer;
      const cancel = imagery(url, (value) => {
        clearTimeout(timer);
        save((old) => ({ ...old, [url]: value }));
      });
      timer = setTimeout(() => {
        cancel();
        save((old) => ({ ...old, [url]: "failed" }));
      }, 25000);
      return () => {
        clearTimeout(timer);
        cancel();
      };
    });
    return () => jobs.forEach((f) => f());
  }, [urls]);
  return { photos, pending: urls.some((url) => !photos[url]) };
}
export function FigurePage({ figure, rule, photo, override }) {
  const { sheet, area, o, page, total } = figure;
  const style = override?.style ?? { ...standard, leaders: false };
  const tables = override?.tables ?? sheet?.boxes;
  const qa = useMemo(() => tables && layout(tables, style), [tables, override]);
  if (!sheet)
    return (
      <p>
        No sample met Figure Studio’s interval selection rules in this area. The
        area remains in the report totals.
      </p>
    );
  return (
    <>
      <div className="rsSheet">
        <Sheet
          {...{
            sheet,
            rule,
            style,
            tables,
            o,
            page,
            total,
            photo: photo || "failed",
            limits: false,
            title: "PFAS · " + o.depth + " depth",
            links: qa.links,
          }}
        />
      </div>
    </>
  );
}
export function FigureDetails({ figure, photo, rule, onEdit }) {
  const { sheet, area, o, records } = figure;
  const excluded = records.filter((r) => !r.cols[0]).length;
  return (
    <div className="rsFigDetails">
      <strong>{sheet.items.length} locations on sheet</strong>
      <p>
        {area.groups.length} in area · {excluded} without an eligible sample
      </p>
      <strong>Sample selection</strong>
      <p>
        {o.depth} measured depth, latest sample. A single site ID may be shown
        when depth is unavailable.
      </p>
      <strong>Compounds · ng/L</strong>
      <p>{sheet.compounds.join(" · ")}</p>
      <strong>EPA tap water · HQ {rule.hq}</strong>
      <p>Gray cells mark detections above screening levels.</p>
      <strong>Imagery</strong>
      <p>
        {photo === "failed"
          ? "Coordinate schematic · Imagery unavailable"
          : photo
            ? "Esri World Imagery"
            : "Loading imagery…"}
      </p>
      <button className="rsEditFigure" onClick={onEdit}>
        Edit figure
      </button>
    </div>
  );
}
export function FigureEditor({ figure, rule, override, apply, close }) {
  const { sheet, o, records } = figure;
  const pages = useMemo(
    () => [{ ...sheet, boxes: override?.tables ?? sheet.boxes }],
    [sheet, override],
  );
  return (
    <Proof
      pages={pages}
      rule={rule}
      o={{
        ...o,
        presentation: override?.style ?? { ...standard, leaders: false },
      }}
      records={records.filter((r) => sheet.items.some((i) => i.key === r.key))}
      title={"PFAS · " + o.depth + " depth"}
      limits={false}
      close={close}
      apply={apply}
    />
  );
}

const palette = {
  Above: "#b81d42",
  Unresolved: "#d47c00",
  "At or below": "#087d76",
  "Not screened": "#718396",
};
export function DepthPage({ profile }) {
  const { area, numbers, points } = profile;
  const missing =
    area.groups.reduce((n, g) => n + g.rows.length, 0) -
    points.reduce((n, p) => n + p.rows.length, 0);
  if (!points.length)
    return (
      <p>
        None of the {missing} selected samples has a measured land depth. No
        underground positions were inferred.
      </p>
    );
  const groups = area.groups
    .filter((g) => points.some((p) => p.group === g))
    .sort((a, b) => a.xy[0] - b.xy[0] || a.xy[1] - b.xy[1]);
  const step = Math.max(
    1,
    Math.ceil(Math.max(...points.map((p) => p.z)) / 30) * 5,
  );
  const x = (g) => 64 + ((groups.indexOf(g) + 0.5) * 536) / groups.length;
  const y = (z) => 58 + (z / step) * 44;
  const above = points.filter((p) => p.status === "Above");
  return (
    <>
      <p>
        {points.length} sampled depths across {groups.length} locations · Feet
        below local land surface
      </p>
      <svg
        viewBox="0 0 624 373"
        className="plot rsDepth"
        aria-label="Measured groundwater depths ordered west to east"
      >
        <rect width="624" height="373" rx="6" fill="#102f42" />
        <g fontSize="12" fill="#d9efee">
          <text x="18" y="25">
            ft
          </text>
          <text x="62" y="25">
            West
          </text>
          <text x="598" y="25" textAnchor="end">
            East
          </text>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <g key={i}>
              <text x="48" y={y(step * i) + 4} textAnchor="end">
                {step * i}
              </text>
              <path
                d={`M64 ${y(step * i)}H600`}
                stroke={i ? "#355366" : "#8ce2d3"}
                strokeDasharray={i ? "4 4" : ""}
              />
            </g>
          ))}
          {groups.map((g) => (
            <g key={g.key}>
              <path
                d={`M${x(g)} 58V${y(Math.max(...points.filter((p) => p.group === g).map((p) => p.z)))}`}
                stroke="#a3c9d3"
                strokeOpacity=".65"
              />
              <text x={x(g)} y="48" textAnchor="middle">
                {numbers.get(g.key) ?? "–"}
              </text>
            </g>
          ))}
          <text x="332" y="352" textAnchor="middle">
            Location number · evenly spaced
          </text>
        </g>
        {points.map((p) => (
          <circle
            key={p.group.key + "-" + p.z}
            cx={x(p.group)}
            cy={y(p.z)}
            r="4.4"
            fill={palette[p.status]}
            stroke="white"
            strokeWidth="1"
          >
            <title>
              {p.rows[0].name} · {p.z} ft · {p.status}
            </title>
          </circle>
        ))}
      </svg>
      <div className="rsDepthKey">
        {Object.entries(palette).map(([k, v], i) => (
          <span key={k}>
            <b style={{ color: v }}>● </b>
            {
              [
                "EPA level exceeded",
                "Unresolved",
                "At or below EPA level",
                "No comparison",
              ][i]
            }
          </span>
        ))}
      </div>
      <p>
        <b>
          {above.length} of {points.length} sampled depths had an EPA screening
          exceedance.
        </b>{" "}
        {missing} samples with unknown land depth were omitted.
      </p>
      <p className="rsCaption">
        Each point summarizes one location and depth across the selected dates
        and compounds. Any exceedance takes priority, followed by unresolved
        results. Close depths may overlap. Spacing is schematic. Lines guide the
        eye and do not represent well construction or a continuous plume.
      </p>
    </>
  );
}
