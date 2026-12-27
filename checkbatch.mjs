import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1520, height: 1020 } });
  p.setDefaultTimeout(45000);
  p.on("pageerror", (err) => console.log(err.message));
  await p.route("**/tiles/**", (r) => r.abort());
  if (process.env.URLS)
    await p.route("**/MapServer/export?*", (r) => {
      const id = [1, 2, 3].find(
        (i) => readFileSync("/tmp/" + i + ".url", "utf8") === r.request().url(),
      );
      if (!id) {
        console.log("unexpected imagery", r.request().url());
        return r.abort();
      }
      return r.fulfill({
        path: "/tmp/aoc" + id + ".jpg",
        contentType: "image/jpeg",
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    });
  const click = (name) => {
    console.log(name);
    return p.getByRole("button", { name, exact: true }).click();
  };
  const layer = async () => {
    if (
      (await p
        .getByRole("button", { name: "Reports", exact: true })
        .getAttribute("aria-pressed")) !== "true"
    )
      await click("Reports");
    await click("Site layer");
  };
  await p.goto(process.env.OSG_URL ?? "http://localhost:3000", {
    waitUntil: "domcontentloaded",
  });
  await layer();
  for (let i = 1; i <= 3; i++) await p.getByLabel("AOC " + i).check();
  await p.getByLabel("Batch production").check();
  await p.screenshot({ path: "/tmp/options8.png" });
  await click("Create 24 figures");
  const rows = p.locator(".qaRows button");
  await rows.nth(23).waitFor({ timeout: 90000 });
  await p
    .locator(".qaCounts [data-state=Loading]")
    .filter({ hasText: /^0 Loading/ })
    .waitFor({ timeout: 90000 });
  console.log(
    await p.locator(".qaCounts").innerText(),
    await rows.first().innerText(),
  );
  await p.screenshot({ path: "/tmp/review8.png" });
  assert.equal(await p.locator(".qaRows [data-state=Blocked]").count(), 0);
  assert((await p.locator(".qaRows [data-state=Review]").count()) > 0);
  await rows.first().click();
  const number = p.locator(".bookPage:visible").getByLabel("Figure number");
  await number.fill("8-02");
  await click("Export set PDF");
  await p.locator(".qaRows [data-state=Blocked]").nth(1).waitFor();
  assert.match(await rows.first().innerText(), /Duplicate/);
  await rows.first().click();
  await number.fill("8-01");
  await p.getByRole("button", { name: /QA review/ }).click();
  await p
    .locator(".qaCounts [data-state=Blocked]")
    .filter({ hasText: /^0 Blocked/ })
    .waitFor();
  for (const [name, extension] of [
    ["QA CSV", "csv"],
    ["Export set PDF", "pdf"],
  ]) {
    const file = p.waitForEvent("download", { timeout: 150000 });
    await click(name);
    await (
      await file
    ).saveAs((process.env.FIG_DIR ?? "/tmp") + "/SiteLens-Batch." + extension);
  }
  await click("Close figure");
  console.log("Production checks passed");
} finally {
  await b.close();
}
