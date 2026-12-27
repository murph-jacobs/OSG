import { createServer } from "vite";
import assert from "node:assert/strict";
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { query, inPeriod } = await vite.ssrLoadModule("/criteria.ts");
  const rows = [
    { interval_id: "a", concentration: 0, sampled: "2014-02-02" },
    { interval_id: "a", concentration: null, sampled: "2016-02-02" },
    { interval_id: "b", concentration: 100, sampled: "2015-02-02" },
  ].map((r) => ({ ...r, analyte_id: "nitrate" }));
  const sites = new Map([
    ["s1", { xy: [1, 2], intervals: ["a", "b"], rows }],
    ["s2", { xy: [2, 1], intervals: ["c"], rows: [] }],
  ]);
  const test = (criteria, expected, period = "All years") =>
    assert.equal(
      [...query(sites, criteria, period, "nitrate").intervals].join(""),
      expected,
    );
  test({}, "abc");
  test({ min: 0, max: 0 }, "a");
  test({ status: "Missing" }, "c");
  test({ status: "Non-detect" }, "a");
  test({ status: "Detected" }, "ab");
  test({ status: "Non-detect", min: 1 }, "");
  test({ wells: ["s1"] }, "ab");
  test({ wells: ["s1"], exclude: true }, "c");
  test(
    {
      area: [
        [0, 0],
        [4, 0],
        [4, 4],
      ],
    },
    "c",
  );
  test({ samples: 2 }, "a");
  test({ samples: 2 }, "", "2014–2015");
  test({}, "ab", "2015–2016");
  test({ status: "Missing" }, "bc", "2014");
  assert(inPeriod("2001-01-01", "2001–2003"));
  assert(!inPeriod("2004-01-01", "2001–2003"));
  console.log("Criteria passed");
} finally {
  await vite.close();
}
