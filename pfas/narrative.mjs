import { screen } from "./core.mjs";
import { depthOf } from "./model.mjs";

const reference = (s) =>
  s.bottomCm
    ? s.bottomCm + " cm below the waterbody bottom"
    : "no depth below land";
const date = (s) => s.date.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3");
const qty = (n, unit) =>
  n.toLocaleString("en-US") + " " + unit + (n === 1 ? "" : "s");

// AI-assisted passages written ahead of time. Each branch is gated by
// evidence from this selection, including the actual screening rule.
export function narrative(d, section, audience) {
  const rows = d.groups.flatMap((g) => g.rows);
  const technical = audience === "Technical";
  const ranked = [...d.stats]
    .filter((s) => s.sites)
    .sort((a, b) => b.sites - a.sites || b.above - a.above);
  const lead = ranked[0];
  const pfos = ranked.find((s) => s.name === "PFOS"),
    pfoa = ranked.find((s) => s.name === "PFOA");
  const first = pfos && pfoa ? pfos : lead;
  const second = pfos && pfoa ? pfoa : ranked[1];
  const exceeds = (s, stat) => screen(s, stat.name, d.rule) === "Above";
  const together = second
    ? rows.filter((s) => exceeds(s, first) && exceeds(s, second))
    : [];
  const sharedPeak = together.find(
    (s) =>
      +s.results[first.name][0] === first.peak &&
      +s.results[second.name][0] === second.peak,
  );
  const peakRow =
    lead &&
    rows.find(
      (s) => exceeds(s, lead) && +s.results[lead.name][0] === lead.peak,
    );
  const record = sharedPeak || peakRow;
  const pair = second && first.name + " and " + second.name;
  const facts = [
    ["Selection", d.areas.map((a) => a.name).join(" / ") + " · " + d.dates],
    [
      "Screening",
      d.rule.source + " · Tap water HQ " + d.rule.hq + " · " + d.rule.date,
    ],
    [
      "Coverage",
      qty(d.samples, "sample") +
        " at " +
        qty(d.groups.length, "location") +
        " · " +
        d.aboveSites.size +
        " with exceedances",
    ],
  ];
  for (const stat of new Set([lead, first, second].filter(Boolean))) {
    facts.push([
      stat.name,
      stat.sites +
        " locations with exceedances · " +
        stat.above +
        " of " +
        stat.tested +
        " results above " +
        stat.limit +
        " ng/L · peak " +
        stat.peak +
        " ng/L",
    ]);
  }
  if (second)
    facts.push([
      "Same sample",
      together.length +
        " of " +
        rows.length +
        " records exceeded both levels for " +
        pair +
        ". Each record counts once.",
    ]);
  if (record)
    facts.push([
      "Source sample",
      record.name +
        " · " +
        record.id +
        " · " +
        date(record) +
        " " +
        (record.time?.replace(/^(\d{2})(\d{2})$/, "$1:$2") || "") +
        " · " +
        (depthOf(record) === null
          ? reference(record)
          : depthOf(record) + " ft below land") +
        " · " +
        (sharedPeak ? [first, second] : [lead])
          .map((s) => s.name + " " + s.peak + " ng/L")
          .join(", "),
    ]);
  facts.push([
    "Limitations",
    d.unresolved +
      " unresolved non-detects · " +
      d.other +
      " missing or incomparable results · " +
      d.unknown +
      " samples without land depth",
  ]);
  const noSignal = !d.detected
    ? "No comparable detections were available."
    : "No detected concentration exceeded its EPA screening level.";
  const caveat =
    d.unresolved || d.other
      ? " Review the reporting limits and data gaps before drawing conclusions about untested concentrations."
      : " This finding applies only to the sampled locations, dates and depths.";
  let text = noSignal + caveat;
  if (lead) {
    const extent =
      lead.name +
      " exceeded its EPA screening level at " +
      qty(lead.sites, "location") +
      ".";
    const joint =
      "In " +
      qty(together.length, "sample") +
      ", both " +
      pair +
      " exceeded their respective EPA screening levels.";
    const peak =
      lead.name + " peaked at " + lead.peak + " ng/L on " + date(peakRow) + ".";
    const depth = depthOf(peakRow);
    if (section === "findings") {
      text = together.length
        ? joint +
          " Compare these paired results before grouping samples from different depths or dates."
        : extent +
          " " +
          peak +
          " Review repeat measurements at the same interval before interpreting changes over time.";
      if (sharedPeak)
        text =
          joint +
          " Both maxima occurred in one sample on " +
          date(record) +
          ". " +
          (depthOf(record) === null
            ? "USGS reports " +
              reference(record) +
              ". The land-depth profile excludes this sample."
            : "The sample was collected " +
              depthOf(record) +
              " ft below land. Review the other dates for that interval.");
      if (together.length && d.areas.length > 1) {
        const counts = d.areas
          .map((a) => {
            const samples = a.groups.flatMap((g) => g.rows);
            return (
              a.name.split(" · ").at(-1) +
              " " +
              samples.filter((s) => together.includes(s)).length +
              " of " +
              samples.length
            );
          })
          .join(", ");
        facts.push(["Paired exceedances by area", counts]);
        text += " Sample counts by area were " + counts + ".";
      }
      if (technical)
        text +=
          " The selection contains " +
          qty(d.samples, "sample") +
          " across " +
          qty(d.groups.length, "coordinate") +
          ".";
    } else if (section === "area") {
      if (sharedPeak)
        text =
          pair +
          " peaked together on " +
          date(record) +
          " at " +
          first.peak +
          " and " +
          second.peak +
          " ng/L, respectively. " +
          (depthOf(record) === null
            ? "USGS reports " + reference(record) + "."
            : "The sample depth was " + depthOf(record) + " ft below land.");
      else if (
        together.length &&
        first.sites === d.groups.length &&
        second.sites === d.groups.length
      )
        text =
          pair +
          " each exceeded EPA levels at every sampled location. Both exceeded their levels together in " +
          together.length +
          " of " +
          d.samples +
          " samples.";
      else
        text =
          extent +
          " " +
          peak +
          " " +
          (depth === null
            ? "USGS reports " + reference(peakRow) + "."
            : "That sample was collected " + depth + " ft below land.");
      if (technical)
        text =
          extent +
          " Peak " +
          lead.name +
          " was " +
          lead.peak +
          " ng/L at " +
          peakRow.id +
          " on " +
          date(peakRow) +
          " (" +
          (depth === null ? reference(peakRow) : depth + " ft below land") +
          ").";
    } else {
      text = together.length
        ? extent +
          " In " +
          together.length +
          " of " +
          d.samples +
          " samples, both " +
          pair +
          " exceeded their respective EPA levels."
        : extent + " " + peak;
      if (technical)
        text =
          lead.name +
          " exceeded " +
          lead.limit +
          " ng/L in " +
          lead.above +
          " of " +
          lead.tested +
          " reported results across " +
          qty(lead.sites, "location") +
          ". " +
          peak;
    }
  }
  return { text, facts };
}
