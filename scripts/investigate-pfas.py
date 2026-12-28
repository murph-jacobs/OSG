"""R10E.1. Run with the original USGS PFAS v2.0 CSV. No third-party Python packages."""

import argparse
import csv
import hashlib
import itertools
import json
import math
import statistics as st
import subprocess
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FOCUS = ["PFOS", "PFOA", "PFHxS"]
BOXES = {
    "West": [-70.515, 41.635, -70.5115, 41.641],
    "Central": [-70.5115, 41.635, -70.509, 41.64],
    "East": [-70.509, 41.635, -70.505, 41.64],
}
# Use the production parser, datum conversion, status logic and report statistics.
BRIDGE = """
import fs from 'node:fs'
import {ingest,criteria,position,screen} from './pfas/core.mjs'
import {locations} from './pfas/model.mjs'
import {summarize} from './pfas/report.mjs'
const data=ingest(fs.readFileSync(process.argv[1],"utf8"))
const boxes=JSON.parse(process.argv[2])
const rules=criteria.filter(r=>r.id.startsWith('tap-'))
const rule=rules[0]
const groups=locations(data.samples,{medium:"GW",rule,year:"",min:"",max:"",search:""})
const areas=Object.entries(boxes).map(([name,[w,s,e,n]])=>({name,groups:groups.filter(({xy:[x,y]})=>x>=w&&x<=e&&y>=s&&y<=n)}))
const reports={}
for(const set of [areas,...areas.map(a=>[a]),[{name:"Network",groups}]]){
 const d=summarize(set,{rule,min:"",max:""})
 reports[set.length>1?"Combined":set[0].name]={locations:d.groups.length,samples:d.samples,sites:d.aboveSites.size,above:d.above,unresolved:d.unresolved,other:d.other,stats:d.stats}
}
for(const s of data.samples){
 s.xy=position(s).join(",")
 if(s.type==="GW") s.status=rules.map(r=>Object.fromEntries(Object.keys(r.limits).map(c=>[c,screen(s,c,r)])))
}
console.log(JSON.stringify({data,rules,reports}))
"""


def by(rows, key):
    groups = defaultdict(list)
    for s in rows:
        groups[key(s)].append(s)
    return groups


def value(s, c):
    t = s["results"].get(c)
    return float(t[0]) if t and t[1] == "" else None


def exceeds(s, c, rule=0):
    return s["status"][rule][c] == "Above"


def med(v):
    return round(st.median(v), 6) if v else None


def ranks(v):
    positions = defaultdict(list)
    for rank, i in enumerate(sorted(range(len(v)), key=v.__getitem__)):
        positions[v[i]].append(rank)
    averages = {k: st.mean(vs) for k, vs in positions.items()}
    return [averages[x] for x in v]


def relation(rows, a, b):
    pairs = [(value(s, a), value(s, b)) for s in rows]
    pairs = [(x, y) for x, y in pairs if x and y and x > 0 and y > 0]
    out = {"positivePairs": len(pairs)}
    if pairs:
        x, y = zip(*pairs)
        out["medianRatio"] = med([u / v for u, v in pairs])
        if len(pairs) >= 5 and len(set(x)) > 1 and len(set(y)) > 1:
            out["spearman"] = round(st.correlation(ranks(x), ranks(y)), 4)
    return out


def paired(s, rule=0):
    return all(exceeds(s, c, rule) for c in FOCUS[:2])


def summary(rows):
    groups = by(rows, lambda s: s["xy"])
    return {
        "samples": len(rows),
        "locations": len(groups),
        "both": sum(map(paired, rows)),
        "bothAtLeastOnce": sum(any(map(paired, v)) for v in groups.values()),
        "equalLocationMean": round(
            st.mean(st.mean(map(paired, v)) for v in groups.values()), 8
        ),
        "any": sum(
            any("Above" in r["status"][0].values() for r in v) for v in groups.values()
        ),
        "mediansDetected": {
            c: med([value(s, c) for s in rows if value(s, c) is not None])
            for c in FOCUS
        },
    }


def comparison(pairs, compound):
    changes = Counter()
    for a, b in pairs:
        x, y = value(a, compound), value(b, compound)
        if x is None or y is None:
            # A <L result is strictly below a detected result >= L.
            if (
                x is not None
                and b["results"][compound][1] == "<"
                and float(b["results"][compound][0]) <= x
            ):
                changes["lowerBounded"] += 1
            elif (
                y is not None
                and a["results"][compound][1] == "<"
                and float(a["results"][compound][0]) <= y
            ):
                changes["higherBounded"] += 1
            else:
                changes["indeterminate"] += 1
        else:
            changes["higher" if y > x else "lower" if y < x else "same"] += 1
    return dict(changes)


