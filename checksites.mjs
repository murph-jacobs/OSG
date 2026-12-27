import { createServer } from "vite";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const { frame, valid, contains, central } =
    await server.ssrLoadModule("/reportingArea.ts");
  const { demos } = await server.ssrLoadModule("/siteLibrary.ts");
  const read = (f) => JSON.parse(readFileSync("public/cape/" + f));
  const screens = read("screen_interval.json").filter((s) =>
    "WMCD".includes(s.site_type),
  );
  const used = new Set();
  for (const { ring, name } of [{ ring: central, name: "central" }, ...demos]) {
    assert(valid(ring));
    const chosen = screens.filter((s) =>
      contains(ring, [s.longitude, s.latitude]),
    );
    const { url } = frame(ring, 1, false);
    const names = new Set(
      read("locations.geojson")
        .features.filter((f) => chosen.some((s) => s.site_id === f.id))
        .map((f) =>
          f.properties.name.match(/MA-\w+\s+\d+/)?.[0].replace(/\s+/g, " "),
        ),
    );
    console.log(name, names.size, chosen.length);
    assert(
      name.startsWith("AOC 4")
        ? names.size >= 40 && names.size <= 60
        : names.size >= 4 && names.size <= 15,
    );
    for (const s of chosen) {
      assert(!used.has(s.interval_id));
      used.add(s.interval_id);
    }
    if (process.env.URLS && name !== "central")
      writeFileSync("/tmp/" + name.slice(4, 5) + ".url", url);
  }
} finally {
  await server.close();
}
