import { inPeriod } from "./criteria";
import { useMemo, useRef, useState } from "react";
import { GripHorizontal, RotateCcw, X } from "lucide-react";
import type { Pin } from "./SavedSections";
import type { Station, XY } from "./sectionData";
type Sample = {
  sampled: string;
  reported: string;
  concentration: number | null;
  analyte_id: string;
  interval_id: string | null;
};
export type Source = Map<string, { name: string; rows: Sample[] }>;
function trendRow(t?: import("./trends").Trend) {
  const e = t?.estimate;
  return (
    <span className="pinTrend">
      <span>{t?.status ?? "Outside scope"}</span>
      <strong>{e ? Number(e.slope.toPrecision(3)) : "—"}</strong>
      <time>{e ? "p " + Number(e.adjusted.toPrecision(2)) : "—"}</time>
    </span>
  );
}
type Props = {
  trends?: Map<string, import("./trends").Trend>;
  analyte: string;
  pins: Pin[];
  change: (pins: Pin[]) => void;
  rows: Station[];
  source: Source;
  year: string;
  metric: boolean;
  width: number;
  height: number;
  x: (d: number) => number;
  y: (s: Station) => number;
  pick: (s: Station) => void;
};
const W = 258;
const clamp = (n: number, l: number, h: number) => Math.min(h, Math.max(l, n));
const same = (a: Station, b: Station) =>
  a.latitude === b.latitude && a.longitude === b.longitude;
