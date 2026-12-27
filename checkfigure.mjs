import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1520, height: 1020 } });
  p.on("pageerror", (e) => console.log(e.message));
  p.on("requestfailed", (r) => {
    if (r.url().includes("export?")) console.log(r.url(), r.failure());
  });
  if (process.env.SYSTEM_CA)
    await p.route("https://server.arcgisonline.com/**/export?*", (r) =>
      r.fulfill({
        body: execFileSync("curl", ["-fsS", r.request().url()], {
          maxBuffer: 8000000,
        }),
        contentType: "image/jpeg",
        headers: { "Access-Control-Allow-Origin": "*" },
      }),
    );
  await p.route("**/tiles/**", (r) => r.abort());
  await p.goto(process.env.OSG_URL ?? "http://localhost:3000", {
    waitUntil: "domcontentloaded",
  });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Reports");
  await click("Create map figure");
  const status = p.locator(".figStatus");
  await status.filter({ hasNotText: "Loading" }).waitFor({ timeout: 60000 });
  console.log(await status.innerText());
  await p.screenshot({ path: "/tmp/fig.png" });
  assert.match(await status.innerText(), /No box/);
  for (const type of ["SVG", "PDF"]) {
    const d = p.waitForEvent("download");
    await click("Export " + type);
    await (
      await d
    ).saveAs(
      (process.env.FIG_DIR ?? "/tmp") +
        "/SiteLens-Figure-2-3." +
        type.toLowerCase(),
    );
  }
  await p.getByLabel("Figure analyte").selectOption("Chloride");
  await p.getByText("Chloride in Groundwater").waitFor();
  const first = p.locator(".stationBox").first();
  const box = await first.boundingBox();
  await p.mouse.move(box.x + 10, box.y + 10);
  await p.mouse.down();
  await p.mouse.move(box.x + 18, box.y + 15, { steps: 4 });
  await p.mouse.up();
  await status.filter({ hasText: "1 locked" }).waitFor();
  assert.equal(
    await p.evaluate(
      () =>
        Object.keys(JSON.parse(localStorage.getItem("sitelens.figure.564.v1")))
          .length,
    ),
    1,
  );
  await click("Auto layout");
  await click("Close figure");
  console.log("Figure workflow passed");
} finally {
  await b.close();
}
