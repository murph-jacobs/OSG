import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  ignoreHTTPSErrors: true,
  viewport: { width: 1906, height: 895 },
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
    path: (process.env.SHOTS || "/tmp/") + "Tracking-" + name + ".jpg",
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
const jump = async (n) => {
  await distance.evaluate((e, n) => {
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set.call(e, "" + n);
    e.dispatchEvent(new Event("input", { bubbles: true }));
  }, n);
  await p.waitForTimeout(500);
};
try {
  await p.goto(
    (process.env.OSG_URL || "http://127.0.0.1:4791/OSG/") +
      "app.html?release=fl3a1",
    { waitUntil: "domcontentloaded" },
  );
  await open();
  await click("Start flight");
  await progress();
  await click("Pause flight");
  await p.evaluate(() => {
    const proto = Cesium.Scene.prototype,
      render = proto.render;
    proto.render = function (...args) {
      if (!this.globe) window.flightScene = this;
      return render.apply(this, args);
    };
  });
  for (const [m, expected] of [
    [375, "54.6"],
    [380, "< 2"],
    [427, "< 2"],
    [443, "19.2"],
  ]) {
    if (m === 380) {
      await click("Edit route");
      await click("Below ground");
      await p.getByText(/Follows USGS/).waitFor();
      await click("Start flight");
      await progress();
      await click("Pause flight");
    }
    await jump(m);
    await p.locator(".ftView").waitFor();
    await p.waitForFunction(
      (value) => document.querySelector(".ftTag b")?.innerText === value,
      expected,
      { timeout: 8000 },
    );
    const info = await p.evaluate(() => {
      const view = document.querySelector(".ftView"),
        s = window.flightScene,
        id = view.dataset.target;
      let item;
      for (let i = 0; i < s.primitives.length; i++) {
        const col = s.primitives.get(i);
        if (col instanceof Cesium.PointPrimitiveCollection)
          for (let j = 0; j < col.length; j++)
            if (col.get(j).id?.interval_id === id) item = col.get(j);
      }
      const c = s.camera,
        vector = Cesium.Cartesian3.subtract(
          item.position,
          c.positionWC,
          new Cesium.Cartesian3(),
        );
      const screen = s.cartesianToCanvasCoordinates(item.position),
        canvas = s.canvas.getBoundingClientRect();
      const aim = document.querySelector(".ftAim").getBoundingClientRect();
      const anchor = document
          .querySelector(".ftLink circle")
          ?.getBoundingClientRect(),
        card = document.querySelector(".flCard").getBoundingClientRect();
      return {
        status: view.dataset.status,
        xy: screen,
        bounds: [canvas.width, canvas.height],
        forward: Cesium.Cartesian3.dot(vector, c.directionWC),
        name: item.id.name,
        well: document.querySelector(".flCard b").innerText,
        value: item.id.sample.reported,
        offset:
          screen &&
          Math.hypot(
            aim.x + aim.width / 2 - canvas.x - screen.x,
            aim.y + aim.height / 2 - canvas.y - screen.y,
          ),
        anchor: anchor && Math.abs(anchor.x + anchor.width / 2 - card.x),
        color: Cesium.Color.equals(
          item.color,
          Cesium.Color.fromCssColorString(item.id.color),
        ),
      };
    });
    console.log(m, info);
    await shot(String(m));
    assert.equal(info.well, info.name);
    assert.equal(info.value, expected);
    assert(info.color);
    assert(info.anchor < 1);
    if (m === 375) {
      assert.equal(info.status, "visible");
      assert(info.offset < 1);
    }
    if (m === 427) assert.equal(info.status, "Off screen");
    if (m === 443) {
      assert(info.forward < 0);
      assert.equal(info.status, "Behind camera");
    }
  }
  await distance.press("End");
  await p.locator(".ftLayer").waitFor({ state: "detached" });
  assert.deepEqual(errors, []);
  console.log("Tracking passed");
} catch (e) {
  await shot("error");
  throw e;
} finally {
  await b.close();
}
