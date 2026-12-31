import { combined, perspectives } from "./twin";
import {
  Themes,
  PointStyle,
  ImageryStyle,
  LayerStyle,
  type ThemeProps,
} from "./MapThemes";
import { useEffect, useState, useRef, type ReactNode } from "react";
import {
  Layers,
  Mountain,
  Map as MapIcon,
  Box,
  Search,
  SlidersHorizontal,
  ChevronRight,
  GripVertical,
  MapPin,
  Globe,
  Scan,
  ScanLine,
  SquareDashed,
  Boxes,
  Layers3,
} from "lucide-react";
import {
  previewRelief,
  layerDefaults,
  catalog,
  keys,
  empty,
  setLand,
  useLand,
} from "./Land";
import { useBasemap, labels, localPhoto } from "./liveBasemap";
import { BasemapGallery } from "./BasemapGallery";
import "./mapStudio.css";

import { Geology } from "./GeologyPanel";
import type { Cut } from "./Cutaway";
const tabs = ["Layers", "Basemap", "Terrain", "3D"] as const;
const shots = perspectives;
type Props = ThemeProps & {
  heads?: { active: boolean; controls: ReactNode; clear: () => void };
  profile: ReactNode;
  cut: Cut;
  clearSelection: () => void;
  title: string;
  description: string;
  visible: boolean;
  toggle: () => void;
  focus: () => void;
  three: boolean;
  disabled?: boolean;
  underground: boolean;
  perspective: string;
  choose: (name: string) => void;
  leave: () => void;
  scene: ReactNode;
  children: ReactNode;
  shortcut?: ReactNode;
  hidden?: boolean;
};
function overlays(a: ReturnType<typeof useLand>) {
  return (
    keys.filter((k) => a.enabled[k]).length +
    Number(!!a.geology) +
    Number(a.borings) +
    Number(a.contours) +
    Number(a.style !== "Off")
  );
}
export function OverlayBadge({ heads = false }: { heads?: boolean }) {
  const a = useLand(),
    count = overlays(a) + Number(heads);
  return count ? (
    <b aria-hidden className="filterBadge">
      {count}
    </b>
  ) : null;
}
function ReliefPreview({ style }: { style: "Hillshade" | "Elevation" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    previewRelief(ref.current!, style).catch(() => {
      if (ref.current) ref.current.hidden = true;
    });
  }, [style]);
  return <canvas aria-hidden ref={ref} width="300" height="180" />;
}
let preferredWidth = 378;
export function MapStudio(p: Props) {
  const a = useLand(),
    base = useBasemap();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Layers"),
    [query, search] = useState(""),
    [only, filter] = useState(false),
    [edit, adjust] = useState("");
  const [width, resize] = useState(preferredWidth);
  const ref = useRef<HTMLDivElement>(null);
  const change = (n: number) => {
    const value = Math.max(328, Math.min(520, Math.round(n)));
    preferredWidth = value;
    resize(value);
    ref.current
      ?.closest<HTMLElement>(".workspace")
      ?.style.setProperty("--mapWidth", value + "px");
  };
  const go = (t: typeof tab) => {
    setTab(t);
    if (ref.current) ref.current.scrollTop = 0;
  };
  const count = overlays(a) + Number(p.visible) + Number(!!p.heads?.active);
  const match = (name: string, on: boolean) =>
    (!only || on) && name.toLowerCase().includes(query.trim().toLowerCase());
  const heads = p.heads && match("Groundwater elevation contours survey water table heads", p.heads.active);
  const data = match(
    p.title + " " + p.description + " monitoring locations",
    p.visible,
  );
  const surface = match("Geology surficial geology surface units", !!a.geology),
    logs = match("Geology boreholes borings lithology logs", a.borings);
  const env = [...a.order]
    .reverse()
    .filter((k) => match(catalog[k][0] + " environmental", !!a.enabled[k]));
  const relief = match("Terrain elevation hillshade relief", a.style !== "Off"),
    lines = match("Terrain 5 m contours", a.contours);
  const contour = (
    <label className="msRow">
      <input
        type="checkbox"
        checked={a.contours}
        onChange={() => setLand({ contours: !a.contours })}
      />
      5 m contours
    </label>
  );
  return (
    <div className="ms" hidden={p.hidden}>
      <div
        className="msResize"
        role="separator"
        aria-label="Resize Map Studio"
        aria-orientation="vertical"
        aria-valuenow={width}
        aria-valuemin={328}
        aria-valuemax={520}
        tabIndex={0}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            change(
              e.clientX -
                e.currentTarget.parentElement!.getBoundingClientRect().left,
            );
        }}
        onKeyDown={(e) => {
          if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
            e.preventDefault();
            change(width + (e.key === "ArrowLeft" ? -16 : 16));
          }
        }}
      >
        <GripVertical size={15} />
      </div>
      <Themes {...p} />
      <nav className="msNav" aria-label="Map Studio">
        {tabs.map((t, i) => {
          const Icon = [Layers, MapIcon, Mountain, Box][i];
          return (
            <button
              key={t}
              aria-label={t === "3D" ? "3D settings" : t}
              aria-pressed={t === tab}
              onClick={() => go(t)}
            >
              <Icon size={17} />
              {t === "3D" ? "3D scene" : t}
            </button>
          );
        })}
      </nav>
      <div className="toolScroll" ref={ref}>
        {a.loading && <p role="status">Loading terrain and layers…</p>}
        {a.error && (
          <button className="msLink" onClick={() => setLand({})}>
            Layers unavailable · Retry
          </button>
        )}
        {tab === "Layers" && (
          <>
            <div className="msFind">
              <Search size={16} />
              <input
                type="search"
                aria-label="Search layers"
                placeholder="Search layers"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </div>
            <div className="msLine">
              <b aria-live="polite">
                {count} active {count === 1 ? "layer" : "layers"}
              </b>
              <label>
                <input
                  type="checkbox"
                  checked={only}
                  onChange={(e) => filter(e.target.checked)}
                />{" "}
                Active only
              </label>
            </div>
            {heads && p.heads?.controls}
            {data && (
              <>
                <h4>Monitoring data</h4>
                <div className="msRow">
                  <input
                    type="checkbox"
                    aria-label="Toggle network"
                    checked={p.visible}
                    onChange={p.toggle}
                  />
                  <MapPin size={16} />
                  <div>
                    <strong>{p.title}</strong>
                    <small>{p.description}</small>
                  </div>
                </div>
                {p.shortcut}
                <PointStyle />
                <details className="msProps">
                  <summary>Layer details &amp; display</summary>
                  {p.children}
                </details>
              </>
            )}
            {(surface || logs) && (
              <Geology
                disabled={p.disabled}
                surface={surface}
                logs={logs}
                cut={p.cut}
                choose={(name) => {
                  p.clearSelection();
                  p.choose(name);
                }}
              />
            )}
            {logs && !p.disabled && p.profile}
            {!!env.length && (
              <>
                <h4>Environmental</h4>
                {env.map((k) => {
                  const [name, color] = catalog[k],
                    value = a.enabled[k] || 0;
                  const set = (v: number) =>
                    setLand({
                      enabled: { ...a.enabled, [k]: v },
                      paints: {
                        ...a.paints,
                        [k]: {
                          ...(a.paints[k] ?? layerDefaults(k)),
                          opacity: v || value,
                        },
                      },
                    });
                  return (
                    <div key={k}>
                      <div className="msRow">
                        <label>
                          <input
                            aria-label={name}
                            type="checkbox"
                            checked={!!value}
                            onChange={() =>
                              set(value ? 0 : (a.paints[k]?.opacity ?? 85))
                            }
                          />
                          <i
                            style={{ background: a.paints[k]?.stroke ?? color }}
                          />
                          {name}
                        </label>
                        {value > 0 && (
                          <button
                            aria-label={name + " settings"}
                            aria-expanded={edit === k}
                            onClick={() => adjust(edit === k ? "" : k)}
                          >
                            {value}% <SlidersHorizontal size={14} />
                          </button>
                        )}
                      </div>
                      {value > 0 && edit === k && (
                        <div className="msEdit">
                          <label>
                            Opacity · {value}%
                            <input
                              aria-label={name + " opacity"}
                              type="range"
                              min="1"
                              value={value}
                              onChange={(e) => set(+e.target.value)}
                            />
                          </label>
                          <LayerStyle id={k} />
                          <small>
                            MassGIS · MassDEP · Generalized features
                          </small>
                        </div>
                      )}
                    </div>
                  );
                })}
              </>
            )}
            {(relief || lines) && <h4>Topography</h4>}
            {relief && (
              <div className="msRow">
                <label>
                  <input
                    type="checkbox"
                    aria-label="Relief"
                    checked={a.style !== "Off"}
                    onChange={() =>
                      setLand({
                        style: a.style === "Off" ? "Elevation" : "Off",
                      })
                    }
                  />
                  <Mountain size={16} />
                  {a.style === "Off" ? "Terrain relief" : a.style}
                </label>
                <button onClick={() => go("Terrain")}>
                  {a.style === "Off" ? "Style" : a.alpha + "%"}
                  <ChevronRight size={15} />
                </button>
              </div>
            )}
            {lines && contour}
            {!heads && !surface && !logs && !data && !env.length && !relief && !lines && (
              <p>
                No matching layers.{" "}
                <button
                  className="msLink"
                  onClick={() => {
                    search("");
                    filter(false);
                  }}
                >
                  Show all
                </button>
              </p>
            )}
            <button className="msBase" onClick={() => go("Basemap")}>
              <MapIcon size={18} /> {labels[base.active]} · {base.opacity}%{" "}
              <ChevronRight size={16} />
            </button>
          </>
        )}
        {tab === "Basemap" && (
          <>
            <h4>Current basemap</h4>
            <strong>
              {labels[base.active]} · {base.opacity}%
            </strong>
            <ImageryStyle />
            <BasemapGallery expanded focus={p.focus} />
          </>
        )}
        {tab === "Terrain" && (
          <div className="landTools">
            <h4>Surface style</h4>
            <div className="msCards">
              {(["Off", "Hillshade", "Elevation"] as const).map((style) => (
                <button
                  key={style}
                  aria-pressed={a.style === style}
                  onClick={() => setLand({ style })}
                >
                  {style === "Off" ? (
                    <i
                      className={"bgThumb bg-" + base.active}
                      style={
                        {
                          "--photo": "url(" + localPhoto + ")",
                        } as React.CSSProperties
                      }
                    />
                  ) : (
                    <ReliefPreview style={style} />
                  )}
                  {style === "Off" ? "Natural" : style}
                </button>
              ))}
            </div>
            {a.style === "Off" && (
              <p>
                {base.active === "none" || base.opacity === 0
                  ? "Choose a visible basemap to see imagery on the terrain."
                  : "Natural shows your basemap over LiDAR terrain in Surface view."}
              </p>
            )}
            {a.style === "Elevation" && (
              <div className="landRamp">
                0 <i />
                80 m
              </div>
            )}
            {a.style !== "Off" && (
              <label>
                Relief opacity · {a.alpha}%
                <input
                  type="range"
                  aria-label="Relief opacity"
                  value={a.alpha}
                  onChange={(e) => setLand({ alpha: +e.target.value })}
                />
              </label>
            )}
            {contour}
            <p>
              USGS 3DEP · 2021 · ~4.5 m grid · NAVD88. Hover for ground height.
            </p>
            <h4>3D surface</h4>
            <button
              className="landLaunch"
              disabled={p.disabled || a.loading}
              onClick={() => {
                if (p.perspective !== "Surface" || !p.three)
                  p.choose("Surface");
                go("3D");
              }}
            >
              {p.perspective === "Surface" && p.three
                ? "Surface settings"
                : "Explore 3D terrain"}
            </button>
            {p.disabled && <p>Choose groundwater for 3D.</p>}
          </div>
        )}
        {tab === "3D" &&
          (p.disabled ? (
            <p>Choose groundwater to explore 3D.</p>
          ) : (
            <>
              <h4>Camera perspective</h4>
              <div className="msCards shots">
                {shots.map((name, i) => {
                  const Icon = [
                    Globe,
                    Scan,
                    Boxes,
                    Layers3,
                    ScanLine,
                    SquareDashed,
                  ][i];
                  return (
                    <button
                      key={name}
                      disabled={
                        a.loading || ((i === 3 || i === 4) && !p.underground)
                      }
                      aria-pressed={p.three && name === p.perspective}
                      onClick={() => p.choose(name)}
                    >
                      <Icon size={20} />
                      {name}
                    </button>
                  );
                })}
              </div>
              {p.three && combined(p.perspective) && (
                <p>
                  {p.perspective === "Cutaway"
                    ? "Use Place cutaway on the terrain or the Split map. Change shape and size beside it."
                    : "Look through LiDAR terrain to see wells and samples."}{" "}
                  Terrain and samples share one vertical scale. Adjust opacity
                  to see more or less ground.
                </p>
              )}
              {!p.three ? (
                <p>Choose a perspective to enter 3D.</p>
              ) : (
                <>
                  <h4>Scene display</h4>
                  {p.scene}
                </>
              )}
            </>
          ))}
        {(tab === "Layers" || tab === "Terrain") &&
          (a.terrain || overlays(a) > 0 || p.heads?.active) && (
            <button
              className="msLink"
              onClick={() => {
                if (a.terrain) p.leave();
                p.heads?.clear();
                setLand(empty);
              }}
            >
              Clear terrain &amp; layers
            </button>
          )}
      </div>
    </div>
  );
}
