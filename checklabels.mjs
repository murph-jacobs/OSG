import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 1240, height: 650 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(100000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message.slice(0, 300));
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  await p.addInitScript(() =>
    localStorage.setItem(
      "sitelens.basemap.v1",
      JSON.stringify({ choice: "local", opacity: 100 }),
    ),
  );
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const base = process.env.OSG_URL || "http://localhost:4521/OSG/";
  for (const route of ["", "pfas/"]) {
    await p.goto(base + (route || "app.html"));
    if (route) await p.locator(".pfMark").first().waitFor();
    if (route) {
      await click("Map");
      await p.getByText(/Explore 15 depths/).click();
    }
    await click("3D");
    if (!route) await click("Close panel");
    await p.locator(".cesium-widget canvas").first().waitFor();
    await p.getByLabel("Camera perspective").selectOption("Cutaway");
    const note = p.locator(".wellDetail");
    await note.waitFor();
    await p.waitForFunction(
      () => !document.querySelector(".cameraMenu select").disabled,
    );
    await p.waitForTimeout(2400);
    console.log(route, await note.innerText());
    assert.match(await note.innerText(), route ? /MA-MIW 211/ : /Peak nitrate/);
    assert.doesNotMatch(await note.innerText(), /NAVD88/);
    await p.screenshot({
      path: route ? "/tmp/pflabel.jpg" : "/tmp/nclabel.jpg",
    });
    await click("3D display");
    const menu = p.getByLabel("Well labels");
    await menu.selectOption("Nearby wells");
    if (!route) {
      await p.locator(".wellTag:visible").first().waitFor();
      const rects = await p
        .locator(".wellDetail,.wellTag:visible")
        .evaluateAll((nodes) =>
          nodes.map((el) => el.getBoundingClientRect().toJSON()),
        );
      for (const [i, a] of rects.entries())
        for (const b of rects.slice(i + 1))
          assert.ok(
            a.right <= b.left ||
              a.left >= b.right ||
              a.bottom <= b.top ||
              a.top >= b.bottom,
          );
    }
    await menu.selectOption("Off");
    await note.waitFor({ state: "detached" });
    assert.deepEqual(errors, []);
  }
} finally {
  await b.close();
}
