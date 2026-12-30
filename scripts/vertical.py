"""Rebuild the DT3 reference cache from the verified public demo only."""
from pathlib import Path
import hashlib
import json
import subprocess
from osgeo import gdal, ogr
from pyproj import Transformer
from vertcon3 import vertcon3

subprocess.run(["node", "scripts/setup-demo.mjs", "--check"], check=True)
root = Path("data/raw/vertical")
root.mkdir(parents=True, exist_ok=True)
def grid(file, digest, operation="vgridshift"):
    dest = root / file
    if not dest.exists():
        subprocess.run(["curl", "-fsSL", "https://cdn.proj.org/" + file, "-o", str(dest)], check=True)
    if hashlib.sha256(dest.read_bytes()).hexdigest() != digest:
        raise ValueError(file)
    return Transformer.from_pipeline(f"+proj={operation} +multiplier=1 +grids={dest.resolve()}")

geoid = grid("us_noaa_g2018u0.tif", "fa9a407ac7ee3f5a3694008e4bcd09ce9cc250452f0c3b11700a4960340abce2")
rgb = gdal.Open("public/land/relief.png").ReadAsArray()
dem = (256 * rgb[0].astype(float) + rgb[1]) / 10 - 10
assert dem.shape == (3200, 2560)
water = [ogr.CreateGeometryFromJson(json.dumps(dict(type="Polygon",coordinates=rings))) for _,rings in json.loads(Path("public/land/features.json").read_text())["water"]]
locations = json.loads(subprocess.check_output(["node","--input-type=module","-e", """
import {position} from './pfas/core.mjs';
import {readFileSync} from 'node:fs';
const data=p=>JSON.parse(readFileSync('public/'+p));
console.log(JSON.stringify([...data('cape/screen_interval.json').map(s=>[s.longitude,s.latitude]),...data('pfas/samples.json').samples.filter(s=>s.type==='GW').map(position)]))
"""]))
cache = {}
for x,y in sorted(set(map(tuple,locations))):
    shift = vertcon3(x, y)
    n = geoid.transform(x,y,0,errcheck=True)[2]
    assert -1 < shift < 0 and -32 < n < -25
    u,v = (x+70.63)*2560/.14-.5,(41.70-y)*3200/.13-.5
    z,flag = None,"outside"
    if 0 <= u < 2559 and 0 <= v < 3199:
        i,j = int(u),int(v)
        def row(r):
            return dem[r,i]+(u-i)*(dem[r,i+1]-dem[r,i])
        z = round(row(j)+(v-j)*(row(j+1)-row(j)),4)
        pt = ogr.CreateGeometryFromWkt(f"POINT ({u+.5} {v+.5})")
        flag = "water" if any(poly.Intersects(pt) for poly in water) else "edge" if min(u,v,2560-u,3200-v)<48 else ""
    cache[f"{x:.9f},{y:.9f}"] = [round(shift,6),round(n,6),z,flag]
print(len(cache))
Path("vertical-grid.json").write_text(json.dumps(cache,allow_nan=False,indent=None,separators=(",",":"))+"\n")
