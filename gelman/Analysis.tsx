import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Droplets,
  FlaskConical,
  Layers3,
  Pin,
  PinOff,
  X,
  Printer,
} from "lucide-react";
import {
  type Station,
  type Site,
  type Water,
  type Result,
  dist,
  fmt,
  geomLimit,
  flags,
  inPeriod,
  logLabel,
  screenLabel,
  sections,
  theme,
} from "./model";

function Strip({
  s,
  h,
  active,
  choose,
}: {
  s: Station;
  h: number;
  active?: number | null;
  choose: (id: number) => void;
}) {
  const scale = h / geomLimit(s);
  return (
    <div className="strip" style={{ height: h }}>
      {sections(s).map((part, i) => (
        <button
          key={i}
          className={part.interval?.oid === active ? "current" : ""}
          title={part.label + " · " + part.top + "–" + part.bottom + " ft"}
          aria-label={part.label + " at " + part.top + " ft"}
          style={{
            top: part.top * scale,
            height: (part.bottom - part.top) * scale,
            background: theme(part.label),
          }}
          disabled={!part.interval}
          onClick={() => part.interval && choose(part.interval.oid)}
        />
      ))}
      {s.screen_status !== "horizontal" &&
        s.screen.map((k) => (
          <span
            key={k.location_oid}
            title={"Screen " + k.top_ft + "–" + k.bottom_ft + " ft"}
            style={{
              top: k.top_ft * scale,
              height: Math.max(2, (k.bottom_ft - k.top_ft) * scale),
            }}
          />
        ))}
    </div>
  );
}
function Log({
  s,
  active,
  choose,
}: {
  s: Site;
  active: number | null;
  choose: (id: number) => void;
}) {
  const rows = sections(s),
    h = 255;
  return (
    <>
      <div className="logtitle">
        <strong>Geological log</strong>
        <small>ft below ground</small>
      </div>
      {s.geology.length ? (
        <div className="logbody">
          <div className="ticks">
            {[0, 0.25, 0.5, 0.75, 1].map((f) => (
              <span key={f} style={{ top: h * f }}>
                {fmt(geomLimit(s) * f, 1)}
              </span>
            ))}
          </div>
          <Strip
            s={s}
            h={h}
            active={active}
            choose={(id) => {
              choose(id);
              document
                .getElementById("layer-" + id)
                ?.scrollIntoView({ block: "nearest" });
            }}
          />
          <div className="layers">
            {rows.map((p, i) => {
              const g = p.interval;
              return (
                <div key={i}>
                  <button
                    id={
                      g && p.label !== "Unsampled"
                        ? "layer-" + g.oid
                        : undefined
                    }
                    disabled={!g}
                    className={g && active === g.oid ? "current" : ""}
                    onClick={() => g && choose(g.oid)}
                  >
                    <i style={{ background: theme(p.label) }} />
                    <span>
                      {p.label}
                      <small>
                        {p.top}–{p.bottom} ft{" "}
                        {g?.shared_from ? " · Shared" : ""}
                      </small>
                    </span>
                  </button>
                  {g && active === g.oid && p.label !== "Unsampled" && (
                    <div className="lognote">
                      {g.description || "No description supplied."}
                      <small>
                        Interval {g.oid} · {fmt(g.bottom_ft - g.top_ft)} ft
                        thick
                      </small>
                      {g.flags && <small>{flags(g.flags)}</small>}
                      {g.unsampled_from_ft != null && (
                        <b>
                          {g.unsampled_from_ft}–{g.unsampled_to_ft} ft unsampled
                        </b>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <p>No geological log supplied.</p>
      )}
      <p className="method">
        {s.screen_status === "horizontal"
          ? "Horizontal screen path unknown."
          : "Striped bar · reported screen."}{" "}
        Hatched gaps and assumptions are separate from logged material.
      </p>
    </>
  );
}
type Obs = Result | Water;
const value = (r: Obs) =>
  "detected_value" in r
    ? r.detected_value
    : r.flags.includes("below_apparent_bottom")
      ? null
      : r.signed_depth_ft;
function History({
  rows,
  chemical,
  year,
}: {
  rows: Obs[];
  chemical: boolean;
  year: string;
}) {
  const [idx, set] = useState(rows.length - 1);
  const [hover, look] = useState<number | null>(null);
  if (!rows.length)
    return (
      <p className="empty">
        No {chemical ? "chemical results" : "water readings"}{" "}
        {year ? "in " + year : "at this station"}.
      </p>
    );
  const lo = rows[0].epoch_ms,
    hi = rows.at(-1)!.epoch_ms;
  const nums = rows.map(value).filter((v): v is number => v != null);
  const low = nums.length ? Math.min(...nums) : 0,
    high = nums.length ? Math.max(...nums) : 1;
  const x = (r: Obs) =>
    lo === hi ? 165 : 43 + ((r.epoch_ms - lo) / (hi - lo)) * 261;
  const y = (n: number) =>
    low === high
      ? 55
      : 12 +
        87 * (chemical ? (high - n) / (high - low) : (n - low) / (high - low));
  const status = (v: Obs) => ("status" in v ? v.status : "held");
  const item = rows[hover ?? idx] || rows.at(-1)!;
  const active = value(item);
  const label = (r: Obs) =>
    "display_text" in r ? r.display_text : fmt(r.signed_depth_ft) + " ft";
  const date = (n: number) => rows[n].local_day.slice(0, year ? 10 : 4);
  return (
    <>
      <div className="logtitle">
        <strong>
          {chemical ? "1,4-Dioxane · ppb" : "Depth below collar · ft"}
        </strong>
        <small>{rows.length} records</small>
      </div>
      <div className="history">
        <svg
          aria-label={chemical ? "Chemical history" : "Water history"}
          viewBox="0 0 320 148"
          onMouseLeave={() => look(null)}
        >
          {[high, low]
            .filter((n, i) => !i || low !== high)
            .map((n) => (
              <g key={n}>
                <line x1={43} x2={304} y1={y(n)} y2={y(n)} stroke="#dae5e9" />
                <text x={38} y={y(n) + 3} textAnchor="end">
                  {fmt(n)}
                </text>
              </g>
            ))}
          <text x={43} y={142}>
            {date(0)}
          </text>
          {lo !== hi && (
            <text x="305" y={142} textAnchor="end">
              {date(rows.length - 1)}
            </text>
          )}
          <line
            x1={43}
            x2={304}
            y1={118}
            y2={118}
            stroke="#c2cdd1"
            strokeDasharray="3 3"
          />
          <text x={38} y={121} textAnchor="end">
            {chemical ? "ND / !" : "Held"}
          </text>
          {rows.map((r, i) => {
            const v = value(r),
              prev = i ? value(rows[i - 1]) : null;
            return v != null &&
              prev != null &&
              rows[i - 1].local_day !== r.local_day &&
              r.epoch_ms - rows[i - 1].epoch_ms < 366 * 86400000 ? (
              <line
                key={i}
                x1={x(rows[i - 1])}
                y1={y(prev)}
                x2={x(r)}
                y2={y(v)}
                stroke="#4f9597"
                strokeWidth={1.35}
              />
            ) : null;
          })}
          <line
            x1={x(item)}
            x2={x(item)}
            y1={4}
            y2={129}
            stroke="#123859"
            strokeDasharray="3 2"
          />
          {rows.map((r, i) => {
            const v = value(r),
              at = v == null ? 118 : y(v);
            return (
              <g
                key={r.oid}
                style={{ cursor: "pointer" }}
                onMouseEnter={() => look(i)}
                onClick={() => {
                  set(i);
                  look(null);
                }}
              >
                {v == null && status(r) !== "ND" ? (
                  <text
                    x={x(r)}
                    y={122}
                    textAnchor="middle"
                    style={{ fontWeight: 900, fill: "#a13645" }}
                  >
                    !
                  </text>
                ) : (
                  <circle
                    cx={x(r)}
                    cy={at}
                    r={r === item ? 4.5 : 2.45}
                    stroke={v == null ? "#22578d" : "#006b65"}
                    fill={v == null ? "white" : "#00817a"}
                  />
                )}
                <circle cx={x(r)} cy={at} r={5} fill="transparent">
                  <title>
                    {r.local_day} · {label(r)}
                  </title>
                </circle>
              </g>
            );
          })}
          <circle
            cx={x(item)}
            cy={active == null ? 118 : y(active)}
            r={6.6}
            fill="none"
            stroke="#061824"
            pointerEvents="none"
          />
        </svg>
      </div>
      <div className="step">
        <button
          aria-label="Earlier observation"
          disabled={!idx}
          onClick={() => set(idx - 1)}
        >
          <ChevronLeft />
        </button>
        <select
          aria-label="Observation"
          value={idx}
          onChange={(e) => set(+e.target.value)}
        >
          {rows
            .map((r, i) => (
              <option key={r.oid} value={i}>
                {r.local_day} · {label(r)} · #{r.oid}
              </option>
            ))
            .reverse()}
        </select>
        <button
          aria-label="Later observation"
          disabled={idx === rows.length - 1}
          onClick={() => set(idx + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="reading">
        <small>
          {item.local_day} ·{" "}
          {item.local_clock === "00:00:00"
            ? "Time uncertain"
            : item.local_clock + " local"}{" "}
          · #{item.oid}
        </small>
        <strong>{label(item)}</strong>
        {"status" in item ? (
          <>
            <p>
              {item.status === "DET"
                ? "Reported detection"
                : item.status === "ND"
                  ? "Open symbol · Non-detect"
                  : "! · Status unresolved"}{" "}
              · {item.placement}
              {item.approximate_anchor_ft != null
                ? " at " + fmt(item.approximate_anchor_ft) + " ft"
                : ""}
            </p>
            <small>
              Sample depth unknown.{" "}
              {item.status !== "DET" && "No concentration assigned."}
            </small>
          </>
        ) : (
          <>
            <p>
              {item.signed_depth_ft < 0
                ? "Above collar · pressure review"
                : "Signed depth below collar"}{" "}
              · Collar {fmt(item.collar_ft, 3)} ft
            </p>
            <p>Reported elevation {fmt(item.published_elevation_ft)} ft</p>
            <small>
              {item.source_reason || "No reading exclusion reason supplied."}{" "}
              {item.hold_from_surface ? "Held from surfaces." : ""}
            </small>
          </>
        )}
        {item.flags && <small className="warn">{flags(item.flags)}</small>}
      </div>
    </>
  );
}

export function Inspector({
  s,
  year,
  inspection,
  active,
  selectInterval,
  pinned,
  pin,
  full,
  print,
}: {
  s: Site;
  year: string;
  inspection: number;
  active: number | null;
  selectInterval: (id: number) => void;
  pinned: boolean;
  pin: () => void;
  full: boolean;
  print: () => void;
}) {
  const [tab, set] = useState("Chemistry");
  useEffect(() => {
    if (active != null) {
      set("Geology");
      const frame = requestAnimationFrame(() =>
        document
          .getElementById("layer-" + active)
          ?.scrollIntoView({ block: "nearest" }),
      );
      return () => cancelAnimationFrame(frame);
    }
  }, [active, inspection]);
  const water = inPeriod(s.water, year),
    chem = inPeriod(s.chemistry, year);
  return (
    <>
      <div className="identity">
        <div>
          <small>
            {s.kind} · #{s.station_id}
          </small>
          <h2>{s.name}</h2>
        </div>
        <button
          className={"pin " + (pinned ? "on" : "")}
          aria-pressed={pinned}
          disabled={!pinned && full}
          onClick={pin}
        >
          {pinned ? <PinOff /> : <Pin />}
          {pinned ? "Unpin" : "Pin"}
        </button>
      </div>
      <div className="metrics">
        <div>
          Ground<strong>{fmt(s.ground_ft, 1)} ft</strong>
        </div>
        <div>
          Listed depth
          <strong>
            {s.listed_depth_ft ? fmt(s.listed_depth_ft) + " ft" : "Unknown"}
          </strong>
        </div>
        <div>
          Screen · ft<strong>{screenLabel(s)}</strong>
        </div>
      </div>
      {s.screen_status !== "single" && (
        <small className="warn">
          Screen · {s.screen_status} · Results at well level
        </small>
      )}
      <div className="itabs">
        {[
          { t: "Chemistry", i: FlaskConical, n: chem.length },
          { t: "Water", i: Droplets, n: water.length },
          { t: "Geology", i: Layers3, n: s.geology.length },
        ].map(({ i: I, t, n }) => (
          <button key={t} aria-pressed={tab === t} onClick={() => set(t)}>
            <I />
            {t}
            <b>{n}</b>
          </button>
        ))}
      </div>
      {tab === "Geology" ? (
        <Log s={s} active={active} choose={selectInterval} />
      ) : (
        <History
          key={tab + s.station_id + year}
          rows={tab === "Chemistry" ? chem : water}
          chemical={tab === "Chemistry"}
          year={year}
        />
      )}
      <details>
        <summary>Station details &amp; notes</summary>
        <p>
          {s.lat.toFixed(6)}° N · {Math.abs(s.lon).toFixed(6)}° W<br />
          Michigan South · EPSG 2253
          <br />E {fmt(s.easting_ft)} · N {fmt(s.northing_ft)} ft
        </p>
        <p>
          Current map position. Screen and log depths below ground. Water depths
          below collar. Individual vertical references may differ.
        </p>
        <p>
          {s.log_file ? "Source log · " + s.log_file : ""} {flags(s.flags)}
        </p>
      </details>
      <button className="printbtn" onClick={print}>
        <Printer />
        Print station brief
      </button>
    </>
  );
}

export function Section({
  pins,
  choose,
  remove,
  close,
  active,
}: {
  pins: Site[];
  choose: (s: Site, g?: number) => void;
  remove: (s: Site) => void;
  close: () => void;
  active: number | null;
}) {
  const upper = Math.ceil(Math.max(...pins.map((s) => s.ground_ft)) / 25) * 25,
    lower =
      Math.floor(
        Math.min(...pins.map((s) => s.ground_ft - geomLimit(s))) / 25,
      ) * 25,
    scale = 161 / (upper - lower);
  let distance = 0;
  return (
    <section className="fence">
      <div className="fencehead">
        <strong>Cross-section · {pins.length} stations</strong>
        <small>
          Elevation (ft) · equal column spacing · distance along line · latest
          chemistry
        </small>
        <button aria-label="Close section" onClick={close}>
          <X />
        </button>
      </div>
      <div className="sectionScroll">
        <div
          className="sectiongrid"
          style={{ minWidth: 55 + pins.length * 126 }}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <div className="rule" key={f} style={{ top: 161 * f + 37 }}>
              <small>{fmt(upper - (upper - lower) * f, 0)}</small>
            </div>
          ))}
          {pins.map((s, i) => {
            if (i) distance += dist(s, pins[i - 1]);
            return (
              <div key={s.station_id} className="column">
                <div>
                  <button onClick={() => choose(s)}>{s.name}</button>
                  <button
                    aria-label={"Unpin " + s.name}
                    onClick={() => remove(s)}
                  >
                    <X />
                  </button>
                </div>
                <div
                  style={{
                    position: "absolute",
                    top: 37 + (upper - s.ground_ft) * scale,
                  }}
                >
                  <Strip
                    s={s}
                    h={geomLimit(s) * scale}
                    active={active}
                    choose={(id) => choose(s, id)}
                  />
                </div>
                <div className="pinInfo">
                  <select
                    aria-label={"Choose interval at " + s.name}
                    value={
                      s.geology.some((g) => g.oid === active)
                        ? String(active)
                        : ""
                    }
                    disabled={!s.geology.length}
                    onChange={(e) => choose(s, +e.target.value)}
                  >
                    <option disabled value="">
                      {s.geology.length ? "Inspect layer" : "No log"}
                    </option>
                    {s.geology.map((g) => (
                      <option key={g.oid} value={g.oid}>
                        {logLabel(g)}
                        {g.unsampled_from_ft ? " · partial" : ""}
                      </option>
                    ))}
                  </select>
                  <button
                    className="pinVal"
                    onClick={() => choose(s)}
                    title="Latest chemistry in selected period"
                  >
                    <span>{fmt(distance, 0)} ft</span>
                    <b>{s.mark.label}</b>
                    <small>{s.mark.date || "No date"}</small>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <small>
        EGLE ground − log depth · striped screens · no inferred contacts. Select
        a band to inspect its log.
      </small>
    </section>
  );
}

export function Brief({
  s,
  year,
  revision,
}: {
  s: Site;
  year: string;
  revision: string;
}) {
  const c = inPeriod(s.chemistry, year),
    w = inPeriod(s.water, year);
  return (
    <article className="brief">
      <strong>SiteLens / Gelman Sciences · Ann Arbor, Michigan</strong>
      <h1>{s.name}</h1>
      <p>
        SiteLens demonstration · {s.kind} · Current EGLE coordinates{" "}
        {s.lat.toFixed(6)}, {s.lon.toFixed(6)}
      </p>
      <h2>Construction and geology</h2>
      <p>
        Ground {fmt(s.ground_ft, 3)} ft · Listed depth{" "}
        {s.listed_depth_ft ?? "unknown"} ft · Screen {screenLabel(s)} ft below
        ground ({s.screen_status})
      </p>
      <h2>Reported observations · {year || "All years"}</h2>
      <p>
        1,4-Dioxane · {c.length} records,{" "}
        {c.filter((r) => r.status === "DET").length} detections,{" "}
        {c.filter((r) => r.status === "ND").length} non-detects,{" "}
        {c.filter((r) => r.status === "CONFLICT").length} conflicts. Sample
        depth unspecified.
      </p>
      {c
        .slice(-3)
        .reverse()
        .map((r) => (
          <p key={r.oid}>
            {r.local_day} · {r.display_text} · #{r.oid} {flags(r.flags)}
          </p>
        ))}
      <p>Water · {w.length} readings · signed depth below collar, ft</p>
      {w
        .slice(-3)
        .reverse()
        .map((r) => (
          <p key={r.oid}>
            {r.local_day} · {fmt(r.signed_depth_ft)} ft · #{r.oid}{" "}
            {flags(r.flags)}
          </p>
        ))}
      <p>
        Up to three most recent records per history. Same-day readings do not
        establish a common sample.
      </p>
      <h2>Geological intervals · ft below ground</h2>
      {sections(s).map((g) => (
        <p key={g.top}>
          {g.top}–{g.bottom} ft · {g.label}{" "}
          {g.interval && flags(g.interval.flags)}
        </p>
      ))}
      <p>
        Michigan EGLE 2025 · The Mannik and Smith Group · RockWare · Snapshot{" "}
        {revision.slice(0, 12)} · For illustration only.
      </p>
    </article>
  );
}
