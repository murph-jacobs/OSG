import { Play, Layers, Activity, Crosshair, Sun } from "lucide-react";

export const presets = {
  standard: {
    name: "Standard flight",
    detail: "Forward view · 10 m/s",
    icon: Play,
    speed: 10,
  },
  glow: {
    name: "Concentration halos",
    detail: "Detection glow · 10 m/s",
    icon: Sun,
    speed: 10,
  },
  inspect: {
    name: "Sample inspection",
    detail: "Expanded · 5 m/s",
    icon: Crosshair,
    speed: 5,
  },
  section: {
    name: "Chloride transect",
    detail: "Full route · 5 m/s",
    icon: Activity,
    speed: 5,
  },
  curtain: {
    name: "3D chloride curtain",
    detail: "Side view + interpolated transect · 5 m/s",
    icon: Layers,
    speed: 5,
  },
};
export type Preset = keyof typeof presets;
export function FlightPresets({
  pfas,
  title,
  launch,
}: {
  pfas: boolean;
  title: string;
  launch: (id: Preset) => void;
}) {
  function button(id: Preset) {
    const { name, detail, icon: Icon } = presets[id];
    return (
      <button
        key={id}
        type="button"
        data-preset={id}
        onClick={() => launch(id)}
      >
        <Icon size={17} aria-hidden />
        <span>
          {name}
          <small>{detail}</small>
        </span>
      </button>
    );
  }
  return (
    <div role="group" className="flPresets" aria-label="One-click demonstrations">
      <strong>ONE-CLICK DEMOS</strong>
      <div className="flTiles">
        {!pfas && button("curtain")}
        {!pfas && button("section")}
        {button("standard")}
        {button("glow")}
        {button("inspect")}
      </div>
      <p>
        {pfas
          ? title + " · 2022 groundwater · 0 m NAVD88"
          : title +
            " · QW2016 · −5 m NGVD29. Curtain and transect use experimental chloride estimates."}
      </p>
    </div>
  );
}
