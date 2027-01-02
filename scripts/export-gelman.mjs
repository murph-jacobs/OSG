import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
export function fromDI3(buildDir, contextDir) {
  const inputs = resolve(buildDir);
  const home = resolve(contextDir);
  const read = (path) => JSON.parse(readFileSync(path, "utf8"));

  const manifest = read(resolve(inputs, "manifest.json"));
  const file = resolve(inputs, "gelman.sqlite");
  assert.equal(
    createHash("sha256").update(readFileSync(file)).digest("hex"),
    manifest.sha256["gelman.sqlite"],
    "DI3 checksum mismatch",
  );
  assert.equal(manifest.mapping, "gelman-2025-di3-v1");
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    assert.equal(
      db.prepare("PRAGMA integrity_check").get().integrity_check,
      "ok",
    );
    assert.equal(db.prepare("PRAGMA foreign_key_check").all().length, 0);
    const rows = db
      .prepare("SELECT * FROM station_summary ORDER BY name")
      .all();
    const counts = { station: rows.length };
    for (const [table, source, ordering, field] of [
      ["geology", "geology", "top_ft", "intervals"],
      ["screen", "screen", "top_ft", "screens"],
      ["chemistry", "chemistry_history", "epoch_ms,oid", "results"],
      ["water", "water_history", "epoch_ms,oid", "readings"],
    ]) {
      const query = db.prepare(
        "SELECT * FROM " + source + " WHERE station_id=? ORDER BY " + ordering,
      );
      counts[table] = 0;
      for (const row of rows) {
        row[table] = query.all(row.station_id);
        assert.equal(row[table].length, row[field]);
        counts[table] += row[table].length;
      }
    }
    assert.deepEqual(counts, manifest.tables);
    assert.equal(
      db.prepare("SELECT count(*) c FROM locations").get().c +
        counts.chemistry +
        counts.water +
        counts.geology,
      manifest.total_source_keys,
    );
    console.log("DI3 records reconciled for DI4", counts);
    return gzipSync(
      JSON.stringify({
        rows,
        revision: manifest.sha256["gelman.sqlite"],
        roads: read(resolve(home, "roads.json")).features,
        water: read(resolve(home, "water.json")).features,
      }),
      { level: 9 },
    );
  } finally {
    db.close();
  }
}
