import { reportStudy } from "./reports/cape-cod-pfas-2022/study.mjs";
import { defineConfig } from "vite";
import { copyFileSync, mkdirSync, cpSync } from "node:fs";
mkdirSync("public/cape", { recursive: true });
for (const file of [
  "locations.geojson",
  "result.json",
  "screen_interval.json",
  "water_level.json",
  "terrain-vertcon3.json",
  "terrain.bin",
]) {
  copyFileSync("data/processed/" + file, "public/cape/" + file);
}
for (const name of ["Cesium.js", "Assets", "Workers", "ThirdParty", "Widgets"])
  cpSync("node_modules/cesium/Build/Cesium/" + name, "public/cesium/" + name, {
    recursive: true,
  });
for (const name of ["LICENSE.md", "ThirdParty.json", "ThirdParty.extra.json"])
  copyFileSync("node_modules/cesium/" + name, "public/cesium/" + name);
// Keep requests on the system trust store when developing behind a managed proxy.
export default defineConfig({
  build: { rollupOptions: { input: ["index.html", "reports/cape-cod-pfas-2022/index.html", "evidence/index.html", "architecture/index.html", "app.html", "gelman/index.html", "capabilities/deliver/index.html", "capabilities/analyze/index.html", "capabilities/explore/index.html", "features/chloride-curtain/index.html", "features/hazard-index/index.html", "features/flight-studio/index.html", "pfas/index.html", "docs/index.html", "methods/index.html", "model/index.html", "SiteLens-Quick-Start.html"] } },
  plugins: [
    reportStudy(),
    {
      name: "basemaps",
      configureServer(server) {
        server.middlewares.use("/tiles", async (req, res, next) => {
          const match = req.url.match(
            /^\/(sat|street)\/(\d{1,2})\/(\d{1,6})\/(\d{1,6})$/,
          );
          if (!match) return next();
          const [, layer, z, x, y] = match;
          const url =
            layer === "sat"
              ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/" +
                [z, y, x].join("/")
              : "https://basemaps.cartocdn.com/light_all/" +
                [z, x, y].join("/") +
                ".png";
          try {
            const response = await fetch(url, {
              signal: AbortSignal.timeout(15000),
            });
            if (
              !response.ok ||
              !response.headers.get("content-type")?.startsWith("image/")
            )
              throw Error("Tile unavailable");
            res.setHeader("Content-Type", response.headers.get("content-type"));
            res.end(Buffer.from(await response.arrayBuffer()));
          } catch {
            res.writeHead(502).end();
          }
        });
      },
    },
  ],
});
