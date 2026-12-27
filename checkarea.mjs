import assert from "node:assert/strict";
import { createServer } from "vite";
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const { frame, valid, rectangle, contains, central } =
    await server.ssrLoadModule("/reportingArea.ts");
  const r = rectangle([3, 4], [1, 2]);
  assert(valid(r));
  assert(valid(central));
  assert(
    !valid([
      [0, 0],
      [1, 1],
      [0, 1],
      [1, 0],
    ]),
  );
  assert(
    !valid([
      [0, 0],
      [0, 1],
      [0, 2],
    ]),
  );
  assert(contains(r, [2, 3]));
  assert(contains(r, [1, 2]));
  assert(!contains(r, [4, 3]));
  for (const points of [
    central,
    [central[0]],
    rectangle([-70.6, 41.65], [-70.51, 41.66]),
  ]) {
    const { xy, url, feet, bar } = frame(points, 1, false);
    const bbox = new URL(url).searchParams.get("bbox").split(",").map(Number);
    const meters =
      (bbox[2] - bbox[0]) / Math.cosh((bbox[3] + bbox[1]) / 2 / 6378137);
    assert(Math.abs((meters * bar) / 1650 - feet * 0.3048) < 0.00001);
    for (const p of points) {
      const [x, y] = xy(p);
      assert(x >= 25 && x <= 1675 && y >= 25 && y <= 905);
      const q = frame(points, 1.5, false).xy(p);
      assert(Math.abs(q[0] - 850 - (x - 850) / 1.5) < 1e-6);
    }
  }
  console.log("Boundary, frame and scale checks passed");
} finally {
  await server.close();
}
