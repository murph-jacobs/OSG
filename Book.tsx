import { printPage, paperSizes, type Paper } from "./studio/export";
import { useEffect, type ReactNode, useRef, useState, useMemo } from "react";
import { Figure, type Props } from "./Figure";
import { produce, audit, type Audit, type Batch, status } from "./production";
import { BatchOptions, Summary, example } from "./ProductionPanel";
import { type Area } from "./sheetPlan";
import { type Entry, type Config } from "./siteLibrary";
export function Book({
  areas,
  children,
  sites,
  save,
}: {
  children?: ReactNode;
  areas: (Area & { config: Config })[];
  sites: Props["sites"];
  save: (e: Entry) => string;
}) {
  const [paper, setPaper] = useState<Paper>(
    areas[0]?.config.paper ?? "11 × 17",
  );
  const [shared, share] = useState<import("./studio/Cape").Presentation>();
  const [content, setContent] = useState(""),
    [capacity, setCapacity] = useState(-1),
    [opened, open] = useState(false),
    [index, view] = useState(0),
    [busy, work] = useState(false),
    [error, warn] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const [batch, configure] = useState<Batch | null>(null),
    [part, setPart] = useState(0),
    [review, show] = useState(false),
    [rows, record] = useState<Audit[]>([]),
    [progress, step] = useState(0);
  const volumes = useMemo(
    () => produce(areas, sites, batch, capacity, content),
    [areas, sites, batch, capacity, content],
  );
  const volume = Math.min(volumes.length - 1, part);
  const selected = volumes[volume];
  const total = volumes.reduce((n, v) => n + v.length, 0);
  const split = selected.some((e) => e.indexMap) || capacity >= 0 || !!content;
  function go(i: number) {
    view(i);
    show(false);
    warn("");
  }
  useEffect(() => {
    if (!opened || !dialog.current) return;
    const host = dialog.current;
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      timer = window.setTimeout(
        () => record(audit(host, selected, sites)),
        100,
      );
    }
    refresh();
    const observer = new MutationObserver(refresh);
    observer.observe(host, {
      subtree: true,
      attributes: true,
      attributeFilter: [
        "data-ready",
        "data-image",
        "data-year",
        "data-analyte",
        "data-number",
        "data-missing",
        "data-display",
        "data-empty",
        "data-previous",
        "data-leaders",
        "data-overlaps",
        "data-units",
        "data-score",
        "data-paper",
      ],
    });
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [opened, selected, sites]);
  const attention = rows.filter((r) => status(r) !== "Pass").length;
  const counts = selected.filter((e) => e.indexMap?.detail === -1);
  async function bundle() {
    const results = audit(dialog.current!, selected, sites);
    record(results);
    if (results.some((r) => r.blocks.length || r.loading)) {
      show(true);
      warn("Resolve blocked sheets or wait for imagery before export.");
      return;
    }
    step(0);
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
      let doc;
      for (const [i, sheet] of sheets.entries()) {
        step(i + 1);
        await new Promise((r) => setTimeout(r, 0));
        doc = await printPage(sheet, paper, doc);
      }
      doc!.save(
        "SiteLens-Figure-Set" +
          (volumes.length > 1 ? "-" + (volume + 1) : "") +
          ".pdf",
      );
    } catch {
      warn("Could not assemble PDF. Try individual sheets.");
    } finally {
      work(false);
    }
  }
  return (
    <>
      {areas.length > 0 && (
        <label className="runToggle">
          <input
            type="checkbox"
            checked={!!batch}
            onChange={(e) => {
              configure(e.target.checked ? example : null);
              setPart(0);
            }}
          />
          Batch production
        </label>
      )}
      {batch && (
        <BatchOptions
          batch={batch}
          change={(b) => {
            configure(b);
            setPart(0);
          }}
          count={areas.length}
          total={total}
        />
      )}
      {!batch && children ? (
        children
      ) : (
        <>
          {volumes.length > 1 && (
            <label>
              PDF volume · Review and export separately
              <select value={volume} onChange={(e) => setPart(+e.target.value)}>
                {volumes.map((v, i) => (
                  <option key={i} value={i}>
                    Volume {i + 1} of {volumes.length} · {v.length} sheets
                  </option>
                ))}
              </select>
            </label>
          )}
          {split && (
            <div className="atlasStats">
              {!batch &&
                counts.map((e) => (
                  <div key={e.name}>
                    <strong>
                      {e.name} · {e.indexMap!.total} station groups
                    </strong>
                    <br />1 index + {e.indexMap!.extents.length} detail sheets
                  </div>
                ))}
              {!batch && (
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
              )}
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
                  !e.screens.length ||
                  (e.ids && e.screens.length !== e.ids.length),
              )
            }
            data-generate=""
            className="action"
            onClick={() => {
              view(0);
              share(undefined);
              record([]);
              show(!!batch);
              warn("");
              open(true);
              dialog.current!.showModal();
            }}
          >
            {selected.length > 1
              ? "Create " + selected.length + " figures"
              : "Create map figure"}
          </button>
          <dialog
            onCancel={(e) => {
              if (busy) e.preventDefault();
            }}
            className="figureStudio"
            ref={dialog}
            onClose={() => open(false)}
          >
            {opened && (
              <>
                <div className="bookBar">
                  <select
                    aria-label="Landscape paper"
                    disabled={busy}
                    value={paper}
                    onChange={(e) => setPaper(e.target.value as Paper)}
                  >
                    {Object.keys(paperSizes).map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                  <button aria-pressed={review} onClick={() => show(!review)}>
                    QA review ·{" "}
                    {rows.length ? attention + " flagged" : "Checking…"}
                  </button>
                  {batch ? (
                    <>
                      <button
                        disabled={index === 0}
                        onClick={() => go(index - 1)}
                      >
                        Previous
                      </button>
                      <select
                        aria-label="Current sheet"
                        value={index}
                        onChange={(e) => go(+e.target.value)}
                      >
                        {selected.map((e, i) => (
                          <option key={i} value={i}>
                            {i + 1}/{selected.length} · {e.tab}
                          </option>
                        ))}
                      </select>
                      <button
                        disabled={index === selected.length - 1}
                        onClick={() => go(index + 1)}
                      >
                        Next
                      </button>
                    </>
                  ) : (
                    <>
                      {selected.map((e, i) => (
                        <button
                          key={i}
                          aria-pressed={index === i}
                          onClick={() => go(i)}
                        >
                          {e.tab}
                        </button>
                      ))}
                    </>
                  )}
                  {(batch || selected.length > 1) && (
                    <button disabled={busy} className="bundle" onClick={bundle}>
                      {busy
                        ? "Exporting " + progress + "/" + selected.length
                        : "Export set PDF"}
                    </button>
                  )}
                  <button
                    disabled={busy}
                    onClick={() => dialog.current!.close()}
                  >
                    Close figure
                  </button>
                  {error && <span role="alert">{error}</span>}
                </div>
                {review && <Summary rows={rows} go={go} volume={volume + 1} />}
                {selected.map((e, i) => (
                  <div
                    key={i}
                    className="bookPage"
                    inert={busy}
                    hidden={review || index !== i}
                  >
                    <Figure
                      paper={paper}
                      embedded
                      active={!review && index === i && !busy}
                      shared={shared}
                      applyAll={selected.length > 1 ? share : undefined}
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
      )}
    </>
  );
}
