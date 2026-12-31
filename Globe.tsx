import type {CardHover} from "./ChemistryCard";
import { drawHeads, headPoints } from "./GroundwaterSurface";
import type { HeadLayer } from "./groundwater";
import { sampleShape, type Shape } from "./sampleTypes";
import type { Cut } from "./Cutaway";
import { contains, dimensions } from "./cutGeometry";
import { groundAt } from "./twin";
import { annotate, type Note } from "./wellLabels";
import {
  combined,
  windowAt,
  overviewPitch,
  obliquePitch,
  obliqueHeading,
} from "./twin";
import { calibration, pivot } from "./vertical";
import { Navigation } from "./CameraTools";
import { columns, logRange } from "./geology";
import { useLand, lidar, elevation } from "./Land";
import { fadeSurface } from "./surfaceFade";
import { shiftPivot } from "./cameraPlane";
import { bindGlobe } from "./liveBasemap";
import type { IntervalSymbols } from "./trendDisplay";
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
export type PathMode = "uniform" | "scientific" | "chemistry";
export type Screen = {
  interval_id: string;
  site_id: string;
  longitude: number;
  latitude: number;
  top_m_ngvd29: number;
  bottom_m_ngvd29: number;
  top_ft: number;
  bottom_ft: number;
  site_type: string;
};
type Props = {
  preview?: {current:CardHover};
  heads?: HeadLayer;
  cut?: Cut;
  labelMode: string;
  story?: { chapter: number; playing: boolean; loaded: (v: boolean) => void };
  trends?: IntervalSymbols;
  rate: boolean;
  bookmark: import("./Explore").CameraLink;
  split: boolean;
  corridor?: Set<string>;
  transect: [number, number][];
  aim?: { xy: [number, number]; zoomFactor?: number; survey?: boolean; spotlight?: boolean };
  analyte: string;
  clearFocus: () => void;
  surfaceSites: { type: string; id: string; xy: [number, number] }[];
  screens: Screen[];
  selected?: string;
  site: string;
  scale: number;
  opacity: number;
  levels: boolean;
  visible: boolean;
  results: Map<
    string,
    { name: string; color: string; value: number; factor: number; limitText?: string }
  >;
  pathMode: PathMode;
  measured: boolean;
  width: number;
  alpha: number;
  missing: boolean;
  censored: boolean;
  markers: boolean;
  grid: boolean;
  gridMode: string;
  water: Map<string, number>;
  onUndergroundMove?: (xy: [number, number], zoomDelta: number) => void;
  onPick: (id: string, d: string) => void;
  focus: number;
  home?: boolean;
  view: string;
};
const base = import.meta.env.BASE_URL;
let resources: Promise<[Cesium, Grid, Float32Array]> | undefined;
let engine: Promise<Cesium> | undefined;
export function loadEngine() {
  return engine ??= new Promise<Cesium>((resolve, reject) => {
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
}
export function load() {
  if (!resources) {
    const lib = loadEngine();
    resources = Promise.all([
      lib,
      fetch(base + "cape/terrain-vertcon3.json").then((r) => r.json()),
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
    credit: "USGS 3DEP · NOAA GEOID18 / VERTCON 3.0",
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
// One texture per concentration class, shared by all midpoint symbols.
function screenGlyph(
  css: string,
  selected: boolean,
  shape: Shape,
  symbol?: string,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 80;
  const ctx = canvas.getContext("2d")!;
  ctx.beginPath();
  if (!symbol) ctx.scale(1, 80 / 48);
  if (symbol) ctx.roundRect(3, 3, 42, 74, 10);
  else if (shape === "circle") ctx.arc(24, 24, 20, 0, 2 * Math.PI);
  else {
    const vertices =
      shape === "diamond"
        ? [
            [24, 4],
            [44, 24],
            [24, 44],
            [4, 24],
          ]
        : shape === "triangle"
          ? [
              [24, 5],
              [44, 43],
              [4, 43],
            ]
          : shape === "cross"
            ? [
                [17, 4],
                [31, 4],
                [31, 17],
                [44, 17],
                [44, 31],
                [31, 31],
                [31, 44],
                [17, 44],
                [17, 31],
                [4, 31],
                [4, 17],
                [17, 17],
              ]
            : [
                [12, 4],
                [36, 4],
                [44, 12],
                [44, 36],
                [36, 44],
                [12, 44],
                [4, 36],
                [4, 12],
              ];
    for (const [x, y] of vertices) ctx.lineTo(x, y);
    ctx.closePath();
  }
  ctx.lineJoin = "round";
  ctx.fillStyle = css;
  ctx.fill();
  const shade = ctx.createLinearGradient(3, 0, 45, 0);
  shade.addColorStop(0, "#0005");
  shade.addColorStop(0.32, "#fff6");
  shade.addColorStop(0.52, "#fff0");
  shade.addColorStop(1, "#0007");
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.lineWidth = selected ? 6 : 3;
  ctx.strokeStyle = selected ? "white" : "#102630cc";
  ctx.stroke();
  ctx.resetTransform();
  if (symbol) {
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 52px sans-serif";
    ctx.fillText(symbol, 24, 39, 36);
  }
  return canvas;
}

function midpoint(C: Cesium, g: Grid, s: Screen, scale: number) {
  const elevation = (s.top_m_ngvd29 + s.bottom_m_ngvd29) / 2;
  return C.Cartesian3.fromDegrees(
    s.longitude,
    s.latitude,
    pivot + (elevation + g.offsets[s.site_id] - pivot) * scale,
  );
}
// Project the callout after each frame so translucent terrain cannot wash it out.
function pinInterval(
  C: Cesium,
  scene: Engine.Scene,
  el: HTMLDivElement,
  position: Engine.Cartesian3,
) {
  return scene.postRender.addEventListener(() => {
    const pt = C.SceneTransforms.worldToWindowCoordinates(scene, position);
    const { clientWidth: w, clientHeight: h } = scene.canvas;
    el.hidden = !pt || pt.x < 0 || pt.x > w || pt.y < 0 || pt.y > h;
    if (el.hidden || !pt) return;
    el.style.transform = "translate(" + pt.x + "px," + pt.y + "px)";
    const shift = w - pt.x >= 248 ? 137 : pt.x >= 248 ? -137 : 0;
    el.style.setProperty(
      "--shift",
      Math.max(110 - pt.x, Math.min(shift, w - 110 - pt.x)) + "px",
    );
    el.classList.toggle(
      "below",
      pt.y < (el.firstElementChild?.clientHeight ?? 90) + 42,
    );
    el.dataset.side = shift > 0 ? "right" : shift < 0 ? "left" : "center";
  });
}
export function Globe(p: Props) {
  const story = useRef(p.story);
  story.current = p.story;
  const previousShot = useRef<{
    center: Engine.Cartesian3;
    distance: number;
    heading: number;
    pitch: number;
  } | null>(null);
  const followMap = useRef(
    (aim: NonNullable<Props["aim"]>, screen?: Screen, scale?: number) => {},
  );
  const trackDepth = useRef((s: Screen, scale: number) => {});
  const restore = useRef<null | (() => void)>(null);
  const locator = useRef<HTMLDivElement>(null);
  const navigate = useRef(
    (turn: number, zoom: number, reset = false, tilt = 0, north = false) => {},
  );
  const [isolate, limit] = useState(false);
  const previousIsolation = useRef(isolate);
  if (!p.aim?.spotlight) previousIsolation.current = isolate;
  const land = useLand();
  const relief = land.ready && land.terrain && !p.story;
  const depthGrid = p.gridMode.startsWith("depth");
  const gridUnit = p.gridMode.endsWith("ft") ? "ft" : "m";
  const target = p.screens.find((s) => s.interval_id === p.selected);
  const opening = p.view === "Cutaway" ? p.cut?.opening : undefined;
  const twin = combined(p.view) && !p.story;
  const navd =
    p.gridMode.startsWith("navd88") && target
      ? calibration(target.longitude, target.latitude)?.shift
      : undefined;
  const focused = !!(p.aim?.spotlight && target && p.visible);
  const unobstructed =
    !opening ||
    p.opacity < 100 ||
    !target ||
    contains(opening, [target.longitude, target.latitude]);
  const showGrid =
    p.grid &&
    unobstructed &&
    !!target &&
    (focused || twin || p.view === "Underground");
  const result = target && p.results.get(target.interval_id);
  const exit = () => {
    limit(previousIsolation.current);
    restore.current?.();
    restore.current = null;
    p.clearFocus();
  };
  useEffect(() => {
    if (!focused) return;
    const escape = (e: KeyboardEvent) => {
      if (
        !document.querySelector("dialog[open]") &&
        e.key === "Escape" &&
        !(
          e.target instanceof HTMLInputElement &&
          e.target.type === "text" &&
          e.target.value
        )
      )
        exit();
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  });
  const isolated = isolate && target && p.view !== "Network";

  const heading = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [state, set] = useState<{
    C: Cesium;
    g: Grid;
    data: Float32Array;
    widget: Engine.CesiumWidget;
  }>();

  useEffect(() => {
    if (state && relief && opening && land.borings && p.cut)
      return columns(
        state.C,
        state.widget.scene,
        opening,
        p.scale,
        elevation,
        p.cut.guide,
      );
  }, [state, relief, opening, land.borings, p.scale, p.cut?.guide]);
  useEffect(() => {
    if (!state) return;
    windowAt(state.C, state.widget.scene, relief ? opening : undefined);
  }, [state, relief, opening]);
  const pivotXY = useRef<[number, number] | undefined>(undefined);
  useEffect(() => {
    const ref = p.cut?.read;
    if (!state || !ref) return;
    const scene = state.widget.scene;
    ref.current = (x, y) =>
      groundAt(
        state.C,
        scene,
        x ?? scene.canvas.clientWidth / 2,
        y ?? scene.canvas.clientHeight / 2,
      ) ?? (x === undefined ? pivotXY.current : undefined);
    return () => {
      ref.current = null;
    };
  }, [state, p.cut?.read]);
  const [error, fail] = useState(false);
  // Linking can change without reinitializing the free camera.
  const undergroundMove = useRef(p.onUndergroundMove);
  undergroundMove.current = p.onUndergroundMove;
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
        widget.resolutionScale = 1;
        scene.postProcessStages.fxaa.enabled = true;
        scene.light = new C.DirectionalLight({
          direction: new C.Cartesian3(0.42, 0.68, -0.6),
          intensity: 2,
        });
        scene.globe.showWaterEffect = false;
        scene.globe.depthTestAgainstTerrain = true;
        scene.globe.baseColor = C.Color.fromCssColorString("#466969");
        scene.backgroundColor = C.Color.fromCssColorString("#142f40");
        const controls = scene.screenSpaceCameraController;
        controls.zoomEventTypes = [
          C.CameraEventType.WHEEL,
          C.CameraEventType.PINCH,
        ];
        controls.lookEventTypes = [];
        controls.tiltEventTypes = [
          {
            eventType: C.CameraEventType.LEFT_DRAG,
            modifier: C.KeyboardEventModifier.CTRL,
          },
          C.CameraEventType.RIGHT_DRAG,
          C.CameraEventType.MIDDLE_DRAG,
          C.CameraEventType.PINCH,
          {
            eventType: C.CameraEventType.LEFT_DRAG,
            modifier: C.KeyboardEventModifier.SHIFT,
          },
        ];
        scene.canvas.oncontextmenu = (e) => e.preventDefault();
        controls.enableCollisionDetection = false;
        scene.screenSpaceCameraController.maximumZoomDistance = 23000;
        scene.renderError.addEventListener((_: unknown, e: unknown) => {
          console.error(e);
          fail(true);
        });
        widget.screenSpaceEventHandler.setInputAction(
          (e: { position: Engine.Cartesian2 }) => {
            const id = scene.pick(e.position)?.id;
            if (id?.inspectBoring) id.inspectBoring();
            else if (id?.site_id) pick.current(id.site_id, id.interval_id);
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
    const { widget, C } = state;
    const scene = widget.scene;
    const panes = host.current?.closest<HTMLElement>(".panes");
    const resize = new ResizeObserver(() => {
      widget.resize();
      scene.requestRender();
    });
    resize.observe(scene.canvas.parentElement!);
    const stop = scene.postRender.addEventListener(() => {
      panes?.style.setProperty("--bearing", widget.camera.heading + "rad");
      if (heading.current)
        heading.current.style.transform =
          "rotate(" + -widget.camera.heading + "rad)";
    });
    const canvas = scene.canvas;
    const hide = () => {
      p.preview?.current();
      if (tip.current) tip.current.hidden = true;
    };
    let timer: number;
    function hover(e: PointerEvent) {
      clearTimeout(timer);
      hide();
      if (e.buttons || e.pointerType==="touch" || (!p.preview && p.labelMode !== "On hover")) return;
      timer = window.setTimeout(() => {
        if (!tip.current || widget.isDestroyed()) return;
        const s = scene.pick(new C.Cartesian2(e.offsetX, e.offsetY))?.id as
          Screen | undefined;
        if (p.preview&&s?.site_id){p.preview.current(e,s.site_id,s.interval_id);return}
        if (!s?.interval_id) return;
        const r = p.results.get(s.interval_id);
        if (!r) return;
        tip.current.textContent =
          r.name +
          " · " +
          s.top_ft +
          "–" +
          s.bottom_ft +
          " ft · " +
          (p.trends?.get(s.interval_id)?.label ??
            (r.value === -2
              ? "No result"
              : r.value === -1
                ? (r.limitText ?? "Below limit")
                : "Peak " + r.value + " µmol/L"));
        tip.current.style.left =
          Math.max(4, Math.min(canvas.clientWidth - 252, e.offsetX + 12)) +
          "px";
        tip.current.style.top = Math.max(4, e.offsetY - 70) + "px";
        tip.current.hidden = false;
      }, 100);
    }
    function leave() {
      clearTimeout(timer);
      hide();
    }
    canvas.addEventListener("pointerdown",leave);
    canvas.addEventListener("wheel",leave);
    canvas.addEventListener("pointermove", hover);
    canvas.addEventListener("pointerleave", leave);
    return () => {
      leave();
      resize.disconnect();
      stop();
      canvas.removeEventListener("pointerdown",leave);
      canvas.removeEventListener("wheel",leave);
      canvas.removeEventListener("pointermove", hover);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, [
    state,
    p.labelMode,
    p.preview,
    p.trends,
    p.results,
    p.selected,
    p.view,
    p.visible,
    p.missing,
    p.censored,
  ]);
  useEffect(() => {
    if (!state) return;
    const { C, widget } = state;
    return bindGlobe(C, widget.scene, false);
  }, [state]);
  useEffect(() => {
    if (!state || !relief) return;
    const scene = state.widget.scene,
      original = scene.terrainProvider;
    scene.terrainProvider = lidar(state.C);
    scene.globe.maximumScreenSpaceError = 1.6;
    scene.requestRender();
    return () => {
      if (!state.widget.isDestroyed()) {
        scene.terrainProvider = original;
        scene.globe.maximumScreenSpaceError = 4;
        scene.requestRender();
      }
    };
  }, [state, relief]);
  useEffect(() => {
    if (state && relief)
      state.widget.scene.globe.maximumScreenSpaceError = twin ? 4 : 1.6;
  }, [state, relief, twin]);
  useEffect(() => {
    if (!state) return;
    const { scene } = state.widget;
    scene.backgroundColor = state.C.Color.fromCssColorString(
      p.opacity === 0 ? "#092436" : "#142f40",
    );
    return fadeSurface(scene, p.opacity);
  }, [state, p.opacity]);
  useEffect(() => {
    if (!state || !p.heads?.enabled || p.story) return;
    return drawHeads(state.C, state.widget.scene, state.g.offsets, p.scale, p.heads);
  }, [state, p.scale, p.heads, p.story]);
  useEffect(() => {
    if (!state) return;
    const { C, g, widget } = state,
      scene = widget.scene;
    scene.verticalExaggerationRelativeHeight = pivot;
    scene.verticalExaggeration = p.scale;
    const group = scene.primitives.add(
      new C.PrimitiveCollection(),
    ) as Engine.PrimitiveCollection;
    const points = group.add(new C.PointPrimitiveCollection());
    const notes: Note[] = [];
    const labels = group.add(new C.LabelCollection({ scene }));
    const solid: Engine.GeometryInstance[] = [],
      glass: Engine.GeometryInstance[] = [];
    const visited = new Set<string>();
    function tube(
      s: Screen,
      a: Engine.Cartesian3,
      b: Engine.Cartesian3,
      radius: number,
      css: string,
      alpha: number,
      far: number,
    ) {
      const length = C.Cartesian3.distance(a, b);
      if (length < 0.001 || alpha <= 0) return;
      const midpoint = C.Cartesian3.midpoint(a, b, new C.Cartesian3());
      const tint = C.Color.fromCssColorString(css).withAlpha(alpha);
      const mesh = new C.GeometryInstance({
        id: s,
        modelMatrix: C.Transforms.eastNorthUpToFixedFrame(midpoint),
        geometry: new C.CylinderGeometry({
          length,
          topRadius: radius,
          bottomRadius: radius,
          slices: 16,
          vertexFormat: C.PerInstanceColorAppearance.VERTEX_FORMAT,
        }),
        attributes: {
          color: C.ColorGeometryInstanceAttribute.fromColor(tint),
          distanceDisplayCondition:
            new C.DistanceDisplayConditionGeometryInstanceAttribute(0, far),
        },
      });
      (alpha === 1 ? solid : glass).push(mesh);
    }
    const symbols = group.add(new C.BillboardCollection({ scene }));
    const glyphs = new Map<string, HTMLCanvasElement>();
    function siteIcon(
      code: string,
      position: Engine.Cartesian3,
      id: unknown,
      selected: boolean,
    ) {
      const shape = sampleShape(code);
      const key = "site-" + shape + selected;
      if (!glyphs.has(key))
        glyphs.set(
          key,
          screenGlyph(relief && selected ? "#ffdd53" : "#fff", false, shape),
        );
      const size = selected ? 16 : relief ? 11 : 8;
      symbols
        .add({
          position,
          id,
          width: size,
          height: size,
          disableDepthTestDistance: relief ? Infinity : 0,
        })
        .setImage(key, glyphs.get(key)!);
    }
    const connectors = group.add(new C.PolylineCollection());
    const guides = new Map<
      string,
      {
        a: Engine.Cartesian3;
        b: Engine.Cartesian3;
        top: number;
        bottom: number;
        highlight: boolean;
      }
    >();
    // The curtain marks the transect, not a concentration or water surface.
    if (p.visible && p.corridor?.size && !isolated && !focused) {
      const members = p.screens.filter((s) => p.corridor!.has(s.site_id));
      const low = Math.min(
        ...members.map((s) => s.bottom_m_ngvd29 + g.offsets[s.site_id]),
      );
      const high = Math.max(
        ...members.map(
          (s) => s.top_m_ngvd29 + s.top_ft * 0.3048 + g.offsets[s.site_id],
        ),
      );
      const base = pivot + (low - pivot) * p.scale;
      const top = pivot + (high - pivot) * p.scale;
      const positions = p.transect.map(([x, y]) =>
        C.Cartesian3.fromDegrees(x, y, top),
      );
      const yellow = C.Color.fromCssColorString("#ffdf72");
      group.add(
        new C.Primitive({
          geometryInstances: new C.GeometryInstance({
            geometry: C.WallGeometry.fromConstantHeights({
              positions,
              minimumHeight: base,
              maximumHeight: top,
              vertexFormat: C.PerInstanceColorAppearance.VERTEX_FORMAT,
            }),
            attributes: {
              color: C.ColorGeometryInstanceAttribute.fromColor(
                yellow.withAlpha(0.12),
              ),
            },
          }),
          asynchronous: false,
          allowPicking: false,
          appearance: new C.PerInstanceColorAppearance({
            translucent: true,
            closed: false,
            faceForward: true,
          }),
        }),
      );
      connectors.add({
        positions,
        width: 2,
        material: C.Material.fromType("Color", { color: yellow }),
      });
      for (const [i, text] of [
        [0, "A"],
        [positions.length - 1, "B"],
      ] as const)
        labels.add({
          text,
          position: positions[i],
          showBackground: true,
          fillColor: yellow,
          font: "bold 16px sans-serif",
        });
    }
    const dim = focused ? 0.4 : p.corridor ? 0.16 : 1;
    const active = (s: Screen) =>
      !focused && p.corridor
        ? p.corridor.has(s.site_id)
        : focused &&
          target &&
          s.longitude === target.longitude &&
          s.latitude === target.latitude;
    const bright = C.Material.fromType("Color", {
      color: C.Color.fromCssColorString("#a6fff5").withAlpha(0.95),
    });
    const brightDash = C.Material.fromType("PolylineDash", {
      color: C.Color.WHITE,
      dashLength: 10,
    });
    const casing = C.Material.fromType("Color", {
      color: C.Color.fromCssColorString("#bad6e6").withAlpha(
        (dim * p.alpha) / 100,
      ),
    });
    const guideLine = C.Material.fromType("PolylineDash", {
      color: C.Color.fromCssColorString("#c1dbe8").withAlpha(
        (dim * p.alpha) / 100,
      ),
      dashLength: 10,
    });
    const paths = new Map<string, Screen>();
    const shown = p.visible
      ? p.screens.filter((s) => {
          if (
            isolated &&
            (s.longitude !== target.longitude || s.latitude !== target.latitude)
          )
            return false;
          if (p.trends) return p.trends.has(s.interval_id);
          const result = p.results.get(s.interval_id)!;
          return (
            (result.value !== -2 || p.missing) &&
            (result.value !== -1 || p.censored)
          );
        })
      : [];
    // Co-located casings share one symbolic path to avoid stacking transparency.
    for (const s of shown) {
      if (p.pathMode === "chemistry" || !p.alpha) break;
      if (p.pathMode === "scientific" && s.site_type !== "W") continue;
      const key = [s.longitude, s.latitude].join();
      if ((paths.get(key)?.top_ft ?? -1) < s.top_ft) paths.set(key, s);
    }
    for (const s of shown) {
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
      const highlight = active(s);
      const intensity = highlight ? 1 : dim;
      const selected = s.interval_id === p.selected;
      const result = p.results.get(s.interval_id)!;
      const trend = p.trends?.get(s.interval_id);
      const css = trend?.color ?? result.color;
      const factor = trend ? 1.4 : result.factor;
      const center = C.Cartesian3.midpoint(a, b, new C.Cartesian3());
      if (paths.get([s.longitude, s.latitude].join()) === s && p.alpha > 0) {
        if (p.measured && p.pathMode === "scientific")
          tube(
            s,
            land,
            a,
            p.width * (highlight ? 0.42 : 0.26),
            highlight ? "#a6fff5" : "#b9d9eb",
            highlight ? 0.95 : (dim * p.alpha) / 100,
            2800,
          );
        else
          connectors.add({
            positions: [land, center],
            width: Math.max(1, 2.4 * p.width) + (highlight ? 2 : 0),
            material: highlight ? bright : casing,
            id: s,
            distanceDisplayCondition: new C.DistanceDisplayCondition(0, 2800),
          });
      }
      if (
        p.pathMode === "scientific" &&
        p.alpha > 0 &&
        ["M", "C", "D"].includes(s.site_type)
      ) {
        const key = [s.longitude, s.latitude, s.site_type].join();
        const guide = guides.get(key) ?? {
          a,
          b,
          top: s.top_m_ngvd29,
          bottom: s.bottom_m_ngvd29,
          highlight: !!active(s),
        };
        if (s.top_m_ngvd29 > guide.top) {
          guide.a = a;
          guide.top = s.top_m_ngvd29;
        }
        if (s.bottom_m_ngvd29 < guide.bottom) {
          guide.b = b;
          guide.bottom = s.bottom_m_ngvd29;
        }
        guides.set(key, guide);
      }
      if (p.measured)
        tube(
          s,
          a,
          b,
          p.width * factor * (selected ? 0.58 : 0.44),
          css,
          intensity * (!trend && result.value < 0 ? 0.63 : 1),
          2800,
        );
      const shape = sampleShape(s.site_type);
      const key = shape + css + selected + (trend?.symbol ?? "");
      if (!glyphs.has(key))
        glyphs.set(key, screenGlyph(css, selected, shape, trend?.symbol));
      const size =
        (selected ? 1.35 : 1) *
        (trend
          ? Math.max(5, p.width * 6 * factor)
          : Math.max(7, p.width * 7 * factor));
      const symbol = symbols.add({
        position: center,
        width: size,
        height: trend ? size * 1.65 : size,
        color: C.Color.WHITE.withAlpha(
          intensity * (!trend && result.value < 0 ? 0.72 : 1),
        ),
        distanceDisplayCondition: new C.DistanceDisplayCondition(
          p.measured && (trend || shape === "circle") ? 2800 : 0,
          40000,
        ),
        scaleByDistance: new C.NearFarScalar(400, 1.1, 5000, 0.55),
        translucencyByDistance: new C.NearFarScalar(1000, 1, 18000, 0.58),
        id: s,
      });
      symbol.setImage(key, glyphs.get(key)!);
      if (p.story && selected && !focused)
        labels.add({
          position: center,
          text: result.name + (trend ? "\n" + trend.label : ""),
          font: "13px sans-serif",
          showBackground: true,
          pixelOffset: new C.Cartesian2(trend ? 0 : 16, trend ? -42 : -16),
          horizontalOrigin: trend
            ? C.HorizontalOrigin.CENTER
            : C.HorizontalOrigin.LEFT,
          id: s,
        });
      if (
        !focused &&
        (!selected || unobstructed) &&
        (selected || p.labelMode === "Nearby wells")
      ) {
        const unit = gridUnit === "ft" ? 0.3048 : 1;
        const shift = navd ?? 0;
        const alt = (n: number) => ((n + shift) / unit).toFixed(2);
        const depth = (n: number) => +((n * 0.3048) / unit).toFixed(2);
        const value =
          result.value === -2
            ? "No result"
            : result.value === -1
              ? (result.limitText ?? "Below limit")
              : result.value + " µmol/L";
        notes.push({
          name: result.name,
          key: id,
          position: center,
          lines: selected
            ? [
                "Elevation · " +
                  alt(s.top_m_ngvd29) +
                  " to " +
                  alt(s.bottom_m_ngvd29) +
                  " " +
                  gridUnit,
                "Depth · " +
                  depth(s.top_ft) +
                  "–" +
                  depth(s.bottom_ft) +
                  " " +
                  gridUnit +
                  " below land",
                (result.value >= 0 ? "Peak " : "") + p.analyte + " · " + value,
                ...(trend ? [trend.label] : []),
              ]
            : undefined,
        });
      }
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
        if (p.opacity > 0 && p.markers) {
          const alt = relief
            ? elevation(s.longitude, s.latitude, true)
            : undefined;
          siteIcon(
            s.site_type,
            alt === undefined
              ? land
              : C.Cartesian3.fromDegrees(
                  s.longitude,
                  s.latitude,
                  pivot + (alt - pivot) * p.scale + 1,
                ),
            s,
            id === p.site,
          );
        }
      }
    }
    for (const { a, b, top, bottom, highlight } of guides.values()) {
      if (top > bottom)
        connectors.add({
          positions: [a, b],
          width: highlight ? 3.5 : 1.5,
          material: highlight ? brightDash : guideLine,
          distanceDisplayCondition: new C.DistanceDisplayCondition(0, 2800),
        });
    }
    for (const batch of [solid, glass]) {
      if (batch.length)
        group.add(
          new C.Primitive({
            geometryInstances: batch,
            asynchronous: false,
            appearance: new C.PerInstanceColorAppearance({
              closed: true,
              translucent: batch === glass,
            }),
          }),
        );
    }
    // Keep a locator for a filtered selection without drawing a result.
    if (!focused && p.split && p.visible && target && !shown.includes(target)) {
      const z = (target.top_m_ngvd29 + target.bottom_m_ngvd29) / 2;
      const position = C.Cartesian3.fromDegrees(
        target.longitude,
        target.latitude,
        pivot + (z + g.offsets[target.site_id] - pivot) * p.scale,
      );
      const result = p.results.get(target.interval_id)!;
      points.add({
        position,
        pixelSize: 14,
        color: C.Color.TRANSPARENT,
        outlineColor: C.Color.WHITE,
        outlineWidth: 2,
        id: target,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      });
      labels.add({
        position,
        text: p.trends
          ? "Outside trend display"
          : result.value === -1
            ? "Non-detect hidden"
            : "No result",
        font: "12px sans-serif",
        showBackground: true,
        pixelOffset: new C.Cartesian2(0, -24),
        id: target,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      });
    }
    let releaseTicks: (() => void) | undefined;
    if (showGrid && target) {
      const ticks: Engine.Label[] = [];
      const frame = C.Transforms.eastNorthUpToFixedFrame(
        C.Cartesian3.fromDegrees(
          target.longitude,
          target.latitude,
          pivot + (g.offsets[target.site_id] - pivot) * p.scale,
        ),
      );
      const at = (x: number, y: number, h: number) =>
        C.Matrix4.multiplyByPoint(
          frame,
          new C.Cartesian3(x, y, h * p.scale),
          new C.Cartesian3(),
        );
      const lines = group.add(new C.PolylineCollection());
      const material = C.Material.fromType("Color", {
        color: C.Color.fromCssColorString("#98dcf0").withAlpha(0.53),
      });
      const segment = (a: Engine.Cartesian3, b: Engine.Cartesian3) =>
        lines.add({ positions: [a, b], width: 1, material });
      const mid = (target.top_m_ngvd29 + target.bottom_m_ngvd29) / 2;
      // Depth is positive down from the selected site's surveyed land surface.
      const origin = depthGrid
        ? target.top_m_ngvd29 + target.top_ft * 0.3048
        : -(navd ?? 0);
      const metersPerUnit = gridUnit === "ft" ? 0.3048 : 1;
      const radius = Math.max(65, p.scale * 14);
      const spacing = Math.max(
        1,
        Math.round(radius / p.scale / 9 / metersPerUnit),
      );
      const step = spacing * metersPerUnit;
      const center = Math.round((mid - origin) / step) * spacing;
      const base = origin + center * metersPerUnit;
      const ceiling = depthGrid
        ? Math.min(base + 3 * step, origin)
        : base + 3 * step;
      const side = radius * 0.19;
      for (let i = -3; i <= 3; i++) {
        const h = base + i * step;
        const tick = (center + i * spacing) * (depthGrid ? -1 : 1);
        if (depthGrid && tick < 0) continue;
        segment(at(-side, side, h), at(side, side, h));
        segment(at(-side, -side, h), at(-side, side, h));
        ticks.push(
          labels.add({
            position: at(-side, side, h),
            text:
              (depthGrid && tick === 0 ? "Land · " : "") +
              tick +
              " " +
              gridUnit,
            backgroundColor:
              C.Color.fromCssColorString("#082736").withAlpha(0.93),
            font: "12px sans-serif",
            showBackground: true,
            fillColor: C.Color.ALICEBLUE,
          }),
        );
        segment(
          at((i * side) / 3, -side, base - 3 * step),
          at((i * side) / 3, side, base - 3 * step),
        );
        segment(
          at(-side, (i * side) / 3, base - 3 * step),
          at(side, (i * side) / 3, base - 3 * step),
        );
      }
      releaseTicks = scene.preRender.addEventListener(() => {
        let last: Engine.Cartesian2 | undefined;
        for (const tick of ticks) {
          const pos = scene.cartesianToCanvasCoordinates(tick.position);
          const visible =
            !!pos &&
            pos.y >= 0 &&
            pos.y <= scene.canvas.clientHeight &&
            (!last || Math.abs(pos.y - last.y) >= 23);
          if (tick.show !== visible) tick.show = visible;
          if (visible) last = pos;
        }
      });
      for (const [x, y] of [
        [-side, -side],
        [-side, side],
        [side, side],
      ])
        segment(at(x, y, base - 3 * step), at(x, y, ceiling));
    }
    if (p.visible && !isolated && p.markers && p.opacity > 0 && p.missing)
      for (const {
        id,
        type,
        xy: [x, y],
      } of p.surfaceSites) {
        const col = Math.floor(((x - g.west) * g.size) / (g.east - g.west));
        const row = Math.floor(((g.north - y) * g.size) / (g.north - g.south));
        const h = state.data[row * g.size + col];
        siteIcon(
          type,
          C.Cartesian3.fromDegrees(x, y, pivot + (h - pivot) * p.scale + 1),
          { site_id: id, interval_id: "" },
          id === p.site,
        );
      }
    const framingHeads = p.heads?.enabled && p.aim?.survey && p.labelMode === "Selected only";
    const clearNotes =
      !framingHeads && !p.story && p.labelMode !== "On hover" && host.current
        ? annotate(C, scene, host.current, p.labelMode, notes, () => undefined)
        : undefined;
    const unpin =
      focused && target && locator.current
        ? pinInterval(
            C,
            scene,
            locator.current!,
            midpoint(C, g, target, p.scale),
          )
        : undefined;
    scene.requestRender();
    return () => {
      releaseTicks?.();
      clearNotes?.();
      unpin?.();
      if (widget.isDestroyed()) return;
      scene.primitives.remove(group);
    };
  }, [
    state,
    p.scale,
    p.heads?.enabled,
    p.aim?.survey,
    p.labelMode,
    p.trends,
    p.results,
    p.screens,
    p.surfaceSites,
    p.alpha,
    p.width,
    p.pathMode,
    p.corridor,
    p.transect,
    p.measured,
    p.missing,
    p.censored,
    p.markers,
    relief,
    showGrid,
    unobstructed,
    depthGrid,
    navd,
    gridUnit,
    p.view,
    p.opacity > 0,
    p.water,
    p.selected,
    p.site,
    p.split,
    p.visible,
    p.levels,
    isolated,
    focused,
  ]);
  useEffect(() => {
    if (!state) return;
    const { C, widget, g } = state;
    const plan = !p.story && p.view === "Network";
    const angled = !p.story && p.view === "Oblique";
    let s = p.screens.find((s) => s.interval_id === p.selected);
    const surface = p.surfaceSites.find((a) => a.id === p.site);
    // A filter can remove the selected depth. Frame a remaining interval
    // without changing the actual selection or reverting to Overview.
    if (angled && !s && !surface) {
      s = p.screens.find((row) => row.site_id === p.site) ?? p.screens[0];
    }
    if (p.home) limit(false);
    const overview = p.view === "Network" || (!s && !surface);
    const z = s
      ? pivot +
        ((s.top_m_ngvd29 + s.bottom_m_ngvd29) / 2 +
          g.offsets[s.site_id] -
          pivot) *
          p.scale
      : 0;
    let center = plan
      ? C.Cartesian3.fromDegrees(-70.5535, 41.612, 0)
      : overview
        ? C.Cartesian3.fromDegrees(-70.544, 41.637, 0)
        : s
          ? C.Cartesian3.fromDegrees(s.longitude, s.latitude, z)
          : C.Cartesian3.fromDegrees(...surface!.xy, 0);
    const underground = p.view === "Underground" && !!s;
    if (opening) {
      const elevationM = elevation(...opening.xy, true) ?? pivot;
      center = C.Cartesian3.fromDegrees(
        ...opening.xy,
        pivot + (elevationM - pivot) * p.scale,
      );
    }
    const range = opening
      ? Math.max(
          230,
          Math.max(...dimensions(opening)) *
            logRange(opening, land.borings) *
            Math.max(
              1,
              widget.canvas.clientWidth /
                Math.max(1, widget.canvas.clientHeight),
            ),
          p.scale * 85,
        )
      : plan
        ? Math.max(
            11500,
            (8900 * widget.canvas.clientWidth) /
              Math.max(1, widget.canvas.clientHeight),
          )
        : angled && !overview
          ? Math.max(1500, 180 * p.scale)
          : overview
            ? 14500
            : underground
              ? Math.max(65, p.scale * 14)
              : twin
                ? Math.max(p.view === "Cutaway" ? 700 : 1200, 155 * p.scale)
                : Math.max(2200, 180 * p.scale);
    const { camera, scene } = widget;
    const controller = scene.screenSpaceCameraController;
    const canvas = scene.canvas;
    const defaultPitch = plan
      ? -C.Math.toRadians(overviewPitch)
      : angled
        ? -C.Math.toRadians(obliquePitch)
        : opening
          ? -0.94
          : overview
            ? -1.2
            : underground
              ? -0.07
              : twin
                ? -0.82
                : -0.6;
    const defaultHeading = plan
      ? 0
      : angled
        ? C.Math.toRadians(obliqueHeading)
        : 0.45;
    let heading = defaultHeading,
      pitch = defaultPitch,
      distance = range;
    let lastEye: Engine.Cartesian3 | undefined;
    let lastDirection: Engine.Cartesian3 | undefined;
    function draw() {
      const c = C.Cartographic.fromCartesian(center);
      pivotXY.current = [
        C.Math.toDegrees(c.longitude),
        C.Math.toDegrees(c.latitude),
      ];
      camera.cancelFlight();
      camera.lookAt(center, new C.HeadingPitchRange(heading, pitch, distance));
      camera.lookAtTransform(C.Matrix4.IDENTITY);
      lastEye = camera.positionWC.clone();
      lastDirection = camera.directionWC.clone();
      scene.requestRender();
    }
    // Only direct controls report back. Presets, restored views and incoming
    // MapLibre updates must not echo back or override saved map positions.
    function syncMap(previousRange: number) {
      if (underground && pivotXY.current)
        undergroundMove.current?.(pivotXY.current, Math.log2(previousRange / distance));
    }
    const home = center;
    trackDepth.current = (interval, scale) => {
      if (!underground) return;
      center = midpoint(C, g, interval, scale);
      draw();
    };
    let frame = 0;
    const stop = () => cancelAnimationFrame(frame);
    canvas.addEventListener("pointerdown", stop);
    canvas.addEventListener("wheel", stop);
    const pack = (v: Engine.Cartesian3) => [v.x, v.y, v.z];
    const bookmark = p.bookmark.current;
    bookmark.capture = () => ({
      position: pack(camera.positionWC),
      direction: pack(camera.directionWC),
      up: pack(camera.upWC),
      pivot: pack(center),
    });
    const cleanup = () => {
      if (p.story) previousShot.current = { center, distance, heading, pitch };
      bookmark.capture = undefined;
      stop();
      canvas.removeEventListener("pointerdown", stop);
      canvas.removeEventListener("wheel", stop);
      restore.current = null;
    };
    followMap.current = ({ xy, zoomFactor, spotlight, survey }, screen, scale = 1) => {
      stop();
      if (survey) {
        const sphere = C.BoundingSphere.fromPoints(headPoints(C, g.offsets, scale));
        center = sphere.center;
        pitch = -0.56;
        heading = 0.32;
        const frustum = camera.frustum as Engine.PerspectiveFrustum;
        const half = Math.atan(Math.tan(frustum.fovy! / 2) * Math.min(1, canvas.clientWidth / canvas.clientHeight));
        distance = sphere.radius * 1.06 / Math.sin(half);
        draw();
        return;
      }
      if (spotlight && screen) {
        if (!restore.current) {
          const saved = { center, heading, pitch, distance };
          const destination = camera.positionWC.clone();
          const orientation = {
            direction: camera.directionWC.clone(),
            up: camera.upWC.clone(),
          };
          restore.current = () => {
            stop();
            ({ center, heading, pitch, distance } = saved);
            camera.setView({ destination, orientation });
            scene.requestRender();
          };
        }
        // Fit a sphere around land surface and screen bottom in the narrower
        // dimension, including the current vertical exaggeration and UI margins.
        const height = screen.bottom_ft * 0.3048 * scale;
        const bottom =
          pivot +
          (screen.bottom_m_ngvd29 + g.offsets[screen.site_id] - pivot) * scale;
        const end = C.Cartesian3.fromDegrees(
          screen.longitude,
          screen.latitude,
          bottom + height / 2,
        );
        const start = camera.positionWC.clone();
        const direction = camera.directionWC.clone();
        const initial = C.Cartesian3.distance(start, center);
        const frustum = camera.frustum as Engine.PerspectiveFrustum;
        const half = Math.atan(
          Math.tan(frustum.fovy! / 2) *
            Math.min(1, canvas.clientWidth / canvas.clientHeight),
        );
        const range = Math.max(
          underground ? 65 : 220,
          (height * 0.72) / Math.sin(half),
        );
        const from = C.Cartesian3.add(
          start,
          C.Cartesian3.multiplyByScalar(direction, initial, new C.Cartesian3()),
          new C.Cartesian3(),
        );
        heading = camera.heading;
        pitch = camera.pitch;
        const begin = performance.now();
        const duration = matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 0
          : 550;
        const step = () => {
          const t = duration
            ? Math.min(1, (performance.now() - begin) / duration)
            : 1;
          const ease = t * t * (3 - 2 * t);
          center = C.Cartesian3.lerp(from, end, ease, new C.Cartesian3());
          distance = initial + (range - initial) * ease;
          draw();
          if (t < 1) frame = requestAnimationFrame(step);
        };
        step();
        return;
      }
      if (underground) {
        // Keep the pivot elevation (including exaggeration and manual vertical
        // panning) and local orbit angles, even when looking upward.
        const { height } = C.Cartographic.fromCartesian(center);
        center = C.Cartesian3.fromDegrees(...xy, height);
        distance = Math.max(5, Math.min(23000, distance * (zoomFactor ?? 1)));
        draw();
        return;
      }
      heading = camera.heading;
      pitch = Math.max(-1.53, Math.min(-0.04, camera.pitch));
      const next = C.Cartesian3.fromDegrees(...xy, 0);
      const current = C.Cartesian3.distance(camera.positionWC, center);
      distance =
        zoomFactor == null
          ? Math.max(300, Math.min(2200, current))
          : Math.max(5, Math.min(23000, current * zoomFactor));
      center = next;
      draw();
    };
    navigate.current = (turn, zoom, reset = false, tilt = 0, north = false) => {
      stop();
      const previousRange = distance;
      if (reset) {
        center = home;
        heading = defaultHeading;
        pitch = defaultPitch;
        distance = range;
      } else {
        // Only resync after native Cesium gestures. Reading world heading on
        // every step introduces drift relative to the pivot's local vertical.
        const V = C.Cartesian3;
        if (
          !underground &&
          (!V.equalsEpsilon(lastEye, camera.positionWC, 0, 1e-6) ||
            !V.equalsEpsilon(lastDirection, camera.directionWC, 0, 1e-12))
        ) {
          distance = V.distance(camera.positionWC, center);
          const ray = new C.Ray(camera.positionWC, camera.directionWC);
          center = C.Ray.getPoint(ray, distance);
          const local = C.Matrix4.inverseTransformation(
            C.Transforms.eastNorthUpToFixedFrame(center),
            new C.Matrix4(),
          );
          const dir = C.Matrix4.multiplyByPointAsVector(
            local,
            camera.directionWC,
            new V(),
          );
          heading = Math.atan2(dir.x, dir.y);
          pitch = Math.atan2(dir.z, Math.hypot(dir.x, dir.y));
        }
        heading = north ? 0 : heading + turn;
        if (tilt)
          pitch = Math.max(
            -C.Math.toRadians(88),
            Math.min(underground ? 1.5 : -0.04, pitch + tilt),
          );
        if (zoom !== 1)
          distance = Math.max(5, Math.min(23000, distance * zoom));
      }
      draw();
      if (reset || zoom !== 1) syncMap(previousRange);
    };
    // A cutaway gets a second camera setup when the terrain finishes loading.
    // Keep the saved pose pending until that setup so it wins over the preset.
    const pose = opening && land.loading ? undefined : bookmark.pending;
    if (pose) {
      bookmark.pending = undefined;
      const vec = (a: number[]) => new C.Cartesian3(a[0], a[1], a[2]);
      center = vec(pose.pivot);
      camera.cancelFlight();
      camera.setView({
        destination: vec(pose.position),
        orientation: { direction: vec(pose.direction), up: vec(pose.up) },
      });
      heading = camera.heading;
      pitch = camera.pitch;
      distance = C.Cartesian3.distance(camera.positionWC, center);
      scene.requestRender();
    } else if (p.story) {
      p.story.loaded(true);
      limit(false);
      const from = previousShot.current;
      const angle = 0.45 + Math.max(0, p.story.chapter) * 0.56;
      const finish = () => {
        center = home;
        distance = range;
        heading = angle;
        pitch = defaultPitch;
        draw();
      };
      if (
        !from ||
        p.story.chapter < 0 ||
        matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        finish();
      else {
        const span = C.Cartesian3.distance(from.center, home);
        let last = performance.now(),
          elapsed = 0;
        const animate = (now: number) => {
          if (story.current?.playing) elapsed += now - last;
          last = now;
          const t = Math.min(1, elapsed / 3800),
            u = t * t * (3 - 2 * t);
          center = C.Cartesian3.lerp(from.center, home, u, new C.Cartesian3());
          distance =
            from.distance * (1 - u) +
            range * u +
            Math.sin(Math.PI * u) * span * 0.55;
          heading = from.heading + (angle - from.heading) * u;
          pitch = from.pitch + (defaultPitch - from.pitch) * u;
          draw();
          if (t < 1) frame = requestAnimationFrame(animate);
        };
        if (p.story.playing) frame = requestAnimationFrame(animate);
        else finish();
      }
    } else draw();
    if (!underground) return cleanup;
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
      if (
        (e.buttons & 1) !== 0 &&
        !previous.shiftKey &&
        !(e.buttons & 6) &&
        !e.shiftKey
      ) {
        center = shiftPivot(
          C,
          scene,
          center,
          distance,
          previous.clientX - e.clientX,
          e.clientY - previous.clientY,
        );
        previous = e;
        draw();
        syncMap(distance);
        return;
      } else {
        heading -= (e.clientX - previous.clientX) * 0.006;
        pitch = Math.max(
          -1.5,
          Math.min(1.5, pitch + (e.clientY - previous.clientY) * 0.006),
        );
      }
      previous = e;
      draw();
    }
    function end() {
      previous = undefined;
    }
    function wheel(e: WheelEvent) {
      e.preventDefault();
      const next = Math.max(
        5,
        Math.min(
          23000,
          distance * Math.exp(Math.max(-0.4, Math.min(0.4, e.deltaY * 0.002))),
        ),
      );
      center = shiftPivot(
        C,
        scene,
        center,
        distance - next,
        e.offsetX - canvas.clientWidth / 2,
        canvas.clientHeight / 2 - e.offsetY,
      );
      const previousRange = distance;
      distance = next;
      draw();
      syncMap(previousRange);
    }
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", drag);
    canvas.addEventListener("lostpointercapture", end);
    canvas.addEventListener("wheel", wheel, { passive: false });
    return () => {
      cleanup();
      if (!widget.isDestroyed()) controller.enableInputs = true;
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", drag);
      canvas.removeEventListener("lostpointercapture", end);
      canvas.removeEventListener("wheel", wheel);
    };
    // Only Underground tracks the selected depth. Keep the free camera and
    // its navigation pivot until an explicit preset, search or reset.
  }, [
    state,
    p.focus,
    p.view,
    p.view === "Underground" || twin ? p.scale : null,
    twin && !opening ? p.selected : null,
    opening,
    opening ? relief : null,
    opening ? land.loading : null,
  ]);
  useEffect(() => {
    if (!p.story && p.view === "Underground" && target && !p.aim?.spotlight)
      trackDepth.current(target, p.scale);
  }, [p.selected]);
  useEffect(() => {
    if (!p.aim?.spotlight) restore.current = null;
    if (state && p.aim) followMap.current(p.aim, target, p.scale);
  }, [state, p.aim]);
  return (
    <>
      <div id={p.story ? "storyEarth" : "earth"} ref={host} />
      {focused && target && result && (
        <>
          {p.labelMode !== "Off" && p.labelMode !== "On hover" && (
            <div className="focusPin" ref={locator} hidden>
              <div className="focusCard">
                <strong>{result.name}</strong>
                <span>
                  Depth · {target.top_ft}–{target.bottom_ft} ft below land
                </span>
                <span>
                  Elevation · {target.top_m_ngvd29.toFixed(2)} to{" "}
                  {target.bottom_m_ngvd29.toFixed(2)} m NGVD29
                </span>
                <b>
                  {p.trends ? (
                    (p.trends.get(target.interval_id)?.label ??
                    "Outside trend display")
                  ) : (
                    <>
                      {result.value >= 0 && "Peak "}{p.analyte} ·{" "}
                      {result.value === -2
                        ? "No result"
                        : result.value === -1
                          ? (result.limitText ?? "Below limit")
                          : result.value + " µmol/L"}
                    </>
                  )}
                </b>
              </div>
            </div>
          )}
          <button
            className="exitFocus"
            onClick={exit}
            title="Return to previous view (Esc)"
          >
            Exit focus
          </button>
        </>
      )}
      <div className="identify" ref={tip} hidden />
      <div className="orientation">
        {p.story && p.split && "3D · " + p.view}
        {p.heads?.enabled && !p.story ? (
          <small className="headKey">27 Sep 1995 · Estimated head · {p.heads.step} ft contours · NGVD 29</small>
        ) : !p.story && (
          <small className="cameraHint">
            Drag to pan · Right-drag to orbit
          </small>
        )}
        <span ref={heading}>↑ N</span>
        {p.trends && (
          <div className="gridReference">
            {p.rate ? "Sen’s slope · µmol/L/year" : "Trend direction"} ·{" "}
            {p.trends.size} intervals
          </div>
        )}
        {!focused &&
          target &&
          p.visible &&
          !p.story &&
          p.labelMode !== "Off" &&
          p.labelMode !== "On hover" &&
          (!showGrid || depthGrid) && (
            <div className="noteDatum">
              Elevation · {navd === undefined ? "NGVD29" : "NAVD88"}
            </div>
          )}
        {showGrid && (
          <div className="gridReference">
            {depthGrid
              ? `Depth below ground at well (${gridUnit})`
              : `Elevation (${gridUnit} ${navd === undefined ? "NGVD29" : "NAVD88"})`}
          </div>
        )}
      </div>
      {state && !p.story && (
        <Navigation
          move={(turn, factor, tilt, north) =>
            navigate.current(turn, factor, false, tilt, north)
          }
        />
      )}
      {state && (
        <nav aria-label="3D camera" className="orbit">
          {p.story && (
            <>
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
              <button
                title="Zoom in"
                onClick={() => navigate.current(0, 1 / 1.4)}
              >
                <Plus />
              </button>
              <button
                title="Reset camera"
                onClick={() => {
                  p.clearFocus();
                  navigate.current(0, 1, true);
                }}
              >
                <Crosshair />
                Reset
              </button>
            </>
          )}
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
