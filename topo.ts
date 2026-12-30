import type * as Engine from "cesium";
import type { Map as Plan } from "maplibre-gl";

type Line = { points: number[][]; height: number };
const source = "topography";
const ids = ["topo-edge", "topo-ink"];
const colors = (light: boolean) =>
  light ? ["#ffffff", "#781836"] : ["#101b26", "#ffffff"];

export async function readContours(
  url: string,
  bounds: number[],
  width: number,
  height: number,
) {
  const [w, s, e, n] = bounds;
  const response = await fetch(url);
  if (!response.ok) throw Error("Contour download");
  const bytes = new DataView(await response.arrayBuffer());
  let pos = 0;
  const next = () => {
    const v = bytes.getUint16(pos, true);
    pos += 2;
    return v;
  };
  const lines: Line[] = [];
  while (pos < bytes.byteLength) {
    const level = next(),
      count = next();
    if (!level || level % 5 || level > 80 || count < 2)
      throw Error("Invalid contour");
    const points = [];
    for (let j = 0; j < count; j++) {
      const x = next() / 20 / width,
        y = next() / 20 / height;
      if (x > 1 || y > 1) throw Error("Contour outside terrain");
      points.push([w + x * (e - w), n - y * (n - s)]);
    }
    lines.push({ height: level, points });
  }
  if (!lines.length) throw Error("Empty contours");
  return lines;
}

export function mapContours(
  m: Plan,
  lines: Line[] | undefined,
  light: boolean,
  before?: string,
) {
  if (!lines) {
    if (m.getSource(source)) {
      for (const id of ids) m.removeLayer(id);
      m.removeSource(source);
    }
    delete m.getCanvas().dataset.contours;
    return;
  }
  if (!m.getSource(source)) {
    m.addSource(source, {
      type: "geojson",
      maxzoom: 18,
      tolerance: 0.25,
      data: {
        type: "FeatureCollection",
        features: lines.map(({ height, points }) => ({
          type: "Feature",
          properties: { height },
          geometry: { type: "LineString", coordinates: points },
        })),
      },
    });
  }
  const palette = colors(light);
  ids.forEach((id, i) => {
    if (m.getLayer(id)) {
      if (m.getPaintProperty(id, "line-color") !== palette[i])
        m.setPaintProperty(id, "line-color", palette[i]);
      return;
    }
    m.addLayer(
      {
        id,
        type: "line",
        source,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": palette[i],
          "line-width": i ? 1.1 : 2.1,
          "line-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            9,
            0,
            12,
            i ? 0.75 : 0.44,
            14,
            i ? 0.86 : 0.55,
          ],
        },
      },
      before,
    );
  });
  m.getCanvas().dataset.contours = palette[1];
}

// Drape the same vectors on Cesium terrain. Redraw for each requested LOD
// so the stroke is measured in tile pixels rather than terrain grid cells.
export function contourTiles(
  C: typeof Engine,
  lines: Line[],
  light: boolean,
  rectangle: Engine.Rectangle,
) {
  const tilingScheme = new C.GeographicTilingScheme({
    rectangle,
    numberOfLevelZeroTilesX: 1,
    numberOfLevelZeroTilesY: 1,
  });
  const palette = colors(light);
  // Bound long paths in short runs to skip distant segments at well scale.
  const runs: {
    part: number[][];
    left: number;
    right: number;
    top: number;
    bottom: number;
  }[] = [];
  for (const { points } of lines) {
    for (let i = 0; i < points.length - 1; i += 64) {
      const part = points.slice(i, i + 65);
      const xs = part.map((p) => p[0]),
        ys = part.map((p) => p[1]);
      runs.push({
        part,
        left: Math.min(...xs),
        right: Math.max(...xs),
        top: Math.max(...ys),
        bottom: Math.min(...ys),
      });
    }
  }
  // Supersample: Cesium selects imagery levels from terrain error,
  // which can span several screen pixels in oblique views.
  const size = 1024;
  const provider = new C.GridImageryProvider({
    tilingScheme,
    tileWidth: 256,
    tileHeight: 256,
  });
  provider.requestImage = async (x, y, level) => {
    const tile = tilingScheme.tileXYToRectangle(x, y, level);
    const west = C.Math.toDegrees(tile.west),
      north = C.Math.toDegrees(tile.north);
    const dx = C.Math.toDegrees(tile.width) / size,
      dy = C.Math.toDegrees(tile.height) / size;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    for (const { part, left, right, top, bottom } of runs) {
      if (
        right < west - 2 * dx ||
        left > west + (size + 2) * dx ||
        bottom > north + 2 * dy ||
        top < north - (size + 2) * dy
      )
        continue;
      ctx.moveTo((part[0][0] - west) / dx, (north - part[0][1]) / dy);
      for (let i = 1; i < part.length; i++)
        ctx.lineTo((part[i][0] - west) / dx, (north - part[i][1]) / dy);
    }
    for (let i = 0; i < 2; i++) {
      ctx.strokeStyle = palette[i];
      ctx.lineWidth = i ? 1.1 : 2.1;
      ctx.globalAlpha = (i ? 0.86 : 0.55) * Math.min(1, 0.35 + level * 0.3);
      ctx.stroke();
    }
    return canvas;
  };
  return provider;
}
