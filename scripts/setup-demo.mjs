// Standalone. No npm packages, lifecycle hooks or changes to Git configuration.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import snapshot from "./demo-snapshot.json" with { type: "json" };

const root = fileURLToPath(new URL("../", import.meta.url));
const git = (...args) =>
  execFileSync("git", args, {
    cwd: root,
    maxBuffer: 32 * 1024 ** 2,
    stdio: ["ignore", "pipe", "inherit"],
  });
const stat = (path) => lstatSync(path, { throwIfNoEntry: false });
const destination = (name) =>
  name.startsWith("cape/")
    ? join(root, "data", "processed", name.slice(5))
    : join(root, "public", name);
function verify(bytes, name) {
  if (createHash("sha256").update(bytes).digest("hex") !== snapshot.files[name])
    throw Error(
      "Unexpected content in " +
        name +
        ". Keep your files and use a fresh clone.",
    );
}

function setup([mode, arg, ...extra]) {
  if (
    extra.length ||
    !(
      ([undefined, "--check"].includes(mode) && !arg) ||
      (["--remote", "--from", "--zip"].includes(mode) &&
        arg &&
        !arg.startsWith("-"))
    )
  )
    throw Error(
      "Usage: node scripts/setup-demo.mjs [--check | --remote URL | --from FOLDER | --zip NEW_FILE]",
    );
  const names = Object.keys(snapshot.files);
  // A D1 transfer predates the local background. Preserve its seven-file restore.
  const legacy =
    mode === "--from" &&
    !stat(resolve(arg, "pfas/naip-aoc.jpg")) &&
    !stat(destination("pfas/naip-aoc.jpg"));
  if (mode !== "--zip") {
    for (const parent of ["data", "data/processed", "public", "public/pfas"]) {
      const info = stat(join(root, parent));
      if (info && !info.isDirectory())
        throw Error("Expected a real directory at " + parent);
    }
  }
  const missing = [];
  for (const name of names) {
    if (mode === "--zip") {
      missing.push(name);
      continue;
    }
    const path = destination(name);
    const info = stat(path);
    if (legacy && name === "pfas/naip-aoc.jpg") continue;
    if (!info) missing.push(name);
    else {
      if (!info.isFile()) throw Error("Expected a regular file at " + path);
      verify(readFileSync(path), name);
    }
  }
  if (missing.length && mode === "--check")
    throw Error("Missing snapshot files: " + missing.join(", "));
  if (missing.length && mode !== "--from") {
    if (!stat(join(root, ".git")))
      throw Error("Use a Git clone or --from FOLDER.");
    try {
      execFileSync("git", ["cat-file", "-e", snapshot.ref + "^{commit}"], {
        cwd: root,
        stdio: "ignore",
      });
    } catch {
      console.log(
        "Fetching the pinned public demo from",
        mode === "--remote" ? "the specified Git source" : "origin",
      );
      git(
        "fetch",
        "--no-tags",
        "--no-write-fetch-head",
        mode === "--remote" ? arg : "origin",
        snapshot.ref,
      );
    }
  }
  // Verify every required input before creating any file.
  const inputs = missing.map((name) => {
    const bytes =
      mode === "--from"
        ? readFileSync(resolve(arg, name))
        : git("cat-file", "blob", snapshot.ref + ":" + name);
    verify(bytes, name);
    return [destination(name), bytes];
  });
  if (mode === "--zip") {
    const zip = git("archive", "--format=zip", snapshot.ref, "--", ...names);
    writeFileSync(resolve(arg), zip, { flag: "wx" });
    console.log("Created", arg);
    return;
  }
  for (const [path, bytes] of inputs) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes, { flag: "wx" });
  }
  if (legacy)
    console.warn(
      "Older transfer lacks the local NAIP image. Restore from a current ZIP for offline figure backgrounds.",
    );
  console.log(
    legacy
      ? "Verified 6 Cape Cod exports and PFAS. Files restored:"
      : "Verified 6 Cape Cod exports, PFAS and local imagery. Files restored:",
    missing.length,
  );
}

try {
  setup(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  console.error(
    "See DEVELOPER_SETUP.md for main-only mirrors and offline setup.",
  );
  process.exitCode = 1;
}
