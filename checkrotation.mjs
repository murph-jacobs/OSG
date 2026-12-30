import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const url = process.env.OSG_URL || "http://localhost:4570/OSG/";
try {
  const p = await b.newPage({
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 850 },
  });
  p.on("pageerror", console.error);
  p.on("console", (msg) => {
    if (msg.type() === "error") console.error(msg.text());
  });
  await p.goto(url);
  const c = p.locator(".stage canvas");
  await c.waitFor({ timeout: 12000 });
  const angle = () => c.getAttribute("aria-valuenow");
  await p.screenshot({ path: "/tmp/rotlp.jpg" });
  const initial = await angle();
  await p.waitForTimeout(1100);
  assert.notEqual(await angle(), initial);
  await c.hover();
  const a = await angle();
  await p.waitForTimeout(650);
  assert.equal(await angle(), a);
  const rect = await c.boundingBox();
  await p.mouse.down();
  await p.mouse.move(rect.x + rect.width * 0.8, rect.y + 220, { steps: 6 });
  await p.mouse.up();
  assert.notEqual(await angle(), a);
  await p.screenshot({ path: "/tmp/rotlp2.jpg" });
  await p.locator("#motion").click();
  await c.press("ArrowRight");
  const k = await angle();
  await p.waitForTimeout(500);
  assert.equal(await angle(), k);
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.locator('#motion[data-paused="true"]').waitFor();
  await c.press("ArrowRight");
  assert.notEqual(await angle(), k);
  console.log("Auto, hover, drag, pause, keyboard and reduced motion passed");
  await p.close();
  const touch = await b.newPage({
    ignoreHTTPSErrors: true,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  await touch.goto(url);
  const tc = touch.locator(".stage canvas");
  await tc.waitFor();
  await touch.screenshot({ path: "/tmp/lptouch.jpg" });
  const session = await touch.context().newCDPSession(touch);
  const box = await tc.boundingBox();
  assert(
    (await touch.locator("#rotation").boundingBox()).y >=
      box.y + box.height - 1,
  );
  const before = Number(await tc.getAttribute("aria-valuenow"));
  for (const [type, x] of [
    ["touchStart", 110],
    ["touchMove", 180],
    ["touchMove", 215],
    ["touchEnd", 0],
  ]) {
    await session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x ? [{ x, y: box.y + box.height / 2 }] : [],
    });
  }
  const after = Number(await tc.getAttribute("aria-valuenow"));
  assert(Math.abs(after - before) > 35);
  await touch.waitForTimeout(900);
  assert.equal(Number(await tc.getAttribute("aria-valuenow")), after);
  await touch.waitForTimeout(3600);
  assert.notEqual(Number(await tc.getAttribute("aria-valuenow")), after);
  await tc.evaluate((c) =>
    c.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext(),
  );
  await touch.locator("canvas[data-software]").waitFor();
  await touch.close();
  const basic = await b.newPage({
    ignoreHTTPSErrors: true,
    viewport: { width: 1557, height: 890 },
    reducedMotion: "reduce",
  });
  await basic.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith("webgl")
        ? null
        : original.call(this, type, ...args);
    };
  });
  await basic.goto(url);
  const model = basic.locator("canvas[data-software]");
  await model.waitFor();
  const start = await model.getAttribute("aria-valuenow");
  await basic.waitForTimeout(550);
  assert.equal(await model.getAttribute("aria-valuenow"), start);
  await basic.screenshot({ path: "/tmp/canvas-test.jpg" });
  await model.hover();
  await basic.mouse.down();
  await basic.mouse.move(1250, 470, { steps: 5 });
  await basic.mouse.up();
  assert.notEqual(await model.getAttribute("aria-valuenow"), start);
  await basic.locator("#motion").click();
  const next = await model.getAttribute("aria-valuenow");
  await basic.waitForTimeout(800);
  assert.notEqual(await model.getAttribute("aria-valuenow"), next);
  console.log(
    "No WebGL with reduced motion: manual rotation and opt-in playback passed",
  );
  console.log("Touch drag, idle resume and context loss passed");
} finally {
  await b.close();
}
