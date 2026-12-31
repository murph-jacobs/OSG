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
        "?FL5",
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
    const head = p.locator(".frHead"),
      legend = p.locator(".frScale");
    await head.getByText(name + " · " + (pf ? "ng/L" : "µmol/L")).waitFor();
    for (const width of [1906, 1366, 820, 390]) {
      await p.setViewportSize({ width, height: 895 });
      await p.waitForTimeout(500);
      if ((await legend.getAttribute("aria-expanded")) === "false")
        await legend.click();
      await p.waitForTimeout(200);
      console.log(
        name,
        width,
        await head.evaluate((e) => [
          e.clientHeight,
          e.clientWidth,
          e.scrollWidth,
        ]),
      );
      assert(await head.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
      assert.deepEqual(
        await legend.locator(".frBands span").allTextContents(),
        pf
          ? ["<1", "1–<10", "10–<100", "≥100", "ND"]
          : ["<50", "50–<100", "100–<250", "250–<500", "≥500", "ND"],
      );
      await head.screenshot({
        path: (process.env.SHOTS || "/tmp/") + name + width + ".png",
      });
      if (width === 1906)
        await p.screenshot({
          path: (process.env.SHOTS || "/tmp/") + name + ".jpg",
        });
      await legend.click();
      assert.equal(await legend.getAttribute("aria-expanded"), "false");
    }
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
