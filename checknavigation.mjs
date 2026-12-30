import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1360, height: 830 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() =>
    localStorage.setItem(
      "sitelens.basemap.v1",
      JSON.stringify({ choice: "local", opacity: 100 }),
    ),
  );
  await p.goto((process.env.OSG_URL || "http://localhost:4514/OSG/") + "pfas/");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.locator(".pfMark").first().waitFor();
  await click("3D");
  const canvas = p.locator(".pfHost .cesium-widget canvas");
  await canvas.waitFor();
  await p.waitForTimeout(2200);
  await p.screenshot({ path: "/tmp/navstart.jpg" });
  await p.evaluate(() => {
    const proto = window.Cesium.Camera.prototype,
      original = proto.lookAt;
    proto.lookAt = function (center, offset) {
      window.shot = {
        center: [center.x, center.y, center.z],
        heading: offset.heading,
        pitch: offset.pitch,
        range: offset.range,
      };
      return original.apply(this, arguments);
    };
  });
  const shot = async () => {
    await p.waitForTimeout(800);
    return p.evaluate(() => window.shot);
  };
  await click("Reset");
  const start = await shot();
  const drag = async (button) => {
    const r = await canvas.boundingBox();
    await p.mouse.move(r.x + r.width * 0.45, r.y + r.height * 0.5);
    await p.mouse.down({ button });
    await p.mouse.move(r.x + r.width * 0.45 + 70, r.y + r.height * 0.5 - 30, {
      steps: 4,
    });
    await p.mouse.up({ button });
    return shot();
  };
  const pan = await drag("left");
  assert.notDeepEqual(pan.center, start.center);
  assert.equal(pan.heading, start.heading);
  const orbit = await drag("right");
  assert.notEqual(orbit.heading, pan.heading);
  assert.deepEqual(orbit.center, pan.center);
  await p.mouse.wheel(0, -120);
  const zoom = await shot();
  assert(zoom.range < orbit.range);
  assert.notDeepEqual(zoom.center, orbit.center);
  for (const name of ["Overview", "Underground", "Oblique"]) {
    await p.getByLabel("Camera perspective").selectOption(name);
    const result = await shot();
    assert(
      Math.abs(
        result.pitch +
          ({ Overview: 84, Underground: 7, Oblique: 28 }[name] * Math.PI) / 180,
      ) < 0.001,
    );
    await p.screenshot({ path: "/tmp/nav" + name + ".jpg" });
  }
  await click("Split");
  const marker = p.locator(".pfMark").first();
  const before = await marker.evaluate((el) => el.style.transform);
  await drag("left");
  assert.notEqual(before, await marker.evaluate((el) => el.style.transform));
  assert.deepEqual(errors, []);
  console.log("PFAS navigation passed");
} finally {
  await b.close();
}
