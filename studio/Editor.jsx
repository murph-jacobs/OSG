import "./editor.css";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { standard, styles, layout, place } from "./leaders.mjs";
const storage = "sitelens.layouts.9e";
const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
function signature(p) {
  return JSON.stringify([
    p.map.url,
    p.dim.w,
    p.dim.h,
    p.items.map((i) => i.key).sort(),
  ]);
}
function library() {
  return JSON.parse(localStorage.getItem(storage) || "{}");
}
export function snapshot(boxes) {
  return boxes.map(({ x, y, key, side, bends, lock }) => ({
    x,
    y,
    key,
    side,
    bends,
    lock,
  }));
}
export function useEditor(pages, page, placement, busy, options = {}) {
  const { revision, initialStyle, disabled, shared } = options;
  const fresh = () => ({
    style: { ...standard, placement, ...initialStyle },
    sheets: pages.map((p) => p.boxes),
  });
  const [state, write] = useState(() => ({ revision, doc: fresh() }));
  const doc = state.revision === revision ? state.doc : fresh();
  function set(next) {
    write({ revision, doc: next });
  }
  if (state.revision !== revision) {
    const style = state.doc.style;
    set({
      style,
      sheets:
        style.placement === doc.style.placement
          ? doc.sheets
          : pages.map((p) => place(p, p.boxes, style.placement)),
    });
  }
  const [key, select] = useState(null),
    [hover, highlight] = useState(null),
    [note, tell] = useState("");
  const past = useRef([]),
    future = useRef([]),
    last = useRef({}),
    gesture = useRef(null);
  const { style, sheets } = doc,
    tables = sheets[page];
  const cache = useRef(new WeakMap());
  const qa = useMemo(
    () =>
      sheets.map((boxes) => {
        const prev = cache.current.get(boxes);
        if (prev?.style === style) return prev.result;
        const result = layout(boxes, style);
        cache.current.set(boxes, { style, result });
        return result;
      }),
    [sheets, style],
  );
  const current = qa[page],
    selected = current.links.find((t) => t.key === key);
  useEffect(() => {
    select(null);
    highlight(null);
    tell("");
  }, [page, revision]);
  useEffect(() => {
    past.current = [];
    future.current = [];
  }, [revision]);
  useEffect(() => {
    if (shared) change(shared.style);
  }, [shared]);
  function commit(next, token) {
    if (!token || token !== gesture.current) {
      past.current = [...past.current.slice(-49), doc];
      future.current = [];
    }
    gesture.current = token;
    set(next);
    tell("");
  }
  function undo(reverse = false) {
    const a = reverse ? future : past,
      b = reverse ? past : future;
    if (!a.current.length) return;
    b.current.push(doc);
    set(a.current.pop());
    gesture.current = null;
    tell("");
  }
  useEffect(() => {
    if (disabled) return;
    function onKey(e) {
      if (
        disabled ||
        busy ||
        e.target.matches("input,select,textarea") ||
        !(e.ctrlKey || e.metaKey)
      )
        return;
      const k = e.key.toLowerCase();
      if (k === "z" || k === "y") {
        e.preventDefault();
        undo(k === "y" || e.shiftKey);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  function update(list, token) {
    commit(
      { ...doc, sheets: sheets.map((s, i) => (i === page ? list : s)) },
      token,
    );
  }
  function patch(b, obj, token) {
    update(
      tables.map((t) => (t.key === b.key ? { ...t, ...obj } : t)),
      token,
    );
  }
  function change(delta) {
    const next = { ...style, ...delta };
    if (!next.leaders) next.marker = "Numbered";
    commit({
      style: next,
      sheets: delta.placement
        ? sheets.map((s, i) => place(pages[i], s, next.placement))
        : sheets,
    });
  }
  function begin(el, p) {
    const { item, bend, segment, box } = el.dataset,
      b = current.links[+item];
    select(b.key);
    const id = item + "-" + bend + "-" + box,
      time = Date.now(),
      twice = last.current.id === id && time - last.current.time < 340;
    last.current = { time, id };
    const bends = b.path.slice(1, -1),
      action = { b, p, bends };
    if (bend !== undefined) {
      if (twice) {
        patch(b, {
          bends:
            bends.length === 1
              ? undefined
              : bends.filter((_, i) => i !== +bend),
        });
        return { noop: true };
      }
      return { ...action, vertex: +bend };
    }
    if (segment !== undefined) {
      bends.splice(+segment, 0, p);
      patch(b, { bends }, action);
      action.vertex = +segment;
      return action;
    }
    if (box !== undefined) {
      if (twice) {
        patch(b, { lock: false });
        return { noop: true };
      }
      return action;
    }
    return { noop: true };
  }
  function drag(a, p) {
    if (a.noop) return;
    const { b, vertex, bends } = a;
    if (vertex !== undefined) {
      const next = bends.slice();
      next[vertex] = [clamp(p[0], 26, 1674), clamp(p[1], 26, 904)];
      patch(b, { bends: next }, a);
    } else
      patch(
        b,
        {
          lock: true,
          x: clamp(b.x + p[0] - a.p[0], 28, 1672 - b.w),
          y: clamp(b.y + p[1] - a.p[1], 28, 902 - b.h),
        },
        a,
      );
  }
  function save() {
    try {
      const saved = library();
      sheets.forEach((s, i) => {
        saved[signature(pages[i])] = { style, boxes: snapshot(s) };
      });
      localStorage.setItem(storage, JSON.stringify(saved));
      tell("Layout saved on this browser");
    } catch {
      tell("Browser storage unavailable");
    }
  }
  function restore() {
    try {
      const saved = library(),
        matches = pages.map((p) => saved[signature(p)]);
      const first = matches.find(Boolean);
      if (!first) {
        tell(
          "No saved layout matches these locations, map frame and table size",
        );
        return;
      }
      const next = sheets.map((s, i) =>
        matches[i]
          ? matches[i].boxes.map((t) => ({
              ...s.find((b) => b.key === t.key),
              ...t,
            }))
          : s,
      );
      commit({ style: first.style, sheets: next });
      tell(
        "Restored " +
          matches.filter(Boolean).length +
          " of " +
          pages.length +
          " sheets",
      );
    } catch {
      tell("Could not restore this layout");
    }
  }
  const handlers = { begin, drag, select, hover, highlight, key };
  const pick = (label, field, options) => (
    <label>
      {label}
      <select
        value={style[field]}
        onChange={(e) =>
          change({
            [field]: e.target.value,
            ...(field === "marker" && e.target.value !== "Numbered"
              ? { leaders: true }
              : {}),
          })
        }
      >
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
  const choices = options.analytes ?? [];
  const field = options.colorField ?? "concentration";
  const controls = (
    <div inert={!!busy} className="edit9">
      <div className="proofBar">
        <select
          aria-label="Presentation template"
          value=""
          onChange={(e) => {
            const [placement, marker, leaders] = styles[e.target.value];
            change({ placement, marker, leaders });
          }}
        >
          <option value="" disabled>
            Templates
          </option>
          {Object.keys(styles).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
        {pick("Placement", "placement", ["Perimeter", "Proximity", "Balanced"])}
        {choices.length > 0 && (
          <label>
            Symbol color
            <select
              aria-label="Symbol color"
              value={
                choices.includes(style[field])
                  ? style[field]
                  : !options.colorField && style[field] && choices.length === 1
                    ? choices[0]
                    : ""
              }
              onChange={(e) => change({ [field]: e.target.value })}
            >
              <option value="">Standard</option>
              {choices.map((name) => (
                <option key={name} value={name}>
                  {name} concentration
                </option>
              ))}
            </select>
          </label>
        )}
        {pick("Markers", "marker", ["Numbered", "Traditional", "Well IDs"])}
        <label>
          <input
            type="checkbox"
            checked={style.leaders}
            onChange={(e) => change({ leaders: e.target.checked })}
          />
          Leaders
        </label>
        <button
          onClick={() => update(place(pages[page], tables, style.placement))}
        >
          Rearrange
        </button>
        <button
          onClick={() =>
            update(
              place(
                pages[page],
                pages[page].seed ?? pages[page].boxes,
                style.placement,
              ),
            )
          }
        >
          Reset layout
        </button>
        <button disabled={!past.current.length} onClick={() => undo()}>
          Undo
        </button>
        <button disabled={!future.current.length} onClick={() => undo(true)}>
          Redo
        </button>
        <button onClick={save}>Save layout</button>
        <button onClick={restore}>Restore layout</button>
        <details>
          <summary>Styling</summary>
          <div className="style9">
            {pick("Routing", "routing", ["Auto", "Straight", "Elbow"])}
            <label>
              Line color
              <input
                type="color"
                value={style.color}
                onChange={(e) => change({ color: e.target.value })}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={style.halo}
                onChange={(e) => change({ halo: e.target.checked })}
              />
              White halo
            </label>
            {[
              ["weight", "Line width", 1, 4, 0.5],
              ["symbol", "Well size", 3, 8, 1],
              ["radius", "Number size", 10, 16, 1],
              ["font", "Table text %", 85, 110, 5],
            ].map(([field, label, min, max, step]) => (
              <label key={field}>
                {label}
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={style[field]}
                  onChange={(e) => change({ [field]: +e.target.value })}
                />
                {style[field]}
              </label>
            ))}
          </div>
        </details>
      </div>
      {!selected && (
        <div className="proofBar help9">
          Select a table or point to edit · Click a leader to add a bend · Save
          layout to reuse it with new results
        </div>
      )}
      {selected && (
        <div className="proofBar">
          <b>{selected.cols[0].name}</b>
          <button onClick={() => patch(selected, { lock: !selected.lock })}>
            {selected.lock ? "Unlock table" : "Lock table"}
          </button>
          {style.leaders && (
            <>
              <label>
                Attach
                <select
                  value={selected.side || "Auto"}
                  onChange={(e) => patch(selected, { side: e.target.value })}
                >
                  {["Auto", "Left", "Right", "Top", "Bottom"].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <button
                onClick={() =>
                  patch(selected, { side: undefined, bends: undefined })
                }
              >
                Reset leader
              </button>
              <small>
                Click a line to bend · Drag a handle · Double-click to remove
              </small>
            </>
          )}
          <button onClick={() => select(null)}>Deselect</button>
        </div>
      )}
      {note && <div role="status">{note}</div>}
    </div>
  );
  return {
    controls,
    selected,
    handlers,
    style,
    qa,
    tables,
    sheets,
    update,
    change,
  };
}
