"""Build the companion edition from the same pinned study as the web report. Run at repo root."""

import json, math, subprocess, io
from pathlib import Path
import qrcode
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from reportlab.pdfgen.canvas import Canvas
from reportlab import rl_config
from reportlab.pdfbase import pdfmetrics as fonts
from reportlab.pdfbase.ttfonts import TTFont as Face
from reportlab.lib.colors import HexColor

route = "reports/cape-cod-pfas-2022"
base = "https://murph-jacobs.github.io/OSG/" + route + "/"
out = Path("dist", route, "SiteLens-PFAS-at-Depth.pdf")
sites = json.loads(
    subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            f'import {{study}} from "./{route}/study.mjs";console.log(JSON.stringify(study()))',
        ]
    )
)
a, b, d, e, f = sites
rows = [r for site in sites for r in site["profile"]]
cases = [(s, r) for s in sites for r in s["profile"] if "hi" in r]
assert [
    sum(r["status"] == k for r in rows) for k in ["above", "at_or_below", "unresolved"]
] == [28, 37, 6]
for name, weight in [("I", 420), ("B", 730)]:
    font = instantiateVariableFont(
        TTFont(
            "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"
        ),
        {"wght": weight},
    )
    for rec in font["name"].names:
        if rec.nameID == 6:
            rec.string = ("Inter-" + str(weight)).encode(rec.getEncoding())
    font.flavor = None
    stream = io.BytesIO()
    font.save(stream)
    stream.seek(0)
    fonts.registerFont(Face(name, stream))
rl_config.useA85 = 0
c = Canvas(str(out), pagesize=(612, 792), invariant=1, pageCompression=1)
c.setTitle("PFAS at depth | Cape Cod groundwater investigation")
c.setAuthor("SiteLens")
N = "#061824"
I = "#14374A"
T = "#006C68"
M = "#60EBD7"
W = "#FFFFFF"
L = "#E6F5F2"
G = "#466170"
P = "#F0F5F6"
D = "#C8D9DE"


def box(x, y, w, h, col, r=0):
    c.setFillColor(HexColor(col))
    c.roundRect(x, 792 - y - h, w, h, r, stroke=0, fill=1)


def line(x, y, X, Y, col=D, width=1):
    c.setStrokeColor(HexColor(col))
    c.setLineWidth(width)
    c.line(x, 792 - y, X, 792 - Y)


def dot(x, y, r, col, edge=None):
    c.setFillColor(HexColor(col))
    c.setStrokeColor(HexColor(edge or col))
    c.setLineWidth(1.3)
    c.circle(x, 792 - y, r, fill=1, stroke=1)


def txt(x, y, v, size=11, col=I, bold=False, align="l"):
    v = str(v)
    face = "B" if bold else "I"
    c.setFont(face, size)
    c.setFillColor(HexColor(col))
    {"l": c.drawString, "c": c.drawCentredString, "r": c.drawRightString}[align](
        x, 792 - y, v
    )


def para(y, s, x=42, w=528, size=11, col=G, bold=False):
    t = ""
    for word in s.split():
        if fonts.stringWidth(t + " " + word, "B" if bold else "I", size) > w:
            txt(x, y, t, size, col, bold)
            t = ""
            y += size * 1.47
        t = (t + " " + word).strip()
    txt(x, y, t, size, col, bold)
    return y + size * 1.47


def logo(y, dark=False):
    for k in range(3):
        for j in [-1, 1]:
            line(53 + j * 10, y - 11 + k * 5, 53, y - 6 + k * 5, M if dark else T, 1.8)
    for j in [-1, 1]:
        line(53 + j * 10, y - 11, 53, y - 16, M if dark else T, 1.8)
    txt(70, y, "SiteLens", 17, W if dark else I, 1)


def link(x, y, w, h, url):
    c.linkURL(url, (x, 792 - y - h, x + w, 792 - y), relative=1, thickness=0)


