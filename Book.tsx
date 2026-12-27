import { useRef, useState, useMemo } from "react";
import { Figure, type Props } from "./Figure";
import { type Area, plan } from "./sheetPlan";
import { type Entry, type Config } from "./siteLibrary";
export function Book({
  areas,
  sites,
  save,
}: {
  areas: (Area & { config: Config })[];
  sites: Props["sites"];
  save: (e: Entry) => string;
}) {
  const [content, setContent] = useState(""),
    [capacity, setCapacity] = useState(-1),
    [opened, open] = useState(false),
    [index, view] = useState(0),
    [busy, work] = useState(false),
    [error, warn] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = useMemo(
    () =>
      areas.flatMap((e) =>
        plan(
          e,
          sites,
          !content
            ? e.config
            : {
                ...e.config,
                analyte: content === "Compare" ? "Both" : content,
                compare: content === "Compare",
              },
          capacity < 0 ? (e.capacity ?? 0) : capacity,
        ),
      ),
    [areas, capacity, sites, content],
  );
  const split = selected.length > areas.length || capacity >= 0 || !!content;
  const counts = selected.filter((e) => e.indexMap?.detail === -1);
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
          missing.map((e) => e.tab).join(", "),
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
      {split && (
        <div className="atlasStats">
          {counts.map((e) => (
            <div key={e.name}>
              <strong>
                {e.name} · {e.indexMap!.total} station groups
              </strong>
              <br />1 index + {e.indexMap!.extents.length} detail sheets
            </div>
          ))}
          <label>
            Detail content
            <select
              value={content}
              onChange={(e) => setContent(e.target.value)}
            >
              <option value="">Area settings</option>
              <option value="Both">Nitrate + Chloride</option>
              <option value="Compare">Paired · Two dates</option>
              <option value="Nitrate">Nitrate peak</option>
              <option value="Chloride">Chloride peak</option>
            </select>
          </label>
          <label>
            Tables per detail
            <select
              value={capacity}
              onChange={(e) => setCapacity(+e.target.value)}
            >
              <option value="-1">Area default</option>
              <option value="0">Automatic</option>
              <option value="6">Up to 6</option>
              <option value="8">Up to 8</option>
              <option value="10">Up to 10</option>
              <option value="12">Up to 12</option>
            </select>
          </label>
          <small>Each group appears once. Map frames can overlap.</small>
        </div>
      )}
      <button
        disabled={
          !selected.length ||
          areas.some(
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
      <dialog className="figureStudio" ref={dialog} onClose={() => open(false)}>
        {opened && (
          <>
            <div className="bookBar">
              {selected.map((e, i) => (
                <button
                  key={i}
                  aria-pressed={index === i}
                  onClick={() => {
                    view(i);
                    warn("");
                  }}
                >
                  {e.tab}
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
              <div key={i} className="bookPage" hidden={index !== i}>
                <Figure
                  embedded
                  sites={sites}
                  screens={e.screens}
                  entry={e}
                  initial={e.config}
                  indexMap={e.indexMap}
                  fit={e.fit}
                  settings={
                    e.indexMap?.detail === -1
                      ? { ...e.config, labels: false }
                      : e.config
                  }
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
