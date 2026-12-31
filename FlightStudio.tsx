import { Science } from "./Science";
import {FlightPresets,presets,type Preset} from "./FlightPresets";
import {addCurtain} from "./ChlorideCurtain";
import {makeField} from "./ChlorideLayer";
import { paintHalos, type HaloPoint } from "./flightHalos";
import { FlightTarget, projectTarget } from "./FlightTarget";
import { FlightRibbon } from "./FlightRibbon";
import { useEffect, useRef, useState, useMemo } from "react";
import { createPortal, flushSync } from "react-dom";
import * as maplibre from "maplibre-gl";
import {
  Plane,
  Route,
  RotateCcw,
  Pause,
  Play,
  X,
  Crosshair,
} from "lucide-react";
import { loadEngine, type Screen } from "./Globe";
import { projectPoints, type XY } from "./sectionData";
import "./flight.css";
import { FlightLibrary } from "./FlightLibrary";
import { useLand, ensureLand, elevation } from "./Land";
import { ft, intervalHeight } from "./vertical";
type Reading = {
  sampled: string;
  sample_time: string | null;
  sample_id: string;
  reported: string;
  qualifier: string | null;
  mdl?: string | null;
  reporting_limit: string | number | null;
  concentration: number | null;
};

type Observation = Screen & {
  navd?: number;
  name: string;
  color: string;
  band: number;
  sample: Reading;
  history: Reading[];
};
type Props = {
  scale: { label: string; color: string }[];
  title: string;
  compounds?: string[];
  presetScale?: Props["scale"];
  observations: (demo: boolean, compound: string, preset:boolean) => Observation[];
  close: () => void;
};
const pfasRoute: XY[] = [
  [-70.51457881562955, 41.635791402491115],
  [-70.51291814582606, 41.63625005620756],
  [-70.512063743246, 41.63665475066325],
  [-70.51126950986173, 41.63721232969108],
  [-70.51010222746363, 41.6370144790683],
  [-70.50854986221255, 41.637670983407524],
  [-70.50776766266742, 41.63827352848599],
  [-70.50745478284938, 41.638759161832816],
  [-70.50757512124093, 41.63953257790368],
];
const demoRoute: XY[] = [
  [-70.5391042, 41.635544],
  [-70.5464701, 41.6401725],
];