def qr(x, y, slug):
    url = base + ("#" + slug if slug else "")
    code = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=4)
    code.add_data(url)
    grid = code.get_matrix()
    unit = 72 / len(grid)
    box(x, y, 72, 72, W, 4)
    for i, row in enumerate(grid):
        for j, on in enumerate(row):
            if on:
                box(x + j * unit, y + i * unit, unit + 0.04, unit + 0.04, N)
    link(x, y, 72, 72, url)


def page(ch, title, slug, cta):
    n = c.getPageNumber()
    c.bookmarkPage(str(n))
    c.addOutlineEntry(title, str(n))
    logo(44)
    txt(
        570, 43, "PFAS AT DEPTH    /    CAPE COD     +     SEPTEMBER 2022", 9, G, 1, "r"
    )
    line(42, 60, 570, 60)
    txt(42, 90, ch.upper(), 10, T, 1)
    txt(42, 128, title, min(25, 525 / fonts.stringWidth(title, "B", 1)), I, 1)
    box(42, 652, 528, 84, P, 10)
    qr(48, 658, slug)
    txt(136, 681, "INTERACTIVE EDITION", 9, T, 1)
    txt(136, 704, cta, 14, I, 1)
    txt(136, 722, "Scan the code or select this panel to open SiteLens.", 9, G)
    link(122, 652, 448, 84, base + "#" + slug)
    txt(
        42,
        761,
        "SL-CC-2022-09    /    DEMONSTRATION REPORT     •     EDITION 02",
        8,
        G,
        1,
    )
    txt(570, 761, f"{n:02}    /    13", 9, T, 1, "r")


def note(y, s):
    box(42, y, 528, 58, L, 7)
    para(y + 22, s, 55, 500, 10.6, T, True)


def table(y, headers, data, widths, h=26, size=10):
    for i, row in enumerate([headers] + data):
        box(42, y, 528, h, I if not i else P if i % 2 else W)
        x = 42
        for j, v in enumerate(row):
            txt(
                x + 8 if not j else x + widths[j] - 8,
                y + h / 2 + size * 0.35,
                v,
                size,
                W if not i else I,
                not i or not j,
                "r" if j else "l",
            )
            x += widths[j]
        y += h
    return y


def val(r, k="PFOS"):
    v, q, flag, *_ = r["results"][k]
    return q + v + (" " + flag if flag else "")


def xy(s):
    return (
        (math.radians(float(s["lon"])) * 6378137 + 7851300) * 0.75,
        (5108100 - 6378137 * math.asinh(math.tan(math.radians(float(s["lat"])))))
        * 0.75,
    )


def mapview(y, h):
    # Rectangular crop in the published Web Mercator raster
    c.saveState()
    clip = c.beginPath()
    clip.rect(42, 792 - y - h, 528, h)
    c.clipPath(clip, stroke=0)
    scale = 1.20

    x0 = 306 - scale * (xy(a)[0] + xy(f)[0]) / 2
    y0 = y + h / 2 - 9 - scale * (xy(b)[1] + xy(f)[1]) / 2
    c.drawImage(
        "public/pfas/naip-aoc.jpg",
        x0,
        792 - y0 - 1800 * scale,
        3000 * scale,
        1800 * scale,
    )
    for i, s in enumerate(sites):
        x, z = xy(s)
        x = x0 + x * scale
        z = y0 + z * scale
        t = z + ([-29, -29, -29, 29, 29][i] if h < 210 else (28 if i % 2 else -28))
        line(x, z, x, t, W, 1.5)
        dot(x, z, 5, M, N)
        box(x - 19, t - 10, 38, 20, N, 4)
        txt(x, t + 4, s["number"], 11, W, 1, "c")
    box(42, y + h - 26, 528, 26, N)
    txt(
        55,
        y + h - 9,
        "NORTH UP     /     USDA NAIP   ·   USGS THE NATIONAL MAP",
        8,
        W,
        1,
    )
    line(421, y + h - 12, 421 + 90 / math.cos(math.radians(41.637)), y + h - 12, W, 2)
    txt(413, y + h - 9, "100 m", 8, W, 1, "r")
    c.restoreState()


