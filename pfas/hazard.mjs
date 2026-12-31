// USGS Cape Cod v2 tuples only. Environmental sample screening, never compliance.
export const method = Object.freeze({
  id: "epa-2024-hi-screen-v1",
  benchmark: 1,
  units: "ng/L",
  source: "https://www.ecfr.gov/on/2026-12-28/title-40/section-141.61",
  hbwc: Object.freeze({ PFHxS: 10, PFNA: 10, "HFPO-DA": 10, PFBS: 2000 }),
  pql: Object.freeze({ PFHxS: 3, PFNA: 4, "HFPO-DA": 5, PFBS: 3 }),
});

// Up to 12 fractional digits in source concentrations. Four more suffice
// for exact division by 2000. Return decimal strings so JSON retains ties.
const one = 10n ** 16n;
function parse(value) {
  if (typeof value !== "string" || !/^\d{1,12}(?:\.\d{1,12})?$/.test(value))
    return null;
  const [whole, frac = ""] = value.split(".");
  return BigInt(whole + frac.padEnd(16, "0"));
}
function decimal(n) {
  const digits = n.toString().padStart(17, "0");
  return (digits.slice(0, -16) + "." + digits.slice(-16)).replace(/\.?0+$/, "");
}

export function hazardIndex(sample) {
  const unavailable = (reason, compound) => ({
    method: method.id,
    status: "unavailable",
    reason,
    compound,
  });
  if (sample?.type !== "GW") return unavailable("groundwater-only");
  if (sample.units !== method.units) return unavailable("units");
  let low = 0n,
    high = 0n;
  const components = [];
  for (const [compound, hbwc] of Object.entries(method.hbwc)) {
    const tuple = sample.results?.[compound];
    if (tuple == null) return unavailable("missing", compound);
    if (!Array.isArray(tuple) || tuple.length !== 5)
      return unavailable("tuple", compound);
    const [value, remark, flags, mdl, rl] = tuple;
    const v = parse(value);
    if (v === null) return unavailable("concentration", compound);
    // The source uses '<' for censoring. Lowercase u is a separate flag.
    if (
      !["", "<"].includes(remark) ||
      typeof flags !== "string" ||
      (flags && !/^[mnud]( [mnud])*$/.test(flags))
    )
      return unavailable("qualifier", compound);
    const nd = remark === "<";
    if (nd && v === 0n) return unavailable("bound", compound);
    if ([mdl, rl].some((x) => x !== "" && parse(x) === null))
      return unavailable("limit", compound);
    const quotient = v / BigInt(hbwc);
    high += quotient;
    if (!nd) low += quotient;
    const pql = method.pql[compound];
    components.push({
      compound,
      hbwc,
      pql,
      value,
      remark,
      flags,
      mdl: mdl || null,
      rl: rl || null,
      atPql: !nd && v >= BigInt(pql) * one,
      hq: nd ? null : decimal(quotient),
      upper: decimal(quotient),
    });
  }
  const nondetects = components.filter((c) => c.hq === null).length;
  return {
    method: method.id,
    status: low > one ? "above" : high > one ? "unresolved" : "at_or_below",
    lower: decimal(low),
    upper: decimal(high),
    upperExclusive: nondetects > 0,
    nondetects,
    atPql: components.filter((c) => c.atPql).length,
    qualified: components.some((c) => c.flags),
    components: components.map((c) => ({
      ...c,
      // Approximate display fraction among reported detections only.
      share: c.hq === null || !low ? null : Number(c.hq) / Number(decimal(low)),
    })),
  };
}
