import { useEffect, useRef, useState } from "react";
import { FolderOpen, Save, Trash2, X } from "lucide-react";
import type { XY } from "./sectionData";
import "./annotations.css";

export type Pin = {
  id: string;
  anchor: string;
  location: boolean;
  chemistry: string;
  position?: XY;
  bend?: XY;
};
export const defaults = {
  display: "peak",
  terrain: false,
  labels: false,
  missing: "Show",
  groundwater: false,
  day: "",
  height: 0,
  zoom: 1,
  metric: false,
};
export type Settings = typeof defaults;
export type Snapshot = {
  criteria?: import("./criteria").Criteria;
  paused?: import("./criteria").Scenario;
  band?: import("./Explore").Band;
  style?: import("./Symbology").Style;
  isolate?: number | null;
  name: string;
  line: XY[];
  radius: number;
  year: string;
  analyte: string;
  selected?: string;
  site: string;
  pins: Pin[];
  settings: Settings;
};
const key = "osg.cape.v1.sections";
function read(): Snapshot[] {
  const data = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (
    !Array.isArray(data) ||
    !data.every(
      (s) =>
        typeof s?.name === "string" &&
        Array.isArray(s.pins) &&
        Array.isArray(s.line) &&
        s.line.length >= 2 &&
        s.line.every(
          (xy: XY) =>
            Array.isArray(xy) && xy.length === 2 && xy.every(Number.isFinite),
        ) &&
        s.settings,
    )
  )
    throw Error("Invalid library");
  return data;
}
export function Library({
  snapshot,
  open,
  saveOnly = false,
}: {
  snapshot: Snapshot;
  open: (s: Snapshot | null) => void;
  saveOnly?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [list, update] = useState<Snapshot[]>([]);
  const [name, rename] = useState("");
  const [error, warn] = useState("");
  const [pending, confirm] = useState("");
  function start() {
    warn("");
    rename(snapshot.name);
    confirm("");
    try {
      update(read());
    } catch {
      warn(
        "Cannot read this browser’s storage. Saved sections are unavailable.",
      );
    }
    dialog.current?.showModal();
  }
  function write(remove?: string) {
    const title = name.trim();
    if (!remove && !title) return;
    try {
      const current = read();
      if (remove) {
        localStorage.setItem(
          key,
          JSON.stringify(current.filter((s) => s.name !== remove)),
        );
        update(read());
        confirm("");
        return;
      }
      const next = { ...snapshot, name: title };
      const exists = current.some((s) => s.name === title);
      if (exists && pending !== "replace") {
        confirm("replace");
        return;
      }
      localStorage.setItem(
        key,
        JSON.stringify([next, ...current.filter((s) => s.name !== title)]),
      );
      dialog.current?.close();
      open(next);
    } catch {
      warn("Unable to save. Check browser storage and available space.");
    }
  }
  useEffect(() => {
    if (!saveOnly) start();
  }, [saveOnly, snapshot.name]);
  const form = snapshot.line.length > 0 && (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        write();
      }}
    >
      <label>
        Transect name
        <input
          required
          maxLength={80}
          value={name}
          placeholder="e.g. North field A–B"
          onChange={(e) => {
            rename(e.target.value);
            confirm("");
          }}
        />
      </label>
      <button className="sectPrimary" disabled={!name.trim()}>
        {pending === "replace" ? "Confirm replacement" : "Save transect"}
      </button>
    </form>
  );
  if (!saveOnly)
    return (
      <div className="library inlineLibrary">
        {error && <p role="alert">{error}</p>}
        {form}{" "}
        {snapshot.line.length > 0 && (
          <p>
            Opening another section or starting a new line replaces unsaved
            changes. Save first to keep them.
          </p>
        )}
        {snapshot.line.length > 0 && (
          <button
            onClick={() => {
              dialog.current?.close();
              open(null);
            }}
          >
            Draw new transect
          </button>
        )}
        <hr />
        <strong>Saved transects</strong>
        {!list.length && !error && (
          <p>
            No saved transects yet. Draw a line and choose Save in the section.
          </p>
        )}
        {list.map((s) => (
          <div className="savedItem" key={s.name}>
            <button
              onClick={() => {
                dialog.current?.close();
                open(s);
              }}
            >
              <strong>{s.name}</strong>
              <small>
                ±{s.radius} m · {s.analyte} · {s.year} · {s.pins.length} pinned
              </small>
            </button>
            <button
              aria-label={"Delete " + s.name}
              onClick={() =>
                pending === "remove:" + s.name
                  ? write(s.name)
                  : confirm("remove:" + s.name)
              }
            >
              {pending === "remove:" + s.name ? "Confirm delete" : <Trash2 />}
            </button>
          </div>
        ))}
      </div>
    );
  return (
    <>
      <button
        className="libraryButton"
        title={saveOnly ? "Save transect" : "Saved transects"}
        aria-label={saveOnly ? "Save transect" : "Saved transects"}
        onClick={start}
      >
        {saveOnly ? <Save /> : <FolderOpen />}
        <span>{saveOnly ? "Save" : "Transects"}</span>
      </button>
      <dialog
        className="library"
        aria-label={saveOnly ? "Save transect" : "Saved transects"}
        ref={dialog}
        onCancel={(e) => e.stopPropagation()}
      >
        <div className="row">
          <strong>{saveOnly ? "Save transect" : "Saved transects"}</strong>
          <button
            aria-label="Close transects"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <p>
          Stored in this browser on this device, including the corridor, filters
          and callout layout.
        </p>
        {error && <p role="alert">{error}</p>}
        {form}{" "}
      </dialog>
    </>
  );
}
