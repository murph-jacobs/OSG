import { useEffect } from "react";
import type { Map as MapGL, MapMouseEvent } from "maplibre-gl";
import { type XY, type Grid, type contours } from "./plume";

export type Dot = { xy: XY; key: string; value: number | null };
export type Display = {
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
export function color(s: Display, i: number, n: number) {
  const ramp = palettes[s.palette];
  return ramp[n ? Math.round(((ramp.length - 1) * i) / n) : 3];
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
  cuts: number[];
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
  cuts,
  curves,
  style,
  finish,
  hover,
}: Options) {
  useEffect(() => {
    if (!map || !grid || !style.fill) return;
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
    const size = 4;
    canvas.width = (cols - 1) * size;
    canvas.height = (rows - 1) * size;
    const image = ctx.createImageData(canvas.width, canvas.height);
    const colors = Array.from({ length: cuts.length + 1 }, (_, i) => {
      const hex = parseInt(color(style, i, cuts.length).slice(1), 16);
      return [hex >> 16, (hex >> 8) & 255, hex & 255, 255];
    });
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
            const z =
              u >= v
                ? a + (b - a) * u + (d - b) * v
                : a + (c - a) * v + (d - c) * u;
            let band = 0;
            while (band < cuts.length && z >= cuts[band]) band++;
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
  }, [map, grid, cuts, style.fill, style.palette]);
  useEffect(() => {
    if (map?.getLayer("idw"))
      map.setPaintProperty("idw", "raster-opacity", style.opacity / 100);
  }, [map, style.opacity]);
  useEffect(() => {
    if (!map) return;
    const root = map.getCanvasContainer(),
      canvas = document.createElement("canvas");
    canvas.className = "plumeOverlay";
    root.append(canvas);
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
      const used: { x: number; y: number }[] = [];
      function label(p: XY, text: string, offset: number) {
        const { x, y } = m.project(p);
        if (
          x < 20 ||
          x > w - 20 ||
          y < 15 ||
          y > h - 15 ||
          used.some((a) => Math.abs(x - a.x) < 60 && Math.abs(y - a.y) < 25)
        )
          return;
        used.push({ x, y });
        c.font = "bold 12px sans-serif";
        c.textAlign = "center";
        c.lineWidth = 4;
        c.strokeStyle = "white";
        c.strokeText(text, x, y + offset);
        c.fillStyle = "#142d41";
        c.fillText(text, x, y + offset);
      }
      if (grid && style.lines)
        for (const { lines, level } of curves) {
          for (const line of lines) {
            trace(line);
            c.strokeStyle = "#ffffffa0";
            c.lineWidth = 2.8;
            c.stroke();
            c.strokeStyle = "#183644";
            c.lineWidth = 1.3;
            c.stroke();
          }
          if (style.labels)
            for (const l of lines)
              if (l.length >= 10)
                label(l[Math.floor(l.length / 2)], String(level), 4);
        }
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
      canvas.remove();
      if (zoom && map.getContainer().isConnected) map.doubleClickZoom.enable();
    };
  }, [map, dots, selected, mode, path, grid, curves, style, hover]);
}
