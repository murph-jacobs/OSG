import React, { useMemo, useEffect } from "react";
import { useEditor, snapshot } from "./Editor";
import { Viewport } from "./Viewport";
import { Links } from "./Links";
import { place } from "./leaders.mjs";

export function useCapeEditor({
  analytes,
  stations,
  context,
  w,
  h,
  url,
  positions,
  locks,
  bends,
  saved,
  presentation,
  busy,
  enabled,
  active,
  shared,
  applyAll,
  photo,
  editing,
  storage,
}) {
  const initialStyle = presentation ?? saved?.style;
  const revision = JSON.stringify([
    initialStyle,
    url,
    w,
    h,
    stations.map((s) => [s.name, s.x, s.y]),
    context.map((s) => s.name),
  ]);
  const page = useMemo(() => {
    const dim = { w, h };
    const items = stations.map((s, i) => ({
      key: s.name,
      group: s.name,
      num: i + 1,
      point: [s.x, s.y],
      cols: [{ id: s.name, name: s.name }],
    }));
    const obstacles = [...stations, ...context].flatMap((s) => s.points);
    const sheet = { map: { url: "cape:" + url }, items, dim, obstacles };
    const seed = items.map((item) => {
      const [x, y] = positions[item.key];
      return {
        ...item,
        ...dim,
        x,
        y,
        lock: !!locks[item.key],
        bends: bends[item.key],
      };
    });
    const fallback = place(sheet, seed, initialStyle?.placement ?? "Perimeter");
    const restore =
      saved?.style?.placement === initialStyle?.placement
        ? saved?.boxes
        : undefined;
    const boxes =
      restore?.length === items.length &&
      items.every((s) => restore.some((t) => t.key === s.key))
        ? restore.map((t) => ({ ...seed.find((s) => s.key === t.key), ...t }))
        : fallback;
    return {
      ...sheet,
      boxes,
      seed: seed.map((b) => ({ ...b, lock: false, bends: undefined })),
    };
  }, [revision]);
  const editor = useEditor([page], 0, "Perimeter", busy, {
    revision,
    initialStyle,
    analytes,
    disabled: !active,
    shared,
  });
  const {
    tables,
    handlers,
    style,
    qa: [q],
    selected,
    update,
  } = editor;
  const locked = Object.fromEntries(
    tables.filter((b) => b.lock).map((b) => [b.key, [b.x, b.y]]),
  );
  const manual = Object.fromEntries(
    tables.filter((b) => b.bends?.length).map((b) => [b.key, b.bends]),
  );
  useEffect(() => {
    if (storage && active && tables.length)
      try {
        localStorage.setItem(storage, JSON.stringify(locked));
      } catch {}
  }, [tables, storage, active]);
  const findings = [],
    issues = [];
  function add(n, reason, cost = 10) {
    if (n)
      findings.push({ cost: cost * n, reason: n + " " + reason, names: [] });
  }
  add(q.crossings, "leader crossings");
  add(q.through, "leaders through tables");
  add(q.disconnected, "disconnected leaders");
  for (const [i, b] of tables.entries()) {
    const blocked = page.obstacles.some(
      ([x, y]) =>
        x > b.x - 8 && x < b.x + w + 8 && y > b.y - 8 && y < b.y + h + 8,
    );
    const overlap = tables
      .slice(i + 1)
      .find((t) => Math.abs(b.x - t.x) < w && Math.abs(b.y - t.y) < h);
    if (blocked || overlap || q.links[i].badgeMissing) {
      issues.push({ name: b.key });
      findings.push({
        cost: 25,
        reason: blocked
          ? "Covered position"
          : overlap
            ? "Table overlap"
            : "Crowded marker",
        names: overlap ? [b.key, overlap.key] : [b.key],
      });
    }
  }
  const activeKey = handlers.hover ?? handlers.key;
  function table(name) {
    const i = tables.findIndex((b) => b.key === name),
      b = tables[i];
    return {
      x: b.x,
      y: b.y,
      events: {
        "data-box": i,
        "data-item": i,
        "data-focus":
          activeKey === name ? "on" : handlers.hover ? "off" : undefined,
        onPointerEnter: () => handlers.highlight(name),
        onPointerLeave: () => handlers.highlight(null),
      },
      badge: (
        <>
          {style.marker === "Numbered" && (
            <g>
              <rect width="24" height="21" fill="#ffcf20" />
              <text
                x="12"
                y="15"
                fontSize="13"
                textAnchor="middle"
                fontWeight="bold"
              >
                {b.num}
              </text>
            </g>
          )}
          {(activeKey === name || b.lock) && (
            <rect
              data-preview="true"
              width={w}
              height={h}
              stroke="#00bea8"
              strokeWidth="3"
              fill="none"
            />
          )}
        </>
      ),
    };
  }
  const handles = style.leaders && (
    <g data-preview="true">
      {q.links.map(
        (b, i) =>
          (editing || selected?.key === b.key) &&
          b.path.slice(1).map(([x, y], j) => {
            const [a, c] = b.path[j];
            const common = {
              className: "bend",
              "data-item": i,
              stroke: "#007973",
              strokeWidth: 2,
            };
            return (
              <g key={i + "." + j}>
                {editing && Math.hypot(x - a, y - c) > 22 && (
                  <circle
                    {...common}
                    data-segment={j}
                    r="9"
                    cx={(a + x) / 2}
                    cy={(c + y) / 2}
                    fill="white"
                  >
                    <title>{b.key} · Add bend</title>
                  </circle>
                )}
                {j < b.path.length - 2 && (
                  <circle
                    {...common}
                    data-bend={j}
                    r={editing ? 11 : 7}
                    cx={x}
                    cy={y}
                    fill="#007973"
                  >
                    <title>{b.key} · Move bend</title>
                  </circle>
                )}
              </g>
            );
          }),
      )}
    </g>
  );
  const reset = () => update(place(page, page.seed, style.placement));
  const wrap = (children) => (
    <div className="capeEditor pfProof">
      {enabled && editor.controls}
      {enabled && applyAll && (
        <button className="applyStyle" onClick={() => applyAll({ style })}>
          Apply style to set
        </button>
      )}
      <Viewport {...{ selected, handlers, tables, photo, busy }}>
        <div className="figSheet">{children}</div>
      </Viewport>
    </div>
  );
  return {
    wrap,
    table,
    handles,
    reset,
    style,
    locked,
    manual,
    issues,
    findings,
    links: (classes) => (
      <Links
        classes={classes}
        links={q.links}
        handlers={handlers}
        style={style}
      />
    ),
    clearPaths: () =>
      update(tables.map((b) => ({ ...b, bends: undefined, side: undefined }))),
    score: Math.max(0, 100 - findings.reduce((n, f) => n + f.cost, 0)),
    crossings: q.crossings + q.through + q.disconnected,
    snapshot: { style, boxes: snapshot(tables) },
  };
}
