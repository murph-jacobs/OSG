import { useLayoutEffect, useRef, useState } from "react";
import type { Scene, Cartesian3 } from "cesium";
import "./flightTarget.css";

// Use the rendered interval midpoint, including vertical exaggeration. Projecting a
// point behind the eye directly would put the cue on the opposite side.
export function projectTarget(scene: Scene, world: Cartesian3, id: string) {
  const camera = scene.camera;
  const along = (axis: Cartesian3) =>
    (world.x - camera.positionWC.x) * axis.x +
    (world.y - camera.positionWC.y) * axis.y +
    (world.z - camera.positionWC.z) * axis.z;
  const forward = along(camera.directionWC);
  const behind = forward <= 0;
  const xy = behind ? undefined : scene.cartesianToCanvasCoordinates(world);
  return {
    id,
    behind,
    dx: along(camera.rightWC),
    dy: -along(camera.upWC),
    x: xy?.x,
    y: xy?.y,
    clipped: !behind && forward < camera.frustum.near,
  };
}
type Projection = ReturnType<typeof projectTarget>;
const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(x, max));

function measure(root: HTMLDivElement) {
  const parent = root.parentElement!;
  const rect = (selector: string) =>
    parent.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
  const base = root.getBoundingClientRect(),
    view = rect(".flScene"),
    panel = rect(".flPanel"),
    card = rect(".flCard"),
    value = rect(".flCard div"),
    controls = rect(".flControls");
  return {
    left: view.left - base.left,
    top: view.top - base.top,
    w: view.width,
    h: view.height,
    bottom: controls.top - view.top - 8,
    obstacles: [rect(".flBadge"), rect(".flVelocity"), controls].map((r) => ({
      x: r.left - view.left,
      y: r.top - view.top,
      w: r.width,
      h: r.height,
    })),
    anchor:
      panel.left >= view.right - 1 &&
      card.bottom > panel.top + 12 &&
      card.top < panel.bottom - 12
        ? {
            x: card.left - view.left,
            y:
              clamp(
                value.top + value.height / 2,
                Math.max(card.top, panel.top) + 6,
                Math.min(card.bottom, panel.bottom) - 6,
              ) - view.top,
          }
        : null,
  };
}

export function FlightTarget({
  point,
  value,
  units,
}: {
  point: Projection;
  value: string;
  units: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [box, set] = useState<ReturnType<typeof measure>>();
  useLayoutEffect(() => {
    const el = root.current!,
      parent = el.parentElement!;
    const read = () => {
      if (parent.querySelector(".flCard")) set(measure(el));
    };
    const watcher = new ResizeObserver(read);
    parent
      .querySelectorAll(
        ".flScene,.flPanel,.flCard,.flControls,.flVelocity,.flBadge",
      )
      .forEach((e) => watcher.observe(e));
    parent.addEventListener("scroll", read, true);
    read();
    return () => {
      watcher.disconnect();
      parent.removeEventListener("scroll", read, true);
    };
  }, []);
  return (
    <div className="ftLayer" ref={root}>
      {box && <Target point={point} value={value} units={units} box={box} />}
    </div>
  );
}
type Box = ReturnType<typeof measure>;
function Target({
  box,
  point: p,
  value,
  units,
}: {
  box: Box;
  point: Projection;
  value: string;
  units: string;
}) {
  const { w, h, bottom, anchor } = box;
  const px = p.x ?? -1,
    py = p.y ?? -1;
  const inFrame = px >= 0 && px <= w && py >= 0 && py <= h && !p.clipped;
  const obscured =
    inFrame &&
    box.obstacles.some(
      (b) =>
        px > b.x - 5 &&
        px < b.x + b.w + 5 &&
        py > b.y - 5 &&
        py < b.y + b.h + 5,
    );
  const visible = inFrame && !obscured;
  const dx = inFrame ? px - w / 2 : p.dx,
    dy = inFrame ? py - h / 2 : p.dy;
  const angle = p.behind
    ? Math.atan2(1, Math.sign(dx) * Math.min(1, Math.abs(dx) / 2))
    : Math.atan2(dy, dx);
  const ux = Math.cos(angle),
    uy = Math.sin(angle);
  const edge = Math.min(
    (w / 2 - 27) / Math.max(0.001, Math.abs(ux)),
    (bottom / 2 - 27) / Math.max(0.001, Math.abs(uy)),
  );
  const x = visible ? px : w / 2 + ux * edge;
  const y = visible
    ? py
    : clamp(bottom / 2 + uy * edge, Math.min(110, bottom / 2), bottom - 24);
  const status = visible
    ? "visible"
    : p.behind
      ? "Behind camera"
      : obscured
        ? "Under controls"
        : p.clipped
          ? "Too close"
          : "Off screen";
  const labelWidth = Math.min(w - 18, visible ? 114 : 224);
  const labelX = clamp(
    x + (x < w / 2 ? 30 : -labelWidth - 30),
    8,
    w - labelWidth - 8,
  );
  const labelY = clamp(
    y + (y < bottom / 2 ? 30 : -62),
    Math.min(99, bottom / 2),
    bottom - 36,
  );
  const ax = anchor?.x ?? w,
    ay = anchor?.y ?? y;
  const len = Math.hypot(ax - x, ay - y);
  const inset = visible ? 21 : 18;
  const line =
    anchor && len > inset
      ? `M${x + ((ax - x) * inset) / len} ${y + ((ay - y) * inset) / len} L${ax} ${ay}`
      : "";
  return (
    <div
      className="ftView"
      data-target={p.id}
      data-status={status}
      style={{ left: box.left, top: box.top, width: w, height: h }}
    >
      <svg
        aria-hidden="true"
        style={{ width: w + 18, height: h, overflow: "visible" }}
      >
        {line && (
          <g className="ftLink">
            <path d={line} stroke="#031722" strokeWidth="4.5" />
            <path
              d={line}
              stroke="#ffdb72"
              strokeWidth="1.8"
              strokeDasharray={visible ? undefined : "6 4"}
            />
            <circle
              cx={ax}
              cy={ay}
              r="6"
              fill="#ffdb72"
              stroke="#082330"
              strokeWidth="2"
            />
          </g>
        )}
        <g transform={`translate(${x} ${y})`} className="ftAim">
          {visible ? (
            <g className="ftReticle" fill="none" stroke="#ffdc72">
              <circle r="19" strokeWidth="2.5" />
              <circle className="ftPulse" r="20" strokeWidth="2" />
              <path
                strokeWidth="3"
                d="M-27 0h12 M27 0h-12 M0 -27v12 M0 27v-12"
              />
            </g>
          ) : (
            <g
              className="ftArrow"
              transform={`rotate(${(angle * 180) / Math.PI})`}
            >
              <circle r="17" fill="#082330" stroke="#ffdc72" strokeWidth="2" />
              <path d="M11 0L-8 -10 -4 0 -8 10Z" fill="#ffdc72" />
            </g>
          )}
        </g>
      </svg>
      <div
        className="ftTag"
        style={{ left: labelX, top: labelY, width: labelWidth }}
      >
        {!visible && <span>{status}</span>}
        <b>{value}</b> {units}
      </div>
    </div>
  );
}
