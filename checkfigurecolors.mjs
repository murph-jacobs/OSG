import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  for (const cape of [true, false]) {
    const p = await browser.newPage({
      viewport: { width: 1580, height: 1030 },
    });
    p.setDefaultTimeout(60000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    await p.addInitScript(() =>
      localStorage.setItem(
        "sitelens.basemap.v1",
        JSON.stringify({ choice: "none", print: true, opacity: 100 }),
      ),
    );
    await p.goto(
      (process.env.OSG_URL || "http://127.0.0.1:4898/OSG/") +
        (cape ? "app.html" : "pfas/"),
    );
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await click("Reports");
    if (!cape) await p.getByRole("button", { name: /AOC 1 · West/ }).click();
    await click("Generate preview");
    const picker = p.getByLabel("Symbol color", { exact: true }).first();
    await picker.waitFor();
    const plot = p.locator(".pfProof svg.plot:visible").first();
    assert.equal(await picker.inputValue(), "");
    const check = async (name) => {
      await picker.selectOption(name);
      await plot.locator("[data-concentration-key]").waitFor();
      const data = await plot.evaluate((svg) => {
        const legend = svg.querySelector("[data-concentration-key]");
        return {
          title: legend.dataset.concentrationKey,
          entries: Object.fromEntries(
            [...legend.querySelectorAll("g")].map((g) => [
              g.textContent,
              g.querySelector("circle").getAttribute("fill"),
            ]),
          ),
          marks: [...svg.querySelectorAll("[data-concentration]")].map((m) => [
            m.dataset.concentration,
            m.getAttribute("fill"),
          ]),
        };
      });
      console.log(name, data.title, data.marks.length, [
        ...new Set(data.marks.map((m) => m[0])),
      ]);
      assert(data.title.includes(name));
      assert.equal(data.marks.length, cape ? 11 : 24);
      assert.equal(Object.keys(data.entries).length, cape ? 7 : 6);
      for (const [label, fill] of data.marks)
        assert.equal(data.entries[label], fill);
    };
    for (const name of cape ? ["Chloride", "Nitrate"] : ["PFOA", "PFOS"])
      await check(name);
    const path = "/tmp/color" + (cape ? "Cape" : "PFAS");
    await p.screenshot({ path: path + ".jpg" });
    for (const ext of ["SVG", "PDF"]) {
      const pending = p.waitForEvent("download");
      await click((cape ? "Export " : "Sheet ") + ext);
      const file = path + "." + ext.toLowerCase();
      await (await pending).saveAs(file);
      if (ext === "SVG")
        assert.match(readFileSync(file, "utf8"), /data-concentration-key/);
      else {
        const text = execFileSync("pdftotext", ["-layout", file, "-"], {
          encoding: "utf8",
        });
        assert(text.includes(cape ? "500+" : "100+"));
        assert(text.includes("First column"));
      }
    }
    if (cape) {
      await p.getByLabel("Previous date").check();
      await check("Nitrate");
      await p.getByLabel("Figure analyte").selectOption("Chloride");
      assert.equal(await picker.inputValue(), "Chloride");
      await check("Chloride");
      assert.match(
        await plot.locator("[data-concentration-key]").textContent(),
        /Station peak/,
      );
    }
    await picker.selectOption("");
    assert.equal(await plot.locator("[data-concentration]").count(), 0);
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
}
