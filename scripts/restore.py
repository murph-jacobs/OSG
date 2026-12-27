"""Restore the pinned SiteLens demo or audit a full rebuild. Run from repo root."""
import argparse
from collections import Counter
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

PIN = "095718d023e5c074e0afadc325357aed0c399391"
SOURCE = "https://github.com/murph-jacobs/OSG.git"
FILES = ("locations.geojson", "screen_interval.json", "result.json",
         "water_level.json", "terrain.json", "terrain.bin")
DEST = Path("data/processed")


def run(*args):
    subprocess.run(args, check=True)


def validate(folder):
    def read(name):
        return json.loads((folder / name).read_bytes())

    counts = Counter(row["analyte_id"] for row in read("result.json"))
    if (counts != {"nitrate": 16165, "chloride": 15723}
            or len(read("locations.geojson")["features"]) != 1735
            or len(read("screen_interval.json")) != 2224
            or len(read("water_level.json")) != 8290
            or read("terrain.json")["size"] != 1280
            or (folder / "terrain.bin").stat().st_size != 1280**2 * 4):
        raise SystemExit(f"Unexpected R8.1 data in {folder}. No automatic replacement.")


def snapshot(folder):
    if subprocess.call(["git", "cat-file", "-e", PIN + "^{commit}"],
                       stderr=subprocess.DEVNULL):
        run("git", "fetch", "--no-tags", "--no-write-fetch-head", "--depth=1", SOURCE, PIN)
    folder.mkdir()
    for name in FILES:
        with (folder / name).open("xb") as stream:
            subprocess.run(["git", "show", f"{PIN}:cape/{name}"], stdout=stream, check=True)
    validate(folder)


def compare(folder):
    validate(DEST)
    for name in FILES:
        a, b = (folder / name).read_bytes(), (DEST / name).read_bytes()
        if a == b:
            print(name, "identical")
            continue
        if name.endswith("json"):
            def canonical(data):
                value = json.loads(data)
                if isinstance(value, dict) and "features" in value:
                    value["features"] = sorted(value["features"], key=str_key)
                return sorted(value, key=str_key) if isinstance(value, list) else value

            def str_key(row):
                return json.dumps(row, sort_keys=True)

            if canonical(a) == canonical(b):
                print(name, "equivalent JSON after ignoring record order and formatting")
                continue
        raise SystemExit(f"Mismatch in {name}. Inspect before release.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["setup", "check", "verify", "rebuild"],
                        default="setup", nargs="?")
    mode = parser.parse_args().mode
    if not Path("data/manifest.json").is_file():
        parser.error("Run from the OSG repository root")
    if mode == "check":
        validate(DEST)
        print("R8.1 counts and terrain dimensions passed")
        return
    if DEST.is_symlink() or Path("data").is_symlink():
        parser.error("Use a checkout without symlinked data directories")
    if mode == "rebuild" and DEST.exists():
        parser.error("Rebuild requires a fresh checkout without data/processed")
    with tempfile.TemporaryDirectory(dir="data") as tmp:
        reference = Path(tmp) / "reference"
        snapshot(reference)
        if mode == "rebuild":
            names = [e["name"] for e in json.loads(Path("data/manifest.json").read_text())["files"]]
            if any(not (Path("data/raw") / name).is_file() for name in names):
                run(sys.executable, "scripts/release.py", *names)
            run(sys.executable, "scripts/build.py")
            run(sys.executable, "scripts/terrain.py")
        if mode == "setup" and not DEST.exists():
            os.rename(reference, DEST)
        else:
            compare(reference)
    print("Verified Cape Cod demo against", PIN, flush=True)
    if mode == "setup":
        run("npm", "ci")
        run("node", "checkidw.mjs")
        run("npm", "run", "build:pages")
        compare(Path("dist/cape"))
        print("Ready. Run npm run dev")


if __name__ == "__main__":
    main()
