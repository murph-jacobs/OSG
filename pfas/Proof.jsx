import { papers } from "./production.mjs";
import React, { useRef, useState, useEffect } from "react";
import { createPortal, flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { FigureMark } from "../FigureMark";
import { imagery } from "../sheetImagery";
import { screen } from "./core.mjs";
import { Viewport } from "./Viewport";
import { useEditor } from "./Editor";

function Table({ box, compounds, rule, limits, scale, style }) {
  const numbered = style.marker === "Numbered",
    textScale = (scale * style.font) / 100;
  const { w, h, cols } = box,
    first = cols[0],
    label = 88 * scale,
    cw = (w - label) / cols.length;
  const font = (t, width) =>
    Math.min(13 * textScale, width / (0.62 * String(t).length));
  return (
    <g textAnchor="middle" fontSize={13 * textScale}>
      <rect
        width={w}
        height={h}
        fill="white"
        stroke="#102734"
        strokeWidth="1.6"
      />
      <rect width={w} height={19 * scale} fill="#123448" />
      <text
        x={w / 2 + (numbered ? 11 : 0)}
        y={14 * scale}
        fontSize={font(first.name, w - 32)}
        fontWeight="bold"
        fill="white"
      >
        {first.name}
      </text>
      {numbered && (
        <>
          <rect width="23" height={19 * scale} fill="#ffcf20" />
          <text x="11.5" y={14 * scale} fontWeight="bold">
            {box.num}
          </text>
        </>
      )}
      {["Site ID", "Date", "Depth (ft)"].map((l, i) => (
        <text key={l} x={label / 2} y={(32 + i * 15) * scale}>
          {l}
        </text>
      ))}
      {cols.map((s, i) => (
        <g key={i} transform={`translate(${label + cw * i} 0)`}>
          {[
            s?.id,
            s?.date?.replace(/(....)(..)(..)/, "$1-$2-$3"),
            s ? s.depth || "Unknown" : "No match",
          ].map((t, j) => (
            <text
              key={j}
              x={cw / 2}
              y={(32 + j * 15) * scale}
              fontSize={font(t || "—", cw - 6)}
            >
              {t || "—"}
            </text>
          ))}
          {compounds.map((n, j) => {
            const [v, r, f, , rl] = s?.results[n] ?? [];
            const status = s && screen(s, n, rule);
            const result = v
              ? r +
                v +
                (f ? " " + f : "") +
                (status === "Unresolved" ? " *" : "") +
                (limits ? " / " + (rl || "—") : "")
              : "—";
            return (
              <g key={n} transform={`translate(0 ${(69 + j * 17) * scale})`}>
                {status === "Above" && (
                  <rect width={cw} height={17 * scale} fill="#c1c4c6" />
                )}
                <text
                  x={cw / 2}
                  y={13 * scale}
                  fontSize={font(result, cw - 4)}
                  fontWeight={
                    v && r === "" && Number.isFinite(+v) ? "bold" : "normal"
                  }
                >
                  {result}
                </text>
              </g>
            );
          })}
          <path d={`M0 ${19 * scale}V${h}`} stroke="black" strokeWidth=".8" />
        </g>
      ))}
      {compounds.map((n, j) => (
        <g key={n} transform={`translate(0 ${(69 + j * 17) * scale})`}>
          <path d={`M0 0H${w}`} stroke="#455860" strokeWidth={j ? 0.65 : 1.4} />
          <text x={label / 2} y={13 * scale} fontSize={font(n, label - 5)}>
            {n}
          </text>
        </g>
      ))}
    </g>
  );
}

function Sheet({
  sheet,
  photo,
  tables,
  rule,
  title,
  limits,
  page,
  total,
  o,
  handlers,
  style,
  links,
}) {
  const { map, ring, compounds, dim, area } = sheet;
  const active = handlers?.hover ?? handlers?.key;
  function events(b, i) {
    return handlers
      ? {
          "data-item": i,
          onPointerEnter: () => handlers.highlight(b.key),
          onPointerLeave: () => handlers.highlight(null),
          opacity: handlers.hover && handlers.hover !== b.key ? 0.4 : 1,
        }
      : {};
  }
  return (
    <svg
      className="plot"
      width="1700"
      height="1100"
      viewBox="0 0 1700 1100"
      xmlns="http://www.w3.org/2000/svg"
      fontFamily="Arial, sans-serif"
      fill="black"
    >
      <rect width="1700" height="1100" fill="white" />
      <rect x="25" y="25" width="1650" height="880" fill="#e4edf0" />
      {photo && photo !== "failed" && (
        <image href={photo} x="25" y="25" width="1650" height="880" />
      )}
      {!!ring.length && (
        <polygon
          points={ring.map((p) => map.xy(p).join(",")).join(" ")}
          fill="none"
          stroke="#00dbc9"
          strokeWidth="4"
          strokeDasharray="10 6"
        />
      )}
      {style.leaders &&
        links.map((b, i) => (
          <g key={b.key} {...events(b, i)}>
            {style.halo && (
              <polyline
                points={b.path.join(" ")}
                stroke="white"
                fill="none"
                strokeWidth={style.weight + 2.4}
                strokeLinejoin="round"
              />
            )}
            <polyline
              data-leader={b.num}
              points={b.path.join(" ")}
              stroke={active === b.key ? "#00b6a9" : style.color}
              strokeWidth={style.weight}
              fill="none"
              strokeLinejoin="round"
            />
            {handlers &&
              b.path
                .slice(1)
                .map(([x, y], j) => (
                  <line
                    key={j}
                    data-item={i}
                    data-segment={j}
                    x1={b.path[j][0]}
                    y1={b.path[j][1]}
                    x2={x}
                    y2={y}
                    stroke="transparent"
                    strokeWidth="10"
                    cursor="crosshair"
                  />
                ))}
          </g>
        ))}
      {links.map((b, i) => {
        const [x, y] = b.point,
          [a, c] = b.badge ?? b.point;
        return (
          <g key={b.key} {...events(b, i)}>
            {b.badge && (
              <>
                <line
                  x1={x}
                  y1={y}
                  x2={a}
                  y2={c}
                  stroke="black"
                  strokeWidth="1.4"
                />
                <circle
                  cx={a}
                  cy={c}
                  r={style.radius}
                  fill={active === b.key ? "#00ffdd" : "#ffcf20"}
                  stroke="black"
                  strokeWidth="1.4"
                />
                <text
                  x={a}
                  y={c + style.radius * 0.39}
                  fontSize={style.radius * 1.12}
                  textAnchor="middle"
                  fontWeight="bold"
                >
                  {b.num}
                </text>
              </>
            )}
            {b.tag && (
              <g transform={`translate(${b.tag.x} ${b.tag.y})`}>
                <rect
                  width={b.tag.w}
                  height={b.tag.h}
                  fill="white"
                  stroke="#15384a"
                  rx="3"
                />
                <text
                  x={b.tag.w / 2}
                  y="12"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="bold"
                >
                  {b.tag.text}
                </text>
              </g>
            )}
            <circle
              cx={x}
              cy={y}
              r={style.symbol}
              fill={style.marker === "Traditional" ? "white" : "#ffcf20"}
              stroke="black"
              strokeWidth="1.6"
            />
            {style.marker === "Traditional" && (
              <path d={`M${x - 7} ${y}h14 M${x} ${y - 7}v14`} stroke="black" />
            )}
            {active === b.key && (
              <circle
                cx={x}
                cy={y}
                r="10"
                fill="none"
                stroke="#00ffdc"
                strokeWidth="3"
              />
            )}
          </g>
        );
      })}
      {tables.map((box, i) => (
        <g
          key={box.key}
          data-box={i}
          {...events(box, i)}
          style={handlers ? { cursor: "grab" } : undefined}
          transform={`translate(${box.x} ${box.y})`}
        >
          <Table
            {...{ box, compounds, rule, limits, style, scale: dim.scale }}
          />
          {handlers && (box.lock || active === box.key) && (
            <rect
              width={box.w}
              height={box.h}
              fill="none"
              stroke={active === box.key ? "#00f2c9" : "#008e87"}
              strokeWidth="3"
            />
          )}
        </g>
      ))}
      {handlers &&
        links.map(
          (b, i) =>
            b.key === handlers.key &&
            b.path
              .slice(1, -1)
              .map(([x, y], j) => (
                <circle
                  key={j}
                  data-item={i}
                  data-bend={j}
                  cx={x}
                  cy={y}
                  r="7"
                  fill="#007973"
                  stroke="white"
                  strokeWidth="2"
                  cursor="move"
                />
              )),
        )}
      <rect
        x="25"
        y="25"
        width="1650"
        height="1050"
        fill="none"
        stroke="black"
        strokeWidth="2"
      />
      <path d="M25 905H1675" stroke="black" />
      <g fontSize="15">
        <text x="40" y="930" fontWeight="bold">
          Groundwater · Bold = detection · Gray = above EPA tap water RSL · &lt;
          = non-detect · * = limit above RSL, unresolved
        </text>
        <text x="40" y="952">
          — = unavailable · Letter flags as reported by USGS · RL = reporting
          limit{limits ? " (result / RL)" : ""} · ft bgs = feet below land ·
          Teal = area ·{" "}
          {style.marker === "Numbered"
            ? "Number = table"
            : style.marker === "Traditional"
              ? "Cross = well"
              : "Well IDs"}
        </text>
        <text x="40" y="974">
          {rule.source} · {rule.date} · HQ {rule.hq} · ng/L · Screening only,
          not a compliance determination. NC = no comparison.
        </text>
        {[0, 7].map((k, i) => (
          <g key={k} transform={`translate(40 ${985 + i * 28})`}>
            {compounds.slice(k, k + 7).map((n, j) => (
              <g key={n} transform={`translate(${j * 143} 0)`}>
                <rect width="143" height="28" stroke="#657581" fill="white" />
                <text x="71" y="19" textAnchor="middle" fontSize="13">
                  {n} · {rule.limits[n] ?? "NC"}
                </text>
              </g>
            ))}
          </g>
        ))}
        <text x="40" y="1063">
          USGS Cape Cod PFAS v2.0 · doi:10.5066/P145WXTD ·{" "}
          {photo === "failed"
            ? "Schematic · imagery unavailable"
            : "Esri World Imagery"}{" "}
          · North up
        </text>
        <path
          d={`M1060 1030v10h${map.bar}v-10`}
          fill="none"
          stroke="black"
          strokeWidth="3"
        />
        <text x="1060" y="1062">
          0
        </text>
        <text x={1060 + map.bar} y="1062" textAnchor="end">
          {map.feet} ft
        </text>
        <text x="1150" y="958" fontWeight="bold">
          N ↑
        </text>
        <g textAnchor="end">
          <text x="1655" y="939" fontWeight="bold">
            Figure {page + 1} of {total}
          </text>
          <text x="1655" y="970" fontSize="19" fontWeight="bold">
            {title}
          </text>
          <text x="1655" y="996">
            {area} · {o.format}
          </text>
        </g>
        <FigureMark />
      </g>
    </svg>
  );
}
function save(content, type, name) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.download = name;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export function Proof({ pages, records, rule, o, title, limits, close }) {
  const [page, go] = useState(0),
    [photos, load] = useState({}),
    [busy, wait] = useState("");
  const dialog = useRef(null),
    total = pages.length,
    sheet = pages[page];
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  useEffect(() => {
    load({});
    const jobs = [...new Set(pages.map((p) => p.map.url))].map((url) => {
      const done = (value) => {
        clearTimeout(timer);
        load((old) => ({ ...old, [url]: value }));
      };
      const cancel = imagery(url, done);
      const timer = setTimeout(() => {
        cancel();
        done("failed");
      }, 55000);
      return () => {
        clearTimeout(timer);
        cancel();
      };
    });
    return () => jobs.forEach((f) => f());
  }, [pages]);
  const { qa, sheets, controls, selected, handlers, style, tables } = useEditor(
    pages,
    page,
    o.placement,
    busy,
  );
  const photo = photos[sheet.map.url];
  const flagged = qa.flatMap((q, i) =>
    q.overlaps ||
    q.missing ||
    q.disconnected ||
    q.through ||
    q.crossings ||
    q.hidden ||
    q.idOnly
      ? [i]
      : [],
  );
  const pending = pages.some((p) => !photos[p.map.url]);
  const blocked = qa.some((q) => q.overlaps || q.missing);
  const info = (i) => ({
    sheet: pages[i],
    photo: photos[pages[i].map.url],
    tables: sheets[i],
    links: qa[i].links,
    style,
    rule,
    o,
    title,
    limits,
    page: i,
    total,
  });
  function csv() {
    const rows = [
      [
        "Sheet",
        "Area",
        "Table",
        "Location",
        "Site ID",
        "Depth ft",
        "Date",
        "Time",
        "Comparison ID",
        "Depth ft",
        "Date",
        "Time",
        "Issues",
        "Overlaps",
        "Leader crossings",
        "Through tables",
        "Obscured points",
        "Disconnected",
        "Manual edits",
        "IDs in table only",
        "Placement",
        "Markers",
        "Leaders",
        "Crowded badges",
        "Imagery",
        "Above RSL",
        "Unresolved",
        "Missing results",
        "EPA source",
        "HQ",
        "Compounds",
      ],
    ];
    function row(r, p, i) {
      const [a, b] = r.cols,
        results = r.cols.flatMap((s) =>
          s && p ? p.compounds.map((n) => screen(s, n, rule)) : [],
        );
      rows.push([
        p ? i + 1 : "",
        r.area,
        p?.items.find((t) => t.key === r.key)?.num,
        (a ?? r.rows[0]).name,
        a?.id,
        a?.depth,
        a?.date,
        a?.time,
        b?.id,
        b?.depth,
        b?.date,
        b?.time,
        r.issues.join(" | "),
        qa[i]?.overlaps,
        qa[i]?.crossings,
        qa[i]?.through,
        qa[i]?.hidden,
        qa[i]?.disconnected,
        qa[i]?.manual,
        qa[i]?.idOnly,
        style.placement,
        style.marker,
        style.leaders,
        qa[i]?.missing,
        p ? (photos[p.map.url] === "failed" ? "Schematic" : "Esri") : "",
        ...["Above", "Unresolved", "No result"].map(
          (x) => results.filter((s) => s === x).length,
        ),
        rule.source,
        rule.hq,
        p?.compounds.join(" "),
      ]);
    }
    pages.forEach((p, i) => p.items.forEach((r) => row(r, p, i)));
    records.filter((r) => !r.cols[0]).forEach((r) => row(r));
    save(
      rows
        .map((r) =>
          r
            .map((v) => {
              const t = String(v ?? "");
              return (
                '"' +
                (/^[=+@-]/.test(t) ? "'" : "") +
                t.replaceAll('"', '""') +
                '"'
              );
            })
            .join(","),
        )
        .join("\r\n"),
      "text/csv",
      "SiteLens-PFAS-QA.csv",
    );
  }
  async function download(kind) {
    const holder = document.createElement("div");
    holder.style.position = "fixed";
    holder.style.left = "-5000px";
    document.body.append(holder);
    const root = createRoot(holder);
    try {
      wait("Preparing…");
      const [w, h] = papers[o.paper].map((n) => n * 72),
        options = { orientation: "landscape", unit: "pt", format: [w, h] };
      const { jsPDF } = await import("jspdf");
      await import("svg2pdf.js");
      const doc = new jsPDF(options),
        batch = kind === "set",
        file = "SiteLens-PFAS-" + (batch ? "set" : page + 1);
      for (let i = batch ? 0 : page; i < (batch ? total : page + 1); i++) {
        wait("Rendering " + (i + 1) + " / " + total);
        flushSync(() => root.render(<Sheet {...info(i)} />));
        const svg = holder.firstChild;
        if (kind === "svg") {
          svg.setAttribute("width", w + "pt");
          svg.setAttribute("height", h + "pt");
          save(
            new XMLSerializer().serializeToString(svg),
            "image/svg+xml",
            file + ".svg",
          );
          return;
        }
        if (batch && i) doc.addPage([w, h], "landscape");
        const k = Math.min(w / 1700, h / 1100);
        await doc.svg(svg, {
          x: (w - 1700 * k) / 2,
          y: (h - 1100 * k) / 2,
          width: 1700 * k,
          height: 1100 * k,
        });
      }
      doc.save(file + ".pdf");
    } catch (e) {
      console.error(e);
      alert("Export failed. Try exporting individual sheets.");
    } finally {
      root.unmount();
      holder.remove();
      wait("");
    }
  }
  return createPortal(
    <dialog
      ref={dialog}
      className="pfProof"
      onCancel={(e) => (busy ? e.preventDefault() : close())}
    >
      <div className="proofBar">
        <b>Figure Studio</b>
        <button disabled={busy || !page} onClick={() => go(page - 1)}>
          Previous
        </button>
        Sheet {page + 1} of {total}
        <button
          disabled={busy || page + 1 === total}
          onClick={() => go(page + 1)}
        >
          Next sheet
        </button>
        <button
          disabled={
            busy || !photo || qa[page].overlaps > 0 || qa[page].missing > 0
          }
          onClick={() => download("pdf")}
        >
          Sheet PDF
        </button>
        <button
          disabled={
            busy || !photo || qa[page].overlaps > 0 || qa[page].missing > 0
          }
          onClick={() => download("svg")}
        >
          Sheet SVG
        </button>
        <button
          disabled={busy || pending || blocked}
          onClick={() => download("set")}
        >
          Export set PDF
        </button>
        <button disabled={busy || pending} onClick={csv}>
          QA CSV
        </button>
        <button disabled={busy} onClick={close}>
          Back to setup
        </button>
      </div>
      <div className="proofBar audit9">
        <span>
          {busy || "Drag to lock · Double-click to release"} ·{" "}
          {tables.filter((t) => t.lock).length} locked · {qa[page].overlaps}{" "}
          overlaps · {qa[page].hidden} obscured · {qa[page].missing} crowded
          badges ·{" "}
          {style.leaders
            ? qa[page].crossings +
              " crossings · " +
              qa[page].through +
              " through tables · " +
              qa[page].disconnected +
              " disconnected"
            : "Leaders off"}{" "}
          ·{" "}
          {qa[page].idOnly > 0
            ? qa[page].idOnly + " IDs in tables only · "
            : ""}
          {qa[page].manual} manual edits ·{" "}
          {tables.filter((t) => t.issues.length).length} to review
        </span>
        {!!flagged.length && (
          <button
            disabled={!!busy}
            onClick={() => go(flagged.find((i) => i > page) ?? flagged[0])}
          >
            Review layout · {flagged.length} sheets
          </button>
        )}
        {blocked ? "Resolve overlaps or crowded badges before export." : ""}
        {pending
          ? "Loading imagery…"
          : Object.values(photos).includes("failed")
            ? "Some imagery unavailable · schematic sheets"
            : ""}
      </div>
      {controls}
      <Viewport key={page} {...{ selected, handlers, photo, tables, busy }}>
        <Sheet {...info(page)} handlers={handlers} />
      </Viewport>
    </dialog>,
    document.body,
  );
}
