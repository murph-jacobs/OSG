import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { setWorkerUrl } from "maplibre-gl";
setWorkerUrl(workerUrl);
import {
  Map as GLMap,
  Marker,
  NavigationControl,
  ScaleControl,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { position } from "./core.mjs";

const el = (id) => document.getElementById(id);
const palette = {
  Above: "#cb334c",
  Unresolved: "#9a5700",
  "At or below": "#007a76",
  "Non-detect": "#63778c",
  "No result": "#a2a9b1",
  "≥100 ng/L": "#b52154",
  "10–<100": "#c85418",
  "1–<10": "#007871",
  "<1 detected": "#424ba9",
};
// Highest detected concentration first when no criterion applies.
const priority = [
  "Above",
  "Unresolved",
  "At or below",
  "≥100 ng/L",
  "10–<100",
  "1–<10",
  "<1 detected",
  "Non-detect",
  "No result",
];
function observed([value, remark]) {
  if (remark === "<") return "Non-detect";
  if (+value >= 100) return "≥100 ng/L";
  if (+value >= 10) return "10–<100";
  return +value >= 1 ? "1–<10" : "<1 detected";
}
const styles = [
  [
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    "Imagery © Esri and contributors",
  ],
  [
    "https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
    "© OpenStreetMap contributors © CARTO",
  ],
];
function style(index) {
  const [url, attribution] = styles[index];
  return {
    version: 8,
    sources: {
      tiles: {
        type: "raster",
        tiles: [url],
        tileSize: 256,
        maxzoom: 18,
        attribution,
      },
    },
    layers: [
      {
        id: "base",
        type: "background",
        paint: { "background-color": "#dae7ed" },
      },
      { id: "tiles", type: "raster", source: "tiles" },
    ],
  };
}
export function createMap(select) {
  let map;
  try {
    map = new GLMap({
      container: "map",
      style: style(0),
      center: [-70.48, 41.65],
      zoom: 10,
      dragRotate: false,
    });
  } catch {
    el("map").textContent =
      "Map unavailable. Enable WebGL to explore locations.";
    return () => {};
  }
  map.addControl(new NavigationControl({ showCompass: false }));
  map.addControl(new ScaleControl({ unit: "imperial" }));
  map.on("error", (e) => {
    if (e.sourceId === "tiles")
      el("tileStatus").textContent = "Some basemap tiles could not load.";
  });
  let layer = 0,
    markers = [],
    bounds;
  el("base").onclick = () => {
    layer = 1 - layer;
    el("tileStatus").textContent = "";
    map.setStyle(style(layer), { diff: false });
    el("base").textContent = layer ? "Satellite" : "Street map";
  };
  function fit() {
    if (bounds)
      map.fitBounds(bounds, { padding: 45, maxZoom: 18, duration: 0 });
  }
  el("fit").onclick = fit;
  return (rows, compound, refit, active) => {
    markers.forEach((m) => m.remove());
    markers = [];
    const groups = new Map();
    for (const { sample, status } of rows) {
      const coords = position(sample);
      if (!coords) continue;
      const key = coords.join(",");
      const value = sample.results[compound];
      const label = status === "No comparison" ? observed(value) : status;
      const group = groups.get(key) ?? { coords, key, label, samples: [] };
      group.samples.push(sample);
      if (priority.indexOf(label) < priority.indexOf(group.label))
        group.label = label;
      groups.set(key, group);
    }
    const points = [...groups.values()].sort(
      (a, b) => priority.indexOf(b.label) - priority.indexOf(a.label),
    );
    const xs = points.map((g) => g.coords[0]),
      ys = points.map((g) => g.coords[1]);
    bounds = points.length
      ? [
          [Math.min(...xs), Math.min(...ys)],
          [Math.max(...xs), Math.max(...ys)],
        ]
      : null;
    if (refit) fit();
    for (const g of points) {
      const button = document.createElement("button");
      button.className = "well" + (active === g.key ? " chosen" : "");
      button.style.background = palette[g.label];
      button.title =
        g.samples[0].name + " · " + g.samples.length + " samples · " + g.label;
      button.setAttribute("aria-label", button.title);
      button.onclick = () => select(g.key);
      const marker = new Marker({ element: button })
        .setLngLat(g.coords)
        .addTo(map);
      markers.push(marker);
    }
    el("legend").replaceChildren();
    for (const label of priority) {
      const n = points.filter((g) => g.label === label).length;
      if (!n) continue;
      const span = document.createElement("span");
      span.style.setProperty("--ink", palette[label]);
      span.textContent = label + " " + n;
      el("legend").append(span);
    }
    el("locations").textContent = points.length + " locations";
  };
}