def contrasts(rows):
    # One earliest qualifying multi-depth visit per coordinate, same day and lab.
    profiles = []
    for site in by(rows, lambda s: s["xy"]).values():
        visits = by(site, lambda s: (s["date"], s["lab"]))
        for key in sorted(visits):
            depths = by(visits[key], lambda s: s["z"])
            if len(depths) >= 3 and all(len(v) == 1 for v in depths.values()):
                profiles.append((depths[min(depths)][0], depths[max(depths)][0]))
                break
    series = by(rows, lambda s: (s["xy"], s["id"], s["z"]))
    dates = Counter(len(set(s["date"] for s in v)) for v in series.values())
    repeats = [(v[0], v[-1]) for v in series.values() if v[0]["date"] != v[-1]["date"]]
    return {
        "landIntervalDates": dict(dates),
        "extraCoordinateSplits": len(series)
        - len(by(rows, lambda s: (s["id"], s["z"]))),
        "repeatLabPairs": dict(
            Counter(a["lab"] + " → " + b["lab"] for a, b in repeats)
        ),
        **{
            key: {
                "pairs": [[a["key"], b["key"]] for a, b in pairs],
                "direction": {c: comparison(pairs, c) for c in FOCUS},
            }
            for key, pairs in [("deepVsShallow", profiles), ("lastVsFirst", repeats)]
        },
    }


def distance(a, b):
    x, y = map(float, a.split(","))
    u, v = map(float, b.split(","))
    return 111195 * math.hypot((x - u) * math.cos(math.radians((y + v) / 2)), y - v)


def spatial(rows):
    sites = by(rows, lambda s: s["xy"])
    nearest = {p: min(distance(p, q) for q in sites if p != q) for p in sites}
    # Nearest other coordinate within the same sampling campaign and depth window.
    candidates = []
    for s in rows:
        v = value(s, "PFOS")
        if not v:
            continue
        eligible = [
            t
            for t in rows
            if s["xy"] != t["xy"]
            and s["date"][:6] == t["date"][:6]
            and s["lab"] == t["lab"]
            and s["reference"] == t["reference"]
            and abs(t["z"] - s["z"]) <= (5 if s["reference"] == "land" else 10)
            and value(t, "PFOS")
        ]
        if eligible:
            t = min(
                eligible,
                key=lambda t: (
                    distance(s["xy"], t["xy"]),
                    abs(s["z"] - t["z"]),
                    t["key"],
                ),
            )
            w = value(t, "PFOS")
            if v > w:
                candidates.append(
                    {
                        "high": s["key"],
                        "neighbor": t["key"],
                        "ratio": round(v / w, 3),
                        "meters": round(distance(s["xy"], t["xy"]), 1),
                    }
                )
    return {
        "medianNearestMeters": med(list(nearest.values())),
        "mostIsolated": max(nearest, key=nearest.get),
        "maxNearestMeters": round(max(nearest.values()), 1),
        "higherNeighborComparisons": len(candidates),
        "PFOScontrastReview": sorted(candidates, key=lambda x: -x["ratio"])[:5],
    }


def investigate(rows, report):
    land = [s for s in rows if s["reference"] == "land"]
    check = summary(rows)
    assert all(
        check[a] == report[b]
        for a, b in [
            ("locations", "locations"),
            ("samples", "samples"),
            ("any", "sites"),
        ]
    )
    peaks = {}
    for c in FOCUS:
        detections = [s for s in rows if value(s, c) is not None]
        peak = max(detections, key=lambda s: value(s, c))
        peaks[c] = {k: peak[k] for k in ["key", "reference", "z", "name", "lab"]}
        peaks[c]["result"] = peak["results"][c][:3]
    pair_unknown = sum(
        not paired(s)
        and all(
            s["status"][0][c] in ["Above", "Unresolved", "No result", "Review"]
            for c in FOCUS[:2]
        )
        for s in rows
    )
    return {
        "overview": check,
        "pairIndeterminate": pair_unknown,
        "year2022Orlando": summary(
            [
                s
                for s in rows
                if s["lab"] == "SGS Orlando" and s["date"].startswith("2022")
            ]
        ),
        "knownLandOnly": summary(land),
        "confirmedNoExceedanceAll13": sum(
            all(
                all(
                    status in ("Non-detect", "At or below")
                    for status in s["status"][0].values()
                )
                for s in group
            )
            for group in by(rows, lambda s: s["xy"]).values()
        ),
        "peaks": peaks,
        "members": [s["key"] for s in rows],
        "breakdown": {
            name: {k: summary(v) for k, v in by(rows, key).items()}
            for name, key in [
                ("reference", lambda s: s["reference"]),
                ("year", lambda s: s["date"][:4]),
                ("lab", lambda s: s["lab"]),
                (
                    "depth",
                    lambda s: (
                        "bottom cm"
                        if s["reference"] == "bottom"
                        else (
                            "0–<50 ft"
                            if s["z"] < 50
                            else "50–<100 ft" if s["z"] < 100 else "100+ ft"
                        )
                    ),
                ),
            ]
        },
        "screening": report,
        "HQ1Both": sum(paired(s, 1) for s in rows),
        "HQ1AnySites": sum(
            any("Above" in r["status"][1].values() for r in v)
            for v in by(rows, lambda s: s["xy"]).values()
        ),
        "unflaggedBoth": sum(
            paired(s) and all(not s["results"][c][2] for c in FOCUS[:2]) for s in rows
        ),
        "relationships": {
            a + "/" + b: relation(rows, a, b)
            for a, b in itertools.combinations(FOCUS, 2)
        },
        "spatial": spatial(rows),
        **contrasts(land),
    }


