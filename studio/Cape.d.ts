import type { ReactNode, SVGProps } from "react";
import type { XY } from "../plume";
import type { Positions } from "../tableLayout";
import type { Paths } from "../leaders";
type Station = { name: string; x: number; y: number; points: XY[] };
type Style = {
  marker: string;
  concentration?: string;
  leaders: boolean;
  font: number;
  placement: string;
  symbol: number;
};
export type Presentation = { style: Style };
export type SavedLayout = Presentation & {
  boxes: {
    key: string;
    x: number;
    y: number;
    side?: string;
    bends?: XY[];
    lock?: boolean;
  }[];
};
export function useCapeEditor(options: {
  analytes: string[];
  stations: Station[];
  context: Station[];
  w: number;
  h: number;
  url: string;
  positions: Positions;
  locks: Positions;
  bends: Paths;
  saved?: SavedLayout;
  presentation?: Style;
  busy: boolean;
  enabled: boolean;
  active: boolean;
  shared?: Presentation;
  applyAll?: (v: Presentation) => void;
  photo: string;
  editing: boolean;
  storage?: string;
}): {
  wrap: (children: ReactNode) => ReactNode;
  table: (key: string) => {
    x: number;
    y: number;
    events: SVGProps<SVGGElement>;
    badge: ReactNode;
  };
  handles: ReactNode;
  links: (classes?: Map<string, { color: string; label: string }>) => ReactNode;
  reset: () => void;
  clearPaths: () => void;
  style: Style;
  locked: Positions;
  manual: Paths;
  score: number;
  crossings: number;
  issues: { name: string }[];
  findings: { reason: string; cost: number; names: string[] }[];
  snapshot: SavedLayout;
};
