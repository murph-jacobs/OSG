import data from "./head1995.json" with { type: "json" };

export const survey = data.wells;
export type HeadLayer = {
  enabled: boolean;
  step: 1 | 2;
  measurements: boolean;
  opacity: number;
};
export const initialHeads: HeadLayer = {
  enabled: false,
  step: 2,
  measurements: true,
  opacity: 55,
};
export function savedHeads(v?: HeadLayer): HeadLayer {
  return {
    enabled: v?.enabled === true,
    step: v?.step === 1 ? 1 : 2,
    measurements: v?.measurements !== false,
    opacity:
      v && Number.isFinite(v.opacity)
        ? Math.max(10, Math.min(90, v.opacity))
        : initialHeads.opacity,
  };
}

// UX10B Delaunay topology in EPSG:26986. Never bridge a masked triangle.
// This survey has no measurements exactly on an integer contour level.
export const faces = data.triangles.map((ids) => {
  const nodes = ids.map((i) => survey[i]);
  const edges = nodes.map((a, i) => [a, nodes[(i + 1) % 3]]);
  const longest = Math.max(
    ...edges.map(([a, b]) =>
      Math.hypot(a.meters[0] - b.meters[0], a.meters[1] - b.meters[1]),
    ),
  );
  return { ids, edges, longest };
});
export function headLines(step: 1 | 2) {
  const lines = [];
  for (
    let level = Math.ceil(Math.min(...survey.map((w) => w.head)));
    level < Math.max(...survey.map((w) => w.head));
    level++
  ) {
    if (level % step) continue;
    const segments = faces
      .filter((f) => f.longest <= 500)
      .flatMap((f) => {
        const hits = f.edges
          .filter(([a, b]) => a.head < level !== b.head < level)
          .map(([a, b]) => {
            const t = (level - a.head) / (b.head - a.head);
            function lerp(x: number[], y: number[]): [number, number] {
              return [x[0] + t * (y[0] - x[0]), x[1] + t * (y[1] - x[1])];
            }
            return {
              a,
              b,
              t,
              xy: lerp(a.xy, b.xy),
              meters: lerp(a.meters, b.meters),
            };
          });
        return hits.length === 2 ? [hits] : [];
      });
    if (segments.length) lines.push({ level, segments });
  }
  return lines;
}
