import { readFile, writeFile } from "node:fs/promises";
import { ingest } from "../pfas/core.mjs";
if (!process.argv[2]) throw Error("Provide the USGS v2.0 results CSV path");
const data = ingest(await readFile(process.argv[2], "utf8"));
const target = new URL("../public/pfas/samples.json", import.meta.url);
await writeFile(target, JSON.stringify(data), { flag: "wx" });
console.log(
  "PFAS v2.0 packaged",
  data.samples.length,
  "samples",
  data.compounds.length,
  "compounds",
);
