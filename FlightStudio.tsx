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
import { load, type Screen } from "./Globe";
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
  reporting_limit: number | null;
  concentration: number | null;
};

type Observation = Screen & {
  name: string;
  color: string;
  sample: Reading;
  history: Reading[];
};
type Props = {
  title: string;
  observations: (demo: boolean) => Observation[];
  close: () => void;
};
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
) {
  const path = smooth ? roundedPath(vertices) : vertices;
  const { length, rows } = projectPoints(path, data);
  const level = (xy: XY) =>
    depth ? (elevation(...xy) ?? NaN) - value * ft : value;
  const covered = path.every((xy) => Number.isFinite(level(xy)));
  const height = (p: Screen) =>
    depth ? (intervalHeight(p)?.top ?? NaN) : p.top_m_ngvd29;
  const center = (p: Screen) =>
    height(p) + (p.bottom_m_ngvd29 - p.top_m_ngvd29) / 2;
  const gap = (p: Screen) =>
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
        .filter((p) => p.offset <= 25 && delta(p) <= 2)
        .sort((a, b) => delta(a) - delta(b) || a.offset - b.offset)
    : [];
  const unique = new Map<string, (typeof choices)[number]>();
  for (const p of choices) {
    const key = p.longitude + "," + p.latitude;
    if (!unique.has(key)) unique.set(key, p);
  }
  const stops = [...unique.values()].sort((a, b) => a.station - b.station);

  const altitude = (m: number) => level(at(m));
  return {
    length,
    vertices,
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
      center: [-70.5428, 41.638],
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
  trip,
  title,
  position,
  back,
  slow,
  cruise,
  setCruise,
  setSlow,
}: {
  slow: boolean;
  cruise: number;
  setCruise: (v: number) => void;
  setSlow: (v: boolean) => void;
  trip: Trip;
  title: string;
  position: Tracker;
  back: () => void;
}) {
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
  const ahead = stops.findIndex(p => p.station > d);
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
  const nextIndex =
    !card ? ahead : current < 0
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
    load()
      .then(([C]) => {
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
        const candidates = stops.map(p => ({
          p, world: pos([p.longitude, p.latitude], trip.center(p)),
        }));
        let held: typeof pinned, since = 0, clock = 0;
        function forwardSample(el: HTMLDivElement, m: number) {
          const r = el.getBoundingClientRect();
          const blockers = Array.from(el.parentElement!.querySelectorAll(
            ".flControls, .flBadge, .flVelocity"
          ), node => node.getBoundingClientRect());
          let best: typeof pinned, cost = Infinity;
          for (const {p, world} of candidates) {
            const lead = p.station - m;
            if (lead <= 0 || lead > 400 || (held && p.station < held.station)) continue;
            const q = projectTarget(scene, world, p.interval_id);
            const {x,y} = q;
            if (q.behind || q.clipped || x == null || y == null ||
                Math.min(x, y, r.width-x, r.height-y) < 24 ||
                blockers.some(b => r.left+x > b.left-24 && r.left+x < b.right+24 &&
                  r.top+y > b.top-24 && r.top+y < b.bottom+24)) continue;
            const edge = Math.max(Math.abs(2*x/r.width-1), Math.abs(2*y/r.height-1));
            // Hold a readable target, then yield before it reaches the edge.
            if (held === p && clock-since < 4 && edge < .82 && lead > 5) return p;
            const score = lead + edge*28 + (lead < 12 || edge > .8 ? 90 : 0)
              - (held === p ? 8 : 0);
            if (score < cost) { best = p; cost = score; }
          }
          if (held !== best) since = clock;
          held = best;
          return best;
        }
        let lastStation = -1, last = 0,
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
            if (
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
              widget.camera.setView({
                destination: pos(xy, trip.altitude(m)),
                orientation: { heading, pitch: -0.07, roll: 0 },
              });
              widget.render();
              if (m !== lastStation && (m < lastStation || m-lastStation > 3.01 || !running.current)) held = undefined;
              if (m !== lastStation) clock += dt;
              lastStation = m;
              if (chosen.current) held = undefined;
              const p = chosen.current ?? forwardSample(el, m);
              const target = p ? projectTarget(scene, pos([p.longitude,p.latitude],trip.center(p)),p.interval_id) : undefined;
              position.current?.(xy, p);
              // Commit the card and target before the new Cesium frame paints.
              flushSync(() => {
                feature(chosen.current ? undefined : p);
                track(target);
                update(m);
                setReady(true);
              });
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
        <div className="flBadge">
          {trip.depth
            ? z +
              " ft below terrain · " +
              trip.altitude(d).toFixed(1) +
              " m NAVD88"
            : z + " m NGVD29"}{" "}
          · 3× vertical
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
      <FlightRibbon trip={trip} distance={d} title={title} card={card} inspect={inspect} scrub={(m)=>{toggle(false);seek(m)}} />
      {ready && !error && card && projection?.id === card.interval_id && (
        <FlightTarget key={card.interval_id} point={projection} value={card.sample.reported}/>
      )}
      <aside className="flPanel">
        <div className="flRow">
          <button
            disabled={!stops[previousIndex]}
            onClick={() => jump(previousIndex)}
          >
            ← Previous
          </button>
          <button
            disabled={!stops[nextIndex]}
            onClick={() => jump(nextIndex)}
          >
            Next →
          </button>
        </div>
        <button
          className="flAuto"
          aria-pressed={slow}
          onClick={() => setSlow(!slow)}
        >
          Slow near wells {slow ? "✓" : "+"}
        </button>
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
              ? `Scanning ahead · Next route stop ${Math.ceil(stops[ahead].station-d)} m ahead`
              : stops.length
              ? "Last stop passed. Use Previous to revisit it."
              : "No stops in this corridor. Try another depth or click a point."}
          </p>
        )}
      </aside>
    </>
  );
}
export function FlightStudio({ title, observations, close }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [demo, mode] = useState(true),
    [custom, set] = useState<XY[]>([]),
    [flying, fly] = useState(false),
    [height, elevate] = useState("-5");
  const [depth, follow] = useState(false),
    [smooth, round] = useState(false),
    [slow, setSlow] = useState(true),
    [cruise, setCruise] = useState(10);
  const land = useLand();
  useEffect(() => {
    if (depth) ensureLand();
  }, [depth]);
  const position = useRef<Tracker["current"]>(undefined);
  const data = useMemo(() => observations(demo), [demo]);
  const path = demo ? demoRoute : custom;
  const trip = useMemo(
    () => route(path, data, Number(height), depth, !demo && smooth),
    [path, data, height, depth, smooth, land.ready],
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
      className="fl"
      aria-label="Flight Studio"
      onCancel={close}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="flHead">
        <Plane size={21} />
        <b>Flight Studio</b>
        <span>
          {title} · {demo ? "QW2016" : "Map selection"}
        </span>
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
            title={title}
            position={position}
            trip={trip}
            back={() => fly(false)}
            slow={slow}
            setSlow={setSlow}
            cruise={cruise}
            setCruise={setCruise}
          />
        ) : (
          <div className="flConfig">
            <strong>UNDERGROUND · PREVIEW</strong>
            <h2>Plan your flight</h2>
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
              {demo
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
                  elevate("-5");
                }}
              >
                Elevation
              </button>
              <button
                aria-pressed={depth}
                onClick={() => {
                  follow(true);
                  elevate("100");
                }}
              >
                Below ground
              </button>
            </div>
            <label>
              {depth
                ? "Depth below terrain · ft"
                : "Flight elevation · m NGVD29"}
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
              Cards highlight one interval per location within 25 m of the route
              and ±2 m of flight elevation. The grid is a visual guide.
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
              disabled={!valid || !trip.covered || trip.length < 10}
              onClick={() => fly(true)}
            >
              <Play size={16} />
              Start flight
            </button>
            {trip.length < 10 && <p>Draw at least 10 m to begin.</p>}
            <FlightLibrary
              settings={{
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
      <div className="flCard">
        <strong>
          <Crosshair size={16} />
          {title} · {pinned ? "Pinned" : index + 1 + " / " + trip.stops.length}
        </strong>
        <b>{card.name}</b>
        <div>
          <i style={{ background: card.color }} />
          {sample.reported} <small>µmol/L</small>
        </div>
        {sample.concentration === null ? "Latest nondetect" : "Peak detection"}{" "}
        · {sample.sampled} {sample.sample_time}
        <br />
        {card.top_ft}–{card.bottom_ft} ft below land
        <div className="flOffset">
          {Math.round(card.offset)} m off route ·{" "}
          {Math.abs(diff) < 1
            ? "Passing"
            : Math.round(Math.abs(diff)) +
              " m " +
              (diff > 0 ? "ahead" : "behind")}
        </div>
      </div>
      <div className="flAnalysis">
        <b>Depth profile · {rows.length} intervals</b>
        <p>
          Click a point or row to pause. Bars compare peaks at this location.
        </p>
        <div className="flCol">
          <span>Depth · ft</span>
          <span>Peak or bound</span>
          <span>µmol/L</span>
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
              <span>
                {p.top_ft}–{p.bottom_ft}
              </span>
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
                <th>µmol/L</th>
                <th>Flag</th>
                <th>RL</th>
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
          RL = reporting limit in µmol/L. &lt; marks a nondetect. — means
          unavailable or unflagged.
        </p>
      </div>
    </>
  );
}
