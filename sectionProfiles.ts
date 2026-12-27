import { inPeriod } from "./criteria";
import type { Station } from "./sectionData";

export type Reading = { measured: string; elevation_ft_ngvd29: number };
export function campaigns(
  sites: Station[],
  records: Map<string, Reading[]>,
  year: string,
) {
  const days = new Map<string, Map<string, Reading>>();
  for (const s of sites)
    for (const w of records.get(s.site_id) ?? []) {
      if (!inPeriod(w.measured, year)) continue;
      if (!days.has(w.measured)) days.set(w.measured, new Map());
      days.get(w.measured)!.set(s.site_id, w);
    }
  return [...days].sort(
    ([a, l], [b, r]) => r.size - l.size || b.localeCompare(a),
  );
}

// Reduce duplicate stations only for the guide. Keep every measured mark.
export function profile(
  sites: Station[],
  read: (s: Station) => number | undefined,
) {
  const groups = new Map<number, number[]>();
  for (const s of sites) {
    const z = read(s);
    if (z === undefined) continue;
    const d = Math.round(s.station * 100) / 100;
    if (!groups.has(d)) groups.set(d, []);
    groups.get(d)!.push(z);
  }
  const nodes = [...groups].map(([d, values]) => {
    values.sort((a, b) => a - b);
    const i = values.length >> 1;
    return {
      d,
      z: values.length % 2 ? values[i] : (values[i - 1] + values[i]) / 2,
    };
  });
  return nodes
    .slice(1)
    .flatMap((node, i) =>
      node.d - nodes[i].d <= 250 ? [[nodes[i], node]] : [],
    );
}