box(0, 0, 612, 792, N)
logo(59, True)
txt(570, 57, "GROUNDWATER INVESTIGATION     /     2022", 9, M, 1, "r")
txt(42, 130, "WESTERN CAPE COD    /    MASSACHUSETTS", 11, M, 1)
txt(39, 203, "PFAS at depth", 58, W, 1)
txt(42, 240, "September 19–21, 2022", 20, W)
mapview(283, 284)
for i, (num, label) in enumerate(
    [("05", "Locations"), ("71", "Groundwater samples"), ("03", "Sampling days")]
):
    x = 42 + 180 * i
    txt(x, 616, num, 26, M, 1)
    txt(x, 637, label, 11, W)
line(42, 665, 570, 665, G)
qr(498, 680, "")
txt(42, 704, "Explore the interactive report", 17, W, 1)
txt(42, 725, "Scan or select a code to open the corresponding evidence.", 10, M)
txt(
    42,
    752,
    "SITELENS    /    DEMONSTRATION REPORT     •     SL-CC-2022-09     /     02",
    8,
    W,
)
link(42, 680, 438, 55, base)
c.showPage()
page(
    "01   /   Executive summary",
    "What did the map leave out?",
    "findings",
    "Compare the two peak depths",
)
para(
    164,
    "Two monitoring locations had nearly identical peak concentrations of perfluorooctane sulfonic acid (PFOS). At MA-MIW 214, the highest result came from about 37 feet below land surface. At 211, it came from about 76 feet down.",
    size=13,
    col=I,
)
box(42, 244, 528, 151, N, 10)
for i, s in enumerate([a, e]):
    x = 62 + 260 * i
    r = s["peak"]
    txt(x, 271, "MA-MIW " + str(s["number"]), 11, M, 1)
    txt(x, 315, r["pfos"][0] + " ng/L", 30, W, 1)
    txt(x, 341, r["depth"] + " ft below land surface", 11, W)
