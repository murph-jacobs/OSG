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
      const coords = (url) =>
        new URL(url).searchParams.get("bbox").split(",").map(Number);
      const requested = coords(r.request().url());
      const id = readFileSync("/tmp/atlas.urls", "utf8")
        .trim()
        .split("\n")
        .findIndex((url) =>
          coords(url).every((n, i) => Math.abs(n - requested[i]) < 1e-6),
        );
      if (id < 0) {
        console.log("wrong bbox", r.request().url());
        return r.abort();
      }
      return r.fulfill({
        path: "/tmp/detail" + id + ".jpg",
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
  await p.goto(new URL("app.html", process.env.OSG_URL ?? "http://localhost:3000").href, {
    waitUntil: "domcontentloaded",
  });
  await layer();
  await p.getByLabel("AOC 4").check();
  await p.getByLabel("Tables per detail").selectOption("6");
  assert(
    await p.getByRole("button", { name: "Create 10 figures" }).isEnabled(),
  );
  await p.getByLabel("Tables per detail").selectOption("0");
  await click("Create 8 figures");
  await p
    .locator(".figSheet svg[data-ready=yes]")
    .nth(7)
    .waitFor({ state: "attached", timeout: 90000 });
  assert.equal(await p.locator(".sheetIndex").count(), 1);
  assert.equal(await p.locator(".locator").count(), 7);
  assert.equal(await p.locator(".stationBox").count(), 52);
  console.log(await p.locator(".figStatus").allTextContents());
  await p.screenshot({ path: "/tmp/index7.png" });
  await click("AOC 4 · 02");
  await p.screenshot({ path: "/tmp/detail7.png" });
  const d = p.waitForEvent("download", { timeout: 90000 });
  await click("Export set PDF");
  await (
    await d
  ).saveAs((process.env.FIG_DIR ?? "/tmp") + "/SiteLens-AOC4.pdf");
  await click("Close figure");
  await p.getByLabel("Detail content").selectOption("Compare");
  await click("Create 8 figures");
  assert.equal(
    (await p.locator(".bookPage input[type=checkbox]").count()) > 0,
    true,
  );
  await p
    .locator(".bookPage:visible")
    .getByLabel("Save area as")
    .fill("Quarterly set");
  await click("Save area set");
  await click("Close figure");
  await p.getByLabel("AOC 4").uncheck();
  await p.getByLabel("Detail content").selectOption("");
  await p.getByLabel("Tables per detail").selectOption("-1");
  await p.getByRole("checkbox", { name: /Quarterly set/ }).check();
  await click("Create 8 figures");
  await click("Quarterly set · 01");
  assert(
    await p
      .locator(".bookPage:visible")
      .getByLabel("Previous date")
      .isChecked(),
  );
  await click("Close figure");
  console.log("Atlas exported and saved settings restored");
} finally {
  await b.close();
}
