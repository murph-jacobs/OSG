import { useRef, useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { LngLatBounds, type Map as CanvasMap } from "maplibre-gl";
import { Figure, type Props } from "./Figure";
import { contains } from "./reportingArea";
import { defaults, demos, type Entry, type Config } from "./siteLibrary";

type Sheet = Entry & { screens: Props["screens"] };
export function SiteLayer({
  map,
  sites,
  screens,
  saved,
  save,
  remove,
  initial,
}: {
  map: CanvasMap | null;
  saved: Entry[];
  save: (e: Entry) => string;
  remove: (name: string) => void;
  initial?: Config;
} & Props) {
  const items = useMemo(
    () =>
      [...demos, ...saved].map((e) => {
        const ids = e.ids && new Set(e.ids);
        return {
          ...e,
          screens: screens.filter((s) =>
            ids
              ? ids.has(s.interval_id)
              : ["W", "M", "C", "D"].includes(s.site_type) &&
                contains(e.ring, [s.longitude, s.latitude]),
          ),
        };
      }),
    [saved, screens],
  );
  const [names, pick] = useState<string[]>([]),
    [opened, open] = useState(false),
    [index, view] = useState(0),
    [busy, work] = useState(false),
    [error, warn] = useState(""),
    [, refresh] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = items.filter((e) => names.includes(e.name));
  function focus(rows: Sheet[]) {
    if (!map || !rows.length) return;
    const bounds = new LngLatBounds();
    for (const e of rows) {
      for (const p of e.ring) bounds.extend(p);
      for (const s of e.screens) bounds.extend([s.longitude, s.latitude]);
    }
    if (!bounds.isEmpty())
      map.fitBounds(bounds, { padding: 60, maxZoom: 16, duration: 650 });
  }
  useEffect(() => {
    if (!map) return;
    const move = () => refresh((n) => n + 1);
    map.on("move", move);
    map.on("resize", move);
    focus(selected.length ? selected : items.slice(0, 3));
    return () => {
      map.off("move", move);
      map.off("resize", move);
    };
  }, [map]);
  function toggle(e: Sheet) {
    const next = names.includes(e.name)
      ? names.filter((n) => n !== e.name)
      : [...names, e.name];
    pick(next);
    focus(
      next.length
        ? items.filter((i) => next.includes(i.name))
        : items.slice(0, 3),
    );
  }
  async function bundle() {
    const sheets = [
      ...dialog.current!.querySelectorAll<SVGSVGElement>(".figSheet svg"),
    ];
    const missing = selected.filter(
      (_, i) => sheets[i]?.dataset.ready !== "yes",
    );
    if (missing.length || sheets.length !== selected.length) {
      warn(
        "Check imagery, overlaps and figure numbers on " +
          missing.map((e) => e.name).join(", "),
      );
      return;
    }
    work(true);
    warn("");
    try {
      const pages = sheets.map((s) => s.cloneNode(true) as SVGSVGElement);
      const { jsPDF } = await import("jspdf"),
        { svg2pdf } = await import("svg2pdf.js");
      const doc = new jsPDF({
        orientation: "landscape",
        unit: "pt",
        format: [1224, 792],
      });
      for (const [i, svg] of pages.entries()) {
        if (i) doc.addPage([1224, 792], "landscape");
        svg.removeAttribute("class");
        svg.querySelectorAll("[data-preview]").forEach((n) => n.remove());
        svg.setAttribute("width", "1224");
        svg.setAttribute("height", "792");
        await svg2pdf(svg, doc, { width: 1224, height: 792 });
      }
      doc.save("SiteLens-Figure-Set.pdf");
    } catch {
      warn("Could not assemble PDF. Try individual sheets.");
    } finally {
      work(false);
    }
  }
  return (
    <>
      <div className="siteList">
        <strong>Demo reporting areas</strong>
        <p>Illustrative boundaries · USGS Cape Cod</p>
        {items.map((e, i) => (
          <div key={e.name}>
            {i === 3 && <strong>Saved on this browser</strong>}
            <div className="siteRow">
              <label>
                <input
                  type="checkbox"
                  checked={names.includes(e.name)}
                  onChange={() => toggle(e)}
                />
                <span>
                  {e.name}
                  <small>
                    {e.screens.length} intervals
                    {e.config
                      ? " · " +
                        (e.config.labels ? e.config.analyte : "Locations")
                      : ""}
                  </small>
                </span>
              </label>
              {e.ids && (
                <button
                  aria-label={"Delete " + e.name}
                  onClick={() => {
                    if (confirm("Delete " + e.name + " from this browser?")) {
                      remove(e.name);
                      pick(names.filter((n) => n !== e.name));
                    }
                  }}
                >
                  ×
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      <p>
        Each selected area gets its own sheet. Map filters do not change saved
        interval lists or demo areas.
      </p>
      <button
        disabled={
          !selected.length ||
          selected.some(
            (e) =>
              !e.screens.length || (e.ids && e.screens.length !== e.ids.length),
          )
        }
        className="action"
        onClick={() => {
          view(0);
          warn("");
          open(true);
          dialog.current!.showModal();
        }}
      >
        {selected.length > 1
          ? "Create " + selected.length + " figures"
          : "Create map figure"}
      </button>
      {map &&
        createPortal(
          <svg className="areaOverlay plot">
            {items.map((e) => {
              const on = names.includes(e.name);
              if (!on && e.ids) return null;
              const points = e.ring.map((p) => map.project(p));
              const anchor = points.length
                ? points.reduce((a, b) => (a.y < b.y ? a : b))
                : null;
              return (
                <g key={e.name}>
                  <polygon
                    style={{ pointerEvents: "auto", cursor: "pointer" }}
                    onClick={() => toggle(e)}
                    points={points.map((p) => p.x + "," + p.y).join(" ")}
                    stroke={on ? "#09ffdb" : "white"}
                    fill={on ? "#00c4b83a" : "#16384930"}
                    strokeWidth={on ? 3 : 2}
                    strokeDasharray={on ? "" : "6 4"}
                  />
                  {on &&
                    e.screens.map((s) => {
                      const { x, y } = map.project([s.longitude, s.latitude]);
                      return (
                        <circle
                          key={s.interval_id}
                          cx={x}
                          cy={y}
                          r="5"
                          fill="#007c74"
                          stroke="white"
                          strokeWidth="1.5"
                        />
                      );
                    })}
                  {anchor && (
                    <text
                      x={anchor.x}
                      y={anchor.y - 9}
                      fontWeight="bold"
                      fontSize="14"
                      fill="white"
                      stroke="#102c3e"
                      strokeWidth="4"
                      paintOrder="stroke"
                      textAnchor="middle"
                    >
                      {e.name}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>,
          map.getContainer(),
        )}
      <dialog className="figureStudio" ref={dialog} onClose={() => open(false)}>
        {opened && (
          <>
            <div className="bookBar">
              {selected.map((e, i) => (
                <button
                  key={e.name}
                  aria-pressed={index === i}
                  onClick={() => {
                    view(i);
                    warn("");
                  }}
                >
                  {e.name}
                </button>
              ))}
              {selected.length > 1 && (
                <button disabled={busy} className="bundle" onClick={bundle}>
                  {busy ? "Preparing…" : "Export set PDF"}
                </button>
              )}
              <button onClick={() => dialog.current!.close()}>
                Close figure
              </button>
              {error && <span role="alert">{error}</span>}
            </div>
            {selected.map((e, i) => (
              <div key={e.name} className="bookPage" hidden={index !== i}>
                <Figure
                  embedded
                  sites={sites}
                  screens={e.screens}
                  entry={e}
                  initial={
                    initial
                      ? {
                          ...initial,
                          number:
                            selected.length > 1
                              ? initial.number + "-" + (i + 1)
                              : initial.number,
                        }
                      : (e.config ?? {
                          ...defaults,
                          number: "5-" + (items.indexOf(e) + 1),
                        })
                  }
                  settings={initial ?? e.config ?? defaults}
                  preset={!!e.preset}
                  filtered={!!e.filtered}
                  boundary={e.ring}
                  save={save}
                />
              </div>
            ))}
          </>
        )}
      </dialog>
    </>
  );
}
