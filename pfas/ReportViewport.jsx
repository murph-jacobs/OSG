import React, { useState, useRef, useLayoutEffect } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import "./reportViewport.css";

const clamp = (n) => Math.max(0.1, Math.min(4, n));
const sizes = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4];
export function useReportViewport(stage, index, landscape) {
  const [expanded, expand] = useState(false);
  const [mode, set] = useState("page");
  const [size, resize] = useState([1, 1]);
  const focus = useRef(null),
    drag = useRef(null);
  const [width, height] = landscape ? [1632, 1056] : [816, 1056];
  const fitWidth = Math.max(0.01, (size[0] - 34) / width);
  const factor =
    typeof mode === "number"
      ? mode
      : mode === "width"
        ? fitWidth
        : Math.max(0.01, Math.min(fitWidth, (size[1] - 34) / height));
  const paper = () => stage.current.querySelector("[data-current=true]");
  useLayoutEffect(() => {
    const el = stage.current;
    const observer = new ResizeObserver(() =>
      resize([el.clientWidth, el.clientHeight]),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [stage]);
  useLayoutEffect(() => {
    focus.current = null;
    set("page");
    stage.current.scrollTo(0, 0);
  }, [index, stage]);
  // Preserve the position under the pointer across a change of CSS zoom.
  function zoom(next, e) {
    if (next === mode) return;
    const el = stage.current;
    const rect = el.getBoundingClientRect(),
      box = paper().getBoundingClientRect();
    const x = e?.clientX ?? rect.left + el.clientWidth / 2,
      y = e?.clientY ?? rect.top + el.clientHeight / 2;
    focus.current = {
      x,
      y,
      u: (x - box.left) / box.width,
      v: (y - box.top) / box.height,
    };
    set(next);
  }
  useLayoutEffect(() => {
    const a = focus.current;
    if (!a) return;
    focus.current = null;
    const box = paper().getBoundingClientRect();
    stage.current.scrollBy(
      box.left + a.u * box.width - a.x,
      box.top + a.v * box.height - a.y,
    );
  });
  useLayoutEffect(() => {
    const el = stage.current;
    const wheel = (e) => {
      if (!e.deltaY) return;
      e.preventDefault();
      const delta = e.deltaY * (e.deltaMode ? 18 : 1);
      zoom(
        clamp(factor * Math.exp(-Math.max(-220, Math.min(220, delta)) * 0.002)),
        e,
      );
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  });
  const handlers = {
    onDoubleClick: (e) => {
      if (!e.target.closest("button")) zoom(clamp(factor * 2), e);
    },
    onPointerDown: (e) => {
      const el = e.currentTarget;
      if (
        e.button !== 0 ||
        !e.isPrimary ||
        e.target.closest("button") ||
        !e.target.closest("article")
      )
        return;
      drag.current = {
        x: e.clientX + el.scrollLeft,
        y: e.clientY + el.scrollTop,
      };
      el.setPointerCapture(e.pointerId);
      el.classList.add("rsDragging");
    },
    onPointerMove: (e) => {
      const a = drag.current;
      if (a && e.currentTarget.hasPointerCapture(e.pointerId))
        e.currentTarget.scrollTo(a.x - e.clientX, a.y - e.clientY);
    },
    onLostPointerCapture: (e) => {
      drag.current = null;
      e.currentTarget.classList.remove("rsDragging");
    },
  };
  const controls = (
    <>
      <div className="rsDimensions">
        {landscape ? "11 × 17 in · Landscape" : "8.5 × 11 in · Portrait"}
      </div>
      <div className="rsZoom">
        <button
          aria-label="Zoom out"
          disabled={factor <= 0.1}
          onClick={() => zoom(clamp(factor / 1.25))}
        >
          −
        </button>
        <select
          aria-label="Page zoom"
          value={
            typeof mode === "number" && !sizes.includes(mode) ? "custom" : mode
          }
          onChange={(e) => {
            const value = e.target.value;
            if (value === "page" || value === "width") {
              set(value);
              stage.current.scrollTo(0, 0);
            } else zoom(Number(value));
          }}
        >
          <option value="page">
            Fit page
            {mode === "page" ? " · " + Math.round(factor * 100) + "%" : ""}
          </option>
          <option value="width">
            Fit width
            {mode === "width" ? " · " + Math.round(factor * 100) + "%" : ""}
          </option>
          {sizes.map((n) => (
            <option value={n} key={n}>
              {n * 100}%
            </option>
          ))}
          {typeof mode === "number" && !sizes.includes(mode) && (
            <option disabled value="custom">
              {Math.round(factor * 100)}%
            </option>
          )}
        </select>
        <button
          aria-label="Zoom in"
          disabled={factor >= 4}
          onClick={() => zoom(clamp(factor * 1.25))}
        >
          +
        </button>
      </div>
      <button aria-pressed={expanded} onClick={() => expand(!expanded)}>
        {expanded ? <Minimize2 /> : <Maximize2 />}
        {expanded ? "Restore panels" : "Expand preview"}
      </button>
    </>
  );
  return { controls, handlers, expanded, factor };
}