line(303, 265, 303, 346, G)
txt(
    306,
    377,
    "1 ng/L apart in concentration     /     39.55 ft apart in local depth",
    11,
    M,
    1,
    "c",
)
para(
    427,
    "The review of per- and polyfluoroalkyl substances (PFAS) covered 71 groundwater samples. The laboratory detected PFOS in 44 samples, including at least one at each location. At 215, two consecutive non-detects were followed by two deeper detections.",
)
txt(42, 505, "Inside the investigation", 16, I, 1)
for i, (n, title) in enumerate(
    [
        (3, "Study area and sampling"),
        (4, "Analytical results map"),
        (5, "Comparing the profiles"),
        (7, "Beneath the non-detects"),
        (9, "Mixture screening"),
        (10, "Conclusions and follow-up"),
        (11, "Data and methods"),
        (12, "Sample appendix"),
    ]
):
    x = 42 + 267 * (i // 4)
    y = 535 + 26 * (i % 4)
    txt(x, y, f"{n:02}", 11, T, 1)
    txt(x + 26, y, title, 10, I)
    c.linkRect("", str(n), (x, 790 - y, x + 250, 805 - y), thickness=0)
c.showPage()
page(
    "02   /   Study area and sampling",
    "Five locations on western Cape Cod",
    "study",
    "Explore the numbered monitoring locations",
)
para(
    157,
    "The five M01 profiles represent one visit to each location. The two most widely separated locations, 211 and 215, are about 305 meters apart.",
)
mapview(194, 198)
txt(42, 418, "Table 1   /   September sampling and PFOS results", 12, I, 1)
table(
    430,
    ["MA-MIW", "Sept.", "Samples", "Detected", "Non-detects", "Peak ng/L", "Depth ft"],
    [
        [
            s["number"],
            s["day"],
            s["count"],
            s["hits"],
            s["count"] - s["hits"],
            s["peak"]["pfos"][0] + (" d" if s == b else ""),
            s["peak"]["depth"],
        ]
        for s in sites
    ]
    + [["Total", "", "71", "44", "27", "", ""]],
    [70, 52, 74, 76, 90, 86, 80],
    21,
    9,
)
para(
    598,
    "Depths are below local land surface. At 212 the laboratory flagged the 475 ng/L result for dilution (d). The next two samples contained 1.9 ng/L at 36.73 feet and 120 ng/L at 46.74 feet.",
    size=10,
)
c.showPage()


def exhibit():
    # Landscape letter. Keep the portrait helpers' top origin for artwork and links.
    c.setPageSize((792, 612))
    c.bookmarkPage("4")
    c.addOutlineEntry("Figure 1A   /   Analytical results map", "4")
    c.saveState()
    c.translate(0, 612 - 792)
    logo(38)
    txt(
        750,
        37,
        "PFAS AT DEPTH    /    CAPE COD     +     SEPTEMBER 19–21, 2022",
        9,
        G,
        1,
        "r",
    )
    txt(42, 74, "Peak PFOS concentrations in groundwater", 23, I, 1)
    txt(750, 73, "FIGURE 1A    /    M01 PROFILES", 10, T, 1, "r")
    scale = 365 / (xy(f)[0] - xy(a)[0])
    x0 = 396 - scale * (xy(f)[0] + xy(a)[0]) / 2
    y0 = 284 - scale * (xy(b)[1] + xy(f)[1]) / 2
    c.saveState()
    clip = c.beginPath()
    clip.rect(36, 792 - 490, 720, 398)
    c.clipPath(clip, stroke=0)
    c.drawImage(
        "public/pfas/naip-aoc.jpg",
        x0,
        792 - y0 - 1800 * scale,
        3000 * scale,
        1800 * scale,
    )
    c.setFillColor(HexColor(N), alpha=0.32)
    c.rect(36, 792 - 490, 720, 398, stroke=0, fill=1)
    c.restoreState()
    for i, site in enumerate(sites):
        px, py = xy(site)
        x, y = x0 + px * scale, y0 + py * scale
        cx = [148, 303, 388, 541, 640][i]
        top = 386 if i % 2 else 106
        bend = y + (17 if i % 2 else -17)
        peak = site["peak"]
        for color, width in [(N, 3.6), (W, 1.6)]:
            line(x, y, cx, bend, color, width)
            line(cx, bend, cx, top + 40, color, width)
        dot(x, y, 12, N, W)
        txt(x, y + 3, site["number"], 8.5, M, 1, "c")
        box(cx - 70, top - 1, 140, 82, W, 6)
        box(cx - 69, top, 138, 24, N, 5)
        box(cx - 69, top + 15, 138, 9, N)
        txt(cx - 61, top + 16, "MA-MIW " + str(site["number"]), 10, W, 1)
        txt(cx + 61, top + 16, "Sept. " + str(site["day"]), 8, M, 1, "r")
        txt(cx - 60, top + 50, peak["pfos"][0], 22, T, 1)
        txt(cx - 12, top + 49, "ng/L" + (" (d)" if peak["pfos"][2] else ""), 10, T, 1)
        txt(cx - 60, top + 69, peak["depth"] + " ft below land surface", 9, I)
    txt(731, 265, "N", 10, W, 1, "c")
    for side in [-1, 1]:
        line(731, 271, 731 + side * 6, 286, W, 2)
        line(731, 281, 731 + side * 6, 286, W, 2)
    box(36, 472, 720, 18, N)
    txt(
        48,
        484,
        "AERIAL IMAGERY     /     USDA NAIP   ·   USGS THE NATIONAL MAP",
        7.5,
        W,
        1,
    )
    left = 742 - 75 * scale / math.cos(math.radians(41.637))
    line(left, 483, 742, 483, W, 1.5)
    for xx in [left, 742]:
        line(xx, 483, xx, 478, W, 1.5)
    txt(left - 10, 484, "100 m", 8, W, 1, "r")
    dot(52, 516, 9, N)
    txt(52, 518.5, "211", 7, M, 1, "c")
    txt(68, 519, "Monitoring location", 9, I, 1)
    txt(184, 519, "(d)   Laboratory dilution flag", 9, T, 1)
    para(
        540,
        "Each box shows the highest PFOS detection at one location. Depths are measured below local land surface. The samples represent different depths. No concentrations were estimated between locations.",
        42,
        410,
        9.5,
    )
    box(480, 500, 276, 78, P, 8)
    qr(680, 503, "analytical-map")
    txt(493, 522, "INTERACTIVE EDITION", 8, T, 1)
    txt(493, 543, "Explore the analytical map", 12, I, 1)
    txt(493, 561, "Compare depths and open sample records.", 8.5, G)
    link(480, 500, 200, 78, base + "#analytical-map")
    txt(
        42,
        591,
        "SL-CC-2022-09    /    DEMONSTRATION REPORT     •     EDITION 02",
        8,
        G,
        1,
    )
    txt(750, 591, "04    /    13", 9, T, 1, "r")
    c.restoreState()
    c.showPage()
    c.setPageSize((612, 792))


exhibit()


def profiles(cols):
    box(42, 231, 528, 26, I, 4)
    w = 528 / len(cols)
    for j, (s, k, label) in enumerate(cols):
        x = 42 + w * j
        txt(x + 8, 248, label, 10, W, 1)
        for i, r in enumerate(s["profile"]):
            y = 259 + i * 20
            v, q, *_ = r["results"][k]
            peak = not q and float(v) == max(
                float(z["results"][k][0])
                for z in s["profile"]
                if not z["results"][k][1]
            )
            box(x, y, w - 1, 19, L if peak else P if i % 2 else W)
            txt(x + 6, y + 13, r["depth"], 9, I, peak)
            txt(x + w - 7, y + 13, val(r, k), 9, T if peak else I, peak, "r")
            if q:
                dot(x + 51, y + 10, 3, W, G)
            else:
                X = x + 51 + (w - 106) * float(v) / 350
                line(x + 51, y + 10, X, y + 10, T if peak else "#7B9EAB", 5)
                if peak:
                    box(X - 4, y + 6, 8, 8, T)
                else:
                    dot(X, y + 10, 2.6, I)
    para(
        575,
        "Left to right in each column: depth below land surface (ft), concentration bar (0–350 ng/L), result (ng/L). Squares mark maxima. Open circles and < indicate non-detects. The n flag marks a detection below the reporting level.",
        size=9,
    )


page(
    "03   /   Comparing the profiles     •     Figure 01",
    "Where did the higher result change sides?",
    "profiles",
    "Compare 211 and 214 at three depths",
)
para(
    159,
    "Near 37 feet, the higher PFOS result came from 214. Near 76 feet, it came from 211. At nearly 97 feet the difference remained apparent, although the low result at 214 carries greater uncertainty.",
)
txt(42, 218, "Table 2   /   PFOS by depth, September 19 and 20", 11, T, 1)
profiles(
    [(a, "PFOS", "MA-MIW 211    /    PFOS"), (e, "PFOS", "MA-MIW 214    /    PFOS")]
)
para(
    621,
    "At 214, 1.3 ng/L at 96.94 feet exceeded the method detection limit of 0.93 ng/L but fell below the reporting level of 1.9 ng/L.",
    size=9.5,
    col=T,
    bold=True,
)
c.showPage()
page(
    "03   /   Comparing the profiles     •     Figure 02",
    "Did all three compounds peak together?",
    "compounds",
    "Switch between compounds at MA-MIW 214",
)
para(
    159,
    "At 214, perfluorooctanoic acid (PFOA) and perfluorohexane sulfonic acid (PFHxS) both peaked at 56.82 feet. Sampling only the PFOS peak at 36.77 feet would have missed both deeper maxima.",
)
txt(42, 218, "Table 3   /   MA-MIW 214, September 20", 11, T, 1)
profiles([(e, k, k) for k in ["PFOS", "PFOA", "PFHxS"]])
para(
    625,
    "The two peak depths differed by 20.05 feet. Each row represents one sample analyzed for all three compounds.",
    size=9.5,
    col=T,
    bold=True,
)
c.showPage()
page(
    "04   /   Beneath the non-detects     •     Figure 03",
    "What did the deeper samples show at 215?",
    "lower-full",
    "Inspect all 13 depths at MA-MIW 215",
)
para(
    159,
    "The laboratory did not detect PFOS at 76.16 or 86.17 feet below land surface. Both results were reported as less than 1.8 ng/L.",
)
note(
    202,
    "If sampling had ended there, the profile would have missed two deeper detections.",
)
txt(42, 297, "Table 4   /   Six successive samples at 215, September 20", 12, I, 1)
box(42, 316, 528, 29, I, 5)
for x, t in [(56, "Depth (ft)"), (220, "Laboratory finding"), (477, "PFOS (ng/L)")]:
    txt(x, 335, t, 10, W, 1)
line(174, 345, 174, 550, D, 5)
for i, r in enumerate(f["profile"][4:10]):
    y = 365 + 34 * i
    q = r["pfos"][1]
    hot = i in [3, 4]
    if hot:
        box(42, y - 15, 528, 31, L, 5)
    line(146, y, 199, y, G)
    dot(174, y, 6, W if q else T, I)
    txt(56, y + 4, r["depth"], 11, I, 1)
    txt(220, y + 4, "Not detected" if q else "Detected", 11, I, hot)
    txt(550, y + 4, val(r), 12, T if hot else I, 1, "r")
para(
    579,
    "The next two samples contained 9.1 ng/L at 96.18 feet and 3 ng/L at 106.19 feet. Two non-detects did not establish a lower boundary for PFOS. The concentrations between samples remain unknown.",
)
c.showPage()
page(
    "04   /   Beneath the non-detects     •     Figure 04",
    "What lies between the profiles?",
    "section",
    "Open the section and play the underground tour",
)
para(
    159,
    "The section follows the five locations in sequence. Each profile starts at its own land surface. The measured points leave gaps both between locations and within individual profiles.",
)
box(42, 205, 528, 348, N, 10)
txt(59, 229, "PFOS   /   DEPTH BELOW LOCAL LAND SURFACE (FT)", 9, M, 1)
for z in range(0, 161, 40):
    y = 275 + 1.28 * z
    line(96, y, 530, y, "#315162", 0.7)
    txt(82, y + 3, z, 9, W, False, "r")
dist = [0]
for s, t in zip(sites, sites[1:]):
    dist.append(
        dist[-1]
        + 6378137
        * math.pi
        / 180
        * math.hypot(
            (float(s["lon"]) - float(t["lon"])) * math.cos(math.radians(41.6376)),
            float(s["lat"]) - float(t["lat"]),
        )
    )
for s, m in zip(sites, dist):
    x = 98 + m / dist[-1] * 430
    txt(x, 262, s["number"], 11, W, 1, "c")
    line(x, 275, x, 275 + 1.28 * float(s["last"]), G, 3)
    txt(x, 513, round(m), 9, W, False, "c")
    for r in s["profile"]:
        y = 275 + 1.28 * float(r["depth"])
        v, q, *_ = r["pfos"]
        dot(x, y, 3 if q else 3 + 2 * math.sqrt(float(v) / 475), N if q else M, W)
        if s in [a, e] and r["id"] == s["peak"]["id"]:
            box(x + 10, y - 7, 33, 14, "#FFDF99", 3)
            txt(x + 26, y + 3, v, 9, I, 1, "c")
txt(306, 538, "Distance along section (m)", 10, W, 1, "c")
para(
    578,
    "Filled circles mark detections and increase in size with concentration. Open circles indicate non-detects. Labels show the peaks at 211 and 214 in ng/L. Vertical spacing is exaggerated about 3.2 times. The section cannot establish a continuous plume, its source or groundwater flow direction.",
    size=10,
)
c.showPage()
page(
    "05   /   Mixture screening     •     Figure 05",
    "Why did six samples remain unresolved?",
    "screening",
    "Compare the six unresolved samples",
)
para(
    158,
    "The four-compound Hazard Index (HI) exceeded 1 in 28 samples and was at or below 1 in 37. For six samples, the laboratory limits left both outcomes possible.",
)
box(42, 200, 528, 169, N, 9)
txt(62, 225, "MA-MIW 211    /    106.38 FT     •     SEPTEMBER 19", 9, M, 1)
txt(62, 259, "0.64 to <1.241", 24, W, 1)
X = lambda z: 65 + 320 * z
box(65, 293, 480, 13, G)
box(65, 293, 320 * 0.64, 13, M)
box(X(0.64), 293, 320 * 0.601, 13, "#805C36")
for i in range(37):
    line(X(0.64) + 5 * i, 306, X(0.64) + 5 * i + 8, 293, "#FFDF99", 2)
line(X(1), 279, X(1), 317, W, 2)
txt(X(1), 273, "1   /   Benchmark", 9, W, 1, "c")
for v, t in [(0, "0"), (0.64, "0.64"), (1.241, "<1.241"), (1.5, "1.5")]:
    txt(X(v), 332, t, 10, W, 1, "c")
dot(X(0.64), 299, 5, M, W)
dot(X(1.241), 299, 5, N, W)
txt(
    65,
    353,
    "Solid fill = detected contribution     /     Stripes = possible additional contribution",
    9,
    W,
)
txt(
    42,
    396,
    "Table 5   /   Reported concentration divided by reference concentration",
    10,
    I,
    1,
)
table(
    409,
    ["Compound", "Result (ng/L)", "Reference (ng/L)", "Contribution"],
    [
        [k["compound"], k["remark"] + k["value"], k["hbwc"], k["remark"] + k["upper"]]
        for k in cases[0][1]["hi"]["components"]
    ],
    [115, 120, 146, 147],
    24,
)
para(
    554,
    "Only PFHxS was detected. The other three compounds would need to add more than 0.36 to cross 1. They could add zero or any amount below 0.601. The lower bound is included. The open circle marks the excluded upper bound. Treating those results as zero would conceal the uncertainty.",
)
para(
    629,
    "Retrospective 2024 method for individual groundwater samples. See page 11 for limitations.",
    size=9,
    col=T,
    bold=True,
)
c.showPage()
page(
    "06   /   Conclusions and follow-up",
    "Which depths warrant another look?",
    "followup",
    "Follow the conclusions back to the evidence",
)
para(
    162,
    "The three-day investigation showed how much a single sample can miss. The most useful follow-up depends on the question the next round needs to answer.",
    size=12,
)
for i, (title, body, slug) in enumerate(
    [
        (
            "Does the pattern persist?",
            "At 211 and 214, repeat sampling near 37 and 76 feet with comparable laboratory methods could test whether the higher PFOS result still changes sides with depth. One visit per location cannot establish a trend.",
            "profiles-37",
        ),
        (
            "How deep do detections extend?",
            "At 215, a repeat visit could include the two non-detects near 76 and 86 feet and the detections near 96 and 106 feet. The final two samples were 30.13 feet apart. No measurements describe that gap.",
            "section-deep",
        ),
        (
            "Could lower limits narrow the range?",
            "The project team could ask the laboratory which reporting limits are achievable for the next round and whether those limits could distinguish the two outcomes for the six unresolved mixtures.",
            "screening",
        ),
    ]
):
    y = 228 + 133 * i
    box(42, y, 528, 119, P, 8)
    txt(58, y + 32, "0" + str(i + 1), 15, T, 1)
    txt(100, y + 32, title, 14, I, 1)
    para(y + 56, body, 100, 449, 10.5)
    link(42, y, 528, 119, base + "#" + slug)
c.showPage()
page(
    "07   /   Data and methods",
    "How the evidence was assembled",
    "sources",
    "Open the source records and scientific methods",
)
for i, (title, body) in enumerate(
    [
        (
            "Selection and scope",
            "SiteLens selected 71 groundwater samples from five MA-MIW M01 profiles in the USGS Cape Cod PFAS release, version 2.0. SGS Orlando analyzed the samples. The selection excludes surface water, other visits and laboratory quality assurance records. The review does not independently validate laboratory data packages.",
        ),
        (
            "Vertical reference",
            "At MA-MIW 213, the depth and midpoint elevation of the 47.07-foot sample imply a land elevation 9.97 feet below the recorded value. The analysis includes its 168 ng/L PFOS result and excludes this sample from elevation comparisons. Local depths do not establish common elevations.",
        ),
        (
            "Mixture method and limits",
            "The retrospective comparison uses 2024 EPA reference concentrations. SiteLens sums the four ratios in each sample, retaining detections and bounding non-detects from zero to below their reported limits. PFOS and PFOA are assessed separately. In May 2026, EPA proposed rescinding the mixture regulation. This screen cannot establish compliance, exposure or health risk.",
        ),
        (
            "Sources and edition",
            "The links below open the original release, scientific methods and EPA documents. This demonstration uses public data and AI-assisted writing. No agency endorsement or professional sign-off is implied.",
        ),
    ]
):
    y = [170, 286, 401, 532][i]
    txt(42, y, title, 13, T, 1)
    para(y + 21, body, size=10.4)
for i, (t, url) in enumerate(
    [
        ("USGS data release", "https://doi.org/10.5066/P145WXTD"),
        ("Scientific methods", "https://murph-jacobs.github.io/OSG/methods/"),
        (
            "2024 EPA rule",
            "https://www.federalregister.gov/documents/2024/04/26/2024-07773/pfas-national-primary-drinking-water-regulation",
        ),
        ("EPA rulemaking", "https://www.epa.gov/sdwa/proposed-pfas-rescission-rule"),
    ]
):
    x = 42 + 133 * i
    txt(x, 624, t, 10, T, 1)
    line(x, 628, x + 97, 628, T)
    link(x, 608, 115, 25, url)
c.showPage()
for j, group in enumerate([sites[:3], sites[3:]]):
    page(
        "Appendix   /   Sample register",
        "PFOS records   /   " + ("211 to 213" if not j else "214 and 215"),
        "results" if not j else "lower-full",
        "Open the study results" if not j else "Inspect the full profile at 215",
    )
    para(
        154,
        "Depth below land surface (ft) and PFOS (ng/L), September 2022. Times are local. Append the two-digit suffix to the USGS identifier prefix shown above each column.",
        size=10,
    )
    for i, s in enumerate(group):
        x = 42 + 179 * i
        box(x, 194, 170, 55, I, 4)
        txt(
            x + 6,
            211,
            "MA-MIW " + str(s["number"]) + "   /   Sept. " + s["day"],
            10,
            W,
            1,
        )
        txt(x + 6, 227, "ID   " + s["profile"][0]["id"][:-2], 9, M)
        txt(x + 6, 242, "Suffix      Time       Depth       PFOS", 8, W, 1)
        for k, r in enumerate(s["profile"]):
            y = 251 + k * 20
            box(x, y, 170, 19, P if k % 2 else W)
            for dx, v in zip(
                [26, 68, 112, 162],
                [r["id"][-2:], r["time"][:2] + ":" + r["time"][2:], r["depth"], val(r)],
            ):
                txt(x + dx, y + 13, v, 9, I, dx == 162, "r")
    if j:
        x = 400
        box(x, 194, 170, 357, L, 5)
        txt(x + 10, 216, "Unresolved mixtures", 11, T, 1)
        for k, (s, r) in enumerate(cases):
            y = 246 + k * 49
            txt(x + 10, y, str(s["number"]) + "   /   " + r["depth"] + " ft", 9, G)
            txt(x + 10, y + 16, r["hi"]["lower"] + " to <" + r["hi"]["upper"], 10, I, 1)
    para(
        580,
        "The < symbol gives the upper bound for a non-detect. The laboratory flagged four PFOS detections below the reporting level (n) and one dilution (d). The index ranges on page 13 use the four compounds listed on page 9. PFOS is outside that calculation.",
        size=10,
    )
    c.showPage()
c.save()
