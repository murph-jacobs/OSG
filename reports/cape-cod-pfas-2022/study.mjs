import { hazardIndex } from "../../pfas/hazard.mjs";
// Freeze only this review's measurements in the report bundle. No live filters.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { validate } from "../../pfas/core.mjs";

export function study() {
  const bytes = readFileSync(
    new URL("../../public/pfas/samples.json", import.meta.url),
  );
  if (
    createHash("sha256").update(bytes).digest("hex") !==
    "98f61542de40d7199ff0e9027c77f4f344533643cdd7a62984b32eb21492a6a6"
  )
    throw Error(
      "Review the September 2022 report before changing its source snapshot.",
    );
  const rows = validate(JSON.parse(bytes)).samples.filter(
    (s) => s.type === "GW" && s.date >= "20220919" && s.date <= "20220921",
  );
  return [211, 212, 213, 214, 215].map((number) => {
    const samples = rows
      .filter((s) =>
        s.name.replace(/\s+/g, " ").startsWith("MA-MIW " + number + "-M01-"),
      )
      .sort((a, b) => a.depth - b.depth);
    const { date, lat, lon, lab } = samples[0];
    const detections = samples.filter((s) => s.results.PFOS[1] === "");
    const max = detections.reduce((a, b) =>
      +a.results.PFOS[0] > +b.results.PFOS[0] ? a : b,
    );
    const record = (s) => ({
      id: s.id,
      time: s.time,
      depth: s.depth,
      pfos: s.results.PFOS,
    });
    return {
      number,
      day: date.slice(6),
      lat,
      lon,
      lab,
      count: samples.length,
      hits: detections.length,
      first: samples[0].depth,
      last: samples.at(-1).depth,
      peak: record(max),
      profile: samples.map((s) => ({
        ...record(s),
        ...screen(s),
        results: Object.fromEntries(
          (number === 214 ? ["PFOS", "PFOA", "PFHxS"] : ["PFOS"]).map((k) => [
            k,
            s.results[k],
          ]),
        ),
      })),
      depths: samples.map((s) => s.depth),
      ...(number === 215 && { sequence: samples.slice(4, 10).map(record) }),
    };
  });
}
export function reportStudy() {
  const name = "virtual:cape-cod-pfas-2022";
  return {
    name: "cape-cod-pfas-2022",
    resolveId(id) {
      if (id === name) return "\0" + name;
    },
    load(id) {
      if (id === "\0" + name)
        return "export default " + JSON.stringify(study());
    },
  };
}

function screen(s) {
  const hi = hazardIndex(s);
  if (!hi.components) throw Error("Incomplete mixture record " + s.id);
  return { status: hi.status, ...(hi.status === "unresolved" && { hi }) };
}
