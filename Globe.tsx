import { RotateCcw, RotateCw, Plus, Minus, Crosshair } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type * as Engine from "cesium";
type Cesium = typeof Engine;
type Grid = {
  size: number;
  west: number;
  south: number;
  east: number;
  north: number;
  offsets: Record<string, number>;
};
export type Screen = {
  interval_id: string;
  site_id: string;
  longitude: number;
  latitude: number;
  top_m_ngvd29: number;
  bottom_m_ngvd29: number;
  top_ft: number;
  site_type: string;
};
type Props = {
  surfaceSites: { id: string; xy: [number, number] }[];
  screens: Screen[];
  selected?: string;
  site: string;
  scale: number;
  opacity: number;
  levels: boolean;
  visible: boolean;
  sat: boolean;
  colors: Map<string, string>;
  water: Map<string, number>;
  onPick: (id: string, d: string) => void;
  focus: number;
  view: string;
};
const base = import.meta.env.BASE_URL;
let resources: Promise<[Cesium, Grid, Float32Array]> | undefined;
function load() {
  if (!resources) {
    const lib = new Promise<Cesium>((resolve, reject) => {
      Object.assign(window, {
        CESIUM_BASE_URL: new URL(base + "cesium/", location.href).href,
      });
      const script = document.createElement("script");
      script.src = base + "cesium/Cesium.js";
      script.onload = () => resolve((window as any).Cesium);
      script.onerror = reject;
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = base + "cesium/Widgets/CesiumWidget/CesiumWidget.css";
      document.head.append(css, script);
    });
    resources = Promise.all([
      lib,
      fetch(base + "cape/terrain.json").then((r) => r.json()),
      fetch(base + "cape/terrain.bin")
        .then((r) => r.arrayBuffer())
        .then((b) => new Float32Array(b)),
    ]);
  }
  return resources;
}
function terrain(C: Cesium, g: Grid, data: Float32Array) {
  const scheme = new C.GeographicTilingScheme();
  const n = g.size;
  if (data.length !== n * n) throw Error("Invalid terrain");
  return new C.CustomHeightmapTerrainProvider({
    width: 65,
    height: 65,
    tilingScheme: scheme,
    credit: "USGS 3DEP · NOAA GEOID18 / VERTCON",
    callback(x, y, level) {
      const r = scheme.tileXYToRectangle(x, y, level);
      const samples = new Float32Array(65 * 65);
      for (let j = 0; j <= 64; j++)
        for (let i = 0; i <= 64; i++) {
          const lon = C.Math.toDegrees(r.west + (r.width * i) / 64),
            lat = C.Math.toDegrees(r.north - (r.height * j) / 64);
          const u = ((lon - g.west) / (g.east - g.west)) * n - 0.5,
            v = ((g.north - lat) / (g.north - g.south)) * n - 0.5;
          let h = -28.4;
          if (u >= 0 && v >= 0 && u < n - 1 && v < n - 1) {
            const a = Math.floor(u),
              b = Math.floor(v),
              k = b * n + a;
            const row = (p: number) =>
              data[p] + (data[p + 1] - data[p]) * (u - a);
            const fade = Math.min(
              1,
              u / 40,
              v / 40,
              (n - 1 - u) / 40,
              (n - 1 - v) / 40,
            );
            h += fade * (row(k) * (1 - v + b) + row(k + n) * (v - b) - h);
          }
          samples[j * 65 + i] = h;
        }
      return samples;
    },
  });
}
const pivot = -28.4;
export function Globe(p: Props) {
  const navigate = useRef((turn: number, zoom: number, reset = false) => {});
  const [isolate, limit] = useState(false);
  const target = p.screens.find((s) => s.interval_id === p.selected);
  const isolated = isolate && target && p.view !== "Network";

  const host = useRef<HTMLDivElement>(null);
  const [state, set] = useState<{
    C: Cesium;
    g: Grid;
    data: Float32Array;
    widget: Engine.CesiumWidget;
  }>();
  const [error, fail] = useState(false);
  const pick = useRef(p.onPick);
  pick.current = p.onPick;
  useEffect(() => {
    let active = true,
      widget: Engine.CesiumWidget | undefined;
    load()
      .then(([C, g, data]) => {
        if (!active) return;
        widget = new C.CesiumWidget(host.current!, {
          baseLayer: false,
          terrainProvider: terrain(C, g, data),
          skyBox: false,
          skyAtmosphere: false,
          scene3DOnly: true,
          requestRenderMode: true,
          maximumRenderTimeChange: Infinity,
          msaaSamples: 1,
        });
        const scene = widget.scene;
        scene.globe.maximumScreenSpaceError = 4;
        scene.globe.showGroundAtmosphere = false;
        widget.resolutionScale = 0.85;
        scene.globe.showWaterEffect = false;
        scene.globe.depthTestAgainstTerrain = true;
        scene.globe.baseColor = C.Color.fromCssColorString("#466969");
        scene.backgroundColor = C.Color.fromCssColorString("#142f40");
        scene.screenSpaceCameraController.enableCollisionDetection = false;
        scene.screenSpaceCameraController.maximumZoomDistance = 23000;
        scene.renderError.addEventListener((_: unknown, e: unknown) => {
          console.error(e);
          fail(true);
        });
        widget.screenSpaceEventHandler.setInputAction(
          (e: { position: Engine.Cartesian2 }) => {
            const id = scene.pick(e.position)?.id;
            if (id?.site_id) pick.current(id.site_id, id.interval_id);
          },
          C.ScreenSpaceEventType.LEFT_CLICK,
        );
        set({ C, g, data, widget });
      })
      .catch((e) => {
        console.error(e);
        if (active) fail(true);
      });
    return () => {
      active = false;
      widget?.destroy();
    };
  }, []);
  useEffect(() => {
    if (!state) return;
    const { C, widget } = state;
    const layers = widget.scene.imageryLayers;
    layers.removeAll();
    const url = import.meta.env.DEV
      ? "/tiles/" + (p.sat ? "sat" : "street") + "/{z}/{x}/{y}"
      : p.sat
        ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        : "https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png";
    layers.addImageryProvider(
      new C.UrlTemplateImageryProvider({ url, maximumLevel: 18 }),
    );
  }, [state, p.sat]);
  useEffect(() => {
    if (!state) return;
    const { scene } = state.widget;
    scene.globe.show = p.opacity > 0;
    const t = scene.globe.translucency;
    t.enabled = p.opacity < 100;
    t.frontFaceAlpha = t.backFaceAlpha = p.opacity / 100;
    scene.requestRender();
  }, [state, p.opacity]);
  useEffect(() => {
    if (!state) return;
    const { C, g, widget } = state,
      scene = widget.scene;
    scene.verticalExaggerationRelativeHeight = pivot;
    scene.verticalExaggeration = p.scale;
    const points = scene.primitives.add(new C.PointPrimitiveCollection());
    const lines = scene.primitives.add(new C.PolylineCollection());
    const visited = new Set<string>();
    const material = new Map<string, Engine.Material>();
    function line(
      a: Engine.Cartesian3,
      b: Engine.Cartesian3,
      css: string,
      width: number,
      id: Screen,
    ) {
      if (C.Cartesian3.distance(a, b) < 0.001) return;
      if (!material.has(css))
        material.set(
          css,
          C.Material.fromType("Color", {
            color: C.Color.fromCssColorString(css),
          }),
        );
      lines.add({ positions: [a, b], material: material.get(css), width, id });
    }
    if (p.visible)
      for (const s of p.screens) {
        if (
          isolated &&
          (s.longitude !== target.longitude || s.latitude !== target.latitude)
        )
          continue;
        const id = s.site_id;
        const pos = (h: number) =>
          C.Cartesian3.fromDegrees(
            s.longitude,
            s.latitude,
            pivot + (h + g.offsets[id] - pivot) * p.scale,
          );
        const a = pos(s.top_m_ngvd29),
          b = pos(s.bottom_m_ngvd29);
        const land = pos(s.top_m_ngvd29 + s.top_ft * 0.3048);
        const selected = s.interval_id === p.selected;
        const css = p.colors.get(s.interval_id)!;
        if (s.site_type === "W") line(land, a, "#c5d9e5", 1.5, s);
        line(a, b, css, selected ? 10 : 5, s);
        points.add({
          position: C.Cartesian3.midpoint(a, b, new C.Cartesian3()),
          pixelSize: selected ? 15 : 6,
          color: C.Color.fromCssColorString(css),
          outlineWidth: selected ? 3 : 0,
          outlineColor: C.Color.WHITE,
          id: s,
        });
        if (!visited.has(id)) {
          visited.add(id);
          const level = p.water.get(id);
          if (p.levels && level != null)
            points.add({
              position: pos(level * 0.3048),
              color: C.Color.DEEPSKYBLUE,
              pixelSize: 9,
              outlineWidth: 1,
              outlineColor: C.Color.WHITE,
              id: s,
            });
          points.add({
            position: land,
            color: C.Color.WHITE,
            pixelSize: id === p.site ? 9 : 4,
            id: s,
          });
        }
      }
    if (p.visible && !isolated)
      for (const {
        id,
        xy: [x, y],
      } of p.surfaceSites) {
        const col = Math.floor(((x - g.west) * g.size) / (g.east - g.west));
        const row = Math.floor(((g.north - y) * g.size) / (g.north - g.south));
        const h = state.data[row * g.size + col];
        points.add({
          position: C.Cartesian3.fromDegrees(
            x,
            y,
            pivot + (h - pivot) * p.scale + 1,
          ),
          pixelSize: id === p.site ? 12 : 6,
          color: C.Color.WHITE,
          id: { site_id: id, interval_id: "" },
        });
      }
    scene.requestRender();
    return () => {
      if (widget.isDestroyed()) return;
      scene.primitives.remove(points);
      scene.primitives.remove(lines);
    };
  }, [
    state,
    p.scale,
    p.colors,
    p.water,
    p.selected,
    p.site,
    p.visible,
    p.levels,
    isolated,
  ]);
  useEffect(() => {
    if (!state) return;
    const { C, widget, g } = state;
    const s = p.screens.find((s) => s.interval_id === p.selected);
    const surface = p.surfaceSites.find((a) => a.id === p.site);
    const overview = p.view === "Network" || (!s && !surface);
    const z = s
      ? pivot +
        ((s.top_m_ngvd29 + s.bottom_m_ngvd29) / 2 +
          g.offsets[s.site_id] -
          pivot) *
          p.scale
      : 0;
    const center = overview
      ? C.Cartesian3.fromDegrees(-70.544, 41.637, 0)
      : s
        ? C.Cartesian3.fromDegrees(s.longitude, s.latitude, z)
        : C.Cartesian3.fromDegrees(...surface!.xy, 0);
    const underground = p.view === "Underground" && !!s;
    const range = overview
      ? 14500
      : underground
        ? Math.max(65, p.scale * 14)
        : Math.max(2200, 180 * p.scale);
    const { camera, scene } = widget;
    const controller = scene.screenSpaceCameraController;
    const canvas = scene.canvas;
    const defaultPitch = overview ? -1.2 : underground ? -0.07 : -0.6;
    let heading = 0.45,
      pitch = defaultPitch,
      distance = range;
    function draw() {
      camera.cancelFlight();
      camera.lookAt(center, new C.HeadingPitchRange(heading, pitch, distance));
      camera.lookAtTransform(C.Matrix4.IDENTITY);
      scene.requestRender();
    }
    navigate.current = (turn, zoom, reset = false) => {
      if (reset) {
        heading = 0.45;
        pitch = defaultPitch;
        distance = range;
      } else {
        if (!underground) {
          heading = camera.heading;
          pitch = Math.max(-1.53, Math.min(-0.04, camera.pitch));
          distance = C.Cartesian3.distance(camera.positionWC, center);
        }
        heading += turn;
        distance = Math.max(5, Math.min(23000, distance * zoom));
      }
      draw();
    };
    draw();
    if (!underground) return;
    controller.enableInputs = false;
    let previous: PointerEvent | undefined;
    function down(e: PointerEvent) {
      if (e.isPrimary) {
        previous = e;
        canvas.setPointerCapture(e.pointerId);
      }
    }
    function drag(e: PointerEvent) {
      if (!previous || previous.pointerId !== e.pointerId || !e.buttons) return;
      heading -= (e.clientX - previous.clientX) * 0.006;
      pitch = Math.max(
        -1.5,
        Math.min(1.5, pitch + (e.clientY - previous.clientY) * 0.006),
      );
      previous = e;
      draw();
    }
    function end() {
      previous = undefined;
    }
    function wheel(e: WheelEvent) {
      e.preventDefault();
      navigate.current(
        0,
        Math.exp(Math.max(-0.4, Math.min(0.4, e.deltaY * 0.002))),
      );
    }
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", drag);
    canvas.addEventListener("lostpointercapture", end);
    canvas.addEventListener("wheel", wheel, { passive: false });
    return () => {
      if (!widget.isDestroyed()) controller.enableInputs = true;
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", drag);
      canvas.removeEventListener("lostpointercapture", end);
      canvas.removeEventListener("wheel", wheel);
    };
  }, [state, p.focus, p.scale, p.view, p.selected, p.site]);
  return (
    <>
      <div id="earth" ref={host} />
      {state && (
        <nav aria-label="3D camera" className="orbit">
          <button
            title="Orbit left"
            onClick={() => navigate.current(-Math.PI / 8, 1)}
          >
            <RotateCcw />
          </button>
          <button
            title="Orbit right"
            onClick={() => navigate.current(Math.PI / 8, 1)}
          >
            <RotateCw />
          </button>
          <button title="Zoom out" onClick={() => navigate.current(0, 1.4)}>
            <Minus />
          </button>
          <button title="Zoom in" onClick={() => navigate.current(0, 1 / 1.4)}>
            <Plus />
          </button>
          <button
            title="Reset camera"
            onClick={() => navigate.current(0, 1, true)}
          >
            <Crosshair />
            Reset
          </button>
          {target && p.view !== "Network" && (
            <button aria-pressed={!!isolated} onClick={() => limit(!isolate)}>
              {isolated ? "Show all" : "Isolate site"}
            </button>
          )}
        </nav>
      )}
      {error ? (
        <div className="error">
          3D unavailable. Switch to 2D or reload with WebGL 2.
        </div>
      ) : (
        !state && <div className="error">Loading Cape Cod terrain…</div>
      )}
    </>
  );
}
