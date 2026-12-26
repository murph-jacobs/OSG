import { useEffect, useMemo } from "react";
import type { Map as MapGL, MapMouseEvent } from "maplibre-gl";
import {
  at,
  boundary,
  roundedEdge,
  plane,
  stretch,
  type Stats,
  type XY,
  type Grid,
  type contours,
} from "./plume";

export type Dot = { xy: XY; key: string; value: number | null };
export type Display = {
  scale: string;
  breaks: number[];
  outline: boolean;
  gray: boolean;
  round: boolean;
  smooth: boolean;
  fill: boolean;
  lines: boolean;
  labels: boolean;
  wells: boolean;
  values: boolean;
  opacity: number;
  palette: string;
};
export const palettes: Record<string, string[]> = {
  Viridis: [
    "#440154",
    "#443983",
    "#31688e",
    "#21918c",
    "#35b779",
    "#90d743",
    "#fde725",
  ],
  Turbo: [
    "#30123b",
    "#4662d7",
    "#35abf8",
    "#1ae4b6",
    "#72fe5e",
    "#c8ef34",
    "#faba39",
    "#f66b19",
    "#ca2a04",
    "#7a0403",
  ],
  "Blue to red": [
    "#214c99",
    "#30a5dc",
    "#88e1d8",
    "#fff5af",
    "#fc993d",
    "#ba1735",
  ],
  Thermal: [
    "#173875",
    "#168dc3",
    "#27c6c4",
    "#cfe76b",
    "#ffb343",
    "#f26035",
    "#b81640",
  ],
  Blues: [
    "#eff3ff",
    "#c6dbef",
    "#9ecae1",
    "#6baed6",
    "#4292c6",
    "#2171b5",
    "#084594",
  ],
};
export function color(palette: string, t: number) {
  const ramp = palettes[palette],
    x = Math.max(0, Math.min(1, t)) * (ramp.length - 1),
    i = Math.min(Math.floor(x), ramp.length - 2);
  const a = parseInt(ramp[i].slice(1), 16),
    b = parseInt(ramp[i + 1].slice(1), 16);
  return [
    ...[16, 8, 0].map((k) =>
      Math.round(((a >> k) & 255) * (1 - x + i) + ((b >> k) & 255) * (x - i)),
    ),
    255,
  ];
}
type Options = {
  map: MapGL | null;
  dots: Dot[];
  selected: Set<string>;
  mode: string;
  path: XY[];
  add: (p: XY) => void;
  toggle: (k: string) => void;
  grid?: Grid;
  stats?: Stats;
  curves: ReturnType<typeof contours>;
  style: Display;
  finish: (points: XY[]) => void;
  hover: string;
};
export function usePlumeMap({
  map,
  dots,
  selected,
  mode,
  path,
  add,
  toggle,
  grid,
  stats,
  curves,
  style,
  finish,
  hover,
}: Options) {
  const outline = useMemo(() => (grid ? boundary(grid) : []), [grid]);
  const corners = useMemo(() => roundedEdge(outline), [outline]);
  useEffect(() => {
    if (!map || !grid || !stats || !style.fill) return;
    const canvas = document.createElement("canvas"),
      ctx = canvas.getContext("2d")!;
    const {
      cols,
      rows,
      values,
      bounds: [[w, n], [e, s]],
    } = grid;
    // Render the same triangle planes used for isolines. Subpixels improve
    // display resolution only and never introduce new supported cells.
    const size = Math.max(cols, rows) > 300 ? 2 : 4;
    canvas.width = (cols - 1) * size;
    canvas.height = (rows - 1) * size;
    const image = ctx.createImageData(canvas.width, canvas.height);
    const normalize = stretch(stats, style.scale, style.breaks);
    const colors = Array.from({ length: 512 }, (_, i) =>
      color(style.palette, i / 511),
    );
    for (let y = 0; y < rows - 1; y++)
      for (let x = 0; x < cols - 1; x++) {
        const k = y * cols + x,
          a = values[k],
          b = values[k + 1],
          c = values[k + cols],
          d = values[k + cols + 1];
        if (!Number.isFinite(a + b + c + d)) continue;
        for (let j = 0; j < size; j++)
          for (let i = 0; i < size; i++) {
            const u = (i + 0.5) / size,
              v = (j + 0.5) / size;
            const z = plane(grid, k, u, v);
            const band = Math.round(511 * normalize(z));
            image.data.set(
              colors[band],
              4 * ((y * size + j) * canvas.width + x * size + i),
            );
          }
      }
    ctx.putImageData(image, 0, 0);
    map.addSource("idw", {
      type: "canvas",
      canvas,
      animate: false,
      coordinates: [
        [w, n],
        [e, n],
        [e, s],
        [w, s],
      ],
    });
    map.addLayer(
      {
        id: "idw",
        type: "raster",
        source: "idw",
        paint: {
          "raster-fade-duration": 0,
          "raster-resampling": "nearest",
          "raster-opacity": style.opacity / 100,
        },
      },
      "dots",
    );
    return () => {
      if (map.getLayer("idw")) map.removeLayer("idw");
      if (map.getSource("idw")) map.removeSource("idw");
    };
  }, [map, grid, stats, style.scale, style.breaks, style.fill, style.palette]);
  useEffect(() => {
    if (map?.getLayer("idw"))
      map.setPaintProperty("idw", "raster-opacity", style.opacity / 100);
  }, [map, style.opacity]);
  useEffect(() => {
    if (!map) return;
    const root = map.getCanvasContainer(),
      canvas = document.createElement("canvas");
    canvas.className = "plumeOverlay";
    const tip = document.createElement("div");
    tip.className = "plumeTip";
    function hide() {
      tip.hidden = true;
    }
    hide();
    root.append(canvas, tip);
    if (!grid) root.classList.add("pickWells");
    const c = canvas.getContext("2d")!;
    let pointer: XY | undefined;
    const rectangle = (a: XY, b: XY): XY[] => {
      const p = map.project(a),
        q = map.project(b);
      return [
        a,
        map.unproject([q.x, p.y]).toArray(),
        b,
        map.unproject([p.x, q.y]).toArray(),
      ];
    };
    function draw() {
      hide();
      const m = map!,
        w = m.getContainer().clientWidth,
        h = m.getContainer().clientHeight,
        dpr = Math.min(2, devicePixelRatio);
      if (
        canvas.width !== Math.round(w * dpr) ||
        canvas.height !== Math.round(h * dpr)
      ) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.style.width = w + "px";
        canvas.style.height = h + "px";
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      function trace(points: XY[]) {
        c.beginPath();
        points.forEach((p, i) => {
          const { x, y } = m.project(p);
          if (!i) c.moveTo(x, y);
          else c.lineTo(x, y);
        });
      }
      const used: { x: number; y: number; half: number; text: string }[] = [];
      const legend = m
        .getContainer()
        .querySelector(".plFloat")
        ?.getBoundingClientRect();
      const container = m.getContainer().getBoundingClientRect();
      const wellPixels =
        grid && style.wells
          ? dots
              .filter((d) => selected.has(d.key) && d.value !== null)
              .map((d) => m.project(d.xy))
          : [];
      function label(p: XY, text: string, offset: number) {
        c.font = "bold 12px sans-serif";
        const { x, y } = m.project(p),
          cy = y + offset - 4,
          half = c.measureText(text).width / 2 + 6;
        if (
          x < half ||
          x > w - half ||
          cy < 12 ||
          cy > h - 12 ||
          (legend &&
            x - half < legend.right - container.left + 6 &&
            cy < legend.bottom - container.top + 10) ||
          (offset > 0 &&
            wellPixels.some(
              (pt) => Math.abs(x - pt.x) < half + 6 && Math.abs(cy - pt.y) < 15,
            )) ||
          used.some(
            (a) =>
              (Math.abs(x - a.x) < half + a.half + 12 &&
                Math.abs(cy - a.y) < 27) ||
              (offset > 0 &&
                Math.hypot(x - a.x, cy - a.y) < (a.text === text ? 155 : 62)),
          )
        )
          return;
        used.push({ x, y: cy, half, text });
        c.textAlign = "center";
        c.lineWidth = 4;
        c.strokeStyle = "white";
        c.strokeText(text, x, y + offset);
        c.fillStyle = "#142d41";
        c.fillText(text, x, y + offset);
      }
      if (grid && style.outline) {
        c.beginPath();
        if (style.round) {
          for (const { corner, ends } of corners) {
            const q = m.project(corner);
            if (ends.length === 2) {
              const a = m.project(ends[0]),
                b = m.project(ends[1]);
              c.moveTo(a.x, a.y);
              c.quadraticCurveTo(q.x, q.y, b.x, b.y);
            } else
              for (const end of ends) {
                const a = m.project(end);
                c.moveTo(a.x, a.y);
                c.lineTo(q.x, q.y);
              }
          }
        } else
          for (const [a, b] of outline) {
            const p = m.project(a),
              q = m.project(b);
            c.moveTo(p.x, p.y);
            c.lineTo(q.x, q.y);
          }
        c.lineCap = "round";
        c.strokeStyle = "#132f43";
        c.lineWidth = 3;
        c.stroke();
        c.strokeStyle = "#fff";
        c.lineWidth = 1.5;
        c.stroke();
      }
      const candidates: { p: XY; text: string; major: boolean }[] = [];
      if (grid && style.lines)
        curves.forEach(({ lines, level }, idx) => {
          const major = (idx + 1) % 3 === 0 || curves.length <= 4;
          c.beginPath();
          for (const line of lines) {
            let prev = m.project(line[0]),
              distance = 0,
              next = 45;
            c.moveTo(prev.x, prev.y);
            for (let i = 1; i < line.length; i++) {
              const point = m.project(line[i]);
              if (style.smooth && i < line.length - 1) {
                const end = m.project(line[i + 1]);
                c.quadraticCurveTo(
                  point.x,
                  point.y,
                  (point.x + end.x) / 2,
                  (point.y + end.y) / 2,
                );
              } else c.lineTo(point.x, point.y);
              const length = point.dist(prev);
              if (style.labels && length > 0) {
                while (distance + length >= next) {
                  const t = (next - distance) / length;
                  candidates.push({
                    p: m
                      .unproject([
                        prev.x + t * (point.x - prev.x),
                        prev.y + t * (point.y - prev.y),
                      ])
                      .toArray(),
                    text: String(level),
                    major,
                  });
                  next += major ? 90 : 165;
                }
              }
              distance += length;
              prev = point;
            }
          }
          c.strokeStyle = major ? "#ffffffb0" : "#ffffff70";
          c.lineWidth = major ? 3 : 1.9;
          c.stroke();
          c.strokeStyle = major ? "#122e40" : "#143543d0";
          c.lineWidth = major ? 1.7 : 0.85;
          c.stroke();
        });
      if (!grid || style.wells || style.values)
        for (const d of dots) {
          const on = selected.has(d.key),
            { x, y } = m.project(d.xy);
          if (grid && (!on || d.value === null)) continue;
          if (!grid || style.wells) {
            c.globalAlpha = !on && selected.size ? 0.42 : 1;
            c.beginPath();
            c.arc(
              x,
              y,
              hover === d.key ? 10 : grid ? 4 : on ? 6 : 4,
              0,
              Math.PI * 2,
            );
            c.fillStyle =
              d.value === null
                ? "#8695a1"
                : grid
                  ? "#102c43"
                  : on
                    ? "#00a494"
                    : "#1b4257";
            c.fill();
            c.strokeStyle = hover === d.key ? "#ffb41f" : "white";
            c.lineWidth = on ? 2 : 1;
            c.stroke();
            if (on && !grid) {
              c.strokeStyle = "#072d40";
              c.lineWidth = 1;
              c.stroke();
            }
            c.globalAlpha = 1;
          }
          if (grid && style.values && on && d.value !== null)
            label(d.xy, String(d.value), -10);
        }
      for (const item of candidates.sort(
        (a, b) => Number(b.major) - Number(a.major),
      ))
        label(item.p, item.text, 4);
      if (path.length) {
        const pts =
          mode === "Rectangle" && pointer
            ? rectangle(path[0], pointer)
            : pointer
              ? [...path, pointer]
              : path;
        trace(pts);
        c.closePath();
        c.fillStyle = "#00c9c633";
        c.fill();
        c.strokeStyle = "#fff";
        c.lineWidth = 3;
        c.stroke();
        c.strokeStyle = "#007e79";
        c.lineWidth = 1.6;
        c.stroke();
        for (const p of path) {
          const a = m.project(p);
          c.fillStyle = "#fff";
          c.beginPath();
          c.arc(a.x, a.y, 4, 0, 7);
          c.fill();
        }
      }
    }
    function move(e: MapMouseEvent) {
      if (grid) {
        const v = at(grid, e.lngLat.toArray());
        if (!Number.isFinite(v)) return hide();
        tip.textContent = "IDW · " + Number(v.toPrecision(4)) + " µmol/L";
        tip.hidden = false;
        tip.style.left =
          Math.max(
            0,
            Math.min(root.clientWidth - tip.offsetWidth, e.point.x + 12),
          ) + "px";
        tip.style.top =
          (e.point.y < 44 ? e.point.y + 16 : e.point.y - 38) + "px";
      }
      if (path.length) {
        pointer = e.lngLat.toArray();
        draw();
      }
    }
    function click(e: MapMouseEvent) {
      if (grid) return;
      const xy = e.lngLat.toArray();
      if (mode === "Manual") {
        let min = 14,
          hit = "";
        for (const d of dots) {
          const delta = map!.project(d.xy).dist(e.point);
          if (delta < min) {
            min = delta;
            hit = d.key;
          }
        }
        if (hit) toggle(hit);
      } else if (mode === "Rectangle" && path.length)
        finish(rectangle(path[0], xy));
      else if (
        mode === "Polygon" &&
        path.length >= 3 &&
        map!.project(path[0]).dist(e.point) < 12
      )
        finish(path);
      else add(xy);
    }
    const zoom = map.doubleClickZoom.isEnabled();
    if (!grid) map.doubleClickZoom.disable();
    map.on("mouseout", hide);
    map.on("move", draw);
    map.on("resize", draw);
    map.on("mousemove", move);
    map.on("click", click);
    draw();
    return () => {
      map.off("click", click);
      map.off("move", draw);
      map.off("resize", draw);
      map.off("mousemove", move);
      root.classList.remove("pickWells");
      map.off("mouseout", hide);
      tip.remove();
      canvas.remove();
      if (zoom && map.getContainer().isConnected) map.doubleClickZoom.enable();
    };
  }, [map, dots, selected, mode, path, grid, curves, style, hover]);
}
