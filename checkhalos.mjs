import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const name of ["PFOS", "Nitrate", "Chloride"]) {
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
        "?FL6A",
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
    const toggle = () => click("Concentration halos");
    const glow = p.locator(".flGlow");
    const shot = async (key) =>
      p.screenshot({
        path: (process.env.SHOTS || "/tmp/") + name + key + ".jpg",
      });
    const distance = p.getByLabel("Flight distance");
    await distance.evaluate(
      (e, m) => {
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        ).set.call(e, m);
        e.dispatchEvent(new Event("input", { bubbles: true }));
      },
      pf ? 165 : 455,
    );
    await p.waitForTimeout(500);
    const selected = () => p.locator(".flCard").getAttribute("data-interval");
    const id = await selected();
    assert(id);
    assert.equal(await glow.count(), 0);
    await toggle();
    await p.waitForFunction(
      () => document.querySelector(".flGlow")?.width > 300,
    );
    const pixels = () =>
      glow.evaluate(
        (c) =>
          c
            .getContext("2d")
            .getImageData(0, 0, c.width, c.height)
            .data.filter((v, i) => i % 4 === 3 && v > 20).length,
      );
    assert((await pixels()) > 100);
    await shot("On");
    const slider = p.getByLabel("Halo intensity");
    for (const [key, opacity] of [
      ["Home", "0.01"],
      ["End", "1"],
    ]) {
      await slider.press(key);
      assert.equal(
        await glow.evaluate((c) => getComputedStyle(c).opacity),
        opacity,
      );
    }
    assert.equal(await selected(), id);
    await toggle();
    assert.equal(await glow.count(), 0);
    await shot("Off");
    await toggle();
    assert.equal(await slider.inputValue(), "100");
    await click("Play flight");
    await p.waitForFunction(
      (m) => +document.querySelector(".flControls input").value > m + 3,
      pf ? 165 : 455,
    );
    await click("Pause flight");
    assert((await pixels()) > 100);
    const aim = await p.locator(".ftAim").boundingBox();
    await p.mouse.click(aim.x + aim.width / 2, aim.y + aim.height / 2);
    await p
      .locator(".flCard")
      .filter({ hasText: /Pinned/i })
      .waitFor({ timeout: 4000 });
    assert.deepEqual(errors, []);
    console.log(name, id, "passed");
    await p.close();
  }
} finally {
  await b.close();
}
