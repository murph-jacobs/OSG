import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.OSG_URL || "http://127.0.0.1:4791/OSG/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const route of ["pfas/", "app.html"]) {
    const p = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      localStorage.setItem(
        "sitelens.basemap.v1",
        JSON.stringify({ choice: "esri", opacity: 100 }),
      );
      // Inspect the actual relief overlay before it is uploaded to WebGL.
      const encode = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (...args) {
        if (this.width === 2560 && this.height === 3200) {
          const data = this.getContext("2d").getImageData(
            0,
            0,
            this.width,
            this.height,
          ).data;
          const colors = new Set();
          for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3]) colors.add(data.slice(i, i + 4).join(","));
            if (colors.size === 2) break;
          }
          window.contourColors = [...colors];
        }
        return encode.apply(this, args);
      };
    });
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await p.goto(base + route, { waitUntil: "domcontentloaded" });
    if (route === "pfas/") {
      await p.locator(".pfMark").first().waitFor();
      await click("Map");
    }
    await click("Terrain");
    await p.getByLabel("5 m contours").check();
    const check = async (light) => {
      const colors = light
        ? ["120,24,54,255", "255,255,255,205"]
        : ["255,255,255,255", "15,24,34,205"];
      await p.waitForFunction(
        (expected) => expected.every((c) => window.contourColors?.includes(c)),
        colors,
      );
      await p.locator('canvas[data-land="visible"]').waitFor();
      await p.waitForTimeout(1500);
      await p.screenshot({
        path:
          "/tmp/ux-" +
          route.split(/[./]/)[0] +
          (light ? "-light" : "-air") +
          ".jpg",
      });
    };
    await check(false);
    await click("Basemap");
    await click("Esri streets");
    await check(true);
    await click("Esri imagery");
    await check(false);
    await click("Terrain");
    await p.getByLabel("5 m contours").uncheck();
    await p.locator('canvas[data-land="off"]').waitFor();
    assert.deepEqual(errors, []);
    console.log(route, "contour styles, switching and removal passed");
    await p.close();
  }
} finally {
  await browser.close();
}
