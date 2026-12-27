import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 1040 } });
  p.setDefaultTimeout(14000);
  if (process.env.SYSTEM_CA)
    await p.route(
      /^https:\/\/(server\.arcgisonline\.com|basemaps\.cartocdn\.com)\//,
      async (route) => {
        try {
          const response = await fetch(route.request().url(), {
            signal: AbortSignal.timeout(10000),
          });
          if (!response.ok) console.log(response.status, route.request().url());
          await route.fulfill({
            status: response.status,
            headers: { "access-control-allow-origin": "*" },
            contentType: response.headers.get("content-type") || "image/jpeg",
            body: Buffer.from(await response.arrayBuffer()),
          });
        } catch {
          await route.abort().catch(() => {});
        }
      },
    );
  const errors = [];
  p.on("requestfailed", (r) => {
    if (r.failure().errorText !== "net::ERR_ABORTED")
      console.log(r.failure().errorText, r.url().slice(0, 75));
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("Failed to load"))
      console.log(m.text().slice(0, 135));
  });
  const base = process.env.OSG_URL || "http://localhost:4298/OSG/";
  await p.goto(base, { waitUntil: "domcontentloaded" });
  const sel = p.getByLabel("Cape Cod dataset");
  await sel.selectOption("pfas");
  await p.getByText(/921 field/).waitFor();
  assert.equal(await p.locator("#library option").count(), 4);
  assert.equal(await p.locator("#limits tr").count(), 13);
  assert.equal(await p.locator(".well").count(), 127);
  await p.check("#apply");
  assert.match(await p.innerText("#counts"), /Above 700/);
  assert.match(await p.innerText("#counts"), /Unresolved 63/);
  await p.waitForTimeout(4500);
  await p.screenshot({ path: "/tmp/p2screen.jpg" });
  await p.fill("#search", "MA-MIW 211-M01");
  await p.selectOption("#year", "2022");
  await p.locator(".well").first().click();
  await p.locator("#rows button").filter({ hasText: "06WT" }).first().click();
  assert.match(await p.innerText("#chem"), /PFOS\s+343.*Above/);
  await p.getByText("Close", { exact: true }).click();
  await p.selectOption("#compound", "HFPO-DA");
  assert.match(await p.innerText("#counts"), /Unresolved/);
  await p.selectOption("#library", { index: 1 });
  assert(await p.isDisabled("#apply"));
  assert.equal(await p.locator(".high").count(), 0);
  await p.selectOption("#library", { index: 2 });
  await p.check("#apply");
  assert.match(await p.innerText("#scope"), /15 ng/);
  await p.selectOption("#medium", "RV");
  assert(await p.isDisabled("#apply"));
  await p.fill("#search", "");
  await p.selectOption("#year", "");
  assert.match(await p.innerText("#counts"), /107/);
  await p.selectOption("#medium", "LK");
  assert.match(await p.innerText("#counts"), /51/);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(450);
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.setViewportSize({ width: 1440, height: 1040 });
  await p.selectOption("#dataset", { index: 1 });
  await sel.waitFor();
  assert.equal(await sel.inputValue(), "cape");
  assert.deepEqual(errors, []);
  console.log(
    "Map, sample details, EPA rules, mobile and dataset round trip passed",
  );
} finally {
  await b.close();
}
