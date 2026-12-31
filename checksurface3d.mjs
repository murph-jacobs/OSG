import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  const base = process.env.OSG_URL || "http://127.0.0.1:4791/OSG/";
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const label = (name) => p.getByLabel(name, { exact: true });
  async function tool(name) {
    const btn = p.locator(".rail").getByRole("button", { name, exact: true });
    if ((await btn.getAttribute("aria-pressed")) !== "true") await btn.click();
  }
  const levels = () =>
    p
      .locator("[data-head]")
      .evaluateAll((els) => els.map((e) => +e.dataset.head));
  await p.goto(base + "app.html", { waitUntil: "domcontentloaded" });
  await p.locator(".selected").first().waitFor();
  await tool("Map");
  await click("3D");
  await p.locator("#earth canvas").first().waitFor();
  await tool("Map");
  const toggle = label("Groundwater elevation contours");
  await toggle.check();
  for (const mode of ["3D", "Split"]) {
    if (mode === "Split") await click(mode);
    await p.locator(".headKey").waitFor();
    await p.waitForTimeout(4100);
    await p.screenshot({
      path: (process.env.SHOTS || "/tmp/UX10D-") + mode + ".jpg",
      quality: 91,
    });
    assert.doesNotMatch(
      await p.locator("body").innerText(),
      /rendering has stopped/i,
    );
    console.log(mode);
    if (mode === "3D") {
      await label("Groundwater contour interval").selectOption("1");
      await label("Groundwater surface opacity").fill("75");
      await click("Close panel");
    } else {
      assert.deepEqual(await levels(), [43, 44, 45, 46, 47]);
      await tool("Map");
      assert.equal(
        await label("Groundwater surface opacity").inputValue(),
        "75",
      );
      await toggle.uncheck();
      await p.locator(".headKey").waitFor({ state: "detached" });
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
