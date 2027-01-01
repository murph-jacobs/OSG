import fs from "node:fs";
import assert from "node:assert/strict";
const read = (f) => JSON.parse(fs.readFileSync(f));
const sites = read("public/cape/locations.geojson").features,
  results = read("public/cape/result.json");
const profile = read("capabilities/explore/profile.json").map((r) => {
  const site = sites.find(
    (f) => f.properties.name.replace(/\s+/g, " ") === r.name,
  );
  const rows = results.filter(
    (t) =>
      t.interval_id === site.id + "/" + r.top + "/" + r.bottom &&
      t.sampled === "1995-12-05" &&
      ["nitrate", "chloride"].includes(t.analyte_id),
  );
  assert.equal(rows.length, 2);
  for (const t of rows) {
    assert.equal(t.concentration, r[t.analyte_id]);
    assert.equal(t.unit, "µmol/L");
    assert.equal(t.sample_id, rows[0].sample_id);
  }
  return {
    ...r,
    id: site.id,
    xy: site.geometry.coordinates,
    sample: rows[0].sample_id,
  };
});
const {
  name,
  id,
  lat,
  lon,
  date,
  depth,
  type,
  units,
  results: values,
} = read("public/pfas/samples.json").samples.find(
  (s) => s.id === "413810070305001" && s.date === "20231212",
);
const data = {
  profile,
  pfas: {
    name,
    id,
    xy: [+lon, +lat],
    date,
    depth,
    type,
    units,
    results: Object.fromEntries(
      ["PFNA", "HFPO-DA", "PFBA", "PFPrA"]
        .filter((c) => values[c])
        .map((c) => [c, values[c]]),
    ),
  },
};
const path = "evidence/records.json";
if (process.argv.includes("--write"))
  fs.writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
else assert.deepEqual(read(path), data);
