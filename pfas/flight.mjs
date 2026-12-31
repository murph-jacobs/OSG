import { position } from "./core.mjs";
import { category, colors, levels } from "./model.mjs";

// FL4A · 2022 multi-date groundwater tour. Original JSON row identity
// distinguishes duplicates, even at the same station, depth and time.
export function flightData(data, sampleHeight) {
  const rows = data.samples.flatMap((s, i) => {
    if (s.type !== "GW" || !s.date.startsWith("2022")) return [];
    const xy = position(s),
      h = sampleHeight(s, xy);
    return h && !h.review && h.source === "NGVD29 midpoint"
      ? [{ s, i, xy, h }]
      : [];
  });
  const usable = (t) =>
    t && t[0] !== "" && Number.isFinite(+t[0]) && ["", "<"].includes(t[1]);
  const compounds = data.compounds
    .filter((a) => rows.some(({ s }) => usable(s.results[a])))
    .sort();
  function observations(demo, compound) {
    return rows.flatMap(({ s, i, xy, h }) => {
      const t = s.results[compound];
      if (!usable(t)) return [];
      const [v, remark, qualifier, mdl, rl] = t,
        nd = remark === "<";
      const sample = {
        sample_id: String(i + 1),
        sampled: s.date.replace(/(....)(..)(..)/, "$1-$2-$3"),
        sample_time: s.time.replace(/^(..)(..)$/, "$1:$2"),
        reported: remark + v,
        qualifier,
        reporting_limit: rl || null,
        mdl: mdl || null,
        concentration: nd ? null : +v,
      };
      const color =
        colors[
          category(
            { peak: sample.concentration, limit: nd ? +v : null },
            "Concentration",
          )
        ];
      return [
        {
          interval_id: "pfas-" + (i + 1),
          site_id: s.id,
          site_type: "GW",
          longitude: xy[0],
          latitude: xy[1],
          top_ft: +s.depth,
          bottom_ft: +s.depth,
          navd: h.top,
          top_m_ngvd29: +s.altitude * 0.3048,
          bottom_m_ngvd29: +s.altitude * 0.3048,
          name: s.name.replace(/\s+/g, " "),
          color,
          band: scale.findIndex(b => b.color === color),
          sample,
          history: [sample],
        },
      ];
    });
  }
  const bands = levels("Concentration");
  const scale = [...bands.slice(0, -2).reverse(), bands.at(-2)].map(key => ({
    label: key.replace(" detected", "").replace(" ng/L", "").replace("Non-detect", "Nondetect"),
    color: colors[key],
  }));
  return { observations, compounds, scale };
}
