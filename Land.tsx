import { useSyncExternalStore } from "react";
import type * as Engine from "cesium";
import type { Map as Plan } from "maplibre-gl";
import { Mountain, Layers } from "lucide-react";
import "./land.css";
const W = 2560,
  H = 3200,
  w = -70.63,
  e = -70.49,
  n = 41.7,
  s = 41.57;
const catalog = {
  zone: ["Zone II protection", "#ffc355"],
  iwpa: ["Interim protection", "#ed92ff"],
  marsh: ["Wetlands & bogs", "#29bf83"],
  water: ["Water bodies", "#269bee"],
  streams: ["Streams & ditches", "#6edcff"],
  wetlands: ["Wetland linework", "#3de8a4"],
};
type Key = keyof typeof catalog;
const keys = Object.keys(catalog) as Key[];
type Shape = { name: string; path: Path2D; box: number[] };
const shapes = {} as Record<Key, Shape[]>;
type Style = "Off" | "Hillshade" | "Elevation";
const empty = {
  style: "Off" as Style,
  alpha: 85,
  contours: false,
  enabled: {} as Partial<Record<Key, number>>,
  terrain: false,
};
let state = { ...empty, loading: false, error: false, ready: false, url: "" };
const watchers = new Set<() => void>();
function subscribe(fn: () => void) {
  watchers.add(fn);
  return () => {
    watchers.delete(fn);
  };
}
function emit(p: Partial<typeof state>) {
  state = { ...state, ...p };
  watchers.forEach((f) => f());
}
export const useLand = () => useSyncExternalStore(subscribe, () => state);
const root = import.meta.env.BASE_URL + "land/";
let pixels: Uint8ClampedArray, geoid: number[][];
async function setup() {
  const img = new Image();
  img.src = root + "relief.png";
  const read = async (f: string) => {
    const res = await fetch(root + f + ".json");
    if (!res.ok) throw Error(f);
    return res.json();
  };
  const [data, g] = await Promise.all([
    read("features"),
    read("geoid"),
    img.decode(),
  ]);
  if (img.width !== W || img.height !== H || g.length !== 17)
    throw Error("Terrain size");
  geoid = g;
  const a = document.createElement("canvas");
  a.width = W;
  a.height = H;
  const ctx = a.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  pixels = ctx.getImageData(0, 0, W, H).data;
  for (const k of keys)
    shapes[k] = data[k].map(([name, rings]: [string, number[][][]]) => {
      const path = new Path2D();
      let l = W,
        r = 0,
        t = H,
        b = 0;
      for (const ring of rings)
        ring.forEach(([x, y], i) => {
          if (i) path.lineTo(x, y);
          else path.moveTo(x, y);
          l = Math.min(l, x);
          r = Math.max(x, r);
          t = Math.min(t, y);
          b = Math.max(b, y);
        });
      return { name, path, box: [l, t, r, b] };
    });
}
function at(i: number) {
  return (pixels[4 * i] * 256 + pixels[4 * i + 1]) / 10 - 10;
}
export function elevation(x: number, y: number, ellipsoid = false) {
  const u = (x - w) / (e - w),
    v = (n - y) / (n - s);
  if (u < 0 || v < 0 || u >= 1 || v >= 1 || !state.ready) return undefined;
  const px = Math.max(0, Math.min(W - 1.001, u * W - 0.5)),
    py = Math.max(0, Math.min(H - 1.001, v * H - 0.5));
  const i = Math.floor(px),
    j = Math.floor(py),
    k = i + j * W;
  const row = (a: number) => at(a) + (at(a + 1) - at(a)) * (px - i);
  const h = row(k) + (row(k + W) - row(k)) * (py - j);
  if (!ellipsoid) return h;
  const a = Math.min(15, Math.max(0, Math.floor(u * 17 - 0.5))),
    b = Math.min(15, Math.max(0, Math.floor(v * 17 - 0.5)));
  const offset = (r: number) =>
    geoid[r][a] + (geoid[r][a + 1] - geoid[r][a]) * (u * 17 - 0.5 - a);
  const fade = Math.min(1, px / 48, py / 48, (W - px) / 48, (H - py) / 48);
  return (
    -28.4 +
    fade *
      (h + offset(b) + (offset(b + 1) - offset(b)) * (v * 17 - 0.5 - b) + 28.4)
  );
}
export function lidar(C: typeof Engine) {
  const tilingScheme = new C.GeographicTilingScheme();
  return new C.CustomHeightmapTerrainProvider({
    width: 65,
    height: 65,
    tilingScheme,
    credit: "USGS 3DEP 2021 · NOAA GEOID18",
    callback(x, y, level) {
      const r = tilingScheme.tileXYToRectangle(x, y, level),
        a = new Float32Array(65 * 65);
      for (let j = 0; j <= 64; j++)
        for (let i = 0; i <= 64; i++)
          a[j * 65 + i] =
            elevation(
              C.Math.toDegrees(r.west + (r.width * i) / 64),
              C.Math.toDegrees(r.north - (r.height * j) / 64),
              true,
            ) ?? -28.4;
      return a;
    },
  });
}
const ramp = [
  [38, 110, 120],
  [95, 157, 123],
  [173, 193, 128],
  [222, 189, 125],
  [241, 229, 196],
];
const linear = (k: Key) => k === "streams" || k === "wetlands";
let surfaceCanvas: HTMLCanvasElement | undefined;
let generation = 0,
  timer = 0;
