import { chromium } from "playwright";
import assert from "node:assert/strict";

const base = process.env.OSG_URL || "http://127.0.0.1:4791/OSG/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const route of ["app.html", "pfas/"]) {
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
      const color = light ? "#781836" : "#ffffff";
      await p.locator('canvas[data-contours="' + color + '"]').waitFor();
      await p.waitForTimeout(2400);
    };
    const shot = async (name) => {
      await p.waitForTimeout(1500);
      const capture = await p.screenshot({
        path: "/tmp/vector-" + route.split(/[./]/)[0] + "-" + name + ".png",
      });
      if (name === "streets") {
        // Verify pixels too: a newly inserted basemap can obscure both line layers.
        const pixels = await p.evaluate(async (data) => {
          const image = new Image();
          image.src = "data:image/png;base64," + data;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = 560;
          canvas.height = 540;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(image, -460, -165);
          const rgba = ctx.getImageData(0, 0, 560, 540).data;
          let count = 0;
          for (let i = 0; i < rgba.length; i += 4) {
            const [r, g, b] = [rgba[i], rgba[i + 1], rgba[i + 2]];
            if (r > 95 && r < 190 && r - g > 50 && b - g > 10 && r - b > 30)
              count++;
          }
          return count;
        }, capture.toString("base64"));
        console.log("Maroon pixels", pixels);
        assert(pixels > 250);
      }
    };
    await check(false);
    await shot("overview");
    if (route === "app.html") {
      const zoom = p.locator(".maplibregl-ctrl-zoom-in").first();
      for (let i = 1; i <= 7; i++) {
        await zoom.click();
        await p.waitForTimeout(500);
        if ([2, 4, 6, 7].includes(i)) await shot("zoom" + i);
      }
    } else {
      await p.locator(".pfMark").first().click({ force: true });
      await shot("well");
      await click("Map");
    }
    await click("Basemap");
    await click("Esri streets");
    await check(true);
    await shot("light");
    if (route === "app.html") {
      for (let j = 0; j < 4; j++) {
        await p.locator(".maplibregl-ctrl-zoom-out").first().click();
        await p.waitForTimeout(550);
      }
      await shot("streets");
    }
    await click("Esri imagery");
    await check(false);
    await click("Terrain");
    await p.getByLabel("5 m contours").uncheck();
    await p.locator("canvas[data-contours]").waitFor({ state: "detached" });
    assert.deepEqual(errors, []);
    console.log(route, "contour styles, switching and removal passed");
    await p.close();
  }
} finally {
  await browser.close();
}
