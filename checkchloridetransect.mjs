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
        "?FL6D1",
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
    const toggle = p.getByRole("button", { name: /^Interpolation/ });
    if (name !== "Chloride") {
      assert.equal(await toggle.count(), 0);
      assert.deepEqual(errors, []);
      await p.close();
      continue;
    }
    assert.equal(await p.locator(".clLayer").count(), 0);
    await toggle.click();
    await p.getByLabel("Transect height").selectOption("Expanded");
    await click("Full route");
    const chart = p.locator(".frPlot");
    await p.waitForTimeout(500);
    const box = await chart.boundingBox();
    const move = async (m) => {
      await p.mouse.move(
        box.x + 42 + ((box.width - 57) * m) / 799.73728,
        box.y + 58 + 178 * 0.4,
      );
      await p.waitForTimeout(260);
      console.log(await p.locator(".clTip").allTextContents());
    };
    const shot = async (n) =>
      p.screenshot({ path: (process.env.SHOTS || "/tmp/") + n + ".jpg" });
    await p.getByLabel("Flight distance").evaluate((e) => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      ).set.call(e, "217");
      e.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await p.waitForTimeout(450);
    await p.mouse.move(50, 50);
    await shot("at217");
    const labels = await p.locator(".clLayer text").allTextContents();
    assert(labels.includes("500") && labels.includes("1,000"));
    await move(180);
    await shot("field");
    assert.match(await p.locator(".clTip").innerText(), /616 µmol/);
    assert.equal(await p.locator(".clContributor").count(), 3);
    await move(720);
    assert.match(await p.locator(".clTip").innerText(), /No estimate/);
    await p.getByLabel("Contours", { exact: true }).uncheck();
    assert.equal(await p.locator(".clLayer path").count(), 0);
    await p.locator(".clBar input[type=range]").press("End");
    assert.equal(
      await p.locator(".clLayer image").getAttribute("opacity"),
      "1",
    );
    await p.getByLabel("Contours", { exact: true }).check();
    await p.mouse.move(50, 50);
    await shot("full");
    await click("Follow");
    await p.waitForTimeout(400);
    await shot("follow");
    await p
      .locator(".frPlot circle[data-station]")
      .nth(4)
      .hover({ force: true });
    await p.locator(".frPreview").waitFor({ timeout: 4000 });
    await click("Play flight");
    await p.waitForTimeout(1000);
    await click("Pause flight");
    await toggle.click();
    assert.equal(await p.locator(".clLayer").count(), 0);
    assert.deepEqual(errors, []);
    await p.close();
    console.log("passed");
  }
} finally {
  await b.close();
}
