"""Rebuild the display-only 5 m lines with numpy, Pillow and contourpy."""
from pathlib import Path
import contourpy
import numpy as np
from PIL import Image

land = Path(__file__).resolve().parents[1] / "public/land"
rgb = np.asarray(Image.open(land / "relief.png"), dtype=float)
z = (256 * rgb[:, :, 0] + rgb[:, :, 1]) / 10 - 10
assert z.shape == (3200, 2560)
grid = contourpy.contour_generator(z=z, name="serial")


def simplify(points):
    """Douglas-Peucker with a 0.12 grid cell tolerance."""
    keep = {0, len(points) - 1}
    pending = [(0, len(points) - 1)]
    while pending:
        i, j = pending.pop()
        x, y = points[i]
        dx, dy = points[j][0] - x, points[j][1] - y
        length2 = dx * dx + dy * dy
        largest = 0.12**2
        split = None
        for k in range(i + 1, j):
            u, v = points[k][0] - x, points[k][1] - y
            t = min(1, max(0, (u * dx + v * dy) / length2)) if length2 else 0
            d = (u - t * dx)**2 + (v - t * dy)**2
            if d > largest:
                largest, split = d, k
        if split is not None:
            keep.add(split)
            pending.extend([(i, split), (split, j)])
    return np.asarray([points[i] for i in sorted(keep)])


def round_bends(line):
    """One bounded Chaikin pass. Keep open endpoints and close loops."""
    delta = np.diff(line, axis=0)
    length = np.linalg.norm(delta, axis=1, keepdims=True)
    inset = delta * np.minimum(0.25, 0.25 / np.maximum(length, 1e-9))
    points = np.stack((line[:-1] + inset, line[1:] - inset), axis=1).reshape(-1, 2)
    if np.array_equal(line[0], line[-1]):
        return np.vstack([points, points[0]])
    points[0], points[-1] = line[0], line[-1]
    return points


# Little-endian uint16: elevation, vertex count, then x/y in 1/20 cells
# from the NW edge. ContourPy samples are at grid cell centers.
with (land / "contours-v1.bin").open("wb") as out:
    for height in range(5, int(z.max()) + 1, 5):
        for path in grid.lines(height):
            line = simplify(path.tolist())
            if len(line) < 2:
                continue
            line = round_bends(line)
            assert len(line) < 65536
            np.asarray([height, len(line)], dtype="<u2").tofile(out)
            np.rint((line + 0.5) * 20).astype("<u2").tofile(out)
