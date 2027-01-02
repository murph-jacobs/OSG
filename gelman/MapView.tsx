import { useState, useRef, useLayoutEffect, useMemo } from "react";
import { Minus, Plus, RotateCw, Focus, House, Compass } from "lucide-react";
import {
  type Point,
  type Snapshot,
  type Site,
  type Station,
  fmt,
  sections,
  palette,
  geomLimit,
} from "./model";

type Camera = {
  x: number;
  y: number;
  zoom: number;
  az: number;
  tilt: number;
  ve: number;
};
type Props = {
  snapshot: Snapshot;
  sites: Site[];
  selected: Site | null;
  three: boolean;
  pins: Station[];
  onSelect: (s: Site, id?: number) => void;
  active: number | null;
  reset: number;
};
type Hit = {
  x: number;
  y: number;
  radius: number;
  s: Site;
  interval?: number;
  hint: string;
  end?: number;
};
function frame(rows: Station[]) {
  const e = rows.map((s) => s.easting_ft),
    n = rows.map((s) => s.northing_ft);
  const span = (arr: number[]) => Math.max(...arr) - Math.min(...arr);
  return {
    x: Math.min(...e) + span(e) / 2,
    y: Math.min(...n) + span(n) / 2,
    w: span(e),
    h: span(n),
  };
}
const rad = Math.PI / 180;
function scene(
  canvas: HTMLCanvasElement,
  p: Props,
  c: Camera,
  b: ReturnType<typeof frame>,
  marks: Hit[],
) {
  const { three, selected } = p;
  const W = canvas.clientWidth,
    H = canvas.clientHeight,
    r = Math.min(2, devicePixelRatio);
  canvas.width = W * r;
  canvas.height = H * r;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(r, r);
  const scale =
    Math.min((W * 0.87) / b.w, (H * 0.76) / (three ? b.h * 0.6 + 9600 : b.h)) *
    c.zoom;
  const a = three ? c.az * rad : 0,
    t = three ? c.tilt * rad : Math.PI / 2;
  const z0 =
    three && c.zoom > 1.5 && selected
      ? selected.ground_ft - geomLimit(selected) / 2
      : 810;
  const proj = (e: number, n: number, z = 0): Point => {
    const x = e - c.x,
      y = n - c.y;
    return [
      W / 2 + scale * (x * Math.cos(a) - y * Math.sin(a)),
      H * 0.51 -
        scale *
          ((y * Math.cos(a) + x * Math.sin(a)) * Math.sin(t) +
            (three ? (z - z0) * c.ve * Math.cos(t) : 0)),
    ];
  };
  const xy = (s: Station, d = 0) =>
    proj(s.easting_ft, s.northing_ft, s.ground_ft - d);
  const line = (
    points: Point[],
    stroke: string,
    width = 1,
    dash: number[] = [],
  ) => {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.setLineDash(dash);
    ctx.lineWidth = width;
    ctx.strokeStyle = stroke;
    ctx.stroke();
    ctx.setLineDash([]);
  };
  const circle = (
    x: number,
    y: number,
    size: number,
    color: string,
    stroke: string,
    lw: number,
  ) => {
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  };
  const text = (s: string, x: number, y: number, color: string, size = 11) => {
    ctx.font = "600 " + size + 'px "Inter Variable", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
  };
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, three ? "#061824" : "#e5efed");
  bg.addColorStop(1, three ? "#12364c" : "#eef3ef");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const floor = three ? 540 : 0;
  // The streets form a separate reference plane below the observed columns.
  const labels: { name: string; at: Point; angle: number; weight: number }[] =
    [];
  for (const f of p.snapshot.water) {
    ctx.beginPath();
    for (const path of f.geometry.coordinates as Point[][]) {
      let first = true;
      for (const q of path) {
        const [x, y] = proj(...q, floor);
        if (first) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        first = false;
      }
      ctx.closePath();
    }
    ctx.fillStyle = three ? "#16455b" : "#a0d1e2";
    ctx.fill("evenodd");
  }
  const lines: Path2D[] = [new Path2D(), new Path2D()];
  for (const f of p.snapshot.roads) {
    const main = ["S1100", "S1200"].includes(f.properties.MTFCC),
      name = f.properties.FULLNAME;
    const paths = (
      f.geometry.type === "LineString"
        ? [f.geometry.coordinates]
        : f.geometry.coordinates
    ) as Point[][];
    for (const coords of paths) {
      const path = lines[+main];
      let prev: Point | undefined,
        longest = 0,
        at: Point = [0, 0],
        angle = 0;
      for (const q of coords) {
        const point = proj(...q, floor);
        if (!prev) path.moveTo(...point);
        else {
          path.lineTo(...point);
          if (!three && name) {
            const dx = point[0] - prev[0],
              dy = point[1] - prev[1],
              length = Math.hypot(dx, dy);
            if (
              length > longest &&
              point[0] > 0 &&
              point[0] < W &&
              point[1] > 0 &&
              point[1] < H
            ) {
              at = [point[0] - dx / 2, point[1] - dy / 2];
              longest = length;
              angle = Math.atan2(dy, dx);
              if (Math.abs(angle) > Math.PI / 2) angle += Math.PI;
            }
          }
        }
        prev = point;
      }
      if (name && longest > 24)
        labels.push({ name, angle, at, weight: longest + (main ? 100 : 0) });
    }
  }
  lines.forEach((path, i) => {
    ctx.lineWidth = i ? 4 : Math.min(3, 1.8 + c.zoom * 0.15);
    ctx.strokeStyle = three ? "#235067" : i ? "#bacbc9" : "#d7e1df";
    ctx.stroke(path);
    ctx.lineWidth = i ? 2.5 : Math.min(2, 0.8 + c.zoom * 0.13);
    ctx.strokeStyle = three ? "#12374b" : i ? "#fff9e4" : "#fcfefc";
    ctx.stroke(path);
  });
  const occupied: Point[] = [];
  const used = new Set<string>();
  for (const {
    name,
    at: [x, y],
    angle,
  } of labels.sort((a, b) => b.weight - a.weight)) {
    if (
      used.has(name) ||
      x < 55 ||
      x > W - 55 ||
      y < 38 ||
      y > H - 35 ||
      occupied.some((q) => Math.abs(q[0] - x) < 122 && Math.abs(q[1] - y) < 60)
    )
      continue;
    used.add(name);
    occupied.push([x, y]);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.font = '600 10px "Inter Variable",sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#eff5f4";
    ctx.textAlign = "center";
    ctx.strokeText(name, 0, -4);
    text(name, 0, -6, "#526b73", 10);
    ctx.restore();
  }
  if (p.pins.length > 1)
    line(
      p.pins.map((s) => xy(s)),
      three ? "#ffdf8b" : "#664296",
      2.5,
      [5, 4],
    );
  const ordered = p.sites.slice().sort((s, o) => xy(s)[1] - xy(o)[1]);
  if (selected) {
    ordered.splice(ordered.indexOf(selected), 1);
    ordered.push(selected);
  }
  const selectedXY = selected && xy(selected);
  for (const s of ordered) {
    const is = s === selected,
      idx = p.pins.indexOf(s),
      [x, y] = xy(s),
      h = xy(s, geomLimit(s))[1] - y;
    if (x < -25 || x > W + 25 || y > H + 20 || y + h < -25) continue;
    const size = is
      ? 9
      : idx >= 0
        ? 7
        : three
          ? 3.4
          : Math.min(7, 4 + c.zoom * 0.47);
    const tint = s.mark.color;
    if (three) {
      const width = is ? 22 : idx >= 0 ? 12 : Math.min(14, 4 + c.zoom * 1.8);
      ctx.globalAlpha = is || idx >= 0 ? 1 : 0.75;
      if (is || idx >= 0)
        line(
          [
            [x, y],
            [x, y + h],
          ],
          "#ffffff55",
          width + 3,
        );
      for (const part of sections(s)) {
        const top = xy(s, part.top)[1],
          bottom = xy(s, part.bottom)[1],
          thick = bottom - top;
        if (
          !part.interval ||
          part.label === "Unsampled" ||
          part.label.startsWith("Assumed")
        ) {
          line(
            [
              [x, top],
              [x, bottom],
            ],
            "#e6ecf3",
            1,
            [2, 2],
          );
          continue;
        }
        const shade = ctx.createLinearGradient(
          x - width / 2,
          0,
          x + width / 2,
          0,
        );
        const color = palette[part.label] || "#9aacba";
        shade.addColorStop(0, color);
        shade.addColorStop(0.35, color);
        shade.addColorStop(1, "#253747");
        ctx.fillStyle = shade;
        ctx.fillRect(x - width / 2, top, width, thick);
        if (is && part.interval.oid === p.active) {
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2;
          ctx.strokeRect(x - width / 2 - 1, top, width + 2, Math.max(thick, 2));
        }
        marks.push({
          x,
          y: top,
          end: bottom,
          s,
          radius: width / 2 + 1,
          interval: part.interval.oid,
          hint: part.label + " · " + part.top + "–" + part.bottom + " ft",
        });
      }
      for (const screen of s.screen) {
        if (s.screen_status === "horizontal") continue;
        const y1 = xy(s, screen.top_ft)[1],
          y2 = xy(s, screen.bottom_ft)[1];
        ctx.fillStyle = "#061824";
        ctx.fillRect(
          x - width / 2 - 2,
          y1 - 1,
          width + 4,
          Math.max(3, y2 - y1 + 2),
        );
        ctx.fillStyle = "#60ebd7";
        ctx.fillRect(x - width / 2 - 1, y1, width + 2, Math.max(2, y2 - y1));
      }
      ctx.globalAlpha = 1;
    }
    if (is || idx >= 0) {
      circle(
        x,
        y,
        size + 6,
        three ? "#60ebd744" : "#ffffffbd",
        three ? "#60ebd7" : "#081e33",
        2,
      );
    }
    if (s.mark.status === "DET")
      circle(
        x,
        y,
        size,
        three ? "#60ebd7" : tint,
        three ? "#052838" : "white",
        1.4,
      );
    else if (s.mark.status === "None") {
      ctx.fillStyle = "#748895";
      ctx.fillRect(x - size * 0.73, y - size * 0.73, size * 1.46, size * 1.46);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      ctx.strokeRect(
        x - size * 0.73,
        y - size * 0.73,
        size * 1.46,
        size * 1.46,
      );
    } else {
      circle(x, y, size, "#fff", tint, 1.8);
      if (s.mark.status === "CONFLICT" || s.mark.status === "Multiple")
        text(s.mark.status === "CONFLICT" ? "!" : "+", x, y, tint, 11);
    }
    if (is) circle(x, y, 2.5, "#fff", "#061824", 1);
    if (
      three &&
      is &&
      s.mark.status === "DET" &&
      s.screen_status === "single"
    ) {
      const k = s.screen[0],
        d = (k.top_ft + k.bottom_ft) / 2;
      const py = xy(s, d)[1],
        px = x + 22;
      const shape: Point[] = [
        [px, py - 6],
        [px + 6, py],
        [px, py + 6],
        [px - 6, py],
        [px, py - 6],
      ];
      line(shape, "#061824", 5);
      line(shape, "#fff", 2);
      marks.push({
        x: px,
        y: py,
        radius: 7,
        s,
        hint: "Approx. midpoint · " + fmt(d) + " ft",
      });
    }
    marks.push({ x, y, radius: Math.max(size, 7), s, hint: s.mark.label });
  }
  if (selected && selectedXY && H > 155) {
    const [x, y] = selectedXY,
      title = selected.name + "   ·   " + selected.mark.label;
    ctx.font = 'bold 12px "Inter Variable",sans-serif';
    const w = Math.min(W - 18, ctx.measureText(title).width + 26),
      l = Math.min(W - w - 8, Math.max(8, x - w / 2)),
      top = y < 85 ? y + 21 : y - 53;
    if (x > 0 && x < W && y > 0 && y < H) {
      line(
        [
          [x, y + (y < 85 ? 15 : -15)],
          [x, top + (y < 85 ? 0 : 30)],
        ],
        three ? "#60ebd7" : "#08293e",
        2,
      );
      ctx.beginPath();
      ctx.roundRect(l, top, w, 30, 7);
      ctx.fillStyle = three ? "#60ebd7" : "#071e30";
      ctx.fill();
      text(
        title,
        l + w / 2,
        top + 15,
        three ? "#061824" : "white",
        Math.min(12, ((w - 12) * 1.6) / title.length),
      );
    }
  }
  if (!three) {
    const step =
      [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]
        .filter((v) => v * scale < 95)
        .pop() || 1;
    const left = W - 20 - step * scale;
    line(
      [
        [left, H - 30],
        [left, H - 25],
        [W - 20, H - 25],
        [W - 20, H - 30],
      ],
      "#09293e",
      2,
    );
    text(fmt(step, 0) + " ft", (left + W - 20) / 2, H - 37, "#09293e");
  }
  return scale;
}

