"""Regression checks for the published R10E.1 analysis of USGS release 2.0."""

import json
from pathlib import Path

packet = json.loads(
    (Path(__file__).resolve().parents[1] / "data/processed/pfas-investigation.json")
    .read_text(encoding="utf8")
)
assert packet["csvSHA256"] == "b38b79419b038d7f4c6c6d34e20a37d6e270b8beddea2dfe5ae225b63c0c9385"
scopes = packet["scopes"]
for area, expected in {
    "Network": (763, 127, 117, 624),
    "Combined": (381, 71, 67, 308),
    "West": (134, 24, 23, 128),
    "Central": (136, 24, 24, 103),
    "East": (111, 23, 20, 77),
}.items():
    stats = scopes[area]["overview"]
    assert tuple(stats[k] for k in ("samples", "locations", "any", "both")) == expected, area

combined = scopes["Combined"]
refs = combined["breakdown"]["reference"]
assert (refs["land"]["samples"], refs["bottom"]["samples"]) == (331, 50)
assert combined["landIntervalDates"] == {"1": 165, "2": 83}
assert sum(combined["repeatLabPairs"].values()) == 83
assert len(combined["deepVsShallow"]["pairs"]) == 16
assert combined["pairIndeterminate"] == 73
assert combined["spatial"]["PFOScontrastReview"][0]["ratio"] == 122.886
peak = packet["peakCheck"]
sample = packet["evidence"][peak["sample"]]
assert (sample["reference"], sample["z"]) == ("bottom", 30)
assert (peak["PFOS"]["primary"], peak["PFOS"]["duplicate"]) == (2320, 2200)
print("R10E.1 evidence checks passed")