function paint(id: number) {
  const a = document.createElement("canvas");
  a.width = W;
  a.height = H;
  const ctx = a.getContext("2d")!;
  if (state.style !== "Off" || state.contours) {
    const image = ctx.createImageData(W, H),
      p = image.data;
    for (let i = 0; i < W * H; i++) {
      const h = at(i),
        j = i * 4,
        shade = pixels[j + 2] / 255;
      if (state.style === "Hillshade") {
        p[j] = p[j + 1] = p[j + 2] = shade * 255;
        p[j + 3] = state.alpha * 2.55;
      } else if (state.style === "Elevation") {
        const f = Math.min(3.999, Math.max(0, h / 20)),
          b = Math.floor(f);
        for (let k = 0; k < 3; k++)
          p[j + k] =
            (ramp[b][k] + (ramp[b + 1][k] - ramp[b][k]) * (f - b)) *
            (0.55 + 0.58 * shade);
        p[j + 3] = state.alpha * 2.55;
      }
      if (
        state.contours &&
        i > W &&
        i % W &&
        h > 0 &&
        (Math.floor(h / 5) !== Math.floor(at(i - 1) / 5) ||
          Math.floor(h / 5) !== Math.floor(at(i - W) / 5))
      ) {
        p[j] = 62;
        p[j + 1] = 43;
        p[j + 2] = 22;
        p[j + 3] = 208;
      }
    }
    ctx.putImageData(image, 0, 0);
  }
  for (const k of keys) {
    const alpha = state.enabled[k];
    if (!alpha) continue;
    ctx.fillStyle = ctx.strokeStyle = catalog[k][1];
    ctx.lineWidth = linear(k) ? 1.8 : 2.4;
    for (const f of shapes[k]) {
      if (!linear(k)) {
        ctx.globalAlpha = (alpha / 100) * (k === "water" ? 0.8 : 0.35);
        ctx.fill(f.path, "evenodd");
      }
      ctx.globalAlpha = alpha / 100;
      ctx.stroke(f.path);
    }
  }
  a.toBlob((blob) => {
    if (id !== generation) return;
    if (!blob) return emit({ error: true });
    surfaceCanvas = a;
    const old = state.url;
    emit({ error: false, url: URL.createObjectURL(blob) });
    if (old) URL.revokeObjectURL(old);
  }, "image/png");
}
export function setLand(p: Partial<typeof empty>) {
  const terrainOnly = Object.keys(p).length === 1 && p.terrain !== undefined;
  emit(p);
  if (terrainOnly && state.ready) return;
  clearTimeout(timer);
  const id = ++generation;
  const draw =
    state.style !== "Off" ||
    state.contours ||
    keys.some((k) => state.enabled[k]);
  if (!draw && state.url) {
    URL.revokeObjectURL(state.url);
    surfaceCanvas = undefined;
    emit({ url: "" });
  }
  if (!draw && !state.terrain) return;
  if (!state.ready) {
    if (!state.loading) {
      emit({ loading: true, error: false });
      setup()
        .then(() => {
          emit({ ready: true, loading: false });
          setLand({});
        })
        .catch(() => emit({ loading: false, error: true }));
    }
  } else if (draw) timer = window.setTimeout(() => paint(id), 95);
}
export function LandPanel({
  openTerrain,
  leaveTerrain,
  three,
  disabled = false,
  pfas = false,
}: {
  openTerrain: () => void;
  leaveTerrain?: () => void;
  three: boolean;
  disabled?: boolean;
  pfas?: boolean;
}) {
  const a = useLand();
  const active = keys.filter((k) => a.enabled[k]).length;
  return (
    <div className="landTools">
      <details>
        <summary>
          <Mountain size={17} />
          Terrain <small>{a.terrain && three ? "3D LiDAR" : a.style}</small>
        </summary>
        <button
          disabled={disabled || a.loading}
          className="landLaunch"
          onClick={() => {
            if (three && a.terrain) {
              leaveTerrain?.();
              setLand({ terrain: false });
            } else {
              setLand({
                terrain: true,
                style: a.style === "Off" ? "Elevation" : a.style,
              });
              openTerrain();
            }
          }}
        >
          {a.loading
            ? "Loading terrain…"
            : three && a.terrain
              ? pfas
                ? "Return to depths"
                : "Use standard terrain"
              : "Explore 3D terrain"}
        </button>
        <p>
          {disabled
            ? "Choose groundwater for 3D."
            : pfas
              ? "3D terrain shows surface locations. Return to depths to inspect samples."
              : "Use Map’s vertical scale for terrain and wells."}
        </p>
        <div className="landTabs">
          {(["Off", "Hillshade", "Elevation"] as Style[]).map((style) => (
            <button
              key={style}
              aria-pressed={a.style === style}
              onClick={() => setLand({ style })}
            >
              {style}
            </button>
          ))}
        </div>
        {a.style === "Elevation" && (
          <div className="landRamp">
            0 <i /> 80 m
          </div>
        )}
        {a.style !== "Off" && (
          <label>
            Relief opacity · {a.alpha}%
            <input
              type="range"
              aria-label="Relief opacity"
              value={a.alpha}
              onChange={(ev) => setLand({ alpha: +ev.target.value })}
            />
          </label>
        )}
        <label>
          <input
            type="checkbox"
            checked={a.contours}
            onChange={() => setLand({ contours: !a.contours })}
          />
          5 m contours
        </label>
        <p>USGS 3DEP · 2021 · ~4.5 m grid · NAVD88. Hover for ground height.</p>
      </details>
      <details>
        <summary>
          <Layers size={17} />
          Environmental layers <small>{active || "Off"}</small>
        </summary>
        {keys.map((k) => (
          <div key={k}>
            <label>
              <input
                type="checkbox"
                aria-label={catalog[k][0]}
                checked={!!a.enabled[k]}
                onChange={() =>
                  setLand({
                    enabled: { ...a.enabled, [k]: a.enabled[k] ? 0 : 85 },
                  })
                }
              />
              <i style={{ background: catalog[k][1] }} />
              {catalog[k][0]}
              {a.enabled[k] ? (
                <small style={{ marginLeft: "auto" }}>{a.enabled[k]}%</small>
              ) : null}
            </label>
            {!!a.enabled[k] && (
              <input
                type="range"
                min="1"
                aria-label={catalog[k][0] + " opacity"}
                value={a.enabled[k]}
                onChange={(ev) =>
                  setLand({ enabled: { ...a.enabled, [k]: +ev.target.value } })
                }
              />
            )}
          </div>
        ))}
        <p>MassGIS · MassDEP · generalized features. Hover for details.</p>
      </details>
      {a.loading && <p role="status">Loading Cape Cod terrain…</p>}
      {a.error && (
        <button onClick={() => setLand({})}>Layers unavailable · Retry</button>
      )}
      {(a.terrain || active > 0 || a.contours || a.style !== "Off") && (
        <button
          className="landClear"
          onClick={() => {
            if (a.terrain) leaveTerrain?.();
            setLand(empty);
          }}
        >
          Clear terrain & layers
        </button>
      )}
    </div>
  );
}
function inspect(
  canvas: HTMLCanvasElement,
  locate: (x: number, y: number) => number[] | undefined,
) {
  const tag = document.createElement("div");
  tag.className = "landTip";
  tag.hidden = true;
  canvas.parentElement!.append(tag);
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.lineWidth = 7;
  const hide = () => (tag.hidden = true);
  function move(ev: PointerEvent) {
    if (ev.buttons || !state.ready || (!state.url && !state.terrain))
      return hide();
    const ll = locate(ev.offsetX, ev.offsetY);
    if (!ll) return hide();
    const [lon, lat] = ll,
      h = elevation(lon, lat);
    if (h === undefined) return hide();
    const x = ((lon - w) * W) / (e - w),
      y = ((n - lat) * H) / (n - s);
    const names = new Set<string>();
    for (const k of keys)
      if (state.enabled[k])
        for (const {
          path,
          box: [l, t, r, b],
          name,
        } of shapes[k]) {
          if (x < l - 4 || x > r + 4 || y < t - 4 || y > b + 4) continue;
          if (
            (!linear(k) && ctx.isPointInPath(path, x, y, "evenodd")) ||
            ctx.isPointInStroke(path, x, y)
          )
            names.add(catalog[k][0] + (name ? " · " + name : ""));
        }
    tag.textContent = [h.toFixed(1) + " m NAVD88 · USGS", ...names].join("\n");
    tag.hidden = false;
    tag.style.left =
      Math.max(
        0,
        Math.min(ev.offsetX + 14, canvas.clientWidth - tag.offsetWidth - 5),
      ) + "px";
    tag.style.top = Math.max(0, ev.offsetY - tag.offsetHeight - 10) + "px";
  }
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerleave", hide);
  const off = subscribe(hide);
  return () => {
    off();
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerleave", hide);
    tag.remove();
  };
}
export function planarLand(m: Plan) {
  let url = "";
  const release = inspect(m.getCanvas(), (x, y) =>
    m.unproject([x, y]).toArray(),
  );
  function apply() {
    if (url === state.url) return;
    url = state.url;
    m.getCanvas().dataset.land = url ? "visible" : "off";
    if (m.getLayer("land")) m.removeLayer("land");
    if (m.getSource("land")) m.removeSource("land");
    if (!url) return;
    m.addSource("land", {
      type: "canvas",
      canvas: surfaceCanvas!,
      animate: false,
      coordinates: [
        [w, n],
        [e, n],
        [e, s],
        [w, s],
      ],
    });
    m.addLayer(
      {
        id: "land",
        type: "raster",
        source: "land",
        paint: { "raster-fade-duration": 0 },
      },
      m.getLayer("idw") ? "idw" : m.getLayer("dots") ? "dots" : undefined,
    );
  }
  apply();
  const off = subscribe(apply);
  return () => {
    off();
    release();
  };
}
export function globeLand(C: typeof Engine, scene: Engine.Scene) {
  const layers = scene.imageryLayers;
  let url = "",
    layer: Engine.ImageryLayer | undefined;
  const release = inspect(scene.canvas, (x, y) => {
    const ray = scene.camera.getPickRay(new C.Cartesian2(x, y));
    const hit = ray && scene.globe.show && scene.globe.pick(ray, scene);
    if (!hit) return;
    const p = C.Cartographic.fromCartesian(hit);
    return [C.Math.toDegrees(p.longitude), C.Math.toDegrees(p.latitude)];
  });
  function apply() {
    if (url === state.url && (!url || (layer && layers.contains(layer))))
      return;
    url = state.url;
    if (layer && layers.contains(layer)) layers.remove(layer);
    layer = undefined;
    if (url) {
      if (!layers.length) {
        const a = document.createElement("canvas");
        a.width = a.height = 1;
        layers.addImageryProvider(
          new C.SingleTileImageryProvider({
            url: a.toDataURL(),
            tileWidth: 1,
            tileHeight: 1,
          }),
        );
      }
      layer = layers.addImageryProvider(
        new C.SingleTileImageryProvider({
          url,
          tileWidth: W,
          tileHeight: H,
          rectangle: C.Rectangle.fromDegrees(w, s, e, n),
        }),
      );
    }
    scene.requestRender();
  }
  const off = subscribe(apply);
  return {
    apply,
    release() {
      off();
      release();
    },
  };
}
