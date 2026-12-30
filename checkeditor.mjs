import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1420, height: 900 } });
  p.on("dialog", (d) => {
    console.log(d.message());
    d.dismiss();
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const cape = process.env.DATASET === "cape";
  const expected = cape ? 11 : 24;
  p.setDefaultTimeout(30000);
  await p.route("https://**/*", (r) => r.abort());
  if (cape)
    await p.route("**/MapServer/export?*", async (r) => {
      const headers = { "access-control-allow-origin": "*" };
      if (process.env.FIG_IMAGE)
        return r.fulfill({
          path: process.env.FIG_IMAGE,
          headers,
          contentType: "image/jpeg",
        });
      const res = await fetch(r.request().url());
      return r.fulfill({
        body: Buffer.from(await res.arrayBuffer()),
        headers,
        contentType: "image/jpeg",
      });
    });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.goto(
    (process.env.OSG_URL || "http://localhost:4399/OSG/") +
      (cape ? "app.html" : "pfas/"),
  );
  await click("Reports");
  if (!cape) await p.getByRole("button", { name: /AOC 1 · West/ }).click();
  if (cape)
    await p
      .getByLabel("Figure presentation")
      .selectOption("Executive presentation");
  await click("Generate preview");
  const dialog = p.locator(".pfProof");
  await dialog.waitFor();
  const count = async () => p.locator("[data-leader]").count();
  if (cape) {
    assert.equal(await count(), 0);
    await dialog
      .getByLabel("Presentation template")
      .selectOption("Engineering standard");
  }
  assert.equal(await count(), expected);
  if (!cape)
    assert.match(
      await dialog.innerText(),
      /0 crossings · 0 through tables · 0 disconnected/,
    );
  const svg = async () => {
    const wait = p.waitForEvent("download");
    await click(cape ? "Export SVG" : "Sheet SVG");
    return (await import("node:fs")).readFileSync(
      await (await wait).path(),
      "utf8",
    );
  };
  const ref = await svg();
  const view = p.locator(".paper9");
  const transform = () => view.getAttribute("style");
  const first = p.locator("[data-box]").first();
  const drag = async (x, y, dx, dy) => {
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + dx, y + dy, { steps: 4 });
    await p.mouse.up();
  };
  const zoom = p.getByLabel("Zoom percent");
  await zoom.fill("245");
  await zoom.press("Enter");
  assert.equal(await zoom.inputValue(), "245");
  await click("Pan");
  const before = await transform();
  await drag(760, 540, 100, 45);
  assert.notEqual(await transform(), before);
  await p.mouse.wheel(0, -120);
  await p.waitForFunction(
    () =>
      Number(document.querySelector('[aria-label="Zoom percent"]').value) > 245,
  );
  assert.equal(await svg(), ref);
  await click("Fit page");
  await click("Select");
  await first.click();
  await click("Fit selection");
  await p.waitForFunction(
    () =>
      Number(document.querySelector('[aria-label="Zoom percent"]').value) > 100,
  );
  await click("Fit page");
  await p.waitForFunction(
    () => document.querySelector('[aria-label="Zoom percent"]').value === "100",
  );
  const seg = p.locator("[data-segment]").first();
  const xy = await seg.evaluate((l) => {
    const pt = l
      .getPointAtLength(l.getTotalLength() * 0.65)
      .matrixTransform(l.getScreenCTM());
    return [pt.x, pt.y];
  });
  await p.mouse.click(...xy);
  const handle = p.locator("[data-bend]").first();
  await handle.waitFor();
  const h = await handle.boundingBox();
  await drag(h.x + h.width / 2, h.y + h.height / 2, 13, 21);
  await p.getByLabel("Attach").selectOption("Left");
  await click("Save layout");
  const edited = await svg();
  assert.notEqual(edited, ref);
  await click("Reset leader");
  await p.keyboard.press("Control+z");
  assert.equal(await svg(), edited);
  await p.keyboard.press("Control+y");
  await click("Restore layout");
  assert.equal(await svg(), edited);
  await p.getByLabel("Leaders", { exact: true }).uncheck();
  assert.equal(await count(), 0);
  await p.getByLabel("Markers").selectOption("Well IDs");
  assert.ok((await p.locator('.paper9 rect[rx="3"]').count()) > 0);
  await p.getByLabel("Markers").selectOption("Traditional");
  assert.equal(await count(), expected);
  for (const mode of ["Proximity", "Balanced", "Perimeter"])
    await dialog.getByLabel("Placement").selectOption(mode);
  await dialog
    .getByLabel("Presentation template")
    .selectOption("Executive presentation");
  assert.equal(await count(), 0);
  assert.ok(!(await svg()).includes("data-leader="));
  await click(cape ? "Close figure" : "Back to setup");
  if (cape)
    await p
      .getByLabel("Figure presentation")
      .selectOption("Executive presentation");
  await click("Generate preview");
  await click("Restore layout");
  assert.equal(await svg(), edited);
  assert.deepEqual(errors, []);
  console.log(
    "Editor navigation, export isolation, routing, history and persistence passed",
  );
} finally {
  await browser.close();
}