def run(source):
    result = json.loads(
        subprocess.check_output(
            [
                "node",
                "--input-type=module",
                "-e",
                BRIDGE,
                str(source.resolve()),
                json.dumps(BOXES),
            ],
            cwd=ROOT,
        )
    )
    data = result["data"]
    with source.open(encoding="utf-8-sig", newline="") as f:
        raw = [
            {k: v.strip() for k, v in row.items()}
            for row in csv.DictReader(f)
            if row["Sample_Type"].strip()
        ]
    lookup = {
        (r["SiteID_DON"], r["Date_yyyymmdd"], r["Time_hhmm"]): r
        for r in raw
        if r["Sample_Type"] == "GW"
    }
    assert len(lookup) == 770 and len(raw) == 1059
    rows = []
    for s in data["samples"]:
        if s["type"] != "GW":
            continue
        key = s["id"], s["date"], s["time"]
        r = lookup[key]
        bottom = r["Sample_depth_below_SWBottom_cm"]
        assert bool(bottom) != bool(s["depth"])
        x, y = map(float, s["xy"].split(","))
        areas = [k for k, (w, b, e, n) in BOXES.items() if w <= x <= e and b <= y <= n]
        assert len(areas) <= 1
        s.update(
            reference="bottom" if bottom else "land",
            z=float(bottom or s["depth"]),
            key="/".join(key),
            area=areas[0] if areas else "Outside",
        )
        rows.append(s)
    rows.sort(key=lambda s: (s["date"], s["time"], s["id"]))
    scopes = {
        "Network": rows,
        "Combined": [s for s in rows if s["area"] != "Outside"],
        **{k: [s for s in rows if s["area"] == k] for k in BOXES},
    }
    combined = scopes["Combined"]
    assert len(combined) == 381 and sum(map(paired, combined)) == 308
    assert sum(s["reference"] == "bottom" for s in rows) == 149
    # Inspect the field duplicate for the joint peak without counting it as a sample.
    peak = max(combined, key=lambda s: value(s, "PFOS") or 0)
    assert peak == max(combined, key=lambda s: value(s, "PFOA") or 0)
    matches = [
        r
        for r in raw
        if r["Sample_Type"] == "WGQ"
        and r["SiteID_DON"] == peak["id"]
        and r["Date_yyyymmdd"] == peak["date"]
        and r["PFAS_lab"] == peak["lab"]
        and r["Sample_depth_below_SWBottom_cm"] == str(int(peak["z"]))
    ]
    (dup,) = matches
    qa = {"sample": peak["key"], "duplicateTime": dup["Time_hhmm"]}
    for c in FOCUS:
        assert not dup[c + "_rmk"]
        a, b = value(peak, c), float(dup[c + "_val"])
        qa[c] = {
            "primary": a,
            "duplicate": b,
            "rpd": round(200 * abs(a - b) / (a + b), 2),
        }
    assert (
        matches[0]["Time_hhmm"] == "0841"
        and peak["z"] == 30
        and peak["reference"] == "bottom"
    )
    assert [qa[c]["rpd"] for c in FOCUS] == [5.31, 3.01, 4.54]
    assert [r["hq"] for r in result["rules"]] == [0.1, 1]
    return {
        "doi": "10.5066/P145WXTD",
        "version": data["version"],
        "csvSHA256": hashlib.sha256(source.read_bytes()).hexdigest(),
        "media": dict(Counter(s["type"] for s in data["samples"])),
        "qa": data["qa"],
        "noResults": data["noResults"],
        "boxes": BOXES,
        "rules": result["rules"],
        "peakCheck": qa,
        "inventory": {
            m: {
                c: dict(
                    Counter(
                        (
                            "missing"
                            if c not in s["results"]
                            else "nonDetect" if s["results"][c][1] else "detected"
                        )
                        for s in v
                    )
                )
                for c in data["compounds"]
            }
            for m, v in by(data["samples"], lambda s: s["type"]).items()
        },
        "scopes": {
            name: investigate(v, result["reports"][name]) for name, v in scopes.items()
        },
        "evidence": {
            s["key"]: {
                **{k: s[k] for k in ["name", "xy", "area", "reference", "z", "lab"]},
                "results": {c: s["results"][c] for c in FOCUS},
            }
            for s in rows
        },
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    parser.add_argument(
        "--out", type=Path, default=ROOT / "data/processed/pfas-investigation.json"
    )
    args = parser.parse_args()
    packet = run(args.csv)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(
        json.dumps(packet, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )
    print(args.out)
