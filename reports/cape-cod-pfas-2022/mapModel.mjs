// A depth band pairs field samples from the same nominal ten-foot step.
// Always display the two actual depths. Never fill missing intervals.
export const mapViews = ["analytical-map", "map-depths", "map-compounds"];
export const presets = [4, 8, 10];
export const band = (r) => Math.round(+r.depth / 10);
export const reading = ([v, q, f]) => q + v + (f ? " " + f : "");
const list = new Intl.ListFormat("en-US");
const measured = ([v, q, f]) =>
  q +
  v +
  " ng/L" +
  (f === "n"
    ? " (below the reporting level)"
    : f === "d"
      ? " (dilution flag)"
      : "");
export function peaks(site, k) {
  const hits = site.profile.filter((r) => !r.results[k][1]);
  const high = Math.max(...hits.map((r) => +r.results[k][0]));
  return hits.filter((r) => +r.results[k][0] === high);
}
export const commonRows = (sites, pair) => {
  const [a, b] = pair.map((i) => sites[i].profile);
  return a
    .map((row) => [row, b.find((r) => band(r) === band(row))])
    .filter(([, r]) => r);
};
export function mapModel(sites) {
  const rows = sites.flatMap((s) => s.profile);
  const chemicals = Object.keys(rows[0].results);
  const counts = Object.fromEntries(
    chemicals.map((k) => [k, rows.filter((r) => !r.results[k][1]).length]),
  );
  const defaults = {
    mode: 0,
    focus: 1,
    chemical: "PFOS",
    pair: [0, 3],
    step: 4,
    keys: ["PFOS", "PFOA", "PFHxS"],
    depths: ["36.77", "56.82"],
    only: false,
  };
  const index = (n) => sites.findIndex((s) => String(s.number) === n);
  function initial(mode = 0) {
    return { ...defaults, mode, focus: mode ? 3 : 1 };
  }
  // Accept only values from the pinned study, including for pasted links.
  function parse(hash) {
    const [slug, q] = hash.replace(/^#/, "").split("?");
    const mode = mapViews.indexOf(slug);
    if (mode < 0) return initial();
    const state = initial(mode),
      params = new URLSearchParams(q);
    const list = (k) => [...new Set((params.get(k) || "").split(","))];
    const focus = index(params.get("site"));
    if (chemicals.includes(params.get("compound")))
      state.chemical = params.get("compound");
    if (mode === 1) {
      const pair = list("pair")
        .map(index)
        .sort((a, b) => a - b);
      if (pair.length === 2 && pair[0] >= 0) state.pair = pair;
      state.focus = state.pair.includes(focus) ? focus : state.pair[1];
      const match = commonRows(sites, state.pair).find(
        ([r]) => r.depth === params.get("depth"),
      );
      if (match) state.step = band(match[0]);
    } else if (focus >= 0) state.focus = focus;
    const keys = list("show")
      .filter((k) => chemicals.includes(k))
      .slice(0, 5);
    if (keys.length) state.keys = keys;
    if (mode === 2)
      state.depths = selectDepths(sites[state.focus], list("depths"));
    state.only = params.get("only") === "1";
    return state;
  }
  function serialize(s) {
    const p = new URLSearchParams(),
      base = initial(s.mode);
    if (s.mode !== 2 && s.chemical !== base.chemical)
      p.set("compound", s.chemical);
    if (s.mode === 1) {
      if (String(s.pair) !== String(base.pair))
        p.set("pair", s.pair.map((i) => sites[i].number).join(","));
      if (s.step !== base.step)
        p.set(
          "depth",
          sites[s.pair[0]].profile.find((r) => band(r) === s.step).depth,
        );
    }
    if (s.focus !== (s.mode === 1 ? s.pair[1] : base.focus))
      p.set("site", sites[s.focus].number);
    if (s.mode === 2) {
      if (String(s.keys) !== String(base.keys)) p.set("show", s.keys.join(","));
      if (String(s.depths) !== String(base.depths))
        p.set("depths", s.depths.join(","));
    }
    if (s.only) p.set("only", "1");
    return "#" + mapViews[s.mode] + (p.size ? "?" + p : "");
  }
  function describe(s) {
    const { mode, chemical: k, focus, pair, keys, depths, only } = s,
      site = sites[focus];
    const high = peaks(site, k);
    const common = commonRows(sites, pair);
    const pairs = common.filter(([r]) =>
      [...presets, s.step].includes(band(r)),
    );
    const selected = common.find(([r]) => band(r) === s.step);
    const multi = depths.map((d) => site.profile.find((r) => r.depth === d));
    const locations = sites.filter((a) => peaks(a, k).length).length;
    const shown =
      mode === 0
        ? sites.flatMap((a) => peaks(a, k).map((r) => r.results[k]))
        : mode === 1
          ? pairs.flat().map((r) => r.results[k])
          : multi.flatMap((r) => keys.map((c) => r.results[c]));
    const hidden = only ? shown.filter((t) => t[1]).length : 0;
    const excluded = only && !mode ? sites.length - locations : 0;
    const flags = [
      excluded > 0 &&
        (excluded === 1 ? "1 box hidden" : excluded + " boxes hidden") +
          " · No detections at those locations",
      shown.some((t) => t[2] === "d") && "d · Dilution",
      shown.some((t) => t[2] === "n") &&
        "n · Detection below the reporting level",
      !only && shown.some((t) => t[1]) && "< · Non-detect, upper bound",
      hidden > 0 &&
        "— · " + hidden + " non-detect" + (hidden === 1 ? "" : "s") + " hidden",
    ].filter(Boolean);
    const num = site.number;
    let title, story;
    if (!mode) {
      title = "Where was " + k + " detected?";
      story = counts[k]
        ? `The laboratory detected ${k} in ${counts[k]} of the ${rows.length} samples` +
          (locations === 5
            ? " and at all five locations."
            : locations === 1
              ? " at a single location."
              : ` across ${locations} locations.`)
        : `The laboratory did not detect ${k} in any of the ${rows.length} samples. These results do not establish that the compound was absent.`;
      if (high.length) {
        const depths = list.format(high.map((r) => r.depth));
        story += ` At ${num}, the highest detection was ${measured(high[0].results[k])} at ${depths} feet below land surface.`;
        if (k !== "PFOS" && high.length === 1) {
          const diff = Number((high[0].depth - site.peak.depth).toFixed(2));
          story +=
            diff === 0
              ? " The PFOS peak occurred in the same sample."
              : ` That sample was ${Math.abs(diff)} feet ${diff > 0 ? "deeper" : "shallower"} than the sample with the highest PFOS concentration at this location.`;
        }
      } else if (counts[k])
        story += ` None of the ${site.count} samples at ${num} had a detection.`;
    } else if (mode === 1) {
      title = "How did " + k + " compare at these depths?";
      const values = selected.map((r) => r.results[k]);
      const lines = selected.map(
        (r, i) => sites[pair[i]].number + " (" + r.depth + " ft)",
      );
      const [a, b] = values;
      if (!a[1] && !b[1]) {
        const larger = +a[0] > +b[0] ? 0 : 1;
        story =
          +a[0] === +b[0]
            ? "The laboratory reported the same " +
              k +
              " concentration at both locations."
            : "The higher " +
              k +
              " result came from " +
              sites[pair[larger]].number +
              ".";
      } else if (a[1] && b[1])
        story =
          "Neither sample had a " +
          k +
          " detection. The two upper bounds cannot establish which concentration was higher.";
      else {
        const [hit, limit] = a[1] ? [b, a] : [a, b];
        story =
          "Of these two samples, the laboratory detected " +
          k +
          " at " +
          sites[pair[a[1] ? 1 : 0]].number +
          " only." +
          (+hit[0] < +limit[0]
            ? " The other sample could have had a higher or lower concentration."
            : " That result was above the range possible in the other sample.");
      }
      story +=
        " The results were " +
        values
          .map((v, i) =>
            v[1] && only
              ? "a non-detect at " + lines[i]
              : measured(v) + " at " + lines[i],
          )
          .join(" and ") +
        ".";
    } else {
      title = "What did the two samples at " + num + " show?";
      const [first, second] = [...multi].sort((a, b) => +a.depth - +b.depth);
      const at = (r) => keys.filter((c) => !r.results[c][1]);
      const maxima = (r) => at(r).filter((c) => peaks(site, c).includes(r));
      const shallow = maxima(first),
        deep = maxima(second);
      const delta = Number((second.depth - first.depth).toFixed(2));
      const findings = (r) => list.format(at(r));
      const peakText = (items) =>
        list.format(items) +
        (items.length > 1
          ? " reached their highest concentrations"
          : " reached its highest concentration");
      if (
        shallow.length &&
        deep.length &&
        !deep.some((c) => shallow.includes(c))
      ) {
        story = `${peakText(shallow)} at ${first.depth} feet. ${peakText(deep)} at ${second.depth} feet, ${delta} feet deeper.`;
      } else if (!at(first).length && !at(second).length) {
        story = `The laboratory did not detect ${list.format(keys)} at either ${first.depth} or ${second.depth} feet. The reported upper bounds do not establish absence.`;
      } else if (keys.length === 1) {
        const k = keys[0];
        const display = (r) =>
          only && r.results[k][1] ? "a non-detect" : measured(r.results[k]);
        story = `The laboratory reported ${display(first)} for ${k} at ${first.depth} feet and ${display(second)} at ${second.depth} feet.`;
      } else if (findings(first) === findings(second)) {
        story = `The laboratory detected ${findings(first)} at both ${first.depth} and ${second.depth} feet.`;
        if (at(first).length < keys.length)
          story += " The other selected results were non-detects.";
      } else {
        const a = findings(first),
          b = findings(second);
        story =
          (a
            ? `At ${first.depth} feet, the laboratory detected ${a}.`
            : `At ${first.depth} feet, the laboratory detected none of the selected compounds.`) +
          (b
            ? ` At ${second.depth} feet, it detected ${b}.`
            : ` None of the selected compounds were detected at ${second.depth} feet.`);
      }
      const flagged = multi.flatMap((r) =>
        keys
          .filter((c) => r.results[c][2])
          .map(
            (c) =>
              c +
              " at " +
              r.depth +
              " feet (" +
              r.results[c][0] +
              " ng/L, " +
              (r.results[c][2] === "n"
                ? "below the reporting level"
                : "dilution") +
              ")",
          ),
      );
      if (keys.length > 1 && flagged.length)
        story += " The laboratory flagged " + list.format(flagged) + ".";
    }
    return { title, story, pairs, multi, flags, common, hidden };
  }
  return { parse, serialize, initial, describe, chemicals, counts };
}
export function selectDepths(site, wanted) {
  const valid = [...new Set(wanted.filter((d) => site.depths.includes(d)))];
  if (valid.length === 2) return valid;
  // Keep an available member of a pair when changing to an incomplete profile.
  if (valid.length === 1) {
    const alternate =
      site.profile.find((r) => band(r) === 4 && r.depth !== valid[0]) ??
      site.profile[0];
    return [valid[0], alternate.depth];
  }
  const target = site.number === 214 ? [4, 6] : [4, 5];
  return site.profile
    .filter((r) => target.includes(band(r)))
    .map((r) => r.depth);
}
