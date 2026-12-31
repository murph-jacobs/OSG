import React, { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { hazardIndex, method } from "./hazard.mjs";
import "./mixture.css";

const tones = {
  PFHxS: "#54e6cd",
  PFNA: "#ffc16c",
  "HFPO-DA": "#caadff",
  PFBS: "#77bfff",
};
const labels = {
  above: "Above benchmark",
  unresolved: "Unresolved limits",
  at_or_below: "At or below benchmark",
};
function percent(x) {
  if (x === null) return "ND";
  if (x > 0 && x < 0.001) return "<0.1%";
  if (x < 1 && x > 0.999) return ">99.9%";
  return Number((100 * x).toFixed(1)) + "%";
}
export function Mixture({ sample: s, count = 1, preview = false }) {
  const h = hazardIndex(s);
  if (h.status === "unavailable")
    return (
      <div className="hiCard">
        Hazard Index unavailable · {h.compound} {h.reason}
      </div>
    );
  let pos = 0;
  const bands = h.components
    .filter((c) => c.share > 0)
    .map((c) => {
      const start = pos;
      pos += 100 * c.share;
      return tones[c.compound] + " " + start + "% " + pos + "%";
    });
  const max = Math.max(2, Math.ceil(Number(h.upper) * 1.08));
  const pct = (x) => (100 * Number(x)) / max + "%";
  return (
    <div className={"hiCard " + h.status}>
      <div className="hiHead">
        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 20 20"
          stroke="currentColor"
          strokeWidth="1.6"
          fill="none"
        >
          <path d="M6 2h8M8 2v6l-5 8q-1 2 1 2h12q2 0 1-2l-5-8V2M6 12h8" />
        </svg>{" "}
        HAZARD INDEX <span>EPA 2024 · SCREEN</span>
      </div>
      {preview && <b className="hiSite">{s.name}</b>}
      <div className="hiMeta">
        {s.date.slice(0, 4)}-{s.date.slice(4, 6)}-{s.date.slice(6)} ·{" "}
        {s.depth ? s.depth + " ft below land" : "Depth unavailable"}
        {count > 1 && " · 1 of " + count}
      </div>
      <div className="hiMain">
        <div>
          <b>{labels[h.status]}</b>
          <div className="hiNumber">
            {h.lower}
            {h.upperExclusive && <> – &lt;{h.upper}</>}
          </div>
          <div>
            {h.nondetects} nondetect{h.nondetects === 1 ? "" : "s"} ·{" "}
            {h.qualified ? "Flagged results" : "No flags"}
          </div>
        </div>
        <div
          className="hiRing"
          aria-hidden="true"
          style={{
            background: bands.length
              ? "conic-gradient(" + bands.join(",") + ")"
              : "#406070",
          }}
        >
          <span>
            {4 - h.nondetects}/4<small>detected</small>
          </span>
        </div>
      </div>
      <div className="hiScale" aria-hidden="true">
        <div style={{ width: pct(h.lower) }} />
        <i style={{ left: pct(h.lower), width: pct(h.upper - h.lower) }} />
        <b style={{ left: pct(1) }} />
      </div>
      <div className="hiAxis">
        <span>0</span>
        <span>│ Benchmark 1.0</span>
        <span>{max}</span>
      </div>
      <div className="hiRow hiTitles">
        <span>Compound</span>
        <span>ng/L</span>
        <span>Quotient</span>
        <span>Share</span>
      </div>
      {h.components.map((c) => (
        <div key={c.compound} className="hiRow">
          <span>
            <i style={{ background: tones[c.compound] }} />
            {c.compound}
          </span>
          <span>
            {c.remark}
            {c.value}
            {c.flags && <sup> {c.flags}</sup>}
          </span>
          <span>
            {c.remark}
            {c.upper}
          </span>
          <span>
            {percent(c.share)}
            {c.share !== null && (
              <i
                style={{
                  width: 100 * c.share + "%",
                  background: tones[c.compound],
                }}
              />
            )}
          </span>
        </div>
      ))}
      <div className="hiNote">
        Shares use detections. Hatching shows nondetect bounds only. No
        compliance determination.
      </div>
      {preview ? (
        <div className="hiPrompt">
          Select for details · Map colors unchanged →
        </div>
      ) : (
        <details>
          <summary>Lab limits, flags &amp; method</summary>
          <div className="hiRow hiTitles">
            <span>ng/L</span>
            <span>MDL</span>
            <span>RL/MQL</span>
            <span>PQL</span>
          </div>
          {h.components.map((c) => (
            <div key={c.compound} className="hiRow">
              <span>{c.compound}</span>
              <span>{c.mdl ?? "—"}</span>
              <span>{c.rl ?? "—"}</span>
              <span>{c.pql}</span>
            </div>
          ))}
          <div>
            {s.lab} · {h.atPql} of 4 at or above EPA practical quantitation
            levels. Dashes indicate missing limits. Superscripts preserve USGS
            flags.
          </div>
          <div>
            Sum each concentration divided by 10 ng/L (PFBS by 2,000). A &lt;
            result contributes zero to the lower estimate and its reported bound
            to the exclusive upper limit. Qualified detections are included.
          </div>
          <div>
            Unitless, single sample. Independent of map colors and tapwater
            RSLs. Regulatory revisions proposed.
          </div>
          <a href={method.source} target="_blank" rel="noreferrer">
            EPA formula ↗
          </a>{" "}
          ·{" "}
          <a
            href="https://www.federalregister.gov/d/2026-10085"
            target="_blank"
            rel="noreferrer"
          >
            2026 proposal ↗
          </a>
        </details>
      )}
    </div>
  );
}

export function Preview({ controller }) {
  const [hit, set] = useState(null),
    box = useRef();
  useLayoutEffect(() => {
    const clear = () => set(null);
    controller.current = (e, s, count) => {
      if (!s || e.pointerType === "touch") return clear();
      const rect = e.currentTarget?.getBoundingClientRect?.();
      set({ s, count, x: e.clientX ?? rect.right, y: e.clientY ?? rect.top });
    };
    const key = (e) => {
      if (e.key === "Escape") clear();
    };
    window.addEventListener("keydown", key);
    const events = ["pointerdown", "wheel", "resize", "blur", "scroll"];
    events.forEach((n) => window.addEventListener(n, clear, true));
    return () => {
      controller.current = null;
      events.forEach((n) => window.removeEventListener(n, clear, true));
      window.removeEventListener("keydown", key);
    };
  }, [controller]);
  useLayoutEffect(() => {
    if (!hit) return;
    const el = box.current;
    const inspector = document
      .querySelector(".pfInspect")
      ?.getBoundingClientRect();
    const edge =
      inspector && inspector.left > hit.x && hit.x > el.offsetWidth + 24
        ? inspector.left
        : innerWidth;
    const x =
      hit.x + el.offsetWidth + 24 < edge
        ? hit.x + 16
        : hit.x - el.offsetWidth - 16;
    el.style.left = Math.max(6, x) + "px";
    el.style.top =
      Math.max(
        6,
        Math.min(
          innerHeight - el.offsetHeight - 6,
          hit.y - el.offsetHeight * 0.46,
        ),
      ) + "px";
  }, [hit]);
  return hit
    ? createPortal(
        <div ref={box} className="hiFloat" role="tooltip">
          <Mixture preview sample={hit.s} count={hit.count} />
        </div>,
        document.body,
      )
    : null;
}
