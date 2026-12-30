import { setLand, useLand } from "./Land";
import { units, material, logs, pair, type Boring } from "./geology";
import { contains } from "./cutGeometry";
import type { Cut } from "./Cutaway";

export function Geology({
  surface,
  logs: show,
  cut,
  choose,
  disabled,
}: {
  surface: boolean;
  logs: boolean;
  cut: Cut;
  choose: (s: string) => void;
  disabled?: boolean;
}) {
  const a = useLand();
  function visit(log?: Boring) {
    setLand({ borings: true });
    choose("Cutaway");
    cut.guide.update({
      depth: log?.id === "272556" ? 79 : 212,
      collapsed: false,
    });
    cut.lock(true);
    cut.place(false);
    cut.move(log?.xy ?? pair.xy);
    cut.change(log ? { width: 300, height: 300, shape: "Square" } : pair);
  }
  const shown = logs.filter((l) => cut.active && contains(cut.opening, l.xy));
  return (
    <div className="geoPanel">
      <h4>Geology</h4>
      {surface && (
        <>
          <label>
            <input
              type="checkbox"
              checked={!!a.geology}
              onChange={() => setLand({ geology: a.geology ? 0 : 65 })}
            />
            Surficial geology
          </label>
          {!!a.geology && (
            <>
              <label>
                Opacity · {a.geology}%
                <input
                  aria-label="Geology opacity"
                  type="range"
                  min="1"
                  max="100"
                  value={a.geology}
                  onChange={(e) => setLand({ geology: +e.target.value })}
                />
              </label>
              <details>
                <summary>Surface legend · 10 units</summary>
                {units.map(([name, c]) => (
                  <div key={name}>
                    <i style={{ background: c }} />
                    {name}
                  </div>
                ))}
              </details>
              <small>
                MassGIS · USGS SIM 3402 · Hover for mapped surface material.
                Thickness unknown.
              </small>
            </>
          )}
        </>
      )}
      {show && (
        <>
          <label>
            <input
              type="checkbox"
              checked={a.borings}
              onChange={() => setLand({ borings: !a.borings })}
            />
            Boring logs · 3
          </label>
          {!disabled && (
            <button className="compareLogs" onClick={() => visit()}>
              Compare borings in 3D
            </button>
          )}
          {a.borings && (
            <>
              <small>
                Gold squares on the map mark independent MassDEP borings. Columns
                appear in Cutaway. Depths in ft below local land. Widths
                exaggerated.
              </small>
              {cut.active && (
                <strong role="status">
                  {shown.length} of 3 borings in cutaway
                </strong>
              )}
              {logs.map((l) => (
                <article key={l.id}>
                  <div>
                    <b>{l.name}</b>
                    {!disabled && (
                      <button
                        onClick={() => visit(l)}
                        aria-label={"Focus " + l.name}
                      >
                        Focus
                      </button>
                    )}
                  </div>
                  {l.rows.map(([a, b, m]) => (
                    <div key={a}>
                      <i style={{ background: material[m] }} />
                      <span>
                        {a}–{b} ft
                      </span>
                      {m}
                    </div>
                  ))}
                  {l.id === "644306" && <div>278–284 ft · Unlogged</div>}
                  <small>
                    Well depth {l.depth} ft · WCR {l.id}
                    {l.id === "272556" ? " · Log extends 1 ft deeper" : ""}
                  </small>
                </article>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}
