import { planarLand, globeLand, setContourBackground } from "./Land";
import type { Source } from "./sheetImagery";
import type { Map as GLMap } from "maplibre-gl";
import type * as Engine from "cesium";
import { useSyncExternalStore } from "react";
import { bounds, mass, naip } from "./sheetImagery";

export const labels = {
  auto: "Automatic",
  esri: "Esri imagery",
  mass: "MassGIS 2023",
  naip: "USDA NAIP",
  local: "Local NAIP",
  street: "Esri streets",
  carto: "CARTO light",
  none: "No basemap",
};
export type Choice = keyof typeof labels;
type Layer = Exclude<Choice, "auto">;
export const attribution: Record<Layer, string> = {
  esri: "Imagery © Esri and contributors",
  mass: "MassGIS · Spring 2023",
  naip: "USDA NAIP · USGS The National Map",
  local: "Local USDA NAIP · USGS The National Map",
  street: "Esri World Street Map © Esri and contributors",
  carto: "© OpenStreetMap contributors © CARTO",
  none: "No basemap",
};
export const localPhoto = import.meta.env.BASE_URL + "pfas/naip-aoc.jpg";
const deg = 180 / Math.PI,
  lat = (y: number) => deg * Math.atan(Math.sinh(y / 6378137));
export const localBox: [number, number, number, number] = [
  (bounds[0] * deg) / 6378137,
  lat(bounds[1]),
  (bounds[2] * deg) / 6378137,
  lat(bounds[3]),
];
const storage = "sitelens.basemap.v1";
const defaults = { choice: "auto" as Choice, opacity: 100, print: false };
function read() {
  try {
    const obj = JSON.parse(localStorage.getItem(storage) || "null");
    if (
      obj &&
      Object.hasOwn(labels, obj.choice) &&
      typeof obj.choice === "string" &&
      Number.isFinite(obj.opacity) &&
      obj.opacity >= 0 &&
      obj.opacity <= 100
    )
      return {
        choice: obj.choice as Choice,
        opacity: obj.opacity as number,
        print: obj.print === true,
      };
  } catch {}
  return defaults;
}
const initial = read();
export const naturalTone = { brightness: 0, contrast: 0, saturation: 0 };
export const mutedTone = { brightness: 15, contrast: -18, saturation: -78 };
export const normalPoints = { size: 100, shape: "circle" };
let settings = {
  tone: naturalTone,
  points: normalPoints,
  ...initial,
  active: initial.choice === "auto" ? ("esri" as Layer) : initial.choice,
  revision: 0,
  failed: false,
  saved: true,
};
function syncContourStyle() {
  const { active } = settings;
  setContourBackground(
    active === "carto" || active === "street" || active === "none",
  );
}
syncContourStyle();
type Settings = typeof settings;
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function update(patch: Partial<Settings>, persist = false) {
  settings = { ...settings, ...patch };
  if (persist) {
    const { choice, opacity, print } = settings;
    try {
      localStorage.setItem(storage, JSON.stringify({ choice, opacity, print }));
      settings.saved = true;
    } catch {
      settings.saved = false;
    }
  }
  if (patch.active) syncContourStyle();
  listeners.forEach((fn) => fn());
}
export const useBasemap = () => useSyncExternalStore(subscribe, () => settings);
export function choose(choice: Choice, opacity = settings.opacity) {
  if (!Object.hasOwn(labels, choice)) return;
  update(
    {
      choice,
      opacity: Number.isFinite(opacity)
        ? Math.min(100, Math.max(0, opacity))
        : 100,
      active: choice === "auto" ? "esri" : choice,
      failed: false,
      revision: settings.revision + 1,
    },
    true,
  );
}
export const setTone = (tone: typeof naturalTone) => update({ tone });
export const setPoints = (points: typeof normalPoints) => update({ points });
export function tint(m: GLMap, gray = false, tinted = false) {
  if (!m.getLayer("base")) return;
  const { brightness, contrast, saturation } = settings.tone;
  m.setPaintProperty("base", "raster-contrast", gray ? 0 : contrast / 100);
  m.setPaintProperty(
    "base",
    "raster-saturation",
    gray ? -1 : Math.max(-1, (tinted ? -0.28 : 0) + saturation / 100),
  );
  m.setPaintProperty(
    "base",
    "raster-brightness-min",
    gray ? 0.42 : Math.max(0, brightness / 100),
  );
  m.setPaintProperty(
    "base",
    "raster-brightness-max",
    gray ? 1 : Math.min(1, (tinted ? 0.84 : 1) + brightness / 100),
  );
}
export const fadeBase = (opacity: number) => update({ opacity }, true);
export const printBase = (print: boolean) => update({ print }, true);
export function figureDefault(): Source {
  const { choice, print } = settings;
  return !print || choice === "carto" ? "auto" : choice;
}

