"""Index land references and verify closure errors in the pinned PFAS release."""
import csv
import hashlib
import json
import sys
from decimal import Decimal
from pathlib import Path

src = Path(sys.argv[1])
if hashlib.sha256(src.read_bytes()).hexdigest() != "b38b79419b038d7f4c6c6d34e20a37d6e270b8beddea2dfe5ae225b63c0c9385":
    raise ValueError("Expected the reviewed USGS v2.0 release")
samples = json.loads(Path("public/pfas/samples.json").read_text())["samples"]
index = {(s["id"],s["date"],s["time"]):s for s in samples if s["type"]=="GW" and s["altitude"]}
assert len(index)==611
differences = {}
refs = {}
with src.open(encoding="utf-8-sig") as stream:
    for raw in csv.DictReader(stream):
        r = {k:v.strip() for k,v in raw.items()}
        key = (r["SiteID_DON"],r["Date_yyyymmdd"],r["Time_hhmm"])
        if r["Sample_Type"]!="GW" or key not in index or not any(v for k,v in r.items() if k.endswith("_val")):
            continue
        s = index.pop(key)
        assert r["Land_Surface_Altitude_Datum"]=="NGVD29" and r["Sample_Altitude_Datum"]==s["vertical"]
        assert s["depth"] == r["Sample_depth_ftbls"] and s["altitude"] == r["Sample_Altitude_ft"]
        diff = Decimal(s["altitude"])+Decimal(s["depth"])-Decimal(r["Land_Surface_Altitude_ft"])
        refs["/".join((*key,s["altitude"],s["depth"],s["lon"],s["lat"],s["vertical"]))] = float(r["Land_Surface_Altitude_ft"])
        if diff:
            differences["/".join((*key,s["altitude"],s["depth"]))] = float(diff)
assert not index and len(differences)==123
Path("vertical-closure.json").write_text(json.dumps(refs,sort_keys=True,indent=2)+"\n")
