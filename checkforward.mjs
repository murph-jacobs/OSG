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
const open = () =>
  p.locator(".syncbar button").filter({ hasText: "Flight Studio" }).click();
const distance = p.getByLabel("Flight distance");
try {
  await p.goto(
    (process.env.OSG_URL || "http://localhost:19843/OSG/") + "app.html?fl3c2",
    { waitUntil: "domcontentloaded" },
  );
  await open();
  if (!process.env.FIXED) {
    await click("Below ground");
    await p.getByText(/Follows USGS/).waitFor();
  }
  await click("Start flight");
  await p.waitForFunction(
    () => +document.querySelector(".flControls input")?.value > 0,
  );
  await click("Pause flight");
  await distance.press("Home");
  await p.waitForTimeout(400);
  await p.evaluate(() => {
    window.framesLog = [];
    let last = -1;
    function check() {
      const d = +document.querySelector(".flControls input").value;
      if (d !== last) {
        const v = document.querySelector(".ftView"),
          name = document.querySelector(".flCard b")?.innerText;
        framesLog.push([
          d,
          name || "",
          v?.dataset.status || "",
          performance.now(),
          document
            .querySelector(".flOffset")
            ?.innerText.split("·")
            .at(-1)
            .trim(),
          document
            .querySelector('.frWell[data-active="true"]')
            ?.getAttribute("aria-label"),
        ]);
        last = d;
      }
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
  await p.waitForTimeout(300);
  const log = await p.evaluate(() => framesLog);
  const runs = log.filter((r, i) => r[1] !== log[i - 1]?.[1]);
  const bad = log.filter((r) => r[1] && r[2] !== "visible");
  let covered = 0;
  for (let i = 1; i < log.length; i++)
    if (log[i - 1][1]) covered += log[i][3] - log[i - 1][3];
  console.log(
    runs.map(([m, n, , t], i) => [
      Math.round(m),
      n,
      runs[i][4],
      log[
        log.indexOf(runs[i + 1]) < 0
          ? log.length - 1
          : log.indexOf(runs[i + 1]) - 1
      ][4],
      ((runs[i + 1]?.[3] ?? log.at(-1)[3]) - t) / 1000,
    ]),
  );
  console.log(
    log.length,
    log.at(-1),
    covered / (log.at(-1)[3] - log[0][3]),
    bad.length,
    bad.slice(0, 3),
  );
  assert(
    log[0][0] === 0 && log.at(-1)[0] > 799 && log.length > 300 && covered > 0,
  );
  assert.equal(bad.length, 0);
  assert(log.every((r) => !r[5] || r[5].startsWith(r[1] + " ·")));
  if (!process.env.FIXED) {
    const order = runs.map((r) => r[1]).join(" ");
    assert.match(order, /FSW 573.*FSW 567.*FSW 591.*FSW 343/);
    assert.match(log.find((r) => r[0] >= 169)?.[1] ?? "", /FSW 567/);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
