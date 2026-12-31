"""Run from repository root with Python 3. Compare JS output to rational arithmetic."""
import json
import math
import subprocess
from collections import Counter
from fractions import Fraction as F
from pathlib import Path

samples = json.loads(Path("public/pfas/samples.json").read_text())["samples"]
code = """
import {hazardIndex} from './pfas/hazard.mjs';
import data from './public/pfas/samples.json' with { type: 'json' };
const before = JSON.stringify(data.samples);
console.log(JSON.stringify(data.samples.map(hazardIndex)));
if (before !== JSON.stringify(data.samples)) throw Error("Source mutated");
"""
actual = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", code]))
assert len(samples) == len(actual) == 921
counts = Counter()
for row, result in zip(samples, actual):
    if row["type"] != "GW":
        assert result["reason"] == "groundwater-only" and "lower" not in result
        counts["excluded"] += 1
        continue
    assert row["units"] == "ng/L"
    parts = {c["compound"]: c for c in result["components"]}
    assert len(parts) == 4
    detected, limits = {}, {}
    pql_count = 0
    for name, factor, pql in [("PFBS", 1, 3), ("PFNA", 200, 4),
                              ("HFPO-DA", 200, 5), ("PFHxS", 200, 3)]:
        value, mark, flag, mdl, rl = row["results"][name]
        c = parts[name]
        assert [c["value"], c["remark"], c["flags"], c["mdl"], c["rl"]] == [
            value, mark, flag, mdl or None, rl or None]
        assert c["hbwc"] * factor == 2000 and c["pql"] == pql
        amount = F(value) * factor
        assert F(c["upper"]) * 2000 == amount
        assert c["atPql"] == (mark == "" and F(value) >= pql)
        if mark == "<":
            limits[name] = amount
            assert c["hq"] is None and c["share"] is None
        else:
            assert mark == "" and F(c["hq"]) * 2000 == amount
            detected[name] = amount
            pql_count += F(value) >= pql
    total = sum(detected.values())
    cap = total + sum(limits.values())
    assert F(result["lower"]) * 2000 == total and F(result["upper"]) * 2000 == cap
    assert result["nondetects"] == len(limits) and result["upperExclusive"] == bool(limits)
    assert result["atPql"] == pql_count
    assert result["qualified"] == any(c["flags"] for c in parts.values())
    for name, amount in detected.items():
        if total:
            assert math.isclose(parts[name]["share"], float(amount / total), rel_tol=1e-14)
    status = "at_or_below" if cap <= 2000 else "above" if total > 2000 else "unresolved"
    assert result["status"] == status
    counts[status] += 1
assert counts == dict(above=632, unresolved=66, at_or_below=65, excluded=158)
print("Independent rational check passed", counts)
