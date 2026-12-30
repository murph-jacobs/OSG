import { chromium } from "playwright";
import assert from "node:assert/strict";
import { colors } from "./pfas/model.mjs";
const base = process.env.OSG_URL || "http://127.0.0.1:4897/OSG/";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const pf of [false, true]) {
    const p = await b.newPage({
      viewport: { width: 1310, height: 800 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(90000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 200));
    });
    await p.addInitScript(() => {
      localStorage.setItem(
        "sitelens.basemap.v1",
        JSON.stringify({ choice: "local", opacity: 100 }),
      );
      const post = Worker.prototype.postMessage;
      Worker.prototype.postMessage = function (message, ...args) {
        const data = message?.data?.data;
        if (
          data?.type === "FeatureCollection" &&
          data.features?.[0]?.properties?.shape
        )
          window.network = data.features.map((f) => f.properties);
        return post.call(this, message, ...args);
      };
    });
    await p.goto(base + (pf ? "pfas/" : "app.html"));
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const snap = async (name) => {
      await p.waitForTimeout(1700);
      console.log(name, await p.locator(".sampleKey").innerText());
      await p.screenshot({ path: "/tmp/ux5-" + name + ".jpg", quality: 92 });
    };
    if (!pf) {
      await p.locator(".selected").waitFor();
      await p.locator(".ms").getByText("2D monitoring symbols").click();
      await p.waitForFunction(() => window.network?.length);
      const list = await p.evaluate(() => window.network);
      console.log(list.length, [...new Set(list.map((v) => v.shape))]);
      assert(
        list.some((v) => v.shape === "diamond") &&
          list.some((v) => v.shape === "circle"),
      );
      assert(list.every((v) => v.color));
      await click("Circle");
      await p.waitForFunction(() =>
        window.network.every((v) => v.shape === "circle"),
      );
      assert.deepEqual(
        await p.evaluate(() => window.network.map((v) => [v.id, v.color])),
        list.map((v) => [v.id, v.color]),
      );
      await click("By type");
      await p.waitForFunction(() =>
        window.network.some((v) => v.shape === "diamond"),
      );
      await click("Close panel");
      await snap("cape");
      await click("chloride");
      await snap("chloride");
    } else {
      await p.locator(".pfMark").first().waitFor();
      for (const code of ["GW", "RV", "LK", "GW"]) {
        await p.getByLabel("Medium", { exact: true }).selectOption(code);
        await p
          .locator(code === "GW" ? ".pfMark:not(.surface)" : ".pfMark.surface")
          .first()
          .waitFor();
        const marks = await p
          .locator(".pfMark")
          .evaluateAll((els) =>
            els.map((el) => [
              el.title,
              el.style.background,
              el.style.getPropertyValue("--sample-color"),
            ]),
          );
        for (const [title, bg, fill] of marks) {
          const expected = colors[title.split(" · ").at(-2)];
          assert(expected);
          if (code !== "GW") assert.equal(fill, expected);
          assert.equal(
            bg,
            await p.evaluate((hex) => {
              const el = document.createElement("i");
              el.style.background = hex;
              return el.style.background;
            }, expected),
          );
        }
        await snap(code);
      }
    }
    for (const mode of ["3D", "Split"]) {
      await click(mode);
      await p.locator(".cesium-widget canvas").first().waitFor();
      await p.getByLabel("Camera perspective").selectOption("Oblique");
      await snap((pf ? "pf" : "cape") + mode);
    }
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
