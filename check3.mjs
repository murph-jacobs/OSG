import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1080, height: 720 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (e) => {
  if (e.type() === "error") console.log(e.text().slice(0, 350));
});
p.on("response", (r) => {
  if (r.status() >= 400) console.log(r.url());
});
import assert from "node:assert/strict";
await p.goto(new URL("app.html", process.env.OSG_URL ?? "http://localhost:5173").href);
await p.getByText("3D", { exact: true }).click();
await p.locator("#earth canvas").waitFor();
await p.getByRole("button", { name: "3D settings" }).click();
await p.locator(".controls input").nth(1).fill("10");
await p.locator(".controls input").nth(2).check();
for (const view of ["Overview", "Oblique"]) {
  await p.locator(".msCards.shots").getByText(view, { exact: true }).click();
  await p.getByTitle("Zoom in").click();
  const compass = p.locator(".orientation span");
  const heading = await compass.evaluate((el) => el.style.transform);
  await p.getByTitle("Orbit right").click();
  await p.waitForFunction(
    (before) =>
      document.querySelector(".orientation span").style.transform !== before,
    heading,
  );
  const rotated = await compass.evaluate((el) => el.style.transform);
  const next = p.locator('.ports button[aria-pressed="false"]').first();
  const name = await next.locator("small").innerText();
  await next.click();
  await p
    .locator('.ports button[aria-pressed="true"]')
    .filter({ hasText: name })
    .waitFor();
  await p.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  assert.equal(
    await p.locator(".msCards.shots [aria-pressed=true]").innerText(),
    view,
  );
  assert.equal(await compass.evaluate((el) => el.style.transform), rotated);
}
await p
  .locator(".msCards.shots")
  .getByText("Underground", { exact: true })
  .click();
assert.equal(await p.locator(".controls input").first().inputValue(), "0");
await p.getByText("Well display", { exact: true }).click();
for (const [mode, label] of [
  ["depth-ft", "Depth below ground at well (ft)"],
  ["depth-m", "Depth below ground at well (m)"],
  ["elevation-ft", "Elevation (ft NGVD29)"],
  ["elevation-m", "Elevation (m NGVD29)"],
  ["navd88-m", "Elevation (m NAVD88)"],
  ["navd88-ft", "Elevation (ft NAVD88)"],
]) {
  await p.getByLabel("Grid reference").selectOption(mode);
  assert.equal(await p.locator(".gridReference").innerText(), label);
}
await p.getByText("Well display", { exact: true }).click();
await p.getByLabel("Interval display").selectOption("length");
await p.getByLabel("Interval display").selectOption("symbol");
await p.getByText("Isolate site").click();
await p.getByTitle("Orbit left").click();
await p.getByTitle("Zoom out").click();
await p.mouse.move(490, 350);
await p.mouse.down();
await p.mouse.move(540, 380, { steps: 4 });
await p.mouse.up();
await p.getByTitle("Reset camera").click();
await p.getByText("Show all", { exact: true }).click();
await p.locator(".ports button").first().click();
await p.locator(".info h2").filter({ hasText: "577-0051" }).waitFor();
await p.getByRole("button", { name: "chloride" }).click();
await p.getByLabel("Sampling year").selectOption("1995");
const record = await p.locator(".info h2").innerText();
const paths = p.getByLabel("Path display");
assert.equal(await paths.inputValue(), "uniform");
for (const mode of ["scientific", "chemistry", "uniform"]) {
  await paths.selectOption(mode);
  assert.equal(
    await p.getByLabel(/Path opacity/).isDisabled(),
    mode === "chemistry",
  );
  assert.equal(await p.locator(".info h2").innerText(), record);
  assert.equal(await p.getByLabel("Sampling year").inputValue(), "1995");
}
assert.match(record, /577-0051/);
assert.equal(await p.locator(".error").count(), 0);
await p.getByText("2D", { exact: true }).click();
await p.locator(".selected").waitFor({ state: "attached" });
assert.equal(await p.locator(".info h2").innerText(), record);
assert.equal(await p.getByLabel("Sampling year").inputValue(), "1995");
assert.match(
  await p.locator(".syncbar .tabs .active").innerText(),
  /chloride/i,
);
assert.deepEqual(errors, []);
console.log("3D round trip passed");
await b.close();