// Round only interior corners. Use the same sampled path for display, stationing and flight.
function roundedPath(vertices: XY[]): XY[] {
  const mix = (a: XY, b: XY, t: number): XY => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
  ];
  return vertices.flatMap((p, i): XY[] => {
    const prev = vertices[i - 1],
      next = vertices[i + 1];
    if (!prev || !next) return [p];
    const dist = (q: XY) =>
      maplibre.LngLat.convert(p).distanceTo(maplibre.LngLat.convert(q));
    const radius = Math.min(35, dist(prev) * 0.35, dist(next) * 0.35);
    if (!radius) return [p];
    const a = mix(p, prev, radius / dist(prev)),
      b = mix(p, next, radius / dist(next));
    return Array.from({ length: 13 }, (_, j) => {
      const t = j / 12;
      return mix(mix(a, p, t), mix(p, b, t), t);
    });
  });
}
function route(
  vertices: XY[],
  data: Observation[],
  value: number,
  depth: boolean,
  smooth: boolean,
  pfas: boolean,
) {
  const path = smooth ? roundedPath(vertices) : vertices;
  const { length, rows } = projectPoints(path, data);
  const level = (xy: XY) =>
    depth ? (elevation(...xy) ?? NaN) - value * ft : value;
  const covered = path.every((xy) => Number.isFinite(level(xy)));
  const height = (p: Observation) =>
    p.navd ?? (depth ? (intervalHeight(p)?.top ?? NaN) : p.top_m_ngvd29);
  const center = (p: Observation) =>
    height(p) + (p.bottom_m_ngvd29 - p.top_m_ngvd29) / 2;
  const gap = (p: Observation) =>
    Math.abs(center(p) - level([p.longitude, p.latitude]));
  let total = 0;
  const nodes = path.map((xy, i) => {
    if (i)
      total += maplibre.LngLat.convert(xy).distanceTo(
        maplibre.LngLat.convert(path[i - 1]),
      );
    return { xy, at: total };
  });
  function at(d: number): XY {
    const i = nodes.findIndex((n) => n.at >= d);
    if (i < 0) return path[path.length - 1];
    if (!i) return path[0];
    const a = nodes[i - 1],
      b = nodes[i],
      f = (d - a.at) / (b.at - a.at);
    return [
      a.xy[0] + f * (b.xy[0] - a.xy[0]),
      a.xy[1] + f * (b.xy[1] - a.xy[1]),
    ];
  }

  const near = rows.filter(
    (p) => p.offset <= 100 && Number.isFinite(center(p)),
  );
  const delta = (p: (typeof near)[number]) =>
    Math.abs(center(p) - level(at(p.station)));
  const choices = covered
    ? near
        .filter((p) => p.offset <= 25 && delta(p) <= (pfas ? 5 : 2))
        .sort((a, b) => delta(a) - delta(b) || a.offset - b.offset)
    : [];
  const unique = new Map<string, (typeof choices)[number]>();
  for (const p of choices) {
    const key = p.longitude + "," + p.latitude;
    if (!unique.has(key)) unique.set(key, p);
  }
  const stops = [...unique.values()].sort((a, b) => a.station - b.station);

  const altitude = (m: number) => level(at(m));
  const fallback = new Set(pfas ? stops.filter(p => delta(p) > 2) : []);
  function fallbackLabel(p: (typeof near)[number]) {
    if (!fallback.has(p)) return "";
    const dz = center(p) - altitude(p.station);
    return `Nearest measured sample · ${Math.abs(dz).toFixed(2)} m ${dz < 0 ? "below" : "above"} flight`;
  }
  // Ease the viewing angle toward deeper or shallower fallback samples.
  // Blend overlapping approaches without changing flight height or heading.
  function pitch(m: number) {
    const ease = (v: number) => {
      const t = Math.max(0, Math.min(1, v));
      return t * t * (3 - 2 * t);
    };
    let bias = 0;
    for (const p of fallback) {
      const ahead = p.station - m;
      if (ahead <= 0 || ahead >= 75) continue;
      bias += Math.sign(center(p) - altitude(p.station)) *
        ease((75 - ahead) / 45) * ease(ahead / 18);
    }
    return -0.07 + 0.22 * Math.max(-1, Math.min(1, bias));
  }
  return {
    campaign: vertices === demoRoute && !depth ? rows : null,
    pitch,
    fallbackLabel,
    length,
    vertices,
    pfas,
    units: pfas ? "ng/L" : "µmol/L",
    datum: pfas || depth ? "NAVD88" : "NGVD29",
    near,
    stops,
    at,
    path,
    z: value,
    depth,
    covered,
    altitude,
    center,
    height,
    gap,
    nodes,
  };
}
export type Trip = ReturnType<typeof route>;
function fit(map: maplibre.Map, path: XY[]) {
  if (path.length < 2) return;
  const bounds = new maplibre.LngLatBounds();
  for (const p of path) bounds.extend(p);
  map.fitBounds(bounds, {
    padding: Math.min(46, map.getContainer().clientHeight / 5),
    maxZoom: 17,
    duration: 0,
  });
}
type Tracker = {
  current: ((xy: XY, sample?: Observation) => void) | undefined;
};
function Plan({
  trip,
  data,
  draw,
  playing,
  add,
  position,
}: {
  position: Tracker;
  add: (xy: XY) => void;
  trip: Trip;
  data: Observation[];
  draw: boolean;
  playing: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<maplibre.Map>();
  const [error, fail] = useState(false);
  useEffect(() => {
    const m = new maplibre.Map({
      container: ref.current!,
      center: trip.pfas ? [-70.51, 41.638] : [-70.5428, 41.638],
      zoom: 13.5,
      maxBounds: [
        [-70.68, 41.51],
        [-70.41, 41.79],
      ],
      attributionControl: false,
      style: {
        version: 8,
        sources: {
          aerial: {
            type: "raster",
            tiles: [
              "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
            attribution: "Esri · World Imagery",
          },
        },
        layers: [
          {
            id: "base",
            type: "background",
            paint: { "background-color": "#18384b" },
          },
          {
            type: "raster",
            id: "image",
            source: "aerial",
            paint: { "raster-opacity": 0.79 },
          },
        ],
      },
    });
    m.addControl(new maplibre.AttributionControl({ compact: true }));
    m.addControl(new maplibre.NavigationControl({ showCompass: false }));
    m.doubleClickZoom.disable();
    m.on("error", () => fail(true));
    m.on("style.load", () => {
      for (const name of ["points", "path"])
        m.addSource(name, {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
      m.addLayer({
        id: "network",
        type: "circle",
        source: "points",
        paint: {
          "circle-radius": 4,
          "circle-color": ["get", "color"],
          "circle-stroke-color": "#fff",
          "circle-stroke-width": 1,
        },
      });
      for (const [id, width, color] of [
        ["shadow", 7, "#082336"],
        ["track", 3, "#5bffe5"],
      ] as const)
        m.addLayer({
          id,
          type: "line",
          source: "path",
          paint: { "line-width": width, "line-color": color },
        });
      setMap(m);
    });
    const resize = new ResizeObserver(() => m.resize());
    resize.observe(ref.current!);
    return () => {
      resize.disconnect();
      m.remove();
    };
  }, []);
  useEffect(() => {
    if (!map) return;
    const { path } = trip;
    const line = map.getSource("path") as maplibre.GeoJSONSource;
    line.setData({
      type: "LineString",
      coordinates: path.length >= 2 ? path : [],
    });
    const points = map.getSource("points") as maplibre.GeoJSONSource;
    points.setData({
      type: "FeatureCollection",
      features: [...data]
        .map((s) => ({ s, gap: trip.gap(s) }))
        .sort((a, b) => b.gap - a.gap)
        .map(({ s }) => ({
          type: "Feature",
          properties: { color: s.color },
          geometry: { type: "Point", coordinates: [s.longitude, s.latitude] },
        })),
    });
    const labels = trip.vertices.map((xy, i) => {
      const el = document.createElement("div");
      el.className = "flPin";
      el.textContent =
        i === 0 ? "A" : i === trip.vertices.length - 1 ? "B" : String(i + 1);
      return new maplibre.Marker({ element: el }).setLngLat(xy).addTo(map);
    });
    map.resize();
    if (!draw || path.some((p) => !map.getBounds().contains(p))) fit(map, path);
    const refit = () => {
      if (!draw) fit(map, path);
    };
    map.on("resize", refit);
    const click = (e: maplibre.MapMouseEvent) => {
      if (draw) add(e.lngLat.toArray());
    };
    map.on("click", click);
    map.getCanvas().style.cursor = draw ? "crosshair" : "";
    return () => {
      map.off("resize", refit);
      map.off("click", click);
      labels.forEach((l) => l.remove());
    };
  }, [map, trip, draw, data, playing]);
  useEffect(() => {
    if (!map || !playing) return;
    const el = document.createElement("div");
    el.className = "flTracker";
    const marker = new maplibre.Marker({ element: el })
      .setLngLat(trip.path[0])
      .addTo(map);
    const halo = document.createElement("div");
    halo.className = "flHalo";
    const focus = new maplibre.Marker({ element: halo })
      .setLngLat(trip.path[0])
      .addTo(map);
    position.current = (xy, sample) => {
      halo.hidden = !sample;
      if (sample) focus.setLngLat([sample.longitude, sample.latitude]);
      marker.setLngLat(xy);
    };
    return () => {
      position.current = undefined;
      marker.remove();
      focus.remove();
    };
  }, [map, playing, trip]);
  return (
    <div className="flPlan">
      <div ref={ref} className="flMap" />
      {error && <span className="flNotice">Some imagery unavailable</span>}
      {draw && (
        <span className="flHint">
          Click to place {trip.path.length ? "another waypoint" : "the start"} ·
          Drag to pan
        </span>
      )}
    </div>
  );
}
function Cockpit({
  preset,
  scale,
  trip,
  title,
  position,
  back,
  slow,
  cruise,
  setCruise,
  setSlow,
}: {
  preset?: Preset;
  scale: Props["scale"];
  slow: boolean;
  cruise: number;
  setCruise: (v: number) => void;
  setSlow: (v: boolean) => void;
  trip: Trip;
  title: string;
  position: Tracker;
  back: () => void;
}) {
  const canCurtain = !!trip.campaign && title === "Chloride";
  const [curtain, setCurtain] = useState(canCurtain && preset==="curtain");
  const [alpha, setAlpha] = useState(55);
  const [sideDistance,setSideDistance]=useState(170);
  const offsetRef=useRef(sideDistance);
  offsetRef.current=sideDistance;
  const curtainState = useRef(0);
  curtainState.current = canCurtain && curtain ? alpha : 0;
  const haloCanvas = useRef<HTMLCanvasElement>(null);
  const [halos, setHalos] = useState(preset==="glow");
  const [intensity, setIntensity] = useState(65);
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false),
    [error, fail] = useState(false);
  const running = useRef(true),
    distance = useRef(0),
    speed = useRef(cruise);
  const auto = useRef(slow);
  speed.current = cruise;
  auto.current = slow;
  const [pinned, pin] = useState<Trip["near"][number]>();
  const chosen = useRef(pinned);
  function select(p?: typeof pinned) {
    chosen.current = p;
    pin(p);
  }
  function inspect(p: Trip["near"][number]) {
    toggle(false);
    select(p);
  }

  const [playing, play] = useState(true),
    [d, update] = useState(0);
  const toggle = (on: boolean) => {
    if (on) select();
    running.current = on;
    play(on);
  };
  const seek = (m: number) => {
    select();
    distance.current = m;
    update(m);
  };
  const restart = () => {
    seek(0);
    toggle(true);
  };
  const { length, at, z, stops } = trip;

  const [featured, feature] = useState<typeof pinned>();
  const ahead = stops.findIndex((p) => p.station > d);
  const nearest = (m: number) =>
    stops.reduce(
      (best, p) => Math.min(best, Math.abs(p.station - m)),
      Infinity,
    );
  const factor = (m: number) =>
    Math.min(1, 0.3 + Math.max(0, nearest(m) - 10) * 0.035);
  const card = pinned ?? featured;
  const [projection, track] = useState<ReturnType<typeof projectTarget>>();
  const current = stops.findIndex(
    (p) => p.longitude === card?.longitude && p.latitude === card?.latitude,
  );
  const nextIndex = !card
    ? ahead
    : current < 0
      ? stops.findIndex((p) => p.station > card.station)
      : current + 1;
  const previousIndex =
    current >= 0
      ? current - 1
      : nextIndex < 0
        ? stops.length - 1
        : nextIndex - 1;
  function jump(index: number) {
    const p = stops[index];
    if (!p) return;
    toggle(false);
    seek(Math.max(0, p.station - 24));
    select(p);
  }
  useEffect(() => {
    let cancelled = false,
      frame = 0,
      dispose = () => {};
    loadEngine()
      .then((C) => {
        if (cancelled) return;
        const widget = new C.CesiumWidget(host.current!, {
          globe: false,
          baseLayer: false,
          skyBox: false,
          skyAtmosphere: false,
          scene3DOnly: true,
          useDefaultRenderLoop: false,
          msaaSamples: 1,
        });
        dispose = () => widget.destroy();
        const scene = widget.scene;
        scene.screenSpaceCameraController.enableInputs = false;
        scene.backgroundColor = C.Color.fromCssColorString("#092233");
        const points = scene.primitives.add(
          new C.PointPrimitiveCollection(),
        ) as import("cesium").PointPrimitiveCollection;
        const lines = scene.primitives.add(
          new C.PolylineCollection(),
        ) as import("cesium").PolylineCollection;
        const pos = (xy: XY, h: number) =>
          C.Cartesian3.fromDegrees(...xy, h * 3);
        const color = (css: string) => C.Color.fromCssColorString(css);
        const line = (
          positions: import("cesium").Cartesian3[],
          css: string,
          width: number,
        ) =>
          lines.add({
            positions,
            width,
            material: C.Material.fromType("Color", { color: color(css) }),
          });
        const glowPoints: HaloPoint[] = [];
        let painted: HTMLCanvasElement | null = null;
        const wells = new Set<string>();
        const bottoms = new Map<string, number>();
        for (const p of trip.near) {
          const key = [p.longitude, p.latitude].join(",");
          bottoms.set(
            key,
            Math.min(
              bottoms.get(key) ?? Infinity,
              trip.height(p) + p.bottom_m_ngvd29 - p.top_m_ngvd29,
            ),
          );
        }
        for (const p of trip.near) {
          const xy: XY = [p.longitude, p.latitude],
            key = xy.join(",");
          if (!wells.has(key)) {
            wells.add(key);
            line(
              [
                pos(xy, trip.height(p) + p.top_ft * ft),
                pos(xy, bottoms.get(key)!),
              ],
              "#81b2c588",
              2,
            );
          }
          const xyz = pos(xy, trip.center(p));
          glowPoints.push({
            world: xyz,
            color: p.color,
            strength: p.sample.concentration == null ? null :
              scale.length > 2 ? p.band / (scale.length - 2) : 0.5,
          });
          points.add({
            id: p,
            position: xyz,
            color: color(p.color),
            outlineWidth: 1,
            outlineColor: C.Color.WHITE,
            pixelSize: 14,
            scaleByDistance: new C.NearFarScalar(5, 1.6, 320, 0.38),
          });
        }
        const pick = new C.ScreenSpaceEventHandler(scene.canvas);
        pick.setInputAction(
          ({ position }: { position: import("cesium").Cartesian2 }) => {
            const hit = scene
              .drillPick(position, 5)
              .find((o) => o.id?.interval_id)?.id;
            if (hit?.interval_id) inspect(hit);
          },
          C.ScreenSpaceEventType.LEFT_CLICK,
        );
        dispose = () => {
          pick.destroy();
          widget.destroy();
        };
        const marks = new Set(trip.nodes.map((n) => n.at));
        if (trip.depth) for (let m = 0; m < length; m += 3) marks.add(m);
        const levels = Array.from(marks).sort((a, b) => a - b);
        line(
          levels.map((m) => pos(at(m), trip.altitude(m) - 1.3)),
          "#62eddb",
          3,
        );
        const floor =
          levels.reduce((v, m) => Math.min(v, trip.altitude(m)), Infinity) - 4;
        for (let m = 0; m < length; m += 10)
          points.add({
            position: pos(at(m), trip.altitude(m) - 1.3),
            color: C.Color.WHITE,
            pixelSize: m % 50 ? 4 : 8,
          });
        // A faint reference grid below the route provides motion cues in gaps.
        const origin = trip.path[0];
        const grid = (x: number, y: number) =>
          pos([origin[0] + x / 83100, origin[1] + y / 111200], floor);
        const xs = trip.path.map(
            (q) => Math.round(((q[0] - origin[0]) * 83100) / 20) * 20,
          ),
          ys = trip.path.map(
            (q) => Math.round(((q[1] - origin[1]) * 111200) / 20) * 20,
          );
        const x0 = Math.min(...xs) - 160,
          x1 = Math.max(...xs) + 160,
          y0 = Math.min(...ys) - 160,
          y1 = Math.max(...ys) + 160;
        for (let x = x0; x < x1; x += 20)
          line([grid(x, y0), grid(x, y1)], "#33779068", 1);
        for (let y = y0; y < y1; y += 20)
          line([grid(x0, y), grid(x1, y)], "#33779068", 1);
        // Keep route qualification and slowdown independent of camera visibility.
        const candidates = stops.map((p) => ({
          p,
          world: pos([p.longitude, p.latitude], trip.center(p)),
        }));
        let held: typeof pinned;
        function forwardSample(el: HTMLDivElement, m: number) {
          const r = el.getBoundingClientRect();
          const blockers = Array.from(
            el.parentElement!.querySelectorAll(
              ".flControls, .flBadge, .flVelocity",
            ),
            (node) => node.getBoundingClientRect(),
          );
          let passing: typeof pinned;
          for (const { p, world } of candidates) {
            const lead = p.station - m;
            if (lead <= 0 || lead > 400 || (held && p.station < held.station))
              continue;
            const q = projectTarget(scene, world, p.interval_id);
            const { x, y } = q;
            if (
              q.behind ||
              q.clipped ||
              x == null ||
              y == null ||
              Math.min(x, y, r.width - x, r.height - y) < 24 ||
              blockers.some(
                (b) =>
                  r.left + x > b.left - 24 &&
                  r.left + x < b.right + 24 &&
                  r.top + y > b.top - 24 &&
                  r.top + y < b.bottom + 24,
              )
            )
              continue;
            // Stops are ordered by route distance. Keep the first visible
            // PFAS location until passed or no longer safely visible.
            if (trip.pfas || lead > 5) return p;
            passing ??= p;
          }
          return passing;
        }
        let wall: ReturnType<typeof addCurtain> | undefined;
        let priorAlpha = 0, priorSide=0;
        let lastStation = -1,
          last = 0,
          priorPick: typeof pinned,
          previous = -1,
          width = 0,
          height = 0;
        function tick(now: number) {
          try {
            const dt = last ? Math.min(0.15, (now - last) / 1000) : 0;
            last = now;
            const m = (distance.current = Math.min(
              length,
              distance.current +
                (running.current && !document.hidden
                  ? dt *
                    speed.current *
                    (auto.current ? factor(distance.current) : 1)
                  : 0),
            ));
            if (m === length && running.current) toggle(false);
            const el = host.current!;
            const opacity=curtainState.current;
            if (
              opacity!==priorAlpha || (opacity>0 && priorSide!==offsetRef.current) ||
              m !== previous ||
              priorPick !== chosen.current ||
              width !== el.clientWidth ||
              height !== el.clientHeight
            ) {
              previous = m;
              priorPick = chosen.current;
              width = el.clientWidth;
              height = el.clientHeight;
              const xy = at(m),
                a = at(Math.max(0, m - 12)),
                b = at(Math.min(length, m + 12));
              const heading = Math.atan2(
                (b[0] - a[0]) * Math.cos((xy[1] * Math.PI) / 180),
                b[1] - a[1],
              );
              widget.resize();
              if (!!opacity!==!!priorAlpha) held=undefined;
              if(opacity && !wall) wall=addCurtain(C,scene,trip,makeField(trip),pos);
              if(wall){
                wall.primitive.show=opacity>0;
                wall.material.uniforms.color.alpha=opacity/100;
              }
              priorAlpha=opacity;
              // A forward camera on the centerline sees only the edge of the section.
              // Keep stationing on the route and track alongside it in curtain mode.
              const side=offsetRef.current;
              priorSide=side;
              const backtrack=side*.24;
              const east=side*Math.cos(heading)-backtrack*Math.sin(heading);
              const north=-side*Math.sin(heading)-backtrack*Math.cos(heading);
              if(opacity) widget.camera.setView({
                destination:pos([xy[0]+east/83100,xy[1]+north/111195],-5+side*.09),
                orientation:{heading:heading-Math.PI/2+.46,pitch:-.23,roll:0},
              });
              else widget.camera.setView({
                destination: pos(xy, trip.altitude(m)),
                orientation: { heading, pitch: trip.pitch(m), roll: 0 },
              });
              widget.render();
              painted = null;
              if (
                m !== lastStation &&
                (m < lastStation || m - lastStation > 3.01 || !running.current)
              )
                held = undefined;
              lastStation = m;
              held = chosen.current ? undefined : forwardSample(el, m);
              const p = chosen.current ?? held;
              const target = p
                ? projectTarget(
                    scene,
                    pos([p.longitude, p.latitude], trip.center(p)),
                    p.interval_id,
                  )
                : undefined;
              position.current?.(xy, p);
              // Commit the card and target before the new Cesium frame paints.
              flushSync(() => {
                feature(chosen.current ? undefined : p);
                track(target);
                update(m);
                setReady(true);
              });
            }
            const canvas = haloCanvas.current;
            if (canvas && canvas !== painted) {
              paintHalos(canvas, scene, glowPoints);
              painted = canvas;
            }
            frame = requestAnimationFrame(tick);
          } catch {
            fail(true);
          }
        }
        frame = requestAnimationFrame(tick);
      })
      .catch(() => {
        if (!cancelled) fail(true);
      });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      dispose();
    };
  }, [trip]);
  return (
    <>
      <div className="flCockpit">
        <div ref={host} className="flScene" />
        {halos && <canvas className="flGlow" aria-hidden="true" ref={haloCanvas} style={{opacity: intensity / 100}} />}
        <div className="flBadge">
          {trip.depth
            ? z +
              " ft below terrain · " +
              trip.altitude(d).toFixed(1) +
              " m NAVD88"
            : z + " m " + trip.datum}{" "}
          · 3× vertical{curtain && " · Side view"}
        </div>
        {(!ready || error) && (
          <div className="flMessage">
            {error
              ? "3D unavailable. Check WebGL or reload."
              : "Preparing underground view…"}
          </div>
        )}
        <div className="flVelocity">
          {playing
            ? (cruise * (slow ? factor(d) : 1)).toFixed(1) + " m/s"
            : "Paused"}
          {playing && slow && factor(d) < 1 ? " · Slowing near well" : ""}
        </div>
        <div className="flControls">
          <button onClick={back}>Edit route</button>
          <button aria-label="Restart flight" onClick={restart}>
            <RotateCcw size={16} />
          </button>
          <button
            className="flPrimary"
            aria-label={playing ? "Pause flight" : "Play flight"}
            onClick={() => (d === length ? restart() : toggle(!playing))}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <input
            aria-label="Flight distance"
            type="range"
            min="0"
            max={length}
            step="any"
            value={d}
            onChange={(e) => {
              toggle(false);
              seek(+e.target.value);
            }}
          />
          <span>
            {Math.round(d)} / {Math.round(length)} m
          </span>
          <select
            aria-label="Flight speed"
            value={cruise}
            onChange={(e) => setCruise(+e.target.value)}
          >
            {[5, 10, 20].map((v) => (
              <option key={v} value={v}>
                {v} m/s
              </option>
            ))}
          </select>
        </div>
      </div>
      <FlightRibbon
        preset={preset}
        scale={scale}
        trip={trip}
        distance={d}
        title={title}
        card={card}
        inspect={inspect}
        scrub={(m) => {
          toggle(false);
          seek(m);
        }}
      />
      {ready && !error && card && projection?.id === card.interval_id && (
        <FlightTarget
          key={card.interval_id}
          point={projection}
          value={card.sample.reported}
          units={trip.units}
        />
      )}
      <aside className="flPanel">
        <div className="flRow">
          <button
            disabled={!stops[previousIndex]}
            onClick={() => jump(previousIndex)}
          >
            ← Previous
          </button>
          <button disabled={!stops[nextIndex]} onClick={() => jump(nextIndex)}>
            Next →
          </button>
        </div>
        <div className="flRow">
        <button
          className="flAuto"
          aria-pressed={slow}
          onClick={() => setSlow(!slow)}
        >
          Slow near wells {slow ? "✓" : "+"}
        </button>
        <button aria-pressed={halos} aria-label="Concentration halos"
          title="Experimental · Highlight detected concentrations"
          onClick={() => setHalos(!halos)}>
          Halos {halos ? "✓" : "+"}
        </button>
        </div>
        {canCurtain && <>
          <button className="flCurtain" aria-pressed={curtain} onClick={()=>setCurtain(!curtain)}>3D chloride curtain {curtain?"✓":"+"}</button>
          {curtain && <div className="flGlowSettings">
            <label>Curtain opacity<input aria-label="Curtain opacity" type="range" min={10} max={90} value={alpha} onChange={e=>setAlpha(e.target.valueAsNumber)}/><output>{alpha}%</output></label>
            <label>Side distance<input aria-label="Side distance" type="range" min={90} max={300} step={10} value={sideDistance} onChange={e=>setSideDistance(e.target.valueAsNumber)}/><output>{sideDistance} m</output></label>
            <div className="clBar"><span>≤100 <i/> ≥1,500 µmol/L</span></div>
            Experimental estimate · White 500 · Dark 1,000 µmol/L<br/>
            Route cursor on map · Gaps lack support
          </div>}
        </>}
        {halos && <div className="flGlowSettings">
          <label>Intensity
            <input type="range" min="1" max="100" value={intensity}
              aria-label="Halo intensity" onChange={e => setIntensity(e.target.valueAsNumber)} />
            <output>{intensity}%</output>
          </label>
          Experimental · Detection highlights only. No plume extent inferred.
        </div>}
        {card ? (
          <Inspector
            key={card.interval_id}
            trip={trip}
            card={card}
            title={title}
            d={d}
            inspect={inspect}
            pinned={!!pinned}
            index={current}
          />
        ) : (
          <p>
            {ahead >= 0
              ? `Scanning ahead · Next route stop ${Math.ceil(stops[ahead].station - d)} m ahead`
              : stops.length
                ? "Last stop passed. Use Previous to revisit it."
                : "No stops in this corridor. Try another depth or click a point."}
          </p>
        )}
      </aside>
    </>
  );
}
export function FlightStudio({
  title: initial,
  presetScale,
  scale,
  observations,
  compounds,
  close,
}: Props) {
  const pfas = !!compounds;
  const [analyte, choose] = useState(initial);
  const [preset,setPreset]=useState<Preset>();
  const [demoSpeed,changeSpeed]=useState(10);
  const [demoSlow,changeSlow]=useState(true);
  const title = pfas ? analyte : preset==="curtain" || preset==="section" ? "Chloride" : initial;
  const dialog = useRef<HTMLDialogElement>(null);
  const [demo, mode] = useState(true),
    [custom, set] = useState<XY[]>([]),
    [flying, fly] = useState(false),
    [height, elevate] = useState(pfas ? "0" : "-5");
  const [depth, follow] = useState(false),
    [smooth, round] = useState(false),
    [slow, setSlow] = useState(true),
    [cruise, setCruise] = useState(10);
  const land = useLand();
  useEffect(() => {
    if (depth) ensureLand();
  }, [depth]);
  const position = useRef<Tracker["current"]>(undefined);
  // Presets are temporary. The manual plan, including unsaved vertices, stays intact.
  const useDemo = demo || !!preset;
  const data = useMemo(() => observations(useDemo, title,!!preset), [useDemo,title,preset]);
  const path = useDemo ? (pfas ? pfasRoute : demoRoute) : custom;
  const trip = useMemo(
    () => route(path, data, preset ? (pfas ? 0 : -5) : Number(height), !preset && depth, useDemo ? pfas : smooth, pfas),
    [path, data, height, depth, smooth, land.ready, preset, useDemo, pfas],
  );
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const valid =
    height !== "" &&
    (depth
      ? Number(height) >= 1 && Number(height) <= 500
      : Number(height) >= -100 && Number(height) <= 0);
  return createPortal(
    <dialog
      ref={dialog}
      className={pfas ? "fl flPF" : "fl"}
      aria-label="Flight Studio"
      onCancel={close}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="flHead">
        <Plane size={21} />
        <b>Flight Studio</b>
        <span>
          {title} · {pfas ? "2022 · Multiple dates" : useDemo ? "QW2016" : "Map selection"}
        </span>
        <Science flight pfas={pfas} topic={!pfas&&useDemo&&title==="Nitrate"?"nitrate":trip.campaign && title==="Chloride"?"curtain":"flight"} context={title+" · "+(pfas?"2022 groundwater":useDemo?"QW2016":"Map selection")}/>
        <button onClick={close} aria-label="Exit flight">
          <X size={18} /> Exit
        </button>
      </div>
      <div className={"flMain" + (flying ? " flLive" : "")}>
        <Plan
          data={data}
          trip={trip}
          draw={!demo && !flying}
          playing={flying}
          position={position}
          add={(p) =>
            set((old) =>
              old.length &&
              maplibre.LngLat.convert(p).distanceTo(
                maplibre.LngLat.convert(old[old.length - 1]),
              ) < 2
                ? old
                : [...old, p],
            )
          }
        />
        {flying ? (
          <Cockpit
            preset={preset}
            scale={preset && presetScale ? presetScale : scale}
            title={title}
            position={position}
            trip={trip}
            back={() => {setPreset(undefined);fly(false)}}
            slow={preset?demoSlow:slow}
            setSlow={preset?changeSlow:setSlow}
            cruise={preset?demoSpeed:cruise}
            setCruise={preset?changeSpeed:setCruise}
          />
        ) : (
          <div className="flConfig">
            <FlightPresets pfas={pfas} title={title} launch={id=>{
              setPreset(id);changeSlow(true);changeSpeed(presets[id].speed);fly(true);
            }}/>
            <h2>Plan your flight</h2>
            {compounds && (
              <label>
                Groundwater compound · ng/L
                <select
                  aria-label="Flight compound"
                  value={title}
                  onChange={(e) => choose(e.target.value)}
                >
                  {compounds.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
            )}
            <div className="flRow">
              <button aria-pressed={demo} onClick={() => mode(true)}>
                <Plane size={16} />
                Demo route
              </button>
              <button aria-pressed={!demo} onClick={() => mode(false)}>
                <Route size={16} />
                Draw path
              </button>
            </div>
            <p>
              {pfas
                ? (demo
                    ? "West → Central → East · Rounded turns. "
                    : "Click two or more points in travel order. ") +
                  "2022 groundwater samples with reviewed positioning, independent of map filters. Lines connect sample depths, not well screens."
                : demo
                  ? "Cape Cod · Northwest traverse. Uses the QW2016 campaign for this analyte, independent of map filters."
                  : "Click two or more points in travel order. Uses the current analyte and analytical filters. Round turns bends the path inside corners."}
            </p>
            {!demo && (
              <div className="flRow">
                <button onClick={() => set(custom.slice(0, -1))}>
                  Undo point
                </button>
                <button onClick={() => set([])}>Clear path</button>
                <button aria-pressed={smooth} onClick={() => round(!smooth)}>
                  Round turns {smooth ? "✓" : "+"}
                </button>
              </div>
            )}
            <div className="flRow">
              <button
                aria-pressed={!depth}
                onClick={() => {
                  follow(false);
                  elevate(pfas ? "0" : "-5");
                }}
              >
                Elevation
              </button>
              <button
                aria-pressed={depth}
                onClick={() => {
                  follow(true);
                  elevate(pfas ? "30" : "100");
                }}
              >
                Below ground
              </button>
            </div>
            <label>
              {depth
                ? "Depth below terrain · ft"
                : "Flight elevation · m " + trip.datum}
              <input
                type="number"
                value={height}
                min={depth ? 1 : -100}
                max={depth ? 500 : 0}
                step="any"
                onChange={(e) => elevate(e.target.value)}
              />
            </label>
            <p role="status">
              {!valid
                ? depth
                  ? "Enter 1 to 500 ft."
                  : "Enter −100 to 0 m."
                : !depth
                  ? "Constant elevation · 3× vertical"
                  : land.error
                    ? "Terrain unavailable. Use elevation mode."
                    : !land.ready
                      ? "Loading USGS terrain…"
                      : !trip.covered
                        ? "Outside terrain coverage. Shorten the path or use elevation mode."
                        : "Follows USGS terrain (NAVD88), including mapped water surfaces · 3× vertical."}
            </p>
            <div className="flRow">
              <button aria-pressed={slow} onClick={() => setSlow(!slow)}>
                Slow near wells {slow ? "✓" : "+"}
              </button>
              <select
                aria-label="Cruise speed"
                value={cruise}
                onChange={(e) => setCruise(+e.target.value)}
              >
                {[5, 10, 20].map((v) => (
                  <option key={v} value={v}>
                    {v} m/s
                  </option>
                ))}
              </select>
            </div>
            <div className="flStats">
              <b>
                {Math.round(trip.length)} m<small>Route length</small>
              </b>
              <b>
                {trip.stops.length}
                <small>Card locations</small>
              </b>
            </div>
            <p>
              Cards highlight one {pfas ? "sample" : "interval"} per location
              within 25 m of the route and ±2 m of flight elevation.{trip.pfas && " If needed, use the nearest measured sample within ±5 m."} The grid is
              a visual guide.
            </p>
            {valid &&
              trip.covered &&
              trip.length >= 10 &&
              !trip.stops.length && (
                <p role="status">
                  No nearby cards. Try another route or elevation.
                </p>
              )}
            <button
              className="flPrimary"
              disabled={
                !valid ||
                !trip.covered ||
                trip.length < 10 ||
                (pfas && !trip.near.length)
              }
              onClick={() => fly(true)}
            >
              <Play size={16} />
              Start flight
            </button>
            {trip.length < 10 && <p>Draw at least 10 m to begin.</p>}
            <FlightLibrary
              settings={{
                compound: pfas ? title : undefined,
                demo,
                path,
                height: Number(height),
                depth,
                slow,
                speed: cruise,
                smooth: !demo && smooth,
              }}
              valid={valid && trip.covered && trip.length >= 10}
              restore={(s) => {
                if (s.compound && compounds?.includes(s.compound))
                  choose(s.compound);
                mode(s.demo);
                if (!s.demo) set(s.path);
                follow(s.depth);
                elevate(String(s.height));
                round(s.smooth === true);
                setSlow(s.slow);
                setCruise(s.speed);
              }}
            />
          </div>
        )}
      </div>
    </dialog>,
    document.body,
  );
}

type Point = Trip["near"][number];
function Inspector({
  trip,
  card,
  title,
  d,
  inspect,
  pinned,
  index,
}: {
  trip: Trip;
  card: Point;
  title: string;
  d: number;
  inspect: (p: Point) => void;
  pinned: boolean;
  index: number;
}) {
  const rows = useMemo(
    () =>
      trip.near
        .filter(
          (p) => p.longitude === card.longitude && p.latitude === card.latitude,
        )
        .sort((a, b) => a.top_ft - b.top_ft),
    [trip, card],
  );
  const max = Math.max(0.001, ...rows.map((p) => p.sample.concentration ?? 0));
  const history = useMemo(
    () =>
      [...card.history].sort((a, b) =>
        (b.sampled + (b.sample_time ?? "")).localeCompare(
          a.sampled + (a.sample_time ?? ""),
        ),
      ),
    [card],
  );
  const sample = card.sample;
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el?.parentElement)
      el.parentElement.scrollTop =
        el.offsetTop - el.parentElement.clientHeight / 2 + 16;
  }, [card]);
  const diff = card.station - d;
  return (
    <>
      <div
        className="flCard"
        data-interval={card.interval_id}
        data-station={card.station}
      >
        <strong>
          <Crosshair size={16} />
          {title} · {pinned ? "Pinned" : index + 1 + " / " + trip.stops.length}
        </strong>
        <b>{card.name}</b>
        <div>
          <i style={{ background: card.color }} />
          {sample.reported} <small>{trip.units}</small>
        </div>
        {sample.concentration === null
          ? trip.pfas
            ? "Nondetect"
            : "Latest nondetect"
          : trip.pfas
            ? "Detection"
            : "Peak detection"}{" "}
        · {sample.sampled} {sample.sample_time}
        <br />
        {trip.pfas ? card.top_ft : card.top_ft + "–" + card.bottom_ft} ft below
        land
        {trip.pfas && (
          <>
            <br />
            {trip.center(card).toFixed(2)} m NAVD88 · Flag {sample.qualifier || "—"}
            <br />
            MDL {sample.mdl ?? "—"} · RL/MQL {sample.reporting_limit ?? "—"} ng/L
          </>
        )}
        {trip.fallbackLabel(card) && <span style={{display:"block",color:"#ffe092",fontWeight:700}}>{trip.fallbackLabel(card)}</span>}
        <div className="flOffset">
          {trip.pfas && <>At {Math.round(card.station)} m · </>}
          {Math.round(card.offset)} m off route ·{" "}
          {Math.abs(diff) < 1
            ? "Passing"
            : Math.round(Math.abs(diff)) +
              " m " +
              (diff > 0 ? "ahead" : "behind")}
        </div>
      </div>
      <div className="flAnalysis">
        <b>
          Depth profile · {rows.length} {trip.pfas ? "samples" : "intervals"}
        </b>
        <p>
          Click a point or row to pause. {trip.pfas
            ? "Bars compare detections at this location."
            : "Bars compare peaks at this location."}
        </p>
        <div className="flCol">
          <span>Depth · ft</span>
          <span>{trip.pfas ? "Result or bound" : "Peak or bound"}</span>
          <span>{trip.units}</span>
        </div>
        <div className="flStack">
          {rows.map((p) => (
            <button
              key={p.interval_id}
              aria-pressed={p === card}
              ref={p === card ? ref : null}
              onClick={() => inspect(p)}
              title={p.name + " · " + p.sample.sampled}
            >
              <span>{trip.pfas ? p.top_ft : p.top_ft + "–" + p.bottom_ft}</span>
              <span>
                <i
                  style={{
                    background: p.color,
                    width: (100 * (p.sample.concentration ?? 0)) / max + "%",
                  }}
                />
              </span>
              <b>{p.sample.reported}</b>
            </button>
          ))}
        </div>
        <b>Sample history · {history.length} results</b>
        <p>
          {history.filter((r) => r.concentration !== null).length} detected ·{" "}
          {history.filter((r) => r.concentration === null).length} nondetects
        </p>
        <div className="flHistory">
          <table>
            <thead>
              <tr>
                <th>Collected</th>
                <th>{trip.units}</th>
                <th>Flag</th>
                <th>{trip.pfas ? "RL/MQL" : "RL"}</th>
              </tr>
            </thead>
            <tbody>
              {history.map((r) => (
                <tr key={r.sample_id}>
                  <td>
                    {r.sampled} {r.sample_time}
                  </td>
                  <td>{r.reported}</td>
                  <td>{r.qualifier || "—"}</td>
                  <td>{r.reporting_limit ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          {trip.pfas
            ? "RL/MQL = lab reporting or quantitation limit in ng/L."
            : "RL = reporting limit in µmol/L."} &lt; marks a nondetect. — means unavailable or unflagged.
        </p>
      </div>
    </>
  );
}
