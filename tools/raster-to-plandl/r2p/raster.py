"""Raster primitives: loading, binarisation, run lengths, wall mask and wall bars.

Everything in this module works in image pixels. Nothing here knows the scale yet.
"""
from __future__ import annotations

from dataclasses import dataclass

import cv2
import numpy as np


def load_gray(path: str) -> np.ndarray:
    """Load any raster OpenCV can read (PNG, JPEG, WebP) as 8-bit grayscale."""
    data = np.fromfile(path, dtype=np.uint8)
    img = cv2.imdecode(data, cv2.IMREAD_UNCHANGED)
    if img is None:
        raise ValueError(f"cannot decode image: {path}")
    if img.dtype != np.uint8:
        img = (img.astype(np.float64) / np.iinfo(img.dtype).max * 255).round().astype(np.uint8)
    if img.ndim == 3 and img.shape[2] == 4:
        # Composite transparency onto white so transparent pixels are background.
        alpha = img[:, :, 3:4].astype(np.float32) / 255.0
        img = (img[:, :, :3].astype(np.float32) * alpha + 255.0 * (1.0 - alpha)).astype(np.uint8)
    if img.ndim == 3:
        img = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    return img


def binarize(gray: np.ndarray, threshold: int = 128) -> np.ndarray:
    """Ink mask (1 = dark). A fixed mid threshold drops light watermarks and anti-aliasing."""
    return (gray < threshold).astype(np.uint8)


def run_lengths(mask: np.ndarray, axis: int) -> np.ndarray:
    """For every set pixel, the length of the run of set pixels it belongs to along `axis`
    (axis=1: horizontal runs, axis=0: vertical runs)."""
    m = mask.astype(bool)
    if axis == 0:
        return run_lengths(m.T, 1).T
    out = np.zeros(m.shape, np.int32)
    padded = np.zeros((m.shape[0], m.shape[1] + 2), np.int8)
    padded[:, 1:-1] = m
    diff = np.diff(padded, axis=1)
    for y in range(m.shape[0]):
        starts = np.flatnonzero(diff[y] == 1)
        ends = np.flatnonzero(diff[y] == -1)
        for s, e in zip(starts, ends):
            out[y, s:e] = e - s
    return out


def thickest_stroke(ink: np.ndarray) -> float:
    """Width in pixels of the heaviest strokes on the sheet, which on a plan are the outer
    walls: twice the distance-transform value near its top percentile."""
    dt = cv2.distanceTransform(ink, cv2.DIST_L2, 3)
    vals = dt[dt > 0]
    if len(vals) == 0:
        return 0.0
    return float(2 * np.percentile(vals, 99.5))


def wall_kernel(ink: np.ndarray) -> int:
    """Opening kernel that keeps walls and drops furniture, text and hatching. Thin inner
    walls are about a quarter to a third of the outer wall, line work far less, so a
    kernel of about a sixth of the outer wall separates them at any resolution."""
    k = int(round(0.17 * thickest_stroke(ink)))
    k = max(3, k)
    return k if k % 2 else k + 1


def wall_mask(ink: np.ndarray, kernel: int) -> np.ndarray:
    """Walls are the filled, thick strokes of a plan: a morphological opening removes thin
    furniture, hatching and text strokes and keeps the poché."""
    k = np.ones((kernel, kernel), np.uint8)
    return cv2.morphologyEx(ink, cv2.MORPH_OPEN, k)


@dataclass
class Bar:
    """An axis-aligned wall piece. For a vertical bar `pos` is its centre x, `lo..hi` its
    y extent; for a horizontal bar `pos` is the centre y and `lo..hi` the x extent."""

    orient: str  # "V" or "H"
    pos: float
    lo: int
    hi: int
    thickness: float  # pixels, across the bar
    near: float  # face closest to low coordinate (x0 for V, y0 for H)
    far: float  # opposite face
    outer: bool = False
    exterior_side: int = 0  # -1: exterior on the low side, +1 on the high side

    @property
    def length(self) -> int:
        return self.hi - self.lo + 1


