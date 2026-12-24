"""Inventory ScienceBase attachments and cache explicitly selected originals."""
import argparse
import hashlib
import json
import shutil
import tempfile
import zipfile
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1] / "data"
ITEM = "https://www.sciencebase.gov/catalog/item/5a148f64e4b09fc93dcfd567?format=json"


def retrieve(entry, raw):
    name = entry["name"]
    if not name or Path(name).name != name or name == "..":
        raise ValueError(f"Unsafe attachment name {name!r}")
    target = raw / name
    url = entry["url"]
    if not url.startswith("https://"):
        raise ValueError(f"Expected HTTPS for {name}")
    with tempfile.TemporaryDirectory(dir=raw) as directory:
        path = Path(directory) / name
        if target.exists():
            path = target
        else:
            with urlopen(url, timeout=180) as response, path.open("xb") as out:
                shutil.copyfileobj(response, out)
        size = path.stat().st_size
        if not size or size != int(entry["size"]):
            raise ValueError(f"Unexpected size for {name}: {size}")
        with path.open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
            checksum = entry.get("checksum")
            if checksum:
                stream.seek(0)
                algorithm = checksum["type"].lower().replace("-", "")
                if hashlib.file_digest(stream, algorithm).hexdigest() != checksum["value"].lower():
                    raise ValueError(f"Publisher checksum mismatch for {name}")
        if path.suffix.lower() in {".zip", ".xlsx"}:
            with zipfile.ZipFile(path) as archive:
                if archive.testzip() is not None:
                    raise ValueError(f"Corrupt archive {name}")
                for member in archive.namelist():
                    if member.lower().endswith(".csv"):
                        print(member)
        if path != target:
            target.hardlink_to(path)
    return dict(name=name, url=url, bytes=size, sha256=digest)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("names", nargs="*", help="Exact attachment names from inventory")
    args = parser.parse_args()
    with urlopen(ITEM, timeout=60) as response:
        record = json.load(response)
    files = record["files"]
    if not files or len({f["name"] for f in files}) != len(files):
        raise ValueError("Expected a nonempty inventory with unique attachment names")
    print(record["title"])
    if not args.names:
        for entry in files:
            print(entry["name"], entry.get("size"), entry.get("url"), sep="\t")
        return
    inventory = {entry["name"]: entry for entry in files}
    selected = [inventory[name] for name in sorted(set(args.names))]
    raw = ROOT / "raw"
    raw.mkdir(parents=True, exist_ok=True)
    manifest = dict(source=ITEM, title=record["title"],
                    files=[retrieve(entry, raw) for entry in selected])
    destination = ROOT / "raw" / "publisher-inventory.json"
    if destination.exists():
        if json.loads(destination.read_text()) != manifest:
            raise ValueError("Manifest differs from the existing snapshot. Review source changes.")
    else:
        with destination.open("x") as out:
            json.dump(manifest, out, indent=2)
            out.write("\n")


if __name__ == "__main__":
    main()
