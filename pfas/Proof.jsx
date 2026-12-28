import React, { useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { frame } from "../reportingArea";
import { imagery } from "../sheetImagery";
import { position, screen } from "./core.mjs";

function Table({ s, names, rule, limits }) {
  const date = s.date.replace(/(....)(..)(..)/, "$1-$2-$3");
  return (
    <g fontSize="15" textAnchor="middle">
      <rect
        width="310"
        height={99 + names.length * 23}
        fill="white"
        stroke="black"
        strokeWidth="2"
      />
      <text
        x="155"
        y="20"
        fontWeight="bold"
        fontSize={Math.min(16, 480 / s.name.length)}
      >
        {s.name}
      </text>
      <text x="155" y="40">
        Site ID {s.id}
      </text>
      <text x="155" y="60">
        {date} {s.time} · {s.depth ? s.depth + " ft bgs" : "Depth unavailable"}
      </text>
      <rect y="72" width="310" height="27" fill="#e3eeee" stroke="black" />
      <text x="66" y="91">
        PFAS (ng/L)
      </text>
      <text x={limits ? 189 : 221} y="91">
        Result
      </text>
      {limits && (
        <text x="277" y="91">
          RL
        </text>
      )}
      {names.map((n, i) => {
        const [value, remark, flag, , rl] = s.results[n] ?? [];
        const status = screen(s, n, rule);
        const detected = value && remark === "" && Number.isFinite(+value);
        const result = value
          ? remark +
            value +
            (flag ? " " + flag : "") +
            (status === "Unresolved" ? " *" : "")
          : "—";
        return (
          <g key={n} transform={`translate(0 ${99 + 23 * i})`}>
            <rect
              x="131"
              width={limits ? 113 : 179}
              height="23"
              fill={status === "Above" ? "#c2c2c2" : "white"}
            />
            <path d="M0 0H310M131 0V23" stroke="black" />
            <text x="66" y="17">
              {n}
            </text>
            <text
              x={limits ? 188 : 220}
              y="17"
              fontSize={Math.min(15, (limits ? 162 : 260) / result.length)}
              fontWeight={detected ? "bold" : "normal"}
            >
              {result}
            </text>
            {limits && (
              <>
                <path d="M244 0V23" stroke="black" />
                <text x="277" y="17">
                  {rl || "—"}
                </text>
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}

export function Proof({
  samples,
  names,
  rule,
  ring,
  padding,
  title,
  capacity,
  limits,
  close,
}) {
  const [page, go] = useState(0),
    [zoom, set] = useState(100),
    [photo, load] = useState(""),
    [busy, wait] = useState(false);
  const ref = useRef(null),
    dialog = useRef(null);
  const map = frame([...ring, ...samples.map(position)], padding * 1.75, false);
  useEffect(() => {
    const cancel = imagery(map.url, (value) => {
      clearTimeout(timer);
      load(value);
    });
    const timer = setTimeout(() => {
      cancel();
      load("failed");
    }, 25000);
    return () => {
      clearTimeout(timer);
      cancel();
    };
  }, [map.url]);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  const parts = Math.ceil(names.length / 13),
    total = Math.ceil(samples.length / capacity) * parts;
  const start = Math.floor(page / parts) * capacity,
    offset = (page % parts) * 13;
  const compounds = names.slice(offset, offset + 13);
  const group = samples
    .slice(start, start + capacity)
    .map((s) => ({ s, xy: map.xy(position(s)) }))
    .sort((a, b) => a.xy[0] - b.xy[0]);
  const half = Math.ceil(group.length / 2);
  const tables = [group.slice(0, half), group.slice(half)].flatMap(
    (side, col) =>
      side
        .sort((a, b) => a.xy[1] - b.xy[1])
        .map(({ s, xy }, i) => ({
          s,
          xy,
          x: col ? 1350 : 40,
          y:
            (side.length === 1 ? 465 : 245 + i * 440) -
            (99 + 23 * compounds.length) / 2,
          col,
        })),
  );
  const file = "SiteLens-PFAS-" + (page + 1);
  async function download(pdf) {
    wait(true);
    try {
      const svg = ref.current.cloneNode(true);
      svg.removeAttribute("style");
      svg.setAttribute("width", "1700");
      svg.setAttribute("height", "1100");
      if (pdf) {
        const { jsPDF } = await import("jspdf");
        await import("svg2pdf.js");
        const doc = new jsPDF({
          orientation: "landscape",
          unit: "pt",
          format: [1224, 792],
        });
        await doc.svg(svg, { width: 1224, height: 792 });
        doc.save(file + ".pdf");
      } else {
        const url = URL.createObjectURL(
          new Blob([new XMLSerializer().serializeToString(svg)], {
            type: "image/svg+xml",
          }),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download = file + ".svg";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      }
    } catch {
      alert("Export failed. Try SVG or reopen the preview.");
    } finally {
      wait(false);
    }
  }
  return createPortal(
    <dialog ref={dialog} className="pfProof" onCancel={close}>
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
        <button onClick={() => set(zoom === 100 ? 160 : 100)}>
          {zoom === 100 ? "Zoom in" : "Fit"}
        </button>
        {photo === ""
          ? "Loading imagery…"
          : photo === "failed"
            ? "Imagery unavailable · schematic"
            : null}
        <button disabled={!photo || busy} onClick={() => download(true)}>
          Sheet PDF
        </button>
        <button disabled={!photo || busy} onClick={() => download(false)}>
          Sheet SVG
        </button>
        <button onClick={close}>Back to setup</button>
      </div>
      <div className="proofPages">
        <svg
          className="plot"
          ref={ref}
          style={{
            width: zoom + "%",
            display: "block",
            maxHeight: zoom === 100 ? "calc(100dvh - 115px)" : "none",
          }}
          viewBox="0 0 1700 1100"
          xmlns="http://www.w3.org/2000/svg"
          fontFamily="Helvetica, Arial, sans-serif"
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
          {tables.map(({ xy: [a, b], x, y, col }, i) => (
            <g key={i}>
              {[5, 2].map((w) => (
                <line
                  key={w}
                  x1={a}
                  y1={b}
                  x2={col ? x : x + 310}
                  y2={y + 50}
                  strokeWidth={w}
                  stroke={w === 5 ? "white" : "black"}
                />
              ))}
              <circle
                cx={a}
                cy={b}
                r="8"
                fill="#ffcf20"
                stroke="black"
                strokeWidth="2"
              />
            </g>
          ))}
          {tables.map(({ x, y, s }, i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <Table {...{ s, rule, limits }} names={compounds} />
            </g>
          ))}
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
              Groundwater · Bold = detection · Gray = above EPA tap water RSL ·
              &lt; = non-detect · * = limit above RSL, unresolved
            </text>
            <text x="40" y="952">
              — = unavailable · Letter flags as reported by USGS · RL =
              reporting limit · ft bgs = feet below land · Teal = area · Yellow
              = sample location
            </text>
            <text x="40" y="974">
              {rule.source} · {rule.date} · HQ {rule.hq} · ng/L · Screening
              only, not a compliance determination. NC = no comparison.
            </text>
            {[0, 7].map((k, i) => (
              <g key={k} transform={`translate(40 ${985 + i * 28})`}>
                {compounds.slice(k, k + 7).map((n, j) => (
                  <g key={n} transform={`translate(${j * 143} 0)`}>
                    <rect
                      width="143"
                      height="28"
                      stroke="#657581"
                      fill="white"
                    />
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
                Groundwater results · Cape Cod, MA
              </text>
              <text
                x="1655"
                y="1056"
                fontSize="30"
                fontWeight="bold"
                fill="#007973"
              >
                SiteLens
              </text>
            </g>
          </g>
        </svg>
      </div>
    </dialog>,
    document.body,
  );
}
