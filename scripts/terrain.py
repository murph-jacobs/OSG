"""Build the Cape Cod height field and per-site vertical corrections."""
import hashlib
import json
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from pyproj import Transformer
import rasterio
from rasterio.windows import from_bounds

raw = Path("data/raw/terrain")
raw.mkdir(parents=True, exist_ok=True)
out = Path("data/processed")
sources = [
    ("https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n42w071/USGS_13_n42w071.tif",
     "2305a2bbe3f6a0d6cc8f0ec275c4094eda9cce685d3b0ed02742dec977d80d18"),
    ("https://cdn.proj.org/us_noaa_g2018u0.tif",
     "fa9a407ac7ee3f5a3694008e4bcd09ce9cc250452f0c3b11700a4960340abce2"),
    ("https://cdn.proj.org/us_noaa_vertcone.tif",
     "867f1a943bce71a8c8ed5b43cce0c3590d49f94c1054793497e083cc53f3d3b0"),
]


def obtain(url, digest):
    path = raw / url.split("/")[-1]
    data = path.read_bytes() if path.exists() else urlopen(url, timeout=180).read()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"Review updated source {url}")
    if not path.exists():
        path.write_bytes(data)
    return path.resolve()


def grid(path):
    return Transformer.from_pipeline(f"+proj=vgridshift +multiplier=1 +grids={path}")


dem, geoid, vertcon = [obtain(*source) for source in sources]
geoid = grid(geoid)
vertcon = grid(vertcon)
nad27 = Transformer.from_crs(4269, 4267, always_xy=True)
west, south, east, north = -70.61, 41.55, -70.48, 41.73
size = 1280
with rasterio.open(dem) as src:
    window = from_bounds(west, south, east, north, src.transform)
    terrain = src.read(1, window=window, out_shape=(size, size),
                       resampling=rasterio.enums.Resampling.bilinear)
x = (np.arange(size) + .5) / size
lon, lat = np.meshgrid(west + x*(east-west), north - x*(north-south))
height = geoid.transform(lon, lat, terrain, errcheck=True)[2]
assert np.isfinite(height).all() and height.min() > -150 and height.max() < 200
height.astype("<f4").tofile(out / "terrain.bin")
offsets = {}
for feature in json.loads((out / "locations.geojson").read_text())["features"]:
    x, y = feature["geometry"]["coordinates"]
    assert west < x < east and south < y < north
    delta = vertcon.transform(*nad27.transform(x, y), 0, errcheck=True)[2]
    offsets[feature["id"]] = round(geoid.transform(x, y, delta, errcheck=True)[2], 5)
print(len(offsets), min(offsets.values()), max(offsets.values()))
(out / "terrain.json").write_text(json.dumps(dict(west=west, south=south, east=east,
                                                 north=north, size=size, offsets=offsets)))
