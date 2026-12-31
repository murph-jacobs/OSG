import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const name of ["Nitrate", "PFOS"]) {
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
        "?FL6D2",
      { waitUntil: "domcontentloaded" },
    );
    if (pf) await click("Flight Studio");
    else
      await p
        .locator(".syncbar button")
        .filter({ hasText: "Flight Studio" })
        .click();
    const shot = (n) =>
      p.screenshot({
        path: (process.env.SHOTS || "/tmp/") + name + n + ".jpg",
      });
    await p.locator(".flTiles").waitFor();
    await p.waitForTimeout(750);
    await shot("presets");
    const ids = pf
      ? ["standard", "glow", "inspect"]
      : ["curtain", "section", "glow", "standard", "inspect"];
    assert.equal(await p.locator("[data-preset]").count(), ids.length);
    await p.getByLabel("Cruise speed").selectOption("20");
    await click("Below ground");
    await p.getByLabel("Path name").fill("Preset test");
    await click("Save path");
    const saved = () =>
      p.evaluate(() =>
        JSON.stringify(
          Object.entries(localStorage).filter(([k]) => /flight/i.test(k)),
        ),
      );
    const before = await saved();
    assert.match(before, /Preset test/);
    for (const id of ids) {
      const chloride = ["curtain", "section"].includes(id);
      await p.locator('[data-preset="' + id + '"]').click();
      await p.waitForFunction(
        () => +document.querySelector(".flControls input")?.value > 2,
      );
      await click("Pause flight");
      assert.match(
        await p.locator(".flHead").innerText(),
        new RegExp(chloride ? "Chloride" : name),
      );
      assert.equal(await p.locator(".clLayer").count(), Number(chloride));
      assert.equal(await p.locator(".flGlow").count(), Number(id === "glow"));
      assert.equal(
        await p.getByLabel("Flight speed").inputValue(),
        ["glow", "standard"].includes(id) ? "10" : "5",
      );
      assert.equal(
        await p.locator(".flCurtain[aria-pressed=true]").count(),
        Number(id === "curtain"),
      );
      assert.equal(
        await p.getByLabel("Transect height").inputValue(),
        chloride || id === "inspect" ? "Expanded" : "Analytical",
      );
      if (id === "curtain") {
        await p.getByLabel("Flight distance").evaluate((e) => {
          Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype,
            "value",
          ).set.call(e, 121);
          e.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await p.waitForTimeout(600);
        assert.match(await p.locator(".flCard").innerText(), /995/);
      }
      if (id === "section")
        assert.equal(
          await p.getByRole("button", { name: "Follow", exact: true }).count(),
          1,
        );
      if (chloride || id === "glow") await shot(id);
      await click("Edit route");
      assert.equal(await p.getByLabel("Cruise speed").inputValue(), "20");
      assert.equal(
        await p.locator(".flConfig input[type=number]").inputValue(),
        pf ? "30" : "100",
      );
      assert.equal(await saved(), before);
      console.log(name, id, "passed");
    }
    await click("Exit flight");
    if (!pf)
      assert.match(
        await p.locator(".tabs:not(.modes) .active").first().innerText(),
        /nitrate/i,
      );
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
