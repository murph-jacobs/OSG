import { useEffect, useRef, useState, useMemo } from "react";
import { createPortal } from "react-dom";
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

type Observation = Screen & {
  name: string;
  color: string;
  sample: { sampled: string; reported: string; concentration: number | null };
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
const midpoint = (s: Screen) => (s.top_m_ngvd29 + s.bottom_m_ngvd29) / 2;
function route(path: XY[], data: Observation[], z: number) {
  const { length, rows } = projectPoints(path, data);
  const near = rows.filter((p) => p.offset <= 100);
  const choices = near
    .filter((p) => p.offset <= 25 && Math.abs(midpoint(p) - z) <= 2)
    .sort(
      (a, b) =>
        Math.abs(midpoint(a) - z) - Math.abs(midpoint(b) - z) ||
        a.offset - b.offset,
    );
  const unique = new Map<string, (typeof choices)[number]>();
  for (const p of choices) {
    const key = p.longitude + "," + p.latitude;
    if (!unique.has(key)) unique.set(key, p);
  }
  const stops = [...unique.values()].sort((a, b) => a.station - b.station);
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
  return { length, near, stops, at, path, z };
}
type Trip = ReturnType<typeof route>;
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
        .sort(
          (a, b) =>
            Math.abs(midpoint(b) - trip.z) - Math.abs(midpoint(a) - trip.z),
        )
        .map((s) => ({
          type: "Feature",
          properties: { color: s.color },
          geometry: { type: "Point", coordinates: [s.longitude, s.latitude] },
        })),
    });
    const labels = path.map((xy, i) => {
      const el = document.createElement("div");
      el.className = "flPin";
      el.textContent =
        i === 0 ? "A" : i === path.length - 1 ? "B" : String(i + 1);
      return new maplibre.Marker({ element: el }).setLngLat(xy).addTo(map);
    });
    map.resize();
    if (!draw) fit(map, path);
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
}: {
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
    speed = useRef(10);
  const [playing, play] = useState(true),
    [d, update] = useState(0);
  const toggle = (on: boolean) => {
    running.current = on;
    play(on);
  };
  const seek = (m: number) => {
    distance.current = m;
    update(m);
  };
  const restart = () => {
    seek(0);
    toggle(true);
  };
  const { length, at, z, stops } = trip;
  const upcoming = (m: number) =>
    stops.find(
      (p, i) =>
        p.station +
          Math.min(7, ((stops[i + 1]?.station ?? Infinity) - p.station) / 2) >=
          m && p.station - m <= 56,
    );
  const card = upcoming(d);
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
            Math.min(bottoms.get(key) ?? Infinity, p.bottom_m_ngvd29),
          );
        }
        for (const p of trip.near) {
          const xy: XY = [p.longitude, p.latitude],
            key = xy.join(",");
          if (!wells.has(key)) {
            wells.add(key);
            line(
              [
                pos(xy, p.top_m_ngvd29 + p.top_ft * 0.3048),
                pos(xy, bottoms.get(key)!),
              ],
              "#81b2c588",
              2,
            );
          }
          const xyz = pos(xy, midpoint(p));
          points.add({
            position: xyz,
            color: color(p.color),
            outlineWidth: 1,
            outlineColor: C.Color.WHITE,
            pixelSize: 14,
            scaleByDistance: new C.NearFarScalar(5, 1.6, 320, 0.38),
          });
        }
        const ring = points.add({
          pixelSize: 34,
          color: C.Color.TRANSPARENT,
          outlineWidth: 3,
          outlineColor: color("#64ffe3"),
          disableDepthTestDistance: Infinity,
        });
        line(
          trip.path.map((x) => pos(x, z - 1.3)),
          "#62eddb",
          3,
        );
        for (let m = 0; m < length; m += 10)
          points.add({
            position: pos(at(m), z - 1.3),
            color: C.Color.WHITE,
            pixelSize: m % 50 ? 4 : 8,
          });
        // A faint reference grid below the route provides motion cues in gaps.
        const origin = trip.path[0];
        const grid = (x: number, y: number) =>
          pos([origin[0] + x / 83100, origin[1] + y / 111200], z - 4);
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
        let last = 0,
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
                (running.current && !document.hidden ? dt * speed.current : 0),
            ));
            if (m === length && running.current) toggle(false);
            const el = host.current!;
            if (
              m !== previous ||
              width !== el.clientWidth ||
              height !== el.clientHeight
            ) {
              previous = m;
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
                destination: pos(xy, z),
                orientation: { heading, pitch: -0.07, roll: 0 },
              });
              const p = upcoming(m);
              ring.show = !!p;
              if (p)
                ring.position = pos([p.longitude, p.latitude], midpoint(p));
              widget.render();
              position.current?.(xy, p);
              update(m);
              setReady(true);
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
    <div className="flCockpit">
      <div ref={host} className="flScene" />
      <div className="flBadge">{z} m NGVD29 · 3× vertical</div>
      {(!ready || error) && (
        <div className="flMessage">
          {error
            ? "3D unavailable. Check WebGL or reload."
            : "Preparing underground view…"}
        </div>
      )}
      {ready && card && (
        <div className="flCard" key={card.interval_id}>
          <strong>
            <Crosshair size={14} />
            {title} ·{" "}
            {card.sample.concentration === null
              ? "Latest nondetect"
              : "Peak detection"}
          </strong>
          <b>{card.name}</b>
          <div>
            <i style={{ background: card.color }} />
            {card.sample.reported} <small>µmol/L</small>
          </div>
          {card.sample.sampled} · {card.top_ft}–{card.bottom_ft} ft below land
          <div className="flOffset">
            {Math.round(card.offset)} m off route ·{" "}
            {card.station > d
              ? Math.round(card.station - d) + " m ahead"
              : "Passing"}
          </div>
        </div>
      )}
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
          defaultValue="10"
          onChange={(e) => (speed.current = +e.target.value)}
        >
          {[5, 10, 20].map((v) => (
            <option key={v} value={v}>
              {v} m/s
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
export function FlightStudio({ title, observations, close }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [demo, mode] = useState(true),
    [custom, set] = useState<XY[]>([]),
    [flying, fly] = useState(false),
    [height, elevate] = useState("-5");
  const position = useRef<Tracker["current"]>(undefined);
  const data = useMemo(() => observations(demo), [demo]);
  const path = demo ? demoRoute : custom;
  const trip = useMemo(
    () => route(path, data, Number(height)),
    [path, data, height],
  );
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const valid = height !== "" && Number(height) >= -100 && Number(height) <= 0;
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
                : "Click two or more points in travel order. Uses the current analyte and analytical filters. Short legs can turn sharply."}
            </p>
            {!demo && (
              <div className="flRow">
                <button onClick={() => set(custom.slice(0, -1))}>
                  Undo point
                </button>
                <button onClick={() => set([])}>Clear path</button>
              </div>
            )}
            <label>
              Flight elevation · m NGVD29
              <input
                type="number"
                value={height}
                min="-100"
                max="0"
                step="1"
                onChange={(e) => elevate(e.target.value)}
              />
            </label>
            <p>
              {valid
                ? "Fixed elevation, independent of terrain. Vertical distances shown at 3×."
                : "Enter an elevation from −100 to 0 m."}
            </p>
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
            {trip.length >= 10 && !trip.stops.length && (
              <p role="status">
                No nearby cards. Try another route or elevation.
              </p>
            )}
            <button
              className="flPrimary"
              disabled={!valid || trip.length < 10}
              onClick={() => fly(true)}
            >
              <Play size={16} />
              Start flight
            </button>
            {trip.length < 10 && <p>Draw at least 10 m to begin.</p>}
          </div>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
