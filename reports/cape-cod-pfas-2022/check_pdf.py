"""Verify QR decoding from rendered pages, active links and published report text."""

import sys
import fitz
from PIL import Image
import zxingcpp

base = "https://murph-jacobs.github.io/OSG/reports/cape-cod-pfas-2022/"
doc = fitz.open(sys.argv[1])
targets = [
    "",
    "findings",
    "study",
    "analytical-map",
    "profiles",
    "compounds",
    "lower-full",
    "section",
    "screening",
    "followup",
    "sources",
    "results",
    "lower-full",
]
assert len(doc) == len(targets)
for i, page in enumerate(doc):
    url = base + ("#" + targets[i] if targets[i] else "")
    assert url in [item.get("uri") for item in page.get_links()]
    for dpi in [150, 300]:
        rect = fitz.Rect(490, 672, 578, 760) if i == 0 else fitz.Rect(40, 650, 128, 738)
        if i == 3:
            assert page.rect == fitz.Rect(0, 0, 792, 612)
            rect = fitz.Rect(672, 495, 760, 583)
            assert any(
                item.get("uri") == url and fitz.Point(716, 539) in item["from"]
                for item in page.get_links()
            )
            assert all(
                text in page.get_text()
                for text in ["475", "(d)", "26.71", "342", "343", "173", "223"]
            )
        img = page.get_pixmap(dpi=dpi, clip=rect, colorspace=fitz.csGRAY)
        result = zxingcpp.read_barcode(
            Image.frombytes("L", (img.width, img.height), img.samples)
        )
        assert result and result.text == url, (i + 1, dpi)
    assert not any(ch in page.get_text() for ch in ["\ufffd", "\x00"])
    print(i + 1, url)
assert (
    sum(
        1
        for link in doc[1].get_links()
        if link["kind"] in (fitz.LINK_GOTO, fitz.LINK_NAMED)
    )
    == 8
)
assert "0.64 to <1.241" in doc[8].get_text()
