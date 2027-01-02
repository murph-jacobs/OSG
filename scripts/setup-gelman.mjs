// Public DI4 snapshot. Never overwrite a different local file or accept an unreviewed release.
import { createHash } from "node:crypto";
import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
const path = fileURLToPath(
  new URL("../public/gelman/snapshot.bin", import.meta.url),
);
const sha = "ab2b7691f1a4953ab822316dbd889d0544dcdb2d51c450fdd2e19620c1aed7b8";
const [mode, dir, context, ...extra] = process.argv.slice(2);
if (
  extra.length ||
  !(
    ((!mode || mode === "--check") && !dir) ||
    (mode === "--from" && dir && !context) ||
    (mode === "--di3" && dir && context)
  )
)
  throw Error(
    "Use --check, --from SNAPSHOT_FILE, --di3 BUILD_DIR CONTEXT_DIR, or no arguments.",
  );
function verify(bytes) {
  if (createHash("sha256").update(bytes).digest("hex") !== sha)
    throw Error("Gelman DI4 checksum mismatch. No files changed.");
}
const existing = existsSync(path);
if (existing) verify(readFileSync(path));
if (mode === "--check" && !existing)
  throw Error("Missing DI4 snapshot. Run npm run setup:gelman.");
if (!existing || dir) {
  let bytes;
  if (mode === "--di3")
    bytes = (await import("./export-gelman.mjs")).fromDI3(dir, context);
  else if (mode === "--from") bytes = readFileSync(dir);
  else {
    const response = await fetch(
      "https://murph-jacobs.github.io/OSG/gelman/snapshot.bin",
      { signal: AbortSignal.timeout(60000) },
    );
    if (!response.ok)
      throw Error("Gelman download failed, HTTP " + response.status);
    bytes = Buffer.from(await response.arrayBuffer());
  }
  verify(bytes);
  if (!existing) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes, { flag: "wx" });
  }
}
console.log("Gelman DI4 snapshot verified.");
