"""Rebuild from pinned Cape Cod uploads. Run from repository root."""
import hashlib
import json
import tempfile
import zipfile
from pathlib import Path

import duckdb
from pyproj import Transformer

output = Path("data/processed")
output.mkdir(exist_ok=True)
manifest = json.loads(Path("data/manifest.json").read_text())


def load(db, staging):
    db.execute("create schema raw")
    for entry in manifest["files"]:
        path = Path("data/raw") / entry["name"]
        if hashlib.sha256(path.read_bytes()).hexdigest() != entry["sha256"]:
            raise ValueError(f"Unexpected source bytes in {path}")
        if path.suffix != ".zip":
            continue
        with zipfile.ZipFile(path) as archive:
            for member in archive.namelist():
                if not member.endswith(".csv"):
                    continue
                source = archive.read(member)
                try:
                    content = source.decode("utf-8-sig")
                except UnicodeDecodeError:
                    content = source.decode("cp1252")
                csv = staging / member
                csv.write_text(content)
                db.execute(f'''create table raw."{csv.stem}" as
                    select * from read_csv(?, header=true, all_varchar=true,
                    delim=',', quote='"', escape='"', sample_size=-1)''', [str(csv)])


with tempfile.TemporaryDirectory(dir=output) as directory:
    stage = Path(directory)
    with duckdb.connect(str(stage / "cape.duckdb")) as db:
        load(db, stage)
        transform = Transformer.from_crs(26986, 4326, always_xy=True)
        sites = db.sql("""select USGSSiteID::bigint::varchar, Easting_NAD83::double,
                          Northing_NAD83::double from raw.SiteNetworkInfo
                          where Easting_NAD83 is not null and Northing_NAD83 is not null""")
        points = [(key, *transform.transform(x, y, errcheck=True))
                  for key, x, y in sites.fetchall()]
        db.execute("create table coordinates(site_id varchar primary key, longitude double, latitude double)")
        db.begin()
        db.executemany("insert into coordinates values (?, ?, ?)", points)
        db.commit()
        db.execute(Path("scripts/schema.sql").read_text())
        checks = db.execute(Path("scripts/checks.sql").read_text()).fetchall()
        print(dict(checks))
        if any(n for _, n in checks):
            raise ValueError("Source checks failed")
        fixture = db.sql("""select sample_id,site_id,sampled::varchar as sampled,
            top_ft,bottom_ft,analyte_id,reported,concentration,upper_bound
            from result left join screen_interval using(interval_id,site_id)
            where sample_id in ('199411290000001','199509071400001','199502020000001')
            order by sample_id,analyte_id""")
        fixture.write_csv(str(stage / "verified.csv"), header=True)
        if (stage / "verified.csv").read_bytes() != Path("data/verified.csv").read_bytes():
            raise ValueError("Fixture mismatch")
        features = []
        for key, name, kind, lon, lat in db.sql("""
            select distinct site_id,site_name,site_type,longitude,latitude
            from location join field_sample using(site_id)
            where sample_type='P' order by site_id""").fetchall():
            features.append(dict(type="Feature", id=key,
                                 properties=dict(site_id=key, name=name, site_type=kind),
                                 geometry=dict(type="Point", coordinates=[lon, lat])))
        (stage / "locations.geojson").write_text(json.dumps(
            dict(type="FeatureCollection", features=features), allow_nan=False))
        for view, order in [("water_level", "measured,reading_id"),
                            ("screen_interval", "interval_id"),
                            ("result", "sampled,sample_id,analyte_id"),
                            ("interval_history", "interval_id,analyte_id")]:
            db.execute(f"copy (select * from {view} order by {order}) to ? (format json, array true)",
                       [str(stage / f"{view}.json")])
        print(db.sql("""select analyte_id,count(*),count(qualifier),min(sampled),max(sampled)
                         from result group by all""").fetchall())
    for path in stage.glob("*.json*"):
        path.replace(output / path.name)
    (stage / "locations.geojson").replace(output / "locations.geojson")
    (stage / "cape.duckdb").replace(output / "cape.duckdb")