def extract_bars(walls: np.ndarray, min_length: int) -> tuple[list[Bar], np.ndarray, np.ndarray]:
    """Split the wall mask into vertical and horizontal bars.

    A wall pixel is vertical when its vertical run is clearly longer than its horizontal
    run, and the run is at least `min_length` long. Corners shared by two bars go to the
    longer direction, which only lengthens a bar into the corner it meets.
    """
    hrun = run_lengths(walls, 1)
    vrun = run_lengths(walls, 0)
    vmask = ((vrun >= min_length) & (vrun > hrun)).astype(np.uint8)
    hmask = ((hrun >= min_length) & (hrun >= vrun)).astype(np.uint8)
    bars: list[Bar] = []
    for orient, mask, along_run, across_run in (("V", vmask, vrun, hrun), ("H", hmask, hrun, vrun)):
        n, lab, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=4)
        for i in range(1, n):
            x, y, w, h, area = stats[i]
            comp = lab[y : y + h, x : x + w] == i
            if orient == "V":
                rows = np.flatnonzero(comp.any(axis=1))
                if len(rows) < min_length:
                    continue
                lefts = np.array([np.flatnonzero(comp[r])[0] for r in rows]) + x
                rights = np.array([np.flatnonzero(comp[r])[-1] for r in rows]) + x
                near, far = float(np.median(lefts)), float(np.median(rights)) + 1
                bars.append(Bar("V", (near + far) / 2, y + int(rows[0]), y + int(rows[-1]), far - near, near, far))
            else:
                cols = np.flatnonzero(comp.any(axis=0))
                if len(cols) < min_length:
                    continue
                tops = np.array([np.flatnonzero(comp[:, c])[0] for c in cols]) + y
                bots = np.array([np.flatnonzero(comp[:, c])[-1] for c in cols]) + y
                near, far = float(np.median(tops)), float(np.median(bots)) + 1
                bars.append(Bar("H", (near + far) / 2, x + int(cols[0]), x + int(cols[-1]), far - near, near, far))
    return bars, vmask, hmask


def clean_walls(walls: np.ndarray, min_length: int) -> np.ndarray:
    """Drop wall-mask components that hold no bar at least `min_length` long (chair icons,
    wardrobe end caps, dimension ticks) and components far smaller than the main wall."""
    hrun = run_lengths(walls, 1)
    vrun = run_lengths(walls, 0)
    long_px = (hrun >= min_length) | (vrun >= min_length)
    n, lab, st, _ = cv2.connectedComponentsWithStats(walls, connectivity=8)
    if n <= 1:
        return walls
    biggest = st[1:, 4].max()
    keep = np.zeros(n, bool)
    has_long = np.bincount(lab[long_px], minlength=n) > 0
    for i in range(1, n):
        keep[i] = has_long[i] and st[i, 4] >= 0.01 * biggest
    return keep[lab].astype(np.uint8)


def _spans(mask: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    h, w = mask.shape
    rows = np.zeros((h, w), bool)
    cols = np.zeros((h, w), bool)
    for y in range(h):
        xs = np.flatnonzero(mask[y])
        if len(xs):
            rows[y, xs[0] : xs[-1] + 1] = True
    for x in range(w):
        ys = np.flatnonzero(mask[:, x])
        if len(ys):
            cols[ys[0] : ys[-1] + 1, x] = True
    return rows, cols


def footprint_mask(walls: np.ndarray) -> np.ndarray:
    """Building footprint as an orthogonal hull of the wall mask, which cannot leak through
    window or door gaps the way a flood fill does. Row spans and column spans are each
    broken where a window gap in an outer wall lets a row or column miss that wall, but
    their union is not; the hull of the union is exact for orthogonally convex outlines
    (rectangles, L, T and plus shapes). A courtyard or U-shaped notch would be filled."""
    rows, cols = _spans(walls)
    rows2, cols2 = _spans((rows | cols).astype(np.uint8))
    return (rows2 & cols2).astype(np.uint8)
