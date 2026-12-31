import { useState } from "react";
import type { XY } from "./sectionData";
type Settings = {
  compound?: string;
  path: XY[];
  demo: boolean;
  height: number;
  depth: boolean;
  slow: boolean;
  speed: number;
  smooth: boolean;
};
type Save = Settings & { name: string };

function read(key: string): Save[] {
  const items = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (
    !Array.isArray(items) ||
    !items.every(
      (s: Save) =>
        s &&
        typeof s.name === "string" &&
        typeof s.demo === "boolean" &&
        typeof s.depth === "boolean" &&
        typeof s.slow === "boolean" &&
        Number.isFinite(s.height) &&
        [5, 10, 20].includes(s.speed) &&
        Array.isArray(s.path) &&
        s.path.length >= 2 &&
        s.path.every(
          (p) =>
            Array.isArray(p) &&
            p.length === 2 &&
            p.every(Number.isFinite) &&
            Math.abs(p[0] + 70.54) < 0.3 &&
            Math.abs(p[1] - 41.64) < 0.3,
        ),
    )
  )
    throw Error();
  return items;
}
export function FlightLibrary({
  settings,
  restore,
  valid,
}: {
  settings: Settings;
  restore: (s: Settings) => void;
  valid: boolean;
}) {
  const key = settings.compound
    ? "sitelens.pfas.flights.1"
    : "sitelens.cape.flights.1";
  const [items, show] = useState(() => {
    try {
      return read(key);
    } catch {
      return [];
    }
  });
  const [name, edit] = useState(""),
    [message, tell] = useState("");
  function write(change: (old: Save[]) => Save[], notice: string) {
    try {
      const next = change(read(key));
      localStorage.setItem(key, JSON.stringify(next));
      show(next);
      tell(notice);
    } catch {
      tell("Could not access saved paths. Check browser storage.");
    }
  }
  return (
    <div className="flLibrary">
      <b>Saved paths · this browser</b>
      <form
        className="flRow"
        onSubmit={(e) => {
          e.preventDefault();
          const label = name.trim();
          if (!valid || !label) return;
          if (
            items.some((x) => x.name === label) &&
            !confirm("Replace this saved path?")
          )
            return;
          write(
            (old) => [
              { ...settings, name: label },
              ...old.filter((s) => s.name !== label),
            ],
            "Path saved",
          );
        }}
      >
        <input
          placeholder="Name this path"
          aria-label="Path name"
          value={name}
          maxLength={70}
          onChange={(e) => {
            edit(e.target.value);
            tell("");
          }}
        />
        <button disabled={!valid || !name.trim()}>Save path</button>
      </form>
      <div role="status">{message}</div>
      {items.map((s) => (
        <div className="flRow" key={s.name}>
          <button
            onClick={() => {
              restore(s);
              edit(s.name);
              tell("Path loaded");
            }}
          >
            {s.name} · {s.compound && s.compound + " · "}
            {s.height}{" "}
            {s.depth ? "ft deep" : s.compound ? "m NAVD88" : "m NGVD29"}
          </button>
          <button
            aria-label={"Delete " + s.name}
            onClick={() => {
              if (confirm("Delete this saved path?"))
                write(
                  (old) => old.filter((x) => x.name !== s.name),
                  "Path removed",
                );
            }}
          >
            ×
          </button>
        </div>
      ))}
      <p>
        {settings.compound
          ? "Restores the PFAS route, compound and flight settings."
          : "Restores the route and flight settings. Uses the current analyte and, for drawn paths, current map filters."}
      </p>
    </div>
  );
}
