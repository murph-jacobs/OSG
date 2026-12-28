import { frame, rectangle, contains } from "../reportingArea";
import { select, slots, arrange, dimensions } from "./production.mjs";
export const demos = [
  ["West", -70.515, 41.635, -70.5115, 41.641],
  ["Central", -70.5115, 41.635, -70.509, 41.64],
  ["East", -70.509, 41.635, -70.505, 41.64],
].map(([name, x, y, a, b], i) => ({
  name: "AOC " + (i + 1) + " · " + name,
  ring: rectangle([x, y], [a, b]),
}));
export const inArea = (groups, r) => groups.filter((g) => contains(r, g.xy));
export function plan(areas, o, names, limits, padding, date) {
  const pages = [],
    records = [];
  for (const area of areas) {
    const rows = area.groups.map((g) => ({
      ...select(g, o, date),
      area: area.name,
    }));
    records.push(...rows);
    const eligible = rows
      .filter((r) => r.cols[0])
      .sort((a, b) => a.xy[0] - b.xy[0] || a.xy[1] - b.xy[1]);
    if (!eligible.length) continue;
    const map = frame(
      [...area.ring, ...eligible.map((g) => g.xy)],
      padding * 1.6,
      false,
    );
    const items = eligible.map((g, i) => ({
      ...g,
      num: i + 1,
      point: map.xy(g.xy),
    }));
    for (let k = 0; k < names.length; k += 13) {
      const compounds = names.slice(k, k + 13),
        dim = dimensions(o, compounds.length, limits),
        cells = slots(dim, o.placement);
      let remaining = items.slice();
      while (remaining.length) {
        let n = Math.min(cells.length, remaining.length),
          boxes;
        while (
          n > 0 &&
          !(boxes = arrange(remaining.slice(0, n), cells, {}, o.placement))
        )
          n--;
        if (!n) throw Error("No space for callout");
        pages.push({
          area: area.name,
          ring: area.ring,
          items: remaining.splice(0, n),
          boxes,
          cells,
          map,
          compounds,
          dim,
        });
      }
    }
  }
  return { pages, records };
}
