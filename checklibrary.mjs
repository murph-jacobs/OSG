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
  await p.waitForTimeout(1000);
  await p.screenshot({ path: "/tmp/r5screen.png" });
  await click("Create 3 figures");
  await p
    .locator(".figSheet svg[data-ready=yes]")
    .nth(2)
    .waitFor({ state: "attached" });
  console.log(await p.locator(".figStatus").allTextContents());
  await p.screenshot({ path: "/tmp/r5fig.png" });
  const d = p.waitForEvent("download");
  await click("Export set PDF");
  await (
    await d
  ).saveAs((process.env.FIG_DIR ?? "/tmp") + "/SiteLens-AOCs.pdf");
  await click("AOC 2 · East");
  const page = p.locator(".bookPage:visible");
  await page.getByLabel("Previous date").check();
  await page.getByLabel("Save area as").fill("Annual review");
  await click("Save setup");
  await page
    .getByText("Saved on this browser.", { exact: false })
    .first()
    .waitFor();
  await click("Close figure");
  await p.reload({ waitUntil: "domcontentloaded" });
  await layer();
  await p.getByRole("checkbox", { name: /Annual review/ }).check();
  await click("Create map figure");
  assert(await p.getByLabel("Previous date").isChecked());
  assert.equal(await p.locator(".analytical").count(), 11);
  await click("Close figure");
  await p.getByRole("checkbox", { name: /Annual review/ }).uncheck();
  await p.getByLabel("Reuse settings").selectOption({ label: "Annual review" });
  await p.getByLabel("AOC 3").check();
  await click("Create map figure");
  assert(await p.getByLabel("Previous date").isChecked());
  assert.equal(await p.locator(".analytical").count(), 8);
  await click("Close figure");
  p.once("dialog", (d) => d.accept());
  await click("Delete Annual review");
  assert.equal(await p.locator(".siteRow").count(), 3);
  console.log("Library checks passed");
} finally {
  await b.close();
}
