"""Recreate the dated RSL subset from the two EPA summary workbooks."""
import hashlib
import io
import json
from decimal import Decimal
from pathlib import Path
import sys
from urllib.request import urlopen
import openpyxl

# Compound basis for screening. Do not mix in separately listed salts.
names = ["HFPO-DA","PFBA","PFBS","PFHxS","PFHxA","PFNA","PFOS","PFOA",
         "PFDA","PFDoDA","PFPrA","PFTeDA","PFuNDA"]
cas = ["13252-13-6","375-22-4","375-73-5","355-46-4","307-24-4","375-95-1",
       "1763-23-1","335-67-1","335-76-2","307-55-1","422-64-0","376-06-7","2058-94-8"]
rules = []
for hq, doc, digest in [
    (0.1,"405272","218a2104137ac90124de0796ede677bc1d5e8b575653e0c1b94c55875ff0ef8a"),
    (1,"405270","0160dc81b4f55d738a354a74de92488f149946ebfa7c6a6c64592f45348043d7")]:
    url = "https://semspub.epa.gov/src/document/HQ/"+doc
    data = (Path(sys.argv[1])/doc).read_bytes() if len(sys.argv)>1 else urlopen(url,timeout=60).read()
    if hashlib.sha256(data).hexdigest()!=digest:
        raise ValueError("Review EPA revision before updating "+doc)
    rows = list(openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True).active.values)
    for index, key, title, unit, header in [
        (23,"tap","Tapwater","ng/L","Tap Water\n(ug/L)"),
        (15,"soil","Residential soil","ng/g","Resident Soil\n(mg/kg)")]:
        if rows[2][index]!=header:
            raise ValueError("Unexpected EPA column")
        limits = {}
        for name, number in zip(names,cas):
            row, = [r for r in rows if r[14]==number]
            limits[name]=float(Decimal(str(row[index]))*1000)
        rules.append(dict(id=f"{key}-2024-11-{doc}",name=title,date="November 2024",
                          units=unit,source="EPA Summary RSL "+doc,hq=hq,url=url,limits=limits,
                          reference="Acid basis · "+header.splitlines()[1]+" × 1,000"))
Path("pfas/epa.json").write_text(json.dumps(dict(cas=dict(zip(names,cas)),rules=rules),indent=2)+"\n")
