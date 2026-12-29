// The guide is local to one camera workspace. Slider updates don't rebuild the scene.
export type Probe = {
  depth: number;
  elevation?: number;
  selected?: string;
  collapsed: boolean;
};
export function makeProbe() {
  let state: Probe = { depth: 212, collapsed: false };
  const listeners = new Set<() => void>();
  return {
    read: () => state,
    listen(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    update(next: Probe) {
      state = next;
      listeners.forEach((fn) => fn());
    },
  };
}
export type Guide = ReturnType<typeof makeProbe>;
type Log = { depth: number; rows: [number, number, string][] };
export function extent(log: Log) {
  return Math.max(log.depth, ...log.rows.map((r) => r[1]));
}
export function sampleLog<T extends Log>(
  log: T,
  z: number,
): T["rows"][number] | undefined {
  return log.rows.find(
    ([a, b], i) => z >= a && (z < b || (z === b && i === log.rows.length - 1)),
  );
}
export function probeDepth(p: Probe, land: number, limit: number) {
  return p.elevation === undefined
    ? Math.min(limit, p.depth)
    : (land - p.elevation) / 0.3048;
}
