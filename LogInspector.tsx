import { useSyncExternalStore } from "react";
import { useLand, elevation } from "./Land";
import type { Cut } from "./Cutaway";
import { contains } from "./cutGeometry";
import { logs, material, pair } from "./geology";
import { extent, probeDepth, sampleLog } from "./logProbe";

export function LogInspector({ cut }: { cut: Cut }) {
  const land = useLand(),
    g = cut.guide,
    p = useSyncExternalStore(g.listen, g.read);
  if (!land.borings) return null;
  const inside = logs.filter((l) => contains(cut.opening, l.xy));
  const limit = Math.max(0, ...inside.map(extent));
  const aligned = p.elevation !== undefined;
  const depth = Math.min(p.depth, limit);
  const heights = inside.map((l) => elevation(...l.xy));
  if (!land.ready || heights.some((h) => h === undefined))
    return (
      <div className="logProbe">
        {land.error ? "Ground heights unavailable" : "Loading terrain…"}
      </div>
    );
  const ref = heights[0] ?? 0;
  const min = aligned
    ? Math.floor(
        Math.min(...inside.map((l, i) => heights[i]! - extent(l) * 0.3048)),
      )
    : 0;
  const max = aligned ? Math.ceil(Math.max(...heights.map((h) => h!))) : limit;
  const value = p.elevation ?? depth;
  const change = (v: number) =>
    g.update({
      depth: aligned ? depth : v,
      elevation: aligned ? v : undefined,
      collapsed: false,
    });
  return (
    <div className="logProbe">
      <button
        className="probeHead"
        aria-expanded={!p.collapsed}
        onClick={() => g.update({ ...p, collapsed: !p.collapsed })}
      >
        {inside.length
          ? "Boring logs · " + inside.length
          : "No reviewed borings here"}
        <span>{p.collapsed ? "＋" : "−"}</span>
      </button>
      {!p.collapsed &&
        (inside.length === 0 ? (
          <div className="probeBody">
            <button
              onClick={() => {
                cut.lock(true);
                cut.move(pair.xy);
                cut.change(pair);
                g.update({ depth: 212, collapsed: false });
              }}
            >
              Go to paired borings
            </button>
          </div>
        ) : (
          <div className="probeBody">
            <div className="probeModes">
              <button
                aria-pressed={!aligned}
                onClick={() =>
                  g.update({
                    depth: Math.max(
                      0,
                      Math.min(limit, Math.round(probeDepth(p, ref, limit))),
                    ),
                    collapsed: false,
                  })
                }
              >
                Depth
              </button>
              <button
                aria-pressed={aligned}
                onClick={() =>
                  g.update({
                    ...p,
                    elevation:
                      p.elevation ??
                      Math.round((ref - depth * 0.3048) * 10) / 10,
                    selected: undefined,
                  })
                }
              >
                Elevation
              </button>
            </div>
            <label>
              <b>
                {Number(value.toFixed(1))}{" "}
                {aligned ? "m NAVD88" : "ft below land"}
              </b>
              <input
                type="range"
                aria-label="3D log guide"
                min={Math.min(min, value)}
                max={Math.max(max, value)}
                step={aligned ? 0.1 : 0.5}
                value={value}
                onChange={(e) => change(+e.target.value)}
              />
            </label>
            {inside.map((l, i) => {
              const d = probeDepth(p, heights[i]!, limit),
                row = sampleLog(l, d);
              return (
                <div
                  key={l.id}
                  className="probeLog"
                  data-picked={l.id === p.selected}
                >
                  <strong>{l.name}</strong>
                  <div>
                    <i
                      style={{
                        background: row ? material[row[2]] : "transparent",
                      }}
                    />
                    {row
                      ? row[2]
                      : d < 0
                        ? "Above land"
                        : d > extent(l)
                          ? "Beyond log"
                          : "Unlogged"}
                    {row && (
                      <span>
                        {" "}
                        · {row[0]}–{row[1]} ft
                      </span>
                    )}
                  </div>
                  <div className="probeStrip">
                    {l.rows.map(([a, b, m]) => (
                      <button
                        key={a}
                        title={m + " · " + a + "–" + b + " ft"}
                        aria-label={
                          l.name + " " + m + " " + a + "–" + b + " ft"
                        }
                        style={{
                          left: (a / limit) * 100 + "%",
                          width: ((b - a) / limit) * 100 + "%",
                          background: material[m],
                        }}
                        onClick={() =>
                          g.update({
                            depth: (a + b) / 2,
                            selected: l.id,
                            collapsed: false,
                          })
                        }
                      />
                    ))}
                    {d >= 0 && d <= limit && (
                      <em style={{ left: (d / limit) * 100 + "%" }} />
                    )}
                  </div>
                  {l.depth > l.rows.at(-1)![1] && (
                    <small>
                      {l.rows.at(-1)![1]}–{l.depth} ft unlogged
                    </small>
                  )}
                </div>
              );
            })}
            <small>
              {aligned ? "Estimated from 3DEP ground. " : ""}Select a column or
              band for its midpoint. Widths exaggerated.
            </small>
          </div>
        ))}
    </div>
  );
}
