import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
export function Viewport({
  children,
  selected,
  handlers,
  photo,
  tables,
  busy,
}) {
  const host = useRef(null),
    hands = useRef(new Map()),
    gesture = useRef(null),
    space = useRef(false);
  const [pan, mode] = useState(false),
    [overview, show] = useState(true),
    [percent, type] = useState("100");
  const [v, set] = useState({ x: 850, y: 550, z: 1, w: 1, h: 1 });
  const k = Math.min(v.w / 1700, v.h / 1100) * v.z;
  const coord = ([x, y]) => [v.x + (x - v.w / 2) / k, v.y + (y - v.h / 2) / k];
  function local(e) {
    const r = host.current.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  function change(x, y, z) {
    set((s) => ({
      ...s,
      x: clamp(x, 0, 1700),
      y: clamp(y, 0, 1100),
      z: clamp(z, 0.25, 8),
    }));
  }
  function zoom(n, p = [v.w / 2, v.h / 2], to = p) {
    const z = clamp(n, 0.25, 8),
      [a, b] = coord(p);
    change(
      a - ((to[0] - v.w / 2) * v.z) / (k * z),
      b - ((to[1] - v.h / 2) * v.z) / (k * z),
      z,
    );
  }
  useLayoutEffect(() => {
    const r = new ResizeObserver(([{ contentRect: d }]) =>
      set((s) => ({ ...s, w: d.width, h: d.height })),
    );
    r.observe(host.current);
    return () => r.disconnect();
  }, []);
  useEffect(() => {
    type(String(Math.round(v.z * 100)));
  }, [v.z]);
  useEffect(() => {
    const el = host.current;
    function wheel(e) {
      e.preventDefault();
      zoom(
        v.z * Math.exp(-e.deltaY * (e.deltaMode ? 0.032 : 0.0016)),
        local(e),
      );
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  });
  useEffect(() => {
    function key(e) {
      if (e.code === "Space" && !e.target.matches("input,select,textarea")) {
        e.preventDefault();
        space.current = e.type === "keydown";
        host.current.classList.toggle("panning", space.current);
      }
    }
    function blur() {
      space.current = false;
      host.current.classList.remove("panning");
      hands.current.clear();
      gesture.current = null;
    }
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", blur);
    };
  }, []);
  function fit() {
    const { x, y, w, h, point, path } = selected,
      pts = [[x, y], [x + w, y + h], point, ...path],
      xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]);
    const l = Math.min(...xs),
      r = Math.max(...xs),
      t = Math.min(...ys),
      b = Math.max(...ys);
    change(
      (l + r) / 2,
      (t + b) / 2,
      (Math.min(v.w / (r - l + 65), v.h / (b - t + 65)) * v.z) / k,
    );
  }
  function pinch() {
    const [[a, b], [c, d]] = Array.from(hands.current.values());
    return {
      center: [(a + c) / 2, (b + d) / 2],
      length: Math.max(1, Math.hypot(c - a, d - b)),
    };
  }
  function down(e) {
    if (e.button === 2) return;
    if (e.button === 1) e.preventDefault();
    const p = local(e),
      el = e.target.closest("[data-item]");
    hands.current.set(e.pointerId, p);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (hands.current.size > 1) {
      gesture.current = { pinch: pinch() };
      return;
    }
    const navigate = pan || space.current || e.button === 1 || !el;
    gesture.current = {
      p,
      action: navigate ? null : handlers.begin(el, coord(p), e.detail),
    };
  }
  function move(e) {
    const g = gesture.current;
    if (!g || !hands.current.has(e.pointerId)) return;
    const p = local(e);
    hands.current.set(e.pointerId, p);
    if (hands.current.size > 1) {
      const next = pinch();
      zoom((v.z * next.length) / g.pinch.length, g.pinch.center, next.center);
      g.pinch = next;
      return;
    }
    if (g.action) handlers.drag(g.action, coord(p));
    else {
      change(v.x + (g.p[0] - p[0]) / k, v.y + (g.p[1] - p[1]) / k, v.z);
      g.p = p;
    }
  }
  function end(e) {
    if (!hands.current.delete(e.pointerId)) return;
    gesture.current = hands.current.size
      ? { p: [...hands.current.values()][0] }
      : null;
  }
  function jump(e) {
    const r = e.currentTarget.getBoundingClientRect();
    change(
      ((e.clientX - r.left) * 1700) / r.width,
      ((e.clientY - r.top) * 1100) / r.height,
      v.z,
    );
  }
  const apply = () => {
    zoom((Number(percent.replace("%", "")) || 100) / 100);
    type(String(Math.round(v.z * 100)));
  };
  return (
    <>
      <div className="proofBar nav9">
        <button aria-pressed={!pan} onClick={() => mode(false)}>
          Select
        </button>
        <button aria-pressed={pan} onClick={() => mode(true)}>
          Pan
        </button>
        <button aria-label="Zoom out" onClick={() => zoom(v.z / 1.25)}>
          −
        </button>
        <input
          aria-label="Zoom percent"
          value={percent}
          onFocus={(e) => e.target.select()}
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.target.blur();
          }}
          onBlur={apply}
        />
        %
        <select
          aria-label="Zoom presets"
          value=""
          onChange={(e) => zoom(+e.target.value / 100)}
        >
          <option disabled value="">
            Zoom
          </option>
          {[25, 50, 75, 100, 150, 200, 300, 400, 800].map((n) => (
            <option key={n} value={n}>
              {n}%
            </option>
          ))}
        </select>
        <button aria-label="Zoom in" onClick={() => zoom(v.z * 1.25)}>
          +
        </button>
        <button onClick={() => change(850, 550, 1)}>Fit page</button>
        <button disabled={!selected} onClick={fit}>
          Fit selection
        </button>
        <button aria-pressed={overview} onClick={() => show(!overview)}>
          Overview
        </button>
        <small>Wheel to zoom · Hold Space to pan</small>
      </div>
      <div className="stage9" inert={!!busy}>
        <div
          className={"view9 " + (pan ? "panning" : "")}
          ref={host}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onDoubleClick={(e) => {
            if (
              !pan &&
              !gesture.current &&
              !document
                .elementFromPoint(e.clientX, e.clientY)
                ?.closest("[data-item]")
            )
              zoom(v.z * 1.6, local(e));
          }}
        >
          <div
            className="paper9"
            style={{
              transform: `translate(${v.w / 2 - v.x * k}px,${v.h / 2 - v.y * k}px) scale(${k})`,
            }}
          >
            {children}
          </div>
        </div>
        {overview && v.z > 1.2 && (
          <svg
            className="plot overview9"
            viewBox="0 0 1700 1100"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              jump(e);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) jump(e);
            }}
          >
            {photo && photo !== "failed" && (
              <image href={photo} x="25" y="25" width="1650" height="880" />
            )}
            {tables.map((b) => (
              <rect
                key={b.key}
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                fill="white"
                stroke="#194055"
                strokeWidth="10"
              />
            ))}
            <rect
              x={v.x - v.w / k / 2}
              y={v.y - v.h / k / 2}
              width={v.w / k}
              height={v.h / k}
              stroke="#00ead0"
              strokeWidth="28"
              fill="#00ead033"
            />
          </svg>
        )}
      </div>
    </>
  );
}
