import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1420, height: 900 } });
  p.setDefaultTimeout(75000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await p.route("https://**/*", async (r) => {
    if (process.env.FIG_IMAGE && r.request().url().includes("export?"))
      return r.fulfill({
        path: process.env.FIG_IMAGE,
        headers: { "access-control-allow-origin": "*" },
        contentType: "image/jpeg",
      });
    if (!r.request().url().includes("export?") || !process.env.SYSTEM_CA)
      return r.abort();
    console.log(r.request().url());
    try {
      const result = await fetch(r.request().url(), {
        signal: AbortSignal.timeout(50000),
      });
      console.log(result.status);
      await r.fulfill({
        body: Buffer.from(await result.arrayBuffer()),
        headers: { "access-control-allow-origin": "*" },
        contentType: "image/jpeg",
      });
    } catch {
      return r.abort();
    }
  });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.goto((process.env.OSG_URL || "http://localhost:4399/OSG/") + "pfas/");
  await click("Reports");
  await p.locator(".pfMark").first().waitFor({ state: "attached" });
  await click("Collapse Figure Studio");
  await click("Expand Figure Studio");
  for (let i of [3, 2, 1]) {
    await p
      .getByText("AOC " + i + " ·", { exact: false })
      .first()
      .click();
    console.log(await p.locator(".studio .studioSummary").innerText());
    assert.ok(await p.getByText("Generate preview").isEnabled());
  }
  await p.screenshot({ path: "/tmp/pf9.png" });
  await click("Content");
  assert.equal(await p.locator(".pfBoundary polygon").count(), 3);
  await click("Generate preview");
  assert.equal(await p.locator("[data-box]").count(), 24);
  await p.waitForFunction(
    () => !document.querySelector(".pfProof").innerText.includes("Loading"),
  );
  await p.screenshot({ path: "/tmp/default9.png" });
  const box = await p.locator("[data-box]").first().boundingBox();
  await p.mouse.move(box.x + 5, box.y + 5);
  await p.mouse.down();
  await p.mouse.move(box.x + 15, box.y + 8, { steps: 3 });
  await p.mouse.up();
  assert.match(await p.locator(".pfProof").innerText(), /1 locked/);
  await click("Rearrange");
  assert.match(await p.locator(".pfProof").innerText(), /1 locked/);
  await click("Reset layout");
  assert.match(await p.locator(".pfProof").innerText(), /0 locked/);
  await click("Back to setup");
  await click("EPA 13");
  await click("Review & export");
  await click("Save setup in this browser");
  await click("Generate preview");
  await p.waitForFunction(
    () =>
      document.querySelector(".pfProof") &&
      !document.querySelector(".pfProof").innerText.includes("Loading"),
  );
  console.log(await p.locator(".pfProof > .proofBar:first-child").innerText());
  await p.screenshot({ path: "/tmp/sheet9.png" });
  for (const ext of ["PDF", "SVG"]) {
    const wait = p.waitForEvent("download");
    await click("Sheet " + ext);
    await (await wait).saveAs("/tmp/studio9." + ext.toLowerCase());
  }
  for (const [label, file] of [
    ["Export set PDF", "set.pdf"],
    ["QA CSV", "qa.csv"],
  ]) {
    const wait = p.waitForEvent("download");
    await click(label);
    await (await wait).saveAs("/tmp/" + file);
  }
  await click("Next sheet");
  await click("Back to setup");
  await click("Reports");
  await click("Reports");
  await p.getByLabel("Reuse area and settings").selectOption("0");
  await p.getByLabel("Table format").selectOption("Two dates");
  await click("Generate preview");
  assert.ok((await p.locator("[data-box]").count()) > 1);
  await click("Back to setup");
  await p.getByLabel("Table format").selectOption("Two depths");
  await p.getByLabel("Landscape paper").selectOption("22 × 34");
  await click("Generate preview");
  assert.ok((await p.locator("[data-box]").count()) > 1);
  await click("Back to setup");
  await click("All 50");
  await click("Generate preview");
  assert.match(
    await p.locator(".pfProof > .proofBar:first-child").innerText(),
    /Sheet 1 of /,
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
