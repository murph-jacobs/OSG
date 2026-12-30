"""Pinned NOAA NCAT VERTCON 3.0 shifts for the demo. See VERTICAL.md."""
import json
from pathlib import Path

SHIFTS = json.loads(Path(__file__).with_name("vertcon3.json").read_text())


def vertcon3(lon, lat):
    # Fail on unknown locations rather than silently substituting a nearby shift.
    return SHIFTS[f"{lon:.9f},{lat:.9f}"]