export function MapView(p: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    marks = useRef<Hit[]>([]),
    scale = useRef(1),
    start = useRef<{
      x: number;
      y: number;
      cam: Camera;
      rotate: boolean;
      drag: boolean;
    } | null>(null);
  const frameBox = useMemo(() => frame(p.snapshot.rows), [p.snapshot]);
  const home = (): Camera => ({
    ...frameBox,
    zoom: 1,
    az: 10,
    tilt: 36,
    ve: 24,
  });
  const [cam, setCam] = useState(home),
    [tip, setTip] = useState<{
      x: number;
      y: number;
      hits: Hit[];
      fixed: boolean;
    } | null>(null);
  const [size, resize] = useState(0);
  const zoom = (factor: number) =>
    setCam((c) => ({
      ...c,
      zoom: Math.min(60, Math.max(0.6, c.zoom * factor)),
    }));
  const focus = (s: Station) =>
    setCam((c) => ({
      ...c,
      x: s.easting_ft,
      y: s.northing_ft,
      zoom: p.three ? 2.45 : 4,
    }));
  useLayoutEffect(() => {
    const el = canvas.current!;
    const ro = new ResizeObserver(() => resize((i) => i + 1));
    ro.observe(el);
    function wheel(e: WheelEvent) {
      e.preventDefault();
      zoom(e.deltaY > 0 ? 0.8 : 1.25);
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      ro.disconnect();
      el.removeEventListener("wheel", wheel);
    };
  }, []);
  const prev = useRef(p.selected?.station_id);
  useLayoutEffect(() => {
    setTip(null);
    if (p.selected && prev.current !== p.selected.station_id)
      setCam((c) =>
        c.zoom > 1.1 || p.three
          ? {
              ...c,
              x: p.selected!.easting_ft,
              y: p.selected!.northing_ft,
              zoom: Math.max(c.zoom, p.three ? 2 : 1),
            }
          : home(),
      );
    prev.current = p.selected?.station_id;
  }, [p.selected?.station_id, p.sites, p.three]);
  useLayoutEffect(() => {
    setCam(home());
    setTip(null);
  }, [p.reset]);
  useLayoutEffect(() => {
    marks.current = [];
    scale.current = scene(canvas.current!, p, cam, frameBox, marks.current);
  }, [cam, size, p.sites, p.selected, p.pins, p.active]);
  function hit(x: number, y: number, fixed: boolean) {
    const hits: Hit[] = [],
      seen = new Set<number>();
    for (let i = marks.current.length - 1; i >= 0; i--) {
      const m = marks.current[i];
      if (seen.has(m.s.station_id)) continue;
      if (
        m.end != null
          ? Math.abs(x - m.x) <= m.radius && y >= m.y && y <= m.end
          : Math.hypot(m.x - x, m.y - y) <= m.radius + 3
      ) {
        seen.add(m.s.station_id);
        hits.push(m);
      }
    }
    if (fixed && hits.length === 1) {
      p.onSelect(hits[0].s, hits[0].interval);
      setTip(null);
    } else setTip(hits.length ? { hits, x, y, fixed } : null);
  }
  function move(dx: number, dy: number, base: Camera) {
    const a = p.three ? base.az * rad : 0;
    const u = -dx / scale.current,
      v = dy / scale.current / (p.three ? Math.sin(base.tilt * rad) : 1);
    setCam({
      ...base,
      x: base.x + u * Math.cos(a) + v * Math.sin(a),
      y: base.y - u * Math.sin(a) + v * Math.cos(a),
    });
  }
  return (
    <div className={"map " + (p.three ? "depth" : "")}>
      <canvas
        ref={canvas}
        aria-label={p.three ? "3D well columns" : "Station map"}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "+" || e.key === "=") zoom(1.4);
          if (e.key === "-") zoom(0.7);
          if (e.key === "Home") setCam(home());
          if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            move(
              e.key === "ArrowLeft" ? 35 : e.key === "ArrowRight" ? -35 : 0,
              e.key === "ArrowUp" ? 35 : e.key === "ArrowDown" ? -35 : 0,
              cam,
            );
          }
        }}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = {
            x: e.clientX,
            y: e.clientY,
            cam,
            drag: false,
            rotate: p.three && !e.shiftKey && e.button === 0,
          };
          setTip(null);
        }}
        onPointerMove={(e) => {
          const s = start.current;
          if (!s) {
            if (!tip?.fixed && e.pointerType === "mouse")
              hit(e.nativeEvent.offsetX, e.nativeEvent.offsetY, false);
            return;
          }
          const dx = e.clientX - s.x,
            dy = e.clientY - s.y;
          if (Math.hypot(dx, dy) > 4) s.drag = true;
          if (s.drag) {
            if (s.rotate)
              setCam({
                ...s.cam,
                az: s.cam.az + dx * 0.35,
                tilt: Math.min(82, Math.max(7, s.cam.tilt + dy * 0.2)),
              });
            else move(dx, dy, s.cam);
          }
        }}
        onPointerCancel={() => (start.current = null)}
        onPointerLeave={() => {
          if (!tip?.fixed) setTip(null);
        }}
        onPointerUp={(e) => {
          if (start.current && !start.current.drag)
            hit(e.nativeEvent.offsetX, e.nativeEvent.offsetY, true);
          start.current = null;
        }}
      />
      <div className="mapbadge">
        {p.three ? "3D · Bore logs" : "2D · Well network"}
      </div>
      <div className="tools">
        <button aria-label="Zoom in" title="Zoom in" onClick={() => zoom(1.4)}>
          <Plus />
        </button>
        <button
          aria-label="Zoom out"
          title="Zoom out"
          onClick={() => zoom(1 / 1.4)}
        >
          <Minus />
        </button>
        <button
          title="Focus selected well"
          aria-label="Focus selected well"
          disabled={!p.selected}
          onClick={() => p.selected && focus(p.selected)}
        >
          <Focus />
        </button>
        <button
          title="Restore extent"
          aria-label="Restore extent"
          onClick={() => setCam(home())}
        >
          <House />
        </button>
        {p.three ? (
          <button
            aria-label="Rotate 45 degrees"
            title="Rotate 45 degrees"
            onClick={() => setCam({ ...cam, az: cam.az + 45 })}
          >
            <RotateCw />
          </button>
        ) : (
          <span>
            <Compass /> N
          </span>
        )}
      </div>
      {p.three && (
        <div className="scale3">
          <label>
            Vertical ×{cam.ve}{" "}
            <input
              aria-label="Vertical exaggeration"
              type="range"
              min="1"
              max="50"
              value={cam.ve}
              onChange={(e) => setCam({ ...cam, ve: +e.target.value })}
            />
          </label>
          <small>Drag to orbit · Shift + drag to pan</small>
        </div>
      )}
      {tip && (
        <div
          className={"maptip " + (tip.fixed ? "choose" : "")}
          style={{
            left: Math.max(
              4,
              Math.min(tip.x + 10, canvas.current!.clientWidth - 211),
            ),
            top: Math.max(
              4,
              Math.min(tip.y + 12, canvas.current!.clientHeight - 170),
            ),
          }}
        >
          {tip.fixed && <strong>Choose a station</strong>}
          {tip.hits.slice(0, tip.fixed ? undefined : 3).map((h) => (
            <button
              key={h.s.station_id}
              onClick={() => {
                p.onSelect(h.s, h.interval);
                setTip(null);
              }}
            >
              {h.s.name}
              <small>{h.hint}</small>
            </button>
          ))}
          {!tip.fixed && tip.hits.length > 1 && (
            <small>Click to choose · {tip.hits.length} stations</small>
          )}
        </div>
      )}
    </div>
  );
}
