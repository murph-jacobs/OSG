import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 960 },
  });
  p.setDefaultTimeout(45000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const base = process.env.OSG_URL || "http://127.0.0.1:4791/OSG/";
  const shot = (name) =>
    p.screenshot({
      path: (process.env.SHOTS || "/tmp/") + name + ".jpg",
      quality: 92,
    });
  await p.goto(base + "pfas/", { waitUntil: "domcontentloaded" });
  const marks = p.locator(".pfMark"),
    tip = p.locator(".hiFloat"),
    inspector = p.locator(".pfInspect .hiCard");
  await marks.first().waitFor();
  await p.waitForTimeout(2400);
  const i = await marks.evaluateAll((ms) =>
    ms.findIndex((m) => {
      let r = m.getBoundingClientRect(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2;
      return (
        x > 170 && y > 210 && y < 740 && document.elementFromPoint(x, y) === m
      );
    }),
  );
  assert.ok(i >= 0);
  await marks.nth(i).hover();
  await tip.waitFor();
  await shot("UX11C-hover");
  const value = await tip.locator(".hiNumber").innerText();
  await p.keyboard.press("Escape");
  await tip.waitFor({ state: "hidden" });
  await marks.nth(i).click();
  await inspector.waitFor();
  assert.equal(await inspector.locator(".hiNumber").innerText(), value);
  await inspector.locator("summary").click();
  await shot("UX11C-details");
  await p.locator(".hiToggle").click();
  assert.equal(await inspector.count(), 0);
  await p.locator(".hiToggle").click();
  await p.getByLabel("Close location").click();
  await p.getByLabel("Medium").selectOption("RV");
  assert.equal(await p.locator(".hiToggle").count(), 0);
  await p.getByLabel("Medium").selectOption("GW");
  console.log("2D passed");
  await p.getByRole("button", { name: "Map", exact: true }).click();
  await p.getByText(/Explore 15 depths/).click();
  const canvas = p.locator(".pfHost .cesium-widget canvas").first();
  await canvas.waitFor();
  await p.waitForTimeout(2800);
  const r = await canvas.boundingBox();
  await p.mouse.move(r.x + r.width / 2, r.y + r.height * 0.354);
  await tip.waitFor({ timeout: 14000 });
  await shot("UX11C-split");
  const a = await tip.locator(".hiNumber").innerText();
  await p.mouse.click(r.x + r.width / 2, r.y + r.height * 0.354);
  await p.waitForTimeout(700);
  assert.equal(await inspector.locator(".hiNumber").innerText(), a);
  await p.getByRole("button", { name: "3D", exact: true }).click();
  await p.locator(".pfPlot button").first().hover();
  await tip.waitFor();
  await p.keyboard.press("Escape");
  await p.getByRole("button", { name: "2D", exact: true }).click();
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("UX11C-mobile");
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  assert.deepEqual(errors, []);
  console.log("Split, 3D, mobile passed");
} finally {
  await browser.close();
}
