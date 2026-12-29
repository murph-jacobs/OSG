import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() =>
    localStorage.setItem(
      "sitelens.basemap.v1",
      JSON.stringify({ choice: "local", opacity: 100 }),
    ),
  );
  await p.goto((process.env.OSG_URL || "http://localhost:4515/OSG/") + "pfas/");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.locator(".pfMark").first().waitFor();
  await click("Map");
  await p.getByText(/Explore 15 depths/).click();
  const ticks = p.locator(".pfDepthTicks span");
  await ticks.filter({ hasText: "Land · 0 ft" }).waitFor();
  const card = p.locator(".heightCard");
  await card.locator("summary").click();
  assert.match(await card.innerText(), /NGVD29 midpoint/);
  const before = await card.locator("strong").innerText();
  await click("3D display");
  const ref = p.getByLabel("Vertical reference");
  await ref.selectOption("navd88");
  await ticks.filter({ hasText: "NAVD88" }).first().waitFor();
  await p.getByLabel("Elevation units").selectOption("m");
  await p.getByLabel("Vertical scale", { exact: true }).selectOption("5");
  await ticks.filter({ hasText: "m NAVD88" }).first().waitFor();
  assert.equal(await card.locator("strong").innerText(), before);
  await click("Close display");
  await p.screenshot({ path: "/tmp/dt3inspect.jpg" });
  await click("3D display");
  await ref.selectOption("depth");
  await ticks.filter({ hasText: "Land · 0 m" }).waitFor();
  assert.deepEqual(errors, []);
  console.log("PFAS elevation and local depth verified", before);
} finally {
  await browser.close();
}