// Only the current generation may advance the shared fallback chain.
function failed(revision: number, localArea: boolean) {
  if (settings.revision !== revision || settings.failed) return;
  if (settings.choice !== "auto") {
    update({ failed: true });
    return;
  }
  const chain: Layer[] = [
    "esri",
    "mass",
    "naip",
    "carto",
    ...(localArea ? ["local" as const] : []),
    "none",
  ];
  const active = chain[chain.indexOf(settings.active) + 1] ?? "none";
  update({ active, failed: active === "none", revision: revision + 1 });
}
function tileUrl(layer: Layer, cesium = false) {
  const arc = "https://server.arcgisonline.com/ArcGIS/rest/services/";
  switch (layer) {
    case "esri":
      return import.meta.env.DEV
        ? "/tiles/sat/{z}/{x}/{y}"
        : arc + "World_Imagery/MapServer/tile/{z}/{y}/{x}";
    case "carto":
      return import.meta.env.DEV
        ? "/tiles/street/{z}/{x}/{y}"
        : "https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png";
    case "street":
      return arc + "World_Street_Map/MapServer/tile/{z}/{y}/{x}";
    case "mass":
      return mass + "{z}/{y}/{x}";
    case "naip":
      return (
        naip +
        "?bbox=" +
        (cesium
          ? "{westProjected},{southProjected},{eastProjected},{northProjected}"
          : "{bbox-epsg-3857}") +
        "&bboxSR=3857&imageSR=3857&size=512,512&format=jpg&f=image"
      );
    default:
      return "";
  }
}
const regional: [number, number, number, number] = [-71, 41.3, -69.8, 42.1];
const region = (id: Layer) => id === "mass" || id === "naip";
const maxLevel = (id: Layer) => (id === "naip" ? 16 : id === "mass" ? 19 : 18);
export function bindPlanar(m: GLMap, pfas: boolean) {
  let rev = -1,
    errors = 0,
    lastError = 0;
  const apply = () => {
    const { active: id, opacity, revision } = settings;
    if (rev !== revision) {
      rev = revision;
      errors = 0;
      if (m.getLayer("base")) m.removeLayer("base");
      if (m.getSource("base")) m.removeSource("base");
      if (id === "none") return;
      const [w, s, e, n] = localBox;
      m.addSource(
        "base",
        id === "local"
          ? {
              type: "image",
              url: localPhoto,
              coordinates: [
                [w, n],
                [e, n],
                [e, s],
                [w, s],
              ],
            }
          : {
              type: "raster",
              tiles: [tileUrl(id)],
              tileSize: id === "naip" ? 512 : 256,
              maxzoom: maxLevel(id),
              ...(region(id) ? { bounds: regional } : {}),
            },
      );
      m.addLayer(
        {
          id: "base",
          type: "raster",
          source: "base",
          paint: { "raster-opacity": opacity / 100 },
        },
        m.getLayer("land")
          ? "land"
          : m.getLayer("topo-edge")
            ? "topo-edge"
            : pfas
              ? undefined
              : m.getLayer("idw")
                ? "idw"
                : "dots",
      );
    } else if (m.getLayer("base"))
      m.setPaintProperty("base", "raster-opacity", opacity / 100);
    if (pfas) tint(m);
  };
  const error = (event: unknown) => {
    const e = event as { sourceId?: string; error?: Error };
    if (e.sourceId !== "base" || e.error?.name === "AbortError") return;
    const generation = rev;
    if (Date.now() - lastError > 4000) errors = 0;
    lastError = Date.now();
    if (++errors >= 2 || settings.active === "local")
      queueMicrotask(() => {
        if (rev === generation) failed(generation, pfas);
      });
  };
  m.on("error", error);
  apply();
  const releaseLand = planarLand(m);
  const unsubscribe = subscribe(apply);
  return () => {
    rev = -1;
    releaseLand();
    unsubscribe();
    m.off("error", error);
  };
}

export function bindGlobe(
  C: typeof Engine,
  scene: Engine.Scene,
  pfas: boolean,
) {
  const layers = scene.imageryLayers;
  const land = globeLand(C, scene);
  let retriedLocal = -1;
  let rev = -1,
    layer: Engine.ImageryLayer | undefined,
    release: (() => void) | undefined;
  function apply() {
    const { active: id, opacity, revision } = settings;
    if (rev !== revision) {
      rev = revision;
      release?.();
      layer = undefined;
      layers.removeAll();
      if (id !== "none") {
        // Cesium stretches its bottom layer to the globe edges. A transparent
        // underlay keeps bounded imagery inside its georeferenced rectangle.
        if (id === "local" || region(id)) {
          const blank = document.createElement("canvas");
          blank.width = blank.height = 1;
          layers.addImageryProvider(
            new C.SingleTileImageryProvider({
              url: blank.toDataURL(),
              tileWidth: 1,
              tileHeight: 1,
            }),
          );
        }
        const provider =
          id === "local"
            ? new C.SingleTileImageryProvider({
                url: localPhoto,
                tileWidth: 3000,
                tileHeight: 1800,
                rectangle: C.Rectangle.fromDegrees(...localBox),
              })
            : new C.UrlTemplateImageryProvider({
                url: tileUrl(id, true),
                maximumLevel: maxLevel(id),
                tileWidth: id === "naip" ? 512 : 256,
                tileHeight: id === "naip" ? 512 : 256,
                ...(region(id)
                  ? { rectangle: C.Rectangle.fromDegrees(...regional) }
                  : {}),
              });
        let errors = 0,
          lastError = 0;
        let retryPending = false;
        release = provider.errorEvent.addEventListener(() => {
          if (retryPending) return;
          // A terrain switch can interrupt the initial single-tile request.
          if (id === "local" && retriedLocal !== revision) {
            retryPending = true;
            retriedLocal = revision;
            window.setTimeout(() => {
              if (rev !== revision || settings.revision !== revision) return;
              rev = -1;
              apply();
            }, 350);
            return;
          }
          if (Date.now() - lastError > 4000) errors = 0;
          lastError = Date.now();
          if (++errors >= 2 || id === "local")
            queueMicrotask(() => {
              if (rev === revision) failed(revision, pfas);
            });
        });
        layer = layers.addImageryProvider(provider);
      }
    }
    land.apply();
    if (layer) {
      layer.alpha = opacity / 100;
      layer.brightness = 1 + settings.tone.brightness / 100;
      layer.contrast = 1 + settings.tone.contrast / 100;
      layer.saturation = 1 + settings.tone.saturation / 100;
    }

    scene.requestRender();
  }
  apply();
  const off = subscribe(apply);
  return () => {
    rev = -1;
    land.release();
    off();
    release?.();
  };
}
