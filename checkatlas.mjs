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
  const load = (name) => server.ssrLoadModule("/" + name + ".ts");
  const { plan, coordinate, clusters } = await load("sheetPlan");
  const { demos, defaults } = await load("siteLibrary");
  const { contains, frame } = await load("reportingArea");
  const read = (f) => JSON.parse(readFileSync("public/cape/" + f));
  const sites = new Map(
    read("locations.geojson").features.map((f) => [
      f.id,
      { name: f.properties.name, rows: [] },
    ]),
  );
  for (const r of read("result.json")) sites.get(r.site_id)?.rows.push(r);
  const all = read("screen_interval.json").filter((s) =>
    "WMCD".includes(s.site_type),
  );
  const area = {
    ...demos[3],
    screens: all.filter((s) => contains(demos[3].ring, coordinate(s))),
  };
  const { arrange } = await load("tableLayout");
  const { routeLeaders } = await load("leaders");
  const { selectSample } = await load("sampleTable");
  const urls = [];
  assert.equal(plan(area, sites, { ...defaults, labels: false }).length, 1);
  for (const capacity of [6, 8, 10, 12]) {
    const pages = plan({ ...area, screens: all }, sites, defaults, capacity);
    const details = pages.slice(1);
    assert.equal(
      details.length,
      Math.ceil(clusters(all, sites).length / capacity),
    );
    assert.equal(
      new Set(details.flatMap((p) => p.screens.map((s) => s.interval_id))).size,
      all.length,
    );
    for (const [i, p] of details.entries()) {
      assert(clusters(p.screens, sites).length <= capacity);
      const [a, b] = p.indexMap.extents[i];
      for (const s of p.screens)
        assert(
          s.longitude >= a[0] &&
            s.longitude <= b[0] &&
            s.latitude <= a[1] &&
            s.latitude >= b[1],
        );
    }
  }
  for (const config of [
    defaults,
    { ...defaults, compare: true },
    { ...defaults, analyte: "Nitrate" },
  ]) {
    const pages = plan(area, sites, config);
    const ids = (rows) => rows.map((s) => s.interval_id).sort();
    assert.deepEqual(
      ids(pages.slice(1).flatMap((p) => p.screens)),
      ids(area.screens),
    );
    assert.equal(
      pages.slice(1).reduce((n, p) => n + clusters(p.screens, sites).length, 0),
      52,
    );
    for (const p of pages) {
      const { xy, url } = frame(
        [...p.ring, ...p.screens.map(coordinate), ...(p.fit ?? [])],
        1,
        false,
      );
      if (config === defaults) urls.push(url);
      if (p.fit || config.analyte !== "Both") continue;
      const stations = clusters(p.screens, sites)
        .map(({ members }, i) => {
          const sample = selectSample(members, sites, "", false);
          const [x, y] = xy(coordinate(sample?.screen ?? members[0]));
          const points = [
            ...new Map(
              members.map((s) => [String(coordinate(s)), xy(coordinate(s))]),
            ).values(),
          ];
          return { name: String(i), x, y, points };
        })
        .sort((a, b) => a.y - b.y);
      const w = config.compare ? 300 : 222;
      const { positions, issues } = arrange(stations, {}, w, 124, []);
      const { score, findings } = routeLeaders(stations, positions, w, 124, {});
      console.log(
        p.tab,
        stations.length,
        score,
        issues.length,
        findings.map((f) => f.reason),
      );
      assert.equal(issues.length, 0);
      assert.equal(score, 100);
    }
  }
  if (process.env.URLS)
    writeFileSync("/tmp/atlas.urls", urls.join("\n") + "\n");
} finally {
  await server.close();
}
