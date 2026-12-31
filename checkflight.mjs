import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  ignoreHTTPSErrors: true,
  viewport: { width: 1380, height: 860 },
});
p.setDefaultTimeout(60000);
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message);
});
p.on("console", (e) => {
  if (e.type() === "error") console.log(e.text().slice(0, 120));
});
const shot = (name) =>
  p.screenshot({
    path: (process.env.SHOTS || "/tmp/") + "FL1-" + name + ".jpg",
  });
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const open = () =>
  p.locator(".syncbar button").filter({ hasText: "Flight Studio" }).click();
const distance = p.getByLabel("Flight distance");
const progress = () =>
  p.waitForFunction(
    () => +document.querySelector(".flControls input")?.value > 2,
  );
try {
  await p.goto(
    (process.env.OSG_URL || "http://127.0.0.1:4791/OSG/") +
      "app.html?release=fl1",
    { waitUntil: "domcontentloaded" },
  );
  await open();
  console.log(await p.locator(".flStats").innerText());
  await p.waitForTimeout(1800);
  await shot("planner");
  await click("Start flight");
  await progress();
  await click("Pause flight");
  assert.equal(await p.locator(".flTracker").count(), 1);
  await distance.evaluate((e) => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set.call(e, "375");
    e.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await p.locator(".flCard").filter({ hasText: "54.6" }).waitFor();
  await p.waitForTimeout(500);
  await shot("demo");
  await distance.press("End");
  assert.ok(+(await distance.inputValue()) > 799);
  await p.getByLabel("Flight speed").selectOption("20");
  await distance.press("Home");
  const paused = await distance.inputValue();
  await p.waitForTimeout(500);
  assert.equal(await distance.inputValue(), paused);
  await distance.press("Home");
  await p.locator(".flCard").waitFor();
  console.log(await p.locator(".flCard").innerText());
  await click("Play flight");
  await progress();
  await click("Restart flight");
  await click("Exit flight");
  await click("chloride");
  await p.getByLabel("Sampling year").selectOption("2016");
  await open();
  await click("Draw path");
  const map = p.locator(".flMap canvas").first();
  await map.waitFor();
  for (const [x, y] of [
    [630, 520],
    [510, 380],
    [305, 305],
  ])
    await map.click({ position: { x, y } });
  await p.locator(".flConfig input[type=number]").fill("-8");
  console.log(await p.locator(".flStats").innerText());
  await click("Start flight");
  await progress();
  await click("Pause flight");
  await shot("custom");
  await click("Edit route");
  await click("Undo point");
  await p.keyboard.press("Escape");
  await p.locator(".fl").waitFor({ state: "detached" });
  assert.equal(await p.getByLabel("Sampling year").inputValue(), "2016");
  assert.match(await p.locator(".syncbar").innerText(), /chloride/i);
  assert.deepEqual(errors, []);
  console.log("flight checks passed");
} catch (e) {
  await shot("error");
  throw e;
} finally {
  await b.close();
}
