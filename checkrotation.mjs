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
  await c.waitFor({ state: "detached" });
  await p.locator(".block").waitFor();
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
  assert((await touch.locator("#rotation").boundingBox()).y >= box.y + box.height - 1);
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
  await tc.waitFor({ state: "detached" });
  await touch.locator(".block").waitFor();
  console.log("Touch drag, idle resume and context loss passed");
} finally {
  await b.close();
}