export function locationRows(rows: Station[], s: Station) {
  return rows.filter((r) => same(s, r)).sort((a, b) => a.top_ft - b.top_ft);
}
export function summary(
  samples: Sample[],
  s: Station,
  a: string,
  year: string,
) {
  let chosen: Sample | undefined;
  for (const r of samples) {
    if (
      r.interval_id !== s.interval_id ||
      r.analyte_id !== a ||
      !inPeriod(r.sampled, year)
    )
      continue;
    const v = r.concentration ?? -Infinity,
      best = chosen?.concentration ?? -Infinity;
    if (!chosen || v > best || (v === best && r.sampled > chosen.sampled))
      chosen = r;
  }
  return chosen;
}
type Box = { left: number; top: number; h: number };
function position(
  ax: number,
  ay: number,
  h: number,
  w: number,
  H: number,
  manual: XY | undefined,
  boxes: Box[],
  marks: XY[],
) {
  const box = (left: number, top: number) => ({
    left: clamp(left, 67, w - W - 5),
    top: clamp(top, 5, H - h - 55),
    h,
  });
  if (manual) return box(ax + manual[0], ay + manual[1]);
  let best = box(ax + 35, ay - h / 2),
    score = Infinity;
  // Prefer clear space near the target. Previously placed boxes have priority.
  const candidates = [
    best,
    box(ax - W - 35, ay - h / 2),
    box(ax - W / 2, ay - h - 35),
    box(ax - W / 2, ay + 35),
  ];
  for (let l = 68; l < w - 5; l += Math.max(65, w / 32))
    for (let t = 6; t < H - 50; t += Math.max(46, H / 24))
      candidates.push(box(l, t));
  for (const b of candidates) {
    const right = b.left + W,
      bottom = b.top + h;
    let cost = Math.hypot(b.left + W / 2 - ax, b.top + h / 2 - ay);
    if (
      ax > b.left - 16 &&
      ax < right + 16 &&
      ay > b.top - 16 &&
      ay < bottom + 16
    )
      cost += 50000;
    for (const other of boxes)
      cost +=
        Math.max(0, W + 10 - Math.abs(b.left - other.left)) *
        Math.max(
          0,
          Math.min(bottom, other.top + other.h) -
            Math.max(b.top, other.top) +
            10,
        ) *
        50;
    if (cost >= score) continue;
    for (const [x, y] of marks)
      if (x > b.left - 7 && x < right + 7 && y > b.top - 6 && y < bottom + 6) {
        cost += 30;
        if (cost >= score) break;
      }
    if (cost < score) {
      best = b;
      score = cost;
    }
  }
  return best;
}
export function Callouts(p: Props) {
  const { pins, rows, width, height, source, year, metric } = p;
  const [moving, move] = useState<{
    id: string;
    part: "position" | "bend";
    delta: XY;
  }>();
  const start = useRef<XY>([0, 0]);
  const items = useMemo(() => {
    const boxes: Box[] = [];
    const marks = rows.map((s) => [p.x(s.station), p.y(s)] as XY);
    return [...pins]
      .sort((a, b) => Number(!!b.position) - Number(!!a.position))
      .flatMap((pin) => {
        const anchor = rows.find((s) => s.interval_id === pin.anchor);
        if (!anchor) return [];
        const ax = p.x(anchor.station),
          ay = p.y(anchor);
        const intervals = pin.location ? locationRows(rows, anchor) : [anchor];
        const analytes = p.trends
          ? [p.analyte]
          : pin.chemistry === "both"
            ? ["nitrate", "chloride"]
            : [pin.chemistry];
        const entries = intervals.map((s) => {
          const site = source.get(s.site_id)!;
          return {
            s,
            name: site.name,
            results: analytes.map((a) => ({
              a,
              r: summary(site.rows, s, a, year),
            })),
          };
        });
        const h = Math.min(
          286,
          height - 65,
          94 + entries.length * (28 + analytes.length * 20),
        );
        const box = position(
          ax,
          ay,
          h,
          width,
          height,
          pin.position,
          boxes,
          marks,
        );
        boxes.push(box);
        return [{ pin, entries, ax, ay, ...box }];
      });
  }, [pins, rows, width, height, year, source, p.trends, p.analyte, p.x, p.y]);
  function patch(id: string, update: Partial<Pin>) {
    p.change(pins.map((pin) => (pin.id === id ? { ...pin, ...update } : pin)));
  }
  return (
    <div className="annotationCanvas" style={{ width, height }}>
      {items.map(({ pin, ax, ay, left, top, h, entries }) => {
        const drag = moving?.id === pin.id ? moving : undefined;
        const dx = drag?.delta[0] ?? 0,
          dy = drag?.delta[1] ?? 0;
        const l = clamp(
            left + (drag?.part === "position" ? dx : 0),
            67,
            width - W - 5,
          ),
          t = clamp(
            top + (drag?.part === "position" ? dy : 0),
            5,
            height - h - 55,
          );
        const ex = clamp(ax, l, l + W),
          ey = clamp(ay, t, t + h);
        const bx = clamp(
          (pin.bend ? ax + pin.bend[0] : (ex + ax) / 2) +
            (drag?.part === "bend" ? dx : 0),
          64,
          width - 6,
        );
        const by = clamp(
          (pin.bend ? ay + pin.bend[1] : (ey + ay) / 2) +
            (drag?.part === "bend" ? dy : 0),
          6,
          height - 12,
        );
        function controls(part: "position" | "bend") {
          return {
            onPointerDown: (e: React.PointerEvent) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              start.current = [e.clientX, e.clientY];
              move({ id: pin.id, part, delta: [0, 0] });
            },
            onPointerMove: (e: React.PointerEvent) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                move({
                  id: pin.id,
                  part,
                  delta: [
                    e.clientX - start.current[0],
                    e.clientY - start.current[1],
                  ],
                });
            },
            onPointerCancel: () => move(undefined),
            onPointerUp: () => {
              if (drag)
                patch(pin.id, {
                  [part]:
                    part === "position" ? [l - ax, t - ay] : [bx - ax, by - ay],
                });
              move(undefined);
            },
          };
        }
        const depth = (n: number) => (metric ? (n * 0.3048).toFixed(2) : n);
        return (
          <div key={pin.id} className={"pinGroup" + (drag ? " moving" : "")}>
            <svg width={width} height={height} aria-hidden="true">
              <polyline
                points={`${ax},${ay} ${bx},${by} ${clamp(bx, l, l + W)},${clamp(by, t, t + h)}`}
                fill="none"
                stroke="#244453"
                strokeWidth="1.3"
              />
              <circle
                cx={ax}
                cy={ay}
                r="3"
                fill="#fff"
                stroke="#193e4f"
                strokeWidth="2"
              />
            </svg>
            <div
              className="joint"
              title="Drag leader bend"
              style={{ left: bx, top: by }}
              {...controls("bend")}
            />
            <article
              className="resultPin"
              style={{ left: l, top: t, width: W, height: h }}
            >
              <div className="pinTop">
                <div {...controls("position")} title="Drag results box">
                  <GripHorizontal />
                  <b>
                    {pin.location
                      ? "Location · " + entries.length + " intervals"
                      : entries[0].name}
                  </b>
                </div>
                <button
                  title="Reset placement"
                  onClick={() =>
                    patch(pin.id, { position: undefined, bend: undefined })
                  }
                >
                  <RotateCcw />
                </button>
                <button
                  title="Remove callout"
                  onClick={() => p.change(pins.filter((s) => s.id !== pin.id))}
                >
                  <X />
                </button>
              </div>
              <div className="pinMeta">
                {p.trends ? (
                  p.analyte + " · µmol/L/year · adj. p"
                ) : (
                  <>
                    Peak · {year} · µmol/L
                    <select
                      aria-label="Callout analytes"
                      value={pin.chemistry}
                      onChange={(e) =>
                        patch(pin.id, { chemistry: e.target.value })
                      }
                    >
                      <option value="both">Both</option>
                      <option value="nitrate">Nitrate</option>
                      <option value="chloride">Chloride</option>
                    </select>
                  </>
                )}
              </div>
              <div className="pinRows">
                {entries.map(({ s, name, results }) => (
                  <button
                    className="pinEntry"
                    title={name + " · Select interval"}
                    key={s.interval_id}
                    onClick={() => p.pick(s)}
                  >
                    <b>
                      {pin.location && name + " · "}
                      {depth(s.top_ft)}–{depth(s.bottom_ft)}{" "}
                      {metric ? "m" : "ft"} bgs
                    </b>
                    {p.trends
                      ? trendRow(p.trends.get(s.interval_id))
                      : results.map(({ a, r }) => (
                          <span key={a}>
                            <span>{a}</span>
                            <strong>{r?.reported ?? "No result"}</strong>
                            <time>{r?.sampled}</time>
                          </span>
                        ))}
                  </button>
                ))}
              </div>
              {!p.trends &&
                entries.some((e) =>
                  e.results.some((v) => v.r?.concentration === null),
                ) && <small>Below limit only · latest report shown</small>}
            </article>
          </div>
        );
      })}
    </div>
  );
}
