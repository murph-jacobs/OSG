# Cape Cod groundwater acquisition

Target the [USGS release](https://doi.org/10.5066/F7DN448N), version 1.1
(April 2025). The acquisition script needs HTTPS access to www.sciencebase.gov
and the publisher's attachment hosts. From the repository root with Python 3.12 run

```sh
python3 -m venv .venv && .venv/bin/python -m pip install -r requirements.txt
.venv/bin/python scripts/release.py
```

Inspect the printed inventory and verify the version against the
[metadata](https://data.usgs.gov/datacatalog/metadata/USGS.5a148f64e4b09fc93dcfd567.xml).
Run the same script again with the exact names of both CSV archives,
the TableDefs workbook and the relationship document as separate quoted
arguments in one invocation. The script expects ScienceBase file entries
with name, size in bytes and HTTPS url. It checks sizes, any supplied publisher
checksums and ZIP integrity, and lists CSV members. It caches originals in
`data/raw/` and records the selection, URLs, byte counts and SHA-256 hashes in
`data/manifest.json`. Repeat with the same arguments to check cached files
against the live inventory and saved manifest. Investigate mismatches before
moving any cached originals or replacing a snapshot.

Live inventory and downloads are pending network access. Before defining
DuckDB views, verify keys, datums, units and qualifier conventions against
the downloaded workbook and relationship document. Keep QA/QC separate
and use the event summary to check temporal coverage. The
[2006 transect](https://pubs.usgs.gov/ds/2006/198/) is a separate fallback
and must retain its own provenance.
