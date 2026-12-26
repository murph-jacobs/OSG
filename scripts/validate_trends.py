"""Run from repository root with SciPy and Node 24."""
import json
import subprocess
from collections import Counter, defaultdict
from datetime import date
from functools import cache
from math import isclose
from pathlib import Path
from statistics import median

from scipy.stats import false_discovery_control, kendalltau, theilslopes


@cache
def interleavings(a, b):
    # Count orderings of two blocks by inversions, conditioning on last symbol.
    if not a or not b:
        return (1,)
    result = [0] * (a * b + 1)
    for i, count in enumerate(interleavings(a, b-1)):
        result[i] += count
    for i, count in enumerate(interleavings(a-1, b)):
        result[i+b] += count
    return tuple(result)


def probability(values):
    counts = [1]
    n = 0
    for size in Counter(values).values():
        ways = interleavings(n, size)
        combined = [0] * (len(counts) + len(ways) - 1)
        for i, x in enumerate(counts):
            for j, y in enumerate(ways):
                combined[i+j] += x*y
        counts = combined
        n += size
    inversions = sum(a > b for i, a in enumerate(values) for b in values[i+1:])
    end = min(inversions, len(counts)-1-inversions)
    return min(1, 2*sum(counts[:end+1])/sum(counts))


data = Path('data/processed')
ids = [s['interval_id'] for s in json.loads((data/'screen_interval.json').read_text())
       if s['site_type'] in ('W', 'M', 'C', 'D')]
script = """import {analyze} from './trends.ts';
import fs from 'node:fs';
console.log(JSON.stringify(analyze(...JSON.parse(fs.readFileSync(0,'utf8')))));"""
for analyte in ['nitrate', 'chloride']:
    rows = [r for r in json.loads((data/'result.json').read_text()) if r['analyte_id']==analyte]
    results = json.loads(subprocess.check_output(['node','--input-type=module','-e',script],
                                                input=json.dumps([ids,rows]), text=True))
    series = defaultdict(lambda: defaultdict(list))
    for r in rows:
        series[r['interval_id']][date.fromisoformat(r['sampled']).toordinal()].append(r['concentration'])
    tested = []
    assert [r['id'] for r in results] == ids
    for r in results:
        days = series[r['id']]
        x = sorted(days)
        if len(x)<8 or x[-1]-x[0]<730:
            assert r['status']=='Insufficient data'
        elif any(None in values for values in days.values()):
            assert r['status']=='Indeterminate'
        else:
            y = [median(days[t]) for t in x]
            estimate = r['estimate']
            assert isclose(estimate['slope'], theilslopes(y,x).slope*365.2425, abs_tol=1e-12)
            tau = kendalltau(x,y).statistic if len(set(y))>1 else None
            assert estimate["tau"] is None if tau is None else isclose(estimate["tau"],tau,abs_tol=1e-12)
            p = probability(y)
            assert isclose(estimate['p'],p,rel_tol=1e-10)
            tested.append((r,p))
    for (r,_), q in zip(tested, false_discovery_control([p for _,p in tested])):
        assert isclose(r['estimate']['adjusted'],q,rel_tol=1e-10)
        assert r['status'] == ('No significant trend' if q>.05 else
                               'Increasing' if r['estimate']['tau']>0 else 'Decreasing')
    print(analyte, Counter(r['status'] for r in results))
