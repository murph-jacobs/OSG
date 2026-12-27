import assert from "node:assert/strict";
import { createServer } from "vite";
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const { produce, status, audit, csv } =
    await server.ssrLoadModule("/production.ts");
  const { defaults } = await server.ssrLoadModule("/siteLibrary.ts");
  const screens = Array.from({ length: 52 }, (_, i) => ({
    site_id: String(i),
    interval_id: String(i),
    longitude: -70.5 + i * 0.0001,
    latitude: 41.6 + i * 0.0001,
  }));
  const sites = new Map(
    screens.map((s) => [s.site_id, { name: "Station " + s.site_id }]),
  );
  const area = { name: "Test", screens, ring: [], config: defaults };
  const many = produce(
    [area],
    sites,
    { years: ["1997", "2007", "2012", "2016", "2017"], analytes: ["Both"] },
    -1,
    "",
  );
  assert.deepEqual(
    many.map((p) => p.length),
    [32, 8],
  );
  assert(many.every((v) => v.every((p) => p.coverage)));
  const jobs = produce(
    [{ ...area, screens: screens.slice(0, 1) }],
    sites,
    { years: ["2016"], analytes: ["Nitrate"] },
    -1,
    "",
  )[0];
  const run = (patch = {}, font = 14, coverage = true) => {
    const svg = {
      textContent: "Imagery © Esri µmol/L",
      dataset: {
        number: "8-01",
        image: "ready",
        units: "ok",
        score: "100",
        analyte: "Nitrate",
        year: "2016",
        ...patch,
      },
      querySelector: () => true,
      querySelectorAll: (q) =>
        q === "[data-group]"
          ? [{ dataset: { group: "0" }, querySelector: () => true }]
          : q === "text"
            ? [
                {
                  textContent: "label",
                  closest: () => ({ getAttribute: () => font }),
                },
              ]
            : [{ dataset: { station: "0" } }],
    };
    const host = { querySelectorAll: () => [{ querySelector: () => svg }] };
    return audit(host, [{ ...jobs[0], coverage }], sites)[0];
  };
  assert.equal(status(run()), "Pass");
  assert.equal(status(run({}, 12)), "Review");
  assert.equal(status(run({}, 14, false)), "Blocked");
  assert.equal(status(run({ image: "loading" })), "Loading");
  for (const patch of [
    { year: "2012" },
    { number: " " },
    { overlaps: "Well A" },
    { image: "failed" },
    { units: "invalid" },
  ])
    assert.equal(status(run(patch)), "Blocked");
  for (const patch of [{ missing: '["Well A"]' }, { leaders: "Well A" }])
    assert.equal(status(run(patch)), "Review");
  assert(csv([run({ number: "=1+1" })]).includes("'=1+1"));
  console.log("QA classifications, volume coverage and CSV escaping passed");
} finally {
  await server.close();
}
