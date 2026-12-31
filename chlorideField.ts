// FL6C, QW2016 demonstration only. All coordinates are in real metres.
export type Datum = {
  longitude: number;
  latitude: number;
  station: number;
  offset: number;
  interval_id: string;
  top_m_ngvd29: number;
  bottom_m_ngvd29: number;
  sample: { concentration: number | null };
};
const east = (lon: number) => (lon + 70.5) * 83100;
const north = (lat: number) => (lat - 41.6) * 111195;
export function chlorideField(rows: Datum[], at: (m: number) => number[]) {
  const points = rows.map((p, i) => ({
    id: p.interval_id,
    x: east(p.longitude),
    y: north(p.latitude),
    z: (p.top_m_ngvd29 + p.bottom_m_ngvd29) / 2,
    s: p.station,
    v: p.sample.concentration,
    group: i,
    offset: p.offset,
  }));
  // Single linkage uses the entire campaign, including sites outside the corridor.
  for (const [i, p] of points.entries())
    for (let j = 0; j < i; j++) {
      const q = points[j];
      if (p.group !== q.group && (p.x - q.x) ** 2 + (p.y - q.y) ** 2 <= 100) {
        const old = p.group;
        for (const r of points) if (r.group === old) r.group = q.group;
      }
    }
  const eligible = points.filter(
    (p) => p.offset <= 25 && p.v != null && Number.isFinite(p.z),
  );
  function estimate(s: number, z: number) {
    const [lon, lat] = at(s),
      x = east(lon),
      y = north(lat);
    const best = new Map<
      number,
      { id: string; s: number; d: number; v: number; r: number }
    >();
    for (const p of eligible) {
      if (Math.abs(p.s - s) > 100 || Math.abs(p.z - z) > 3) continue;
      const h = (x - p.x) ** 2 + (y - p.y) ** 2;
      if (h > 22500) continue;
      const d = h + 100 * (p.z - z) ** 2;
      if (d < (best.get(p.group)?.d ?? Infinity))
        best.set(p.group, {
          id: p.id,
          s: p.s,
          d,
          v: p.v!,
          r: Math.sqrt(h + (p.z - z) ** 2),
        });
    }
    const use = [...best.values()].sort((a, b) => a.d - b.d).slice(0, 4);
    if (
      use.length < 3 ||
      !use.some((p) => p.s < s) ||
      !use.some((p) => p.s > s)
    )
      return null;
    let sum = 0,
      w = 0;
    for (const p of use) {
      const k = 1 / Math.max(p.d, 1e-12);
      sum += k * Math.log1p(p.v);
      w += k;
    }
    return {
      value: use[0].d < 1e-12 ? use[0].v : Math.expm1(sum / w),
      ids: use.map((p) => p.id),
      distance: Math.min(...use.map((p) => p.r)),
    };
  }
  return Array.from({ length: 82 }, (_, j) =>
    Array.from({ length: 400 }, (_, i) => estimate(i * 2, 14.5 - j * 0.5)),
  );
}
