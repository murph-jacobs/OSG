import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const base = process.env.OSG_URL || "http://127.0.0.1:4909/OSG/";
try {
  for (const pf of [true, false]) {
    const p = await b.newPage({
      ignoreHTTPSErrors: !!process.env.OSG_IGNORE_TLS,
      viewport: { width: 1240, height: 760 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(90000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    await p.addInitScript(() =>
      localStorage.setItem(
        "sitelens.basemap.v1",
        JSON.stringify({ choice: "none", opacity: 100 }),
      ),
    );
    const label = (name) => p.getByLabel(name, { exact: true });
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    async function tool(name) {
      const el = p.locator(".rail").getByRole("button", { name, exact: true });
      if ((await el.getAttribute("aria-pressed")) !== "true") await el.click();
    }
    const ready = () =>
      p
        .locator(pf ? ".pfMark" : ".selected")
        .first()
        .waitFor();
    const key = pf ? "osg.pfas.views.1" : "osg.cape.views.1";
    async function save(name) {
      await tool("Views");
      await label("View name").fill(name);
      await click("Save view");
      await p
        .locator(".views .savedItem")
        .filter({ hasText: name })
        .first()
        .waitFor();
      const data = await p.evaluate(
        (k) => JSON.parse(localStorage.getItem(k))[0].data,
        key,
      );
      if (name === "Plan" && process.env.OSG_CAPTURE)
        await p
          .locator(".toolPanel")
          .first()
          .screenshot({ path: "/tmp/view9-" + pf + ".png" });
      await click("Close panel");
      return data;
    }
    await p.goto(base + (pf ? "pfas/" : "app.html"));
    await ready();
    if (pf) {
      await label("Compound").selectOption("PFOS");
      await label("Year").selectOption("2022");
      await label("Find site").fill("MA-MIW 211");
      await tool("Analysis");
      await p.locator(".pfRadio input").last().check();
    } else {
      await click("chloride");
      await tool("Filters");
      await p.locator(".filterFields").getByLabel("From").selectOption("2005");
    }
    await tool("Map");
    await click("Terrain");
    await p.getByLabel("5 m contours").check();
    await click("Close panel");
    await p.locator(".maplibregl-ctrl-zoom-in").first().click();
    await p.waitForTimeout(500);
    const flat = await save("Plan");
    console.log(key, "plan", flat.map || flat.camera);
    await click("Split");
    await p.locator(".cesium-widget canvas").first().waitFor();
    await p.waitForTimeout(1400);
    await click("Orbit right");
    await p.waitForTimeout(600);
    const original = await save("Orbit");
    console.log("Orbit", original.pose);
    await p.reload();
    await ready();
    for (const [name, expected] of [
      ["Orbit", original],
      ["Plan", flat],
    ]) {
      await tool("Views");
      await p
        .locator(".views .savedItem button")
        .filter({ hasText: name })
        .first()
        .click();
      if (name === "Orbit")
        await p.locator(".cesium-widget canvas").first().waitFor();
      await p.locator("canvas[data-contours]").first().waitFor();
      await p.waitForTimeout(1800);
      const after = await save("Again " + name);
      assert.equal(after.layout, expected.layout);
      assert.equal(after.analyte, pf ? "PFOS" : "chloride");
      assert.equal(after.year, expected.year);
      assert.deepEqual(after.options, expected.options);
      assert.deepEqual(after.criteria, expected.criteria);
      const context = (x) => (pf ? x.context : x.display.context);
      assert.ok(context(after).layers.contours);
      assert.deepEqual(context(after), context(expected));
      const round = (x) =>
        JSON.parse(
          JSON.stringify(x, (_, n) =>
            typeof n === "number" ? +n.toFixed(5) : n,
          ),
        );
      assert.deepEqual(
        round(after.camera || after.map),
        round(expected.camera || expected.map),
      );
      if (expected.pose)
        assert.deepEqual(round(after.pose), round(expected.pose));
      console.log(key, name, "restored");
    }
    if (!pf) {
      await p.evaluate((k) => {
        const entries = JSON.parse(localStorage.getItem(k));
        const { display, ...data } = entries.find(
          (i) => i.name === "Plan",
        ).data;
        entries.unshift({ name: "Legacy", data });
        localStorage.setItem(k, JSON.stringify(entries));
      }, key);
      await click("nitrate");
      await tool("Views");
      await p
        .locator(".savedItem button")
        .filter({ hasText: "Legacy" })
        .click();
      assert.equal(
        (await p.locator(".syncbar .tabs .active").innerText()).toLowerCase(),
        "chloride",
      );
      console.log("Legacy view restored");
    }
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
