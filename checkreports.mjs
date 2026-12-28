import { narrative } from "./pfas/narrative.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { summarize } from "./pfas/report.mjs";
import { criteria } from "./pfas/core.mjs";
const options = { rule: criteria[0], compound: "PFOA", min: "", max: "" };
const g = {
  key: "same",
  rows: ["0.0027", "0.01", "0.01", ""].map((n, i) => ({
    date: "2022",
    type: "GW",
    units: "ng/L",
    depth: "",
    results: { PFOA: [n, i === 2 ? "<" : ""] },
  })),
};
const d = summarize([{ groups: [g] }, { groups: [g] }], options);
assert.deepEqual(
  [d.samples, d.detected, d.above, d.unresolved, d.other],
  [4, 2, 1, 1, 1],
);
const stats = d.stats[0];
assert.deepEqual(
  [stats.tested, stats.frequency, stats.median, stats.comparable, stats.sites],
  [3, 2 / 3, (0.0027 + 0.01) / 2, 1, 1],
);
assert.equal(stats.multiple, 0.01 / options.rule.limits.PFOA);
const onlyND = summarize(
  [{ groups: [{ ...g, rows: g.rows.slice(2) }] }],
  options,
).stats[0];
assert.deepEqual(
  [onlyND.frequency, onlyND.median, onlyND.multiple, onlyND.comparable],
  [0, null, null, 0],
);
const missing = summarize(
  [{ groups: [{ ...g, rows: g.rows.slice(3) }] }],
  options,
).stats[0];
assert.equal(missing.frequency, null);
const undetected = summarize(
  [{ name: "Test", groups: [{ ...g, rows: g.rows.slice(2) }] }],
  options,
);
assert.match(
  narrative(undetected, "executive", "Project manager").text,
  /No comparable detections/,
);
assert.doesNotMatch(narrative(d, "area", "Technical").text, /PFOS/);
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.setDefaultTimeout(30000);
  await p.route("https://**/*", async (r) => {
    if (
      process.env.SYSTEM_CA &&
      r.request().url().includes("MapServer/export?")
    ) {
      const res = await fetch(r.request().url());
      console.log("Basemap", res.status, res.headers.get("content-type"));
      return r.fulfill({
        body: Buffer.from(await res.arrayBuffer()),
        contentType: res.headers.get("content-type"),
        headers: { "access-control-allow-origin": "*" },
      });
    }
    return r.abort();
  });
  const url = process.env.OSG_URL || "http://localhost:4399/OSG/";
  await p.goto(url + "pfas/");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Reports");
  await click("Report Studio");
  const summary = p.locator(".studioSummary");
  console.log(await summary.innerText());
  assert.match(await summary.innerText(), /24 locations · 134 samples/);
  await p.getByLabel(/AOC 1 · West/).uncheck();
  assert.ok(await p.getByText("Generate report").isDisabled());
  for (let n = 1; n <= 3; n++)
    await p.getByLabel(new RegExp("AOC " + n + " ·")).check();
  console.log(await summary.innerText());
  assert.match(await summary.innerText(), /71 locations · 381 samples/);
  const brief = p.getByLabel(/AI investigation briefing/);
  await brief.uncheck();
  assert.match(await summary.innerText(), /21 pages/);
  await brief.check();
  await p.getByLabel("Narrative style").selectOption("Data only");
  assert.match(await summary.innerText(), /21 pages/);
  await p.getByLabel("Narrative style").selectOption("Project manager");
  await click("Generate report");
  await click("Next");
  await p.locator(".rsContents button").first().click();
  const page = p.locator(".rsPaper[data-current=true]");
  assert.match(await page.innerText(), /67 of 71/);
  assert.match(await page.innerText(), /1,031 of 2,142/);
  assert.match(await page.innerText(), /2020-08-25/);
  assert.equal(await p.locator(".rsPassage").count(), 5);
  assert.match(
    await p.locator(".rsPassage").last().textContent(),
    /West 128 of 134, Central 103 of 136, East 77 of 111/,
  );
  assert.match(await page.innerText(), /308 of 381/);
  await click("Review narrative");
  const dialog = p.locator(".rsReview");
  assert.match(await dialog.innerText(), /413809070304701/);
  assert.match(await dialog.innerText(), /30 cm below the waterbody bottom/);
  await p.screenshot({ path: "/tmp/reviewE.png" });
  const draft = p.getByLabel("Report narrative");
  const original = await draft.inputValue();
  await draft.fill("Please confirm the sampling interval.");
  await click("Apply narrative");
  assert.match(await page.innerText(), /Please confirm/);
  await click("Review narrative");
  await click("Restore draft");
  assert.equal(await draft.inputValue(), original);
  await click("Cancel");
  assert.match(await page.innerText(), /Please confirm/);
  await click("Review narrative");
  await click("Restore draft");
  await click("Apply narrative");
  assert.equal(
    await page
      .locator(".rsPassage")
      .innerText()
      .then((t) => t.includes(original)),
    true,
  );
  await p
    .locator(".rsReader nav button")
    .filter({ hasText: "AOC 1 · West" })
    .first()
    .click();
  assert.match(await page.innerText(), /peaked together/);
  await p
    .locator(".rsReader nav button")
    .filter({ hasText: "Executive summary" })
    .click();
  await p.getByLabel("Reviewer note").fill("Check these measurements");
  await p.screenshot({ path: "/tmp/rs.png" });
  await p
    .locator(".rsSource")
    .filter({
      hasText: process.env.SYSTEM_CA
        ? "Esri World Imagery"
        : "Aerial imagery unavailable",
    })
    .waitFor({ state: "attached" });
  assert.match(await page.innerText(), /94.4%/);
  assert.equal(await p.locator(".rsMap circle").count(), 72);
  await p
    .getByRole("button", { name: "Print", exact: true })
    .waitFor({ timeout: 30000 });
  await click("Validate report");
  const qa = p.locator(".rsQA");
  const state = (title) =>
    qa.locator('[data-check="' + title + '"] [data-status]').innerText();
  assert.equal(await qa.locator("[data-check]").count(), 8);
  assert.equal(await state("Analytical coverage"), "Review");
  assert.equal(await state("Narrative and reviewer text"), "Review");
  assert.equal(await state("Figure labels and leaders"), "Passed");
  assert.equal(await state("Page and figure numbering"), "Passed");
  assert.equal(await state("Analytical calculations"), "Passed");
  assert.equal(await state("Source traceability"), "Passed");
  assert.equal(await state("EPA screening criteria"), "Passed");
  if (!process.env.SYSTEM_CA)
    assert.equal(await state("Map imagery"), "Review");
  assert.ok(
    await qa
      .locator(".qaRow")
      .evaluateAll((rows) =>
        rows.every(
          (r, i) =>
            !i ||
            r.offsetTop >= rows[i - 1].offsetTop + rows[i - 1].offsetHeight - 1,
        ),
      ),
  );
  await p.screenshot({ path: "/tmp/rsF.png" });
  await qa.getByRole("button", { name: /Page 19/ }).click();
  assert.match(await page.innerText(), /Findings and observations/);
  const caption = p.locator(".rsLead strong");
  const correct = await caption.textContent();
  await caption.evaluate((n) => (n.textContent = "Incorrect count"));
  await click("Validate report");
  assert.equal(await state("Analytical calculations"), "Error");
  await click("Close validation");
  await caption.evaluate((n, v) => (n.textContent = v), correct);
  await click("Validate report");
  assert.equal(await state("Analytical calculations"), "Passed");
  await click("Close validation");
  assert.equal(await p.locator(".rsDepth").count(), 3);
  assert.equal(
    await p.locator(".rsDepth").first().locator("circle").count(),
    90,
  );
  assert.equal(await p.locator(".rsSheet").count(), 3);
  assert.equal(await p.locator(".rsSheet [data-box]").count(), 68);
  console.log("Aerial sheets", await p.locator(".rsSheet image").count());
  await p.emulateMedia({ media: "print" });
  assert.equal(await p.locator(".rsSegments").count(), 13);
  assert.equal(await p.locator(".rsMatrix tbody td").count(), 52);
  assert.match(await p.locator(".rsPeak").innerText(), /100,000×/);
  assert.match(await p.locator(".rsFrequency").innerText(), /338 \/ 381/);
  assert.match(
    await p.locator(".rsMatrix tbody tr").first().innerText(),
    /23 \/ 23/,
  );

  assert.equal(await p.locator(".bi").count(), 2);
  assert.ok((await p.locator(".biPair svg").boundingBox()).width > 180);
  assert.match(await p.locator(".bi").first().innerText(), /123×/);
  assert.match(await p.locator(".bi").last().innerText(), /11 of 12/);
  assert.equal(await p.locator(".rsMast").count(), 23);
  assert.match(await p.locator(".rsPaper").nth(7).innerText(), /134\s*Samples/);
  assert.equal(await p.locator(".rsPaper:visible").count(), 23);
  assert.ok((await p.locator(".rsMap").boundingBox()).height > 350);
  assert.ok(
    await p
      .locator(".rsPaper")
      .evaluateAll((ns) =>
        ns.every(
          (n) =>
            n.lastChild.getBoundingClientRect().top >
            n.lastChild.previousSibling.getBoundingClientRect().bottom,
        ),
      ),
  );
  await p.pdf({ path: "/tmp/rs.pdf", preferCSSPageSize: true });
  await p.emulateMedia({ media: "screen" });
  await p
    .locator(".rsReader nav button")
    .filter({ hasText: "Map · AOC 1" })
    .click();
  const stage = p.locator(".rsReader main");
  const zoom = p.getByLabel("Page zoom");
  const box = () => page.boundingBox();
  const settle = () =>
    p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => resolve(true)),
          ),
        ),
    );
  await settle();
  const fitted = await box();
  console.log("Landscape", fitted);
  assert.ok(Math.abs(fitted.width / fitted.height - 17 / 11) < 0.01);
  assert.match(
    await p.locator(".rsFigDetails").innerText(),
    /24 locations on sheet/,
  );
  await p.screenshot({ path: "/tmp/land-d1.png" });
  await click("Expand preview");
  await settle();
  assert.ok((await box()).width > fitted.width);
  assert.equal(
    await p.locator(".rsReader>nav:visible,.rsReader>aside:visible").count(),
    0,
  );
  await p.screenshot({ path: "/tmp/expanded-d1.png" });
  await zoom.selectOption("width");
  await settle();
  assert.ok(
    Math.abs((await box()).width - (await stage.boundingBox()).width) < 60,
  );
  for (const n of [1, 1.5, 2, 3]) {
    await zoom.selectOption(String(n));
    assert.ok(Math.abs((await box()).width - 1632 * n) < 2);
  }
  const outer = await stage.boundingBox();
  const x = outer.x + outer.width * 0.42,
    y = outer.y + outer.height * 0.41;
  const anchor = async () => {
    const b = await box();
    return [(x - b.x) / b.width, (y - b.y) / b.height];
  };
  const before = await anchor();
  await p.mouse.move(x, y);
  await p.mouse.wheel(0, -80);
  await p.waitForFunction(
    () =>
      document
        .querySelector(".rsPlate[data-current=true]")
        .getBoundingClientRect().width > 5000,
  );
  const after = await anchor();
  assert.ok(after.every((n, i) => Math.abs(n - before[i]) < 0.002));
  const origin = await box();
  await p.mouse.down();
  await p.mouse.move(x + 90, y + 75, { steps: 5 });
  await p.mouse.up();
  const moved = await box();
  assert.ok(
    Math.abs(moved.x - origin.x - 90) < 3 &&
      Math.abs(moved.y - origin.y - 75) < 3,
  );
  await zoom.selectOption("page");
  await settle();
  const initial = await box();
  await p.mouse.dblclick(x, y);
  await settle();
  assert.ok((await box()).width > initial.width * 1.9);
  await p.setViewportSize({ width: 390, height: 844 });
  await zoom.selectOption("page");
  await settle();
  assert.ok((await box()).width <= 390);
  await p.setViewportSize({ width: 1440, height: 900 });
  await click("Restore panels");
  await click("Previous");
  await settle();
  const portrait = await box();
  assert.ok(Math.abs(portrait.width / portrait.height - 8.5 / 11) < 0.01);
  assert.equal(await zoom.inputValue(), "page");
  await click("Next");
  await zoom.selectOption("2");
  await click("Edit figure");
  await p
    .getByLabel("Presentation template")
    .selectOption("Engineering standard");
  await click("Apply to report");
  assert.equal(await zoom.inputValue(), "2");
  assert.equal(await page.locator("[data-leader]").count(), 24);
  await click("Edit figure");
  assert.equal(await p.locator(".pfProof [data-leader]").count(), 24);
  await click("Cancel edits");

  await click("Back to setup");
  await p.getByLabel("Location map", { exact: true }).uncheck();
  await click("Generate report");
  assert.equal(await p.locator(".rsPaper").count(), 22);
  await click("Back to setup");
  await p.getByLabel("Report template").selectOption("Executive briefing");
  await click("Move Location map up");
  await click("Generate report");
  await click("Next");
  assert.match(
    await p.locator(".rsContents button").first().innerText(),
    /Location map/,
  );
  await p.locator(".rsContents button").nth(1).click();
  assert.match(await page.innerText(), /Check these measurements/);
  await click("Back to setup");
  await p.getByLabel("Narrative style").selectOption("Technical");
  await p.getByLabel(/AOC 3 · East/).uncheck();
  await click("Generate report");
  await p
    .locator(".rsReader nav button")
    .filter({ hasText: "Executive summary" })
    .click();
  assert.equal(await p.locator(".bi").count(), 0);
  assert.match(await page.innerText(), /245 of 270/);
  assert.doesNotMatch(await page.innerText(), /308 of 381/);
  await click("Validate report");
  assert.equal(await state("Narrative and reviewer text"), "Passed");
  assert.equal(await state("Figure labels and leaders"), "Skipped");
  assert.equal(await state("Page and figure numbering"), "Passed");
  await p.keyboard.press("Escape");
  await click("Back to setup");
  await p.getByLabel(/AOC 3 · East/).check();
  await p.getByLabel("Narrative style").selectOption("Data only");
  await p.getByLabel("Report template").selectOption("Technical review");
  await p.getByLabel("Table of contents").uncheck();
  await click("Generate report");
  assert.equal(await p.locator(".rsPaper").count(), 17);
  await click("Validate report");
  assert.equal(await state("Narrative and reviewer text"), "Skipped");
  assert.equal(await state("Page and figure numbering"), "Passed");
  await click("Close validation");
  assert.equal(await p.locator(".rsPassage").count(), 0);
  await click("Next");
  assert.match(await page.innerText(), /Site overview/);
  await click("Back to setup");
  await p.getByLabel("Figure sample depth").selectOption("Deepest");
  await p.getByLabel("Include all screened compounds").check();
  await click("Generate report");
  assert.equal(await p.locator(".rsSheet [data-box]").count(), 68);
  assert.match(
    await p.locator(".rsSheet").first().textContent(),
    /Deepest depth/,
  );
  assert.match(await p.locator(".rsSheet").first().textContent(), /PFuNDA/);
  assert.equal(await p.locator(".rsSheet [data-leader]").count(), 0);
  console.log("All-compound sheets", await p.locator(".rsSheet").count());
  await click("Back to setup");
  await click("Figure Studio");
  await p.getByText("Generate preview").waitFor();
  await p.goto(url);
  await click("Reports");
  await click("Report Studio");
  await p.locator(".rsSetup").waitFor();
  assert.deepEqual(errors, []);
  console.log("Report checks passed");
} finally {
  await browser.close();
}
