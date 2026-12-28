import type { Paths } from "./leaders";
import type { XY } from "./plume";
import type { Positions } from "./tableLayout";
import { valid } from "./reportingArea";
export type DisplayMode = "all" | "sampled" | "context";
export const defaults = {
  display: "all" as DisplayMode,
  dates: true,
  depth: true,
  analyte: "Both",
  year: "",
  deep: false,
  compare: false,
  shade: true,
  number: "2-3",
  labels: true,
  boundary: true,
  padding: 1,
};
export type Config = typeof defaults & {
  presentation?: import("./studio/Cape").Presentation["style"];
  paper?: import("./studio/export").Paper;
};
export type Entry = {
  name: string;
  ring: XY[];
  ids?: string[];
  config?: Config;
  studio?: Record<string, import("./studio/Cape").SavedLayout>;
  locks?: Record<string, Positions>;
  bends?: Record<string, Paths>;
  capacity?: number;
  filtered?: boolean;
  preset?: boolean;
};
export const demos: Entry[] = [
  {
    name: "AOC 1 · North",
    ring: [
      [-70.54695, 41.64214],
      [-70.54655, 41.64165],
      [-70.5431, 41.64155],
      [-70.54243, 41.64295],
      [-70.5431, 41.6435],
      [-70.54686, 41.64343],
    ],
  },
  {
    name: "AOC 2 · East",
    ring: [
      [-70.54223, 41.63725],
      [-70.5405, 41.63689],
      [-70.53893, 41.63738],
      [-70.53874, 41.63838],
      [-70.5406, 41.63919],
      [-70.54223, 41.63867],
    ],
  },
  {
    name: "AOC 3 · West",
    ring: [
      [-70.54662, 41.63501],
      [-70.54574, 41.63367],
      [-70.54278, 41.63359],
      [-70.54235, 41.6355],
      [-70.5436, 41.63639],
      [-70.54615, 41.63645],
    ],
  },
  {
    name: "AOC 4 · High density",
    ring: [
      [-70.5475, 41.6382],
      [-70.5469, 41.637],
      [-70.54229, 41.637],
      [-70.54229, 41.64086],
      [-70.54306, 41.64147],
      [-70.54697, 41.64147],
    ],
  },
];
export const storage = "sitelens.cape.v1.1.figures.r5";
export function readLibrary(): Entry[] {
  try {
    const entries = JSON.parse(localStorage.getItem(storage) ?? "[]");
    return entries.filter(
      (e: Entry) =>
        typeof e.name === "string" &&
        e.config &&
        Array.isArray(e.ids) &&
        e.ids.length &&
        Array.isArray(e.ring) &&
        (!e.ring.length || valid(e.ring)),
    );
  } catch {
    return [];
  }
}
