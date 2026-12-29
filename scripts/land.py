"""Refresh the packaged DT1/DT2 display assets. Run from the repository root with GDAL, numpy and Pillow."""

from pathlib import Path
import os, json, hashlib
import numpy as np
from PIL import Image
from osgeo import gdal, ogr
import subprocess as sp

gdal.UseExceptions()
out = Path("public/land").resolve()
out.mkdir(exist_ok=True, parents=True)
raw = Path("data/raw/land")
raw.mkdir(parents=True, exist_ok=True)
os.chdir(raw)
base = "https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/MA_CentralEastern_2021_B21/TIFF/USGS_1M_19_"
ma = "https://services1.arcgis.com/hGdibHYSPO59RG1h/arcgis/rest/services/"
zone = (
    "https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/IWPA_Zone2"
)
sources = {
    "water": (ma + "1_25_000_USGS_MassDEP_Hydrography", 1, "NAME,POLY_CODE"),
    "streams": (ma + "1_25_000_USGS_MassDEP_Hydrography", 0, "*"),
    "wetlands": (ma + "MassDEP_Wetlands_Outlines_and_Labels", 1, "ARC_CODE_DESC"),
    "zone": (zone, 0, "SUPPLIER,ZII_NUM"),
    "iwpa": (zone, 1, "*"),
}


def get(k, page=0):
    if k in sources:
        root, num, fields = sources[k]
        url = f"{root}/FeatureServer/{num}/query?f=geojson&geometry=-70.63,41.57,-70.49,41.70&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&spatialRel=esriSpatialRelIntersects&where=1%3D1&outFields={fields}&resultOffset={page * 2000}&returnGeometry=true&maxAllowableOffset=0.000015&geometryPrecision=6"
        sp.run(
            [
                "curl",
                "--max-time",
                "100",
                "-fLsS",
                "--retry",
                "2",
                url,
                "-o",
                k + (str(page + 1) if page else "") + ".json",
            ],
            check=True,
        )
    else:
        sp.run(
            [
                "gdal_translate",
                "-q",
                "--config",
                "GDAL_DISABLE_READDIR_ON_OPEN",
                "EMPTY_DIR",
                "--config",
                "GDAL_HTTP_MAX_RETRY",
                "2",
                "-ovr",
                "1",
                "/vsicurl/" + base + k + "_MA_CentralEastern_2021_B21.tif",
                k + ".tif",
            ],
            check=True,
        )
    print(k, flush=True)


tiles = [f"x{x}y{y}" for x in (36, 37) for y in (461, 462)]
for k in tiles:
    if not Path(k + ".tif").exists():
        get(k)
if not Path("geoid.tif").exists():
    sp.run(
        [
            "curl",
            "-fsSL",
            "https://cdn.proj.org/us_noaa_g2018u0.tif",
            "-o",
            "geoid.tif",
        ],
        check=True,
    )
assert (
    hashlib.sha256(Path("geoid.tif").read_bytes()).hexdigest()
    == "fa9a407ac7ee3f5a3694008e4bcd09ce9cc250452f0c3b11700a4960340abce2"
)
west, south, east, north = -70.63, 41.57, -70.49, 41.70
W, H = 2560, 3200
vrt = gdal.BuildVRT("", [k + ".tif" for k in tiles])
dem = gdal.Warp(
    "",
    vrt,
    format="MEM",
    dstSRS="EPSG:4326",
    outputBounds=(west, south, east, north),
    width=W,
    height=H,
    resampleAlg="bilinear",
).ReadAsArray()
assert -10 < dem.min() < dem.max() < 100
gy, gx = np.gradient(dem, 4.52)
shade = np.clip((0.75 + 1.6 * (gx + gy)) / np.sqrt(1 + 8 * (gx * gx + gy * gy)), 0, 1)
height = np.rint((dem + 10) * 10).astype("uint16")
Image.fromarray(
    np.stack([height // 256, height % 256, shade * 255], axis=-1).astype("uint8")
).save(out / "relief.png")
geoid = gdal.Translate(
    "",
    "geoid.tif",
    format="MEM",
    projWin=[west + 360, north, east + 360, south],
    width=17,
    height=17,
    resampleAlg="bilinear",
).ReadAsArray()
assert -31 < geoid.min() < geoid.max() < -26
(out / "geoid.json").write_text(json.dumps(np.round(geoid.astype(float), 4).tolist()))
box = ogr.CreateGeometryFromWkt(
    f"POLYGON(({west} {north},{east} {north},{east} {south},{west} {south},{west} {north}))"
)


def pack(points):
    if type(points[0]) == list:
        return [pack(p) for p in points]
    return [
        round((points[0] - west) * W / (east - west), 1),
        round((north - points[1]) * H / (north - south), 1),
    ]


# MassDEP 1:25,000 POLY_CODE and ARC_CODE domains
# https://www.mass.gov/info-details/massgis-data-massdep-hydrography-125000
features = {"marsh": []}
water_types = {
    1: "Reservoir",
    2: "Marsh, swamp or bog",
    3: "Submerged wetland",
    4: "Cranberry bog",
    5: "Salt wetland",
    6: "Pond, lake or river",
    7: "Tidal flats or shoals",
    8: "Bay or ocean",
    9: "Inundated area",
}
stream_types = {
    4: "Stream",
    5: "Intermittent stream",
    6: "Ditch or canal",
    11: "Channel",
}
for key in sources:
    items = []
    page = 0
    while True:
        f = Path(key + (str(page + 1) if page else "") + ".json")
        if not f.exists():
            get(key, page)
        data = json.loads(f.read_text())
        items.extend(data["features"])
        if not data.get("properties", {}).get("exceededTransferLimit"):
            break
        assert len(data["features"]) == 2000
        page += 1
    features[key] = []

    def add(g):
        typ = g.GetGeometryName()
        if typ in ("POLYGON", "LINESTRING"):
            path = json.loads(g.SimplifyPreserveTopology(0.000022).ExportToJson())[
                "coordinates"
            ]
            features[target].append([name, pack(path if typ == "POLYGON" else [path])])
        else:
            for child in g:
                add(child)

    for rec in items:
        p = rec["properties"]
        name = p.get("NAME") or p.get("SUPPLIER") or p.get("ARC_CODE_DESC") or ""
        target = key
        if key == "water":
            code = p["POLY_CODE"]
            if code in (2, 3, 4, 5):
                target = "marsh"
            elif code not in (1, 6, 8, 9):
                continue
            name = name or water_types[code]
        if key == "streams":
            if p["ARC_CODE"] not in stream_types:
                continue
            name = name or stream_types[p["ARC_CODE"]]
        geom = ogr.CreateGeometryFromJson(json.dumps(rec["geometry"]))
        if not geom.IsValid():
            geom = geom.MakeValid()
        clipped = geom.Intersection(box)
        if clipped and not clipped.IsEmpty():
            add(clipped)
    print(key, len(items), len(features[key]))
(out / "features.json").write_text(json.dumps(features, separators=(",", ":")))
