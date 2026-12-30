import { combined, perspectives } from "./twin";
import { useState } from "react";
import { Palette, BookmarkPlus, Trash2 } from "lucide-react";
import {
  catalog,
  keys,
  layerDefaults,
  linear,
  empty,
  setLand,
  useLand,
  type Key,
  type Paint,
} from "./Land";
import {
  useBasemap,
  choose,
  labels,
  fadeBase,
  setTone,
  setPoints,
  naturalTone,
  normalPoints,
  mutedTone,
  type Choice,
} from "./liveBasemap";

function Slider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <label>
      {label} · {value}%
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      />
    </label>
  );
}
export function ImageryStyle() {
  const { tone } = useBasemap();
  return (
    <details className="msStyle">
      <summary>Imagery adjustments</summary>
      <div className="msButtons">
        <button onClick={() => setTone(mutedTone)}>Muted aerial</button>
        <button onClick={() => setTone(naturalTone)}>Restore imagery</button>
      </div>
      {(["brightness", "contrast", "saturation"] as const).map((k) => (
        <Slider
          key={k}
          label={k[0].toUpperCase() + k.slice(1)}
          min={k === "brightness" ? -50 : k === "contrast" ? -80 : -100}
          max={k === "brightness" ? 50 : 80}
          value={tone[k]}
          onChange={(v) => setTone({ ...tone, [k]: v })}
        />
      ))}
      <small>Display only · 2D and 3D render tones differently.</small>
    </details>
  );
}
export function PointStyle() {
  const { points } = useBasemap();
  return (
    <details className="msStyle">
      <summary>2D monitoring symbols</summary>
      <div className="msButtons">
        {["type", "circle", "square"].map((shape) => (
          <button
            key={shape}
            aria-pressed={points.shape === shape}
            onClick={() => setPoints({ ...points, shape })}
          >
            {shape === "type"
              ? "By type"
              : shape === "circle"
                ? "Circle"
                : "Square"}
          </button>
        ))}
      </div>
      <Slider
        label="Marker scale"
        value={points.size}
        min={75}
        max={180}
        onChange={(size) => setPoints({ ...points, size })}
      />
      <button className="msLink" onClick={() => setPoints(normalPoints)}>
        Restore symbols
      </button>
    </details>
  );
}
export function LayerStyle({ id }: { id: Key }) {
  const a = useLand(),
    v = a.paints[id] ?? layerDefaults(id);
  const patch = (p: Partial<Paint>) =>
    setLand({ paints: { ...a.paints, [id]: { ...v, ...p } } });
  const pos = a.order.indexOf(id);
  const move = (by: number) => {
    const order = a.order.slice();
    order.splice(pos, 1);
    order.splice(pos + by, 0, id);
    setLand({ order });
  };
  return (
    <div className="msStyle">
      <div className="msButtons">
        {(linear(id)
          ? (["stroke"] as const)
          : (["fill", "stroke"] as const)
        ).map((k) => (
          <label key={k}>
            {k === "fill" ? "Fill" : "Line"}
            <input
              type="color"
              value={v[k]}
              onChange={(e) => patch({ [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {!linear(id) && (
        <Slider
          label="Fill opacity"
          min={0}
          max={100}
          value={v.fillOpacity}
          onChange={(fillOpacity) => patch({ fillOpacity })}
        />
      )}
      <label>
        Line width · {v.width} px
        <input
          aria-label="Line width"
          type="range"
          min=".5"
          max="8"
          step=".1"
          value={v.width}
          onChange={(e) => patch({ width: +e.target.value })}
        />
      </label>
      <div className="msButtons">
        {["solid", "dash", "dot"].map((pattern, i) => (
          <button
            key={pattern}
            aria-pressed={pattern === v.pattern}
            onClick={() => patch({ pattern })}
          >
            {["Solid", "Dashed", "Dotted"][i]}
          </button>
        ))}
      </div>
      <div className="msButtons">
        <button disabled={pos === keys.length - 1} onClick={() => move(1)}>
          Move up
        </button>
        <button disabled={!pos} onClick={() => move(-1)}>
          Move down
        </button>
      </div>
      <button
        className="msLink"
        onClick={() =>
          setLand({
            enabled: { ...a.enabled, [id]: 85 },
            paints: { ...a.paints, [id]: layerDefaults(id) },
          })
        }
      >
        Restore layer style
      </button>
    </div>
  );
}
export type SceneStyle = {
  layout: string;
  perspective: string;
  scale: number;
  opacity: number;
  grid: boolean;
  units: string;
  contrast?: boolean;
  aligned?: boolean;
};
export type ThemeProps = {
  dataset: string;
  sceneStyle: SceneStyle;
  applyScene: (s: SceneStyle) => void;
  present: () => void;
  visible: boolean;
  toggle: () => void;
  disabled?: boolean;
  underground: boolean;
};
type Theme = {
  name: string;
  choice: Choice;
  opacity: number;
  tone: typeof naturalTone;
  points: typeof normalPoints;
  visible: boolean;
  land: typeof empty;
  scene: SceneStyle;
};
const names = [
  "Site exploration",
  "Environmental context",
  "Topographic analysis",
  "Groundwater investigation",
  "Subsurface exploration",
  "Presentation",
];
const range = (n: number, min: number, max: number) =>
  Number.isFinite(n) && n >= min && n <= max;
function valid(t: Theme) {
  const { land: l, scene: s } = t;
  return (
    typeof t.name === "string" &&
    t.name.length > 0 &&
    t.name.length <= 48 &&
    Object.hasOwn(labels, t.choice) &&
    range(t.opacity, 0, 100) &&
    typeof t.visible === "boolean" &&
    ["2D", "3D", "Split"].includes(s.layout) &&
    perspectives.includes(s.perspective) &&
    range(s.scale, 1, 20) &&
    range(s.opacity, 0, 100) &&
    typeof s.grid === "boolean" &&
    [
      "ft",
      "m",
      "navd88-ft",
      "navd88-m",
      "depth-ft",
      "depth-m",
      "elevation-ft",
      "elevation-m",
    ].includes(s.units) &&
    range(t.tone.brightness, -50, 50) &&
    range(t.tone.contrast, -80, 80) &&
    range(t.tone.saturation, -100, 80) &&
    range(t.points.size, 75, 180) &&
    ["type", "square", "circle"].includes(t.points.shape) &&
    ["Off", "Elevation", "Hillshade"].includes(l.style) &&
    range(l.alpha, 0, 100) &&
    (l.geology === undefined || range(l.geology, 0, 100)) &&
    (l.borings === undefined || typeof l.borings === "boolean") &&
    typeof l.contours === "boolean" &&
    Array.isArray(l.order) &&
    l.order.length === keys.length &&
    keys.every((k) => {
      const p = l.paints[k];
      return (
        l.order.includes(k) &&
        range(l.enabled[k] ?? 0, 0, 100) &&
        (!p ||
          (/^#[\da-f]{6}$/i.test(p.stroke) &&
            /^#[\da-f]{6}$/i.test(p.fill) &&
            range(p.opacity, 1, 100) &&
            range(p.width, 0.5, 8) &&
            range(p.fillOpacity, 0, 100) &&
            ["dot", "dash", "solid"].includes(p.pattern)))
      );
    })
  );
}
export function Themes(p: ThemeProps) {
  const a = useLand(),
    base = useBasemap();
  const key = "sitelens.themes.v1." + p.dataset;
  const [saved, save] = useState<Theme[]>(() => {
    try {
      const list = JSON.parse(localStorage.getItem(key) ?? "[]");
      return Array.isArray(list)
        ? list.filter((t) => {
            try {
              return valid(t);
            } catch {
              return false;
            }
          })
        : [];
    } catch {
      return [];
    }
  });
  const [name, rename] = useState(""),
    [manage, open] = useState(false),
    [message, say] = useState("");
  const snapshot = (name: string): Theme => ({
    name,
    choice: base.choice,
    opacity: base.opacity,
    tone: base.tone,
    points: base.points,
    visible: p.visible,
    land: {
      style: a.style,
      alpha: a.alpha,
      contours: a.contours,
      geology: a.geology,
      borings: a.borings,
      enabled: a.enabled,
      paints: a.paints,
      order: a.order,
      terrain: a.terrain,
    },
    scene: p.sceneStyle,
  });
  function persist(list: Theme[], msg: string) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
      save(list);
      say(msg);
      rename("");
    } catch {
      say("Browser storage unavailable. Changes could not be saved.");
    }
  }
  function preset(i: number): Theme {
    const scene = {
      ...p.sceneStyle,
      layout: "2D",
      perspective: "Oblique",
      grid: true,
      opacity: p.dataset === "pfas" ? 38 : 53,
    };
    const t: Theme = {
      name: names[i],
      land: { ...empty },
      scene,
      visible: true,
      choice: ["none", "carto", "street"].includes(base.choice)
        ? "auto"
        : base.choice,
      opacity: 100,
      tone: naturalTone,
      points: normalPoints,
    };
    if (i === 1) {
      t.land.enabled = {
        marsh: 85,
        water: 85,
        streams: 100,
        zone: 75,
        iwpa: 75,
      };
      t.tone = mutedTone;
    }
    if (i === 2) {
      t.land.style = "Elevation";
      t.land.contours = true;
      t.points = { ...normalPoints, size: 80 };
    }
    if (i === 3) {
      t.tone = mutedTone;
      t.points = { ...normalPoints, size: 145 };
    }
    if (i === 4) {
      scene.layout = "3D";
      scene.perspective = "Underground";
      scene.opacity = 0;
    }
    if (i === 5) t.points = { ...normalPoints, size: 115 };
    return t;
  }
  const blocked = (t: Theme) =>
    t.scene.layout !== "2D" &&
    (p.disabled ||
      (!p.underground &&
        (t.scene.perspective === "Underground" ||
          t.scene.perspective === "X-ray")));
  function apply(t: Theme, presentation = false) {
    if (blocked(t)) {
      say("This theme needs groundwater with measured depths.");
      return;
    }
    if (base.choice !== t.choice) choose(t.choice, t.opacity);
    else if (base.opacity !== t.opacity) fadeBase(t.opacity);
    setTone(t.tone);
    setPoints(t.points);
    if (t.visible !== p.visible) p.toggle();
    p.applyScene(t.scene);
    setLand({
      ...empty,
      ...t.land,
      terrain:
        t.scene.layout !== "2D" &&
        (t.scene.perspective === "Surface" || combined(t.scene.perspective)),
    });
    say("Last applied · " + t.name);
    open(false);
    if (presentation) p.present();
  }
  return (
    <div className="msThemes">
      <div className="msPicker">
        <Palette size={17} />
        <select
          aria-label="Apply map theme"
          value=""
          onChange={(e) => {
            const i = Number(e.target.value);
            apply(
              i < names.length ? preset(i) : saved[i - names.length],
              i === 5,
            );
          }}
        >
          <option value="" disabled>
            Map themes
          </option>
          <optgroup label="Presets">
            {names.map((n, i) => (
              <option key={n} value={i} disabled={blocked(preset(i))}>
                {n}
              </option>
            ))}
          </optgroup>
          {saved.length > 0 && (
            <optgroup label="Saved in this browser">
              {saved.map((t, i) => (
                <option
                  key={t.name}
                  disabled={blocked(t)}
                  value={names.length + i}
                >
                  {t.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        <button
          aria-label="Save or manage themes"
          title="Save or manage themes"
          aria-expanded={manage}
          onClick={() => {
            open(!manage);
            say("");
          }}
        >
          <BookmarkPlus size={18} />
        </button>
      </div>
      {manage && (
        <div className="msEdit">
          <strong>Save current appearance</strong>
          <p>
            Includes layout, camera preset, symbols, overlays and imagery.
            Filters and map extent stay separate.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const n = name.trim();
              if (!n) return;
              if (
                [...names, ...saved.map((t) => t.name)].some(
                  (x) => x.toLowerCase() === n.toLowerCase(),
                )
              ) {
                say("Choose a different theme name.");
                return;
              }
              persist([...saved, snapshot(n)], "Saved in this browser");
            }}
          >
            <input
              aria-label="Theme name"
              maxLength={48}
              value={name}
              onChange={(e) => rename(e.target.value)}
              placeholder="Theme name"
            />
            <button disabled={!name.trim()}>Save</button>
          </form>
          {saved.map((t) => (
            <div className="msButtons" key={t.name}>
              <button disabled={blocked(t)} onClick={() => apply(t)}>
                {t.name}
              </button>
              <button
                aria-label={"Delete " + t.name}
                onClick={() => {
                  if (confirm("Delete “" + t.name + "” from this browser?"))
                    persist(
                      saved.filter((s) => s !== t),
                      "Theme deleted",
                    );
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <button
            className="msLink"
            onClick={() =>
              apply({
                ...preset(0),
                choice: "auto",
                scene: {
                  ...preset(0).scene,
                  scale: p.dataset === "pfas" ? 3 : 6,
                  units: p.dataset === "pfas" ? "ft" : "depth-ft",
                  contrast: true,
                },
              })
            }
          >
            Restore map defaults
          </button>
        </div>
      )}
      {message && <small role="status">{message}</small>}
    </div>
  );
}
