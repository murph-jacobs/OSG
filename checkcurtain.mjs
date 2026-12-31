import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const name of ["Chloride", "PFOS", "Nitrate"]) {
    const pf = name === "PFOS";
    const p = await b.newPage({
      ignoreHTTPSErrors: true,
      viewport: { width: 1906, height: 895 },
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    await p.goto(
      (process.env.OSG_URL || "http://localhost:19854/OSG/") +
        (pf ? "pfas/" : "app.html") +
        "?FL7A",
      { waitUntil: "domcontentloaded" },
    );
    if (name === "Chloride")
      await p
        .locator(".tabs button")
        .filter({ hasText: /chloride/i })
        .first()
        .click();
    if (pf) await click("Flight Studio");
    else
      await p
        .locator(".syncbar button")
        .filter({ hasText: "Flight Studio" })
        .click();
    await click("Start flight");
    await p.waitForFunction(
      () => +document.querySelector(".flControls input")?.value > 3,
    );
    await click("Pause flight");
    const toggle = p.getByRole("button", { name: /3D chloride curtain/ });
    if (!name.startsWith("Chl")) {
      assert.equal(await toggle.count(), 0);
      await p.close();
      continue;
    }
    const distance = p.getByLabel("Flight distance");
    const seek = async (m) => {
      await distance.evaluate((e, v) => {
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        ).set.call(e, v);
        e.dispatchEvent(new Event("input", { bubbles: true }));
      }, m);
      await p.waitForTimeout(550);
    };
    const shot = async (n) =>
      p.screenshot({
        path: (process.env.SHOTS || "/tmp/") + "wall" + n + ".jpg",
      });
    await seek(120);
    await p.evaluate(() => {
      const proto = Cesium.Scene.prototype,
        render = proto.render;
      proto.render = function (...args) {
        window.s = this;
        return render.apply(this, args);
      };
    });
    await seek(121);
    const camera = () =>
      p.evaluate(() =>
        Array.from(Cesium.Cartesian3.pack(s.camera.positionWC, [])),
      );
    const normal = await camera();
    await toggle.click();
    await p.waitForTimeout(1100);
    assert.notDeepEqual(await camera(), normal);
    await shot("on");
    console.log(await p.locator(".flMessage").allTextContents(), errors);
    assert.equal(await p.locator(".flMessage").count(), 0);
    await p.getByRole("button", { name: /^Interpolation/ }).click();
    await p.getByLabel("Curtain opacity").press("End");
    await p.getByLabel("Side distance").press("End");
    await p.waitForTimeout(500);
    await shot("wide");
    await p.getByLabel("Side distance").press("Home");
    for (let i = 0; i < 8; i++)
      await p.getByLabel("Side distance").press("ArrowRight");
    await p.getByLabel("Curtain opacity").press("Home");
    await p.waitForTimeout(400);
    await shot("low");
    for (let i = 0; i < 5; i++)
      await p.getByLabel("Curtain opacity").press("PageUp");
    for (const m of [45, 120, 217, 307, 455, 610, 740]) {
      await seek(m);
      await shot(m);
      if (m < 740)
        assert.equal(
          await p.locator(".ftView").getAttribute("data-status"),
          "visible",
        );
      console.log(
        m,
        await p
          .locator(".ftView")
          .getAttribute("data-status", { timeout: 1200 })
          .catch(() => null),
      );
      assert.equal(await p.locator(".flMessage").count(), 0);
    }
    await seek(120);
    await click("Play flight");
    await p.waitForTimeout(1200);
    await click("Pause flight");
    assert(+(await distance.inputValue()) > 120);
    await seek(121);
    await toggle.click();
    await p.waitForTimeout(600);
    assert.deepEqual(await camera(), normal);
    await shot("off");
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
