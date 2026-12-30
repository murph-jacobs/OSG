import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  viewport: { width: 1440, height: 900 },
  ignoreHTTPSErrors: true,
  reducedMotion: "reduce",
});
const open = async (route = "app.html") => {
  await p.goto((process.env.OSG_URL || "http://localhost:4791/OSG/") + route, {
    waitUntil: "domcontentloaded",
  });
  await p
    .locator(route === "app.html" ? ".ms" : ".pfMark")
    .first()
    .waitFor();
};
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const shot = async (name, t = 1800) => {
  await p.waitForTimeout(t);
  await p.screenshot({
    path: (process.env.SHOTS || "docs/explore") + "/" + name + ".jpg",
    quality: 91,
  });
  console.log(name);
};
p.setDefaultTimeout(45000);
try {
  const mode = process.argv[2];
  if (mode === "focus") {
    await open();
    await click("Close panel");
    await p.getByPlaceholder("Search site name or ID").fill("475-0090");
    await p.keyboard.press("Enter");
    await shot("well", 3500);
    await click("Split");
    await p.locator(".cesium-widget canvas").first().waitFor();
    await shot("focus", 6500);
  }
  if (mode === "profile") {
    await open();
    await click("Geological cross-section");
    await p.getByLabel("Compare materials").fill("250");
    await shot("profile");
  }
  if (mode === "map") {
    await open();
    await shot("overview", 3500);
    await p.getByLabel("Water bodies", { exact: true }).check();
    await click("Water bodies settings");
    await p.getByLabel("Water bodies opacity").fill("54");
    await shot("water");
    await click("Terrain");
    await click("Hillshade");
    await shot("relief");
    await click("Filters");
    await p.getByText("Depth filter", { exact: true }).first().click();
    await p.getByLabel("Depth reference").selectOption("depth");
    await p.getByLabel("Minimum value").fill("109");
    await p.getByLabel("Minimum value").press("Enter");
    await shot("filter");
    await click("Views");
    await p.getByLabel("View name").fill("Deep nitrate");
    await click("Save view");
    await shot("views");
  }
  if (mode === "geo") {
    await open("pfas/");
    await click("Map");
    await p.getByLabel("Surficial geology").check();
    await shot("geology", 4000);
    await click("Compare borings in 3D");
    await p.locator('canvas[data-boring-intervals="8"]').waitFor();
    await p.getByLabel("3D log guide").fill("250");
    await shot("logs", 9500);
  }
  if (mode === "cut") {
    await open();
    await click("Close panel");
    await click("Split");
    await p.locator(".cesium-widget canvas").first().waitFor();
    const menu = p.getByLabel("Camera perspective");
    await menu.selectOption("Surface");
    await p.waitForFunction(
      () => !document.querySelector(".cameraMenu select").disabled,
    );
    await shot("surface", 14500);
    await menu.selectOption("Cutaway");
    await p.locator(".cutOutline polygon").waitFor();
    await shot("cutaway", 13000);
  }
  if (mode === "section") {
    await open();
    let s = {
      name: "Cape Cod  /  Six locations",
      line: [
        [-70.5436918, 41.6380417],
        [-70.5461796, 41.6396031],
      ],
      radius: 25,
      year: "All years",
      analyte: "nitrate",
      site: "413819070324205",
      selected: "413819070324205/88.14/90.21",
      pins: [],
      settings: {
        display: "peak",
        terrain: false,
        labels: false,
        missing: "Show",
        groundwater: false,
        day: "",
        height: 0,
        zoom: 1,
        metric: false,
      },
    };
    await p.evaluate(
      (s) => localStorage.setItem("osg.cape.v1.sections", JSON.stringify([s])),
      s,
    );
    await click("Sections");
    await p.locator(".savedItem button").first().click();
    await p.locator(".sectHead").waitFor();
    console.log(await p.locator(".sectHead").innerText());
    await click("Callouts");
    await p.getByLabel("Analytes for new callouts").selectOption("nitrate");
    for (const depth of ["88.14", "103.62"]) {
      await click("Table");
      await p
        .locator(".sectionView tbody tr:visible")
        .filter({ hasText: depth })
        .first()
        .click();
      await click("Pin interval");
      console.log(depth);
    }
    await p.locator(".resultPin").nth(1).waitFor();
    await p.waitForTimeout(800);
    for (let i of [0, 1]) {
      const { x, y } = await p.locator(".pinTop>div").nth(i).boundingBox();
      await p.mouse.move(x + 18, y + 10);
      await p.mouse.down();
      await p.mouse.move(740, i ? 556 : 247, { steps: 10 });
      await p.mouse.up();
    }
    await shot("pins");
    assert.equal(await p.locator(".resultPin").count(), 2);
    await click("Edit line");
    await shot("line", 4500);
  }
} finally {
  await b.close();
}
