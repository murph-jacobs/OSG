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
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const shot = async (name) =>
  p.screenshot({
    path: (process.env.SHOTS || "/tmp/") + "pf-flight-" + name + ".jpg",
  });
try {
  p.setDefaultTimeout(25000);
  await p.goto(
    (process.env.OSG_URL || "http://localhost:19854/OSG/") + "pfas/?FL4B1",
    { waitUntil: "domcontentloaded" },
  );
  await click("Flight Studio");
  await p.waitForTimeout(900);
  await shot("plan");
  await click("Start flight");
  await p.waitForFunction(
    () => +document.querySelector(".flControls input")?.value > 1,
  );
  await click("Pause flight");
  await shot("start");
  const distance = p.getByLabel("Flight distance");
  assert.equal(Math.round(+(await distance.getAttribute("max"))), 799);
  assert(
    await p
      .locator(".flMap")
      .evaluate((e) => e.offsetHeight > 100 && !!e.querySelector(".flTracker")),
  );
  await p.evaluate(() => {
    const proto = Cesium.Scene.prototype,
      render = proto.render;
    proto.render = function (...args) {
      if (!this.globe) window.scene = this;
      return render.apply(this, args);
    };
  });
  await distance.press("Home");
  await p.waitForTimeout(600);
  await p.evaluate(() => {
    const s = window.scene,
      points = new Map();
    for (let i = 0; i < s.primitives.length; i++) {
      const c = s.primitives.get(i);
      if (c instanceof Cesium.PointPrimitiveCollection)
        for (let j = 0; j < c.length; j++) {
          const item = c.get(j);
          if (item.id?.interval_id) points.set(item.id.interval_id, item);
        }
    }
    const q = (sel) => document.querySelector(sel);
    window.audit = { count: 0, bad: [], runs: [], last: -1 };
    window.verify = () => {
      const d = +q(".flControls input").value,
        c = q(".flCard"),
        id = c?.dataset.interval,
        a = window.audit;
      if (d === a.last) return;
      a.last = d;
      a.count++;
      const fail = (why) => {
        if (a.bad.length < 100) a.bad.push({ d, id, why });
      };
      if (Math.abs(+q(".fr").dataset.distance - d) > 1e-6) fail("cursor");
      if (!id) {
        if (q(".ftView") || q("[data-inspected]")) fail("ghost");
        return;
      }
      const pt = points.get(id),
        v = q(".ftView");
      if (
        !pt ||
        v?.dataset.target !== id ||
        v.dataset.status !== "visible" ||
        q("[data-inspected]")?.dataset.inspected !== id ||
        q(".frWell[data-active=true]")?.dataset.interval !== id
      ) {
        fail("identity or visibility");
        return;
      }
      const x = pt.id;
      if (
        !(x.station > d) ||
        x.station !== +c.dataset.station ||
        x.name !== q(".flCard b").innerText ||
        q(".ftTag b").innerText !== x.sample.reported ||
        !q(".frWell[data-active=true]").textContent.includes(x.sample.reported)
      )
        fail("passed or wrong sample");
      const xy = s.cartesianToCanvasCoordinates(pt.position),
        box = s.canvas.getBoundingClientRect(),
        aim = q(".ftAim").getBoundingClientRect();
      if (
        !xy ||
        Math.hypot(
          box.left + xy.x - aim.left - aim.width / 2,
          box.top + xy.y - aim.top - aim.height / 2,
        ) > 1
      )
        fail("projection");
      const marker = q("[data-inspected]").getBoundingClientRect(),
        dot = q('circle[data-interval="' + id + '"]').getBoundingClientRect();
      if (
        Math.hypot(
          marker.left + marker.width / 2 - dot.left - dot.width / 2,
          marker.top + marker.height / 2 - dot.top - dot.height / 2,
        ) > 1
      )
        fail("ribbon");
      if (a.runs.at(-1)?.id === id) a.runs.at(-1).end = d;
      else a.runs.push({ id, d, station: x.station, value: x.sample.reported });
    };
  });
  const ids = [767, 751, 418, 739, 338, 353, 657, 367, 381, 396, 724, 709];
  if (process.env.FULL) {
    await p.evaluate(() => {
      function check() {
        verify();
        requestAnimationFrame(check);
      }
      check();
    });
    await click("Play flight");
    await p.waitForFunction(
      () => {
        const e = document.querySelector(".flControls input");
        return +e.value >= +e.max;
      },
      null,
      { timeout: 600000 },
    );
  } else {
    for (const m of [
      20, 106, 161, 165, 194, 255, 357, 420, 470, 520, 600, 676, 749,
    ]) {
      await distance.evaluate((e, m) => {
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        ).set.call(e, m);
        e.dispatchEvent(new Event("input", { bubbles: true }));
      }, m);
      await p.waitForTimeout(450);
      await p.evaluate(() => verify());
      const expected = { 161: 751, 165: 418, 194: 739 }[m];
      if (expected)
        assert.equal(
          await p.locator(".flCard").getAttribute("data-interval"),
          "pfas-" + expected,
        );
      if (m === 165) {
        assert.match(
          await p.locator(".flCard").innerText(),
          /536[\s\S]*3\.99 m below flight/,
        );
        assert.match(
          await p.locator(".frWell[data-active=true]").textContent(),
          /536\*/,
        );
      }
      if ([161, 165, 194, 357, 520].includes(m)) await shot(String(m));
    }
  }
  const a = await p.evaluate(() => audit);
  console.log(a);
  assert.deepEqual(a.bad, []);
  assert.deepEqual(
    a.runs.map((r) => +r.id.split("-")[1]),
    ids,
  );
  assert.deepEqual(errors, []);
  if (!process.env.FULL) {
    await p.locator(".frWell[data-active=true]").hover();
    assert.match(await p.locator(".frPreview").innerText(), /1370[\s\S]*ng\/L/);
    await shot("popup");
    await p.locator(".frWell[data-active=true]").click();
    assert.match(await p.locator(".flCard").innerText(), /Pinned/i);
    await click("Edit route");
    const compound = p.getByLabel("Flight compound");
    await compound.selectOption("PFOA");
    await click("Below ground");
    await p.getByText(/Follows USGS/).waitFor();
    await p.getByLabel("Path name").fill("Audit");
    await click("Save path");
    await compound.selectOption("PFOS");
    await click("Elevation");
    await p.getByRole("button", { name: /Audit · PFOA/ }).click();
    assert.equal(await compound.inputValue(), "PFOA");
    assert.equal(
      await p.locator(".flConfig input[type=number]").inputValue(),
      "30",
    );
    await click("Elevation");
    await click("Start flight");
    await p.waitForFunction(
      () => +document.querySelector(".flControls input")?.value > 1,
    );
    await click("Pause flight");
    await distance.evaluate((e) => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      ).set.call(e, 350);
      e.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await p.waitForTimeout(700);
    console.log("PFOA", await p.locator(".flCard").innerText());
    assert.match(await p.locator(".flCard").innerText(), /<1.8 ng\/L/);
    await shot("nondetect");
    await click("Edit route");
    await click("Draw path");
    const canvas = p.locator(".flMap canvas").first();
    const box = await canvas.boundingBox();
    for (const [x, y] of [
      [0.09, 0.88],
      [0.43, 0.53],
      [0.77, 0.26],
    ])
      await canvas.click({ position: { x: box.width * x, y: box.height * y } });
    await click("Round turns +");
    await click("Below ground");
    await click("Start flight");
    await p.waitForFunction(
      () => +document.querySelector(".flControls input")?.value > 1,
    );
    await click("Pause flight");
    await shot("custom");
    await click("Exit flight");
    await click("Split");
    await p
      .locator(".pfHost .cesium-widget canvas")
      .first()
      .waitFor({ timeout: 18000 });
    await click("Flight Studio");
    assert.equal(await compound.inputValue(), "PFOS");
    await click("Exit flight");
    assert.equal(await p.locator('script[src*="Cesium.js"]').count(), 1);
    await shot("split");
    assert.deepEqual(errors, []);
  }
} catch (e) {
  await shot("error");
  throw e;
} finally {
  await b.close();
}
