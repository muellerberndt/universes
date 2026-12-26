"""Measure the published two-slit electron plate for the Two slits tab.

Reads the 6,235-electron photograph that twin_slits.js embeds (Bach, Pope,
Liou and Batelaan, New J. Phys. 15, 033018 (2013), figure 3(e), CC BY 3.0),
and prints the numbers kid_slits.js uses:

  spacing, centre       stripe spacing and middle of the pattern, in pixels of
                        the 480-pixel-wide picture (a scale, by least squares)
  rowMiddle, rowSpread  middle and spread of the pattern from top to bottom
  evenShare             the share of the picture's brightness that is spread
                        evenly over the plate instead of following the pattern
  dotsByBrightness      total brightness divided by the brightness of one
                        isolated dot: a check that brightness counts electrons
  profile               brightness per 5-pixel column, as parts in 10,000 of
                        the whole picture, nothing removed

The picture is modelled as  even + pattern(x) * bell(y).  The slit width
(62 nm), the slit separation (272 nm) and the stripe contrast on the camera
(0.477) are the published values and are not fitted. The panel letter in the
top right corner of the published figure is left out of every sum.

    python tools/measure_slit_plate.py
"""
import base64
import io
import json
import pathlib
import re

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
WIDTH_OVER_SEPARATION = 62 / 272
CONTRAST = 0.477
LETTER = (slice(0, 27), slice(459, 478))  # rows, columns of the panel letter


def plate():
    text = (ROOT / "twin_slits.js").read_text(encoding="utf-8")
    frames = re.findall(r'"data:image/webp;base64,([A-Za-z0-9+/=]+)"', text)
    picture = Image.open(io.BytesIO(base64.b64decode(frames[-1]))).convert("L")
    return np.asarray(picture, float)


def rule(x, spacing, centre):
    u = (x - centre) / spacing
    return np.sinc(WIDTH_OVER_SEPARATION * u) ** 2 * (1 + CONTRAST * np.cos(2 * np.pi * u))


def fit(design, target):
    coefficients, *_ = np.linalg.lstsq(design, target, rcond=None)
    return float(((target - design @ coefficients) ** 2).sum()), coefficients


def main():
    image = plate()
    height, width = image.shape
    seen = np.ones_like(image, bool)
    seen[LETTER] = False
    # Column and row means over the pixels outside the panel letter.
    columns = (image * seen).sum(0) / seen.sum(0) * height
    rows = (image * seen).sum(1) / seen.sum(1) * width
    x = np.arange(width) + 0.5
    y = np.arange(height) + 0.5

    best = None
    for spacing in np.arange(84, 90.01, 0.05):
        for centre in np.arange(234, 244.01, 0.1):
            miss, _ = fit(np.vstack([rule(x, spacing, centre), np.ones(width)]).T, columns)
            if best is None or miss < best[0]:
                best = (miss, spacing, centre)
    _, spacing, centre = best

    best = None
    for middle in np.arange(90, 130, 0.5):
        for spread in np.arange(25, 70, 0.5):
            miss, _ = fit(np.vstack([np.exp(-0.5 * ((y - middle) / spread) ** 2), np.ones(height)]).T, rows)
            if best is None or miss < best[0]:
                best = (miss, middle, spread)
    _, middle, spread = best

    # The whole picture at once: an even level plus pattern(x) * bell(y).
    pattern = np.outer(np.exp(-0.5 * ((y - middle) / spread) ** 2), rule(x, spacing, centre))
    _, (amplitude, even) = fit(np.vstack([pattern[seen], np.ones(int(seen.sum()))]).T, image[seen])
    model = even + amplitude * pattern
    even_share = float(even * image.size / model.sum())

    bins = columns.reshape(-1, 5).sum(1)
    profile = np.round(10000 * bins / bins.sum()).astype(int)
    model_bins = model.sum(0).reshape(-1, 5).sum(1)
    agreement = float(np.corrcoef(model_bins, bins)[0, 1])
    row_agreement = float(np.corrcoef(model.sum(1), rows)[0, 1])

    # One isolated dot: a small connected patch of bright pixels.
    from scipy.ndimage import label
    patches, count = label(image > 50)
    sizes = np.bincount(patches.ravel())[1:]
    sums = np.bincount(patches.ravel(), weights=image.ravel())[1:]
    one_dot = float(np.median(sums[sizes <= 14]))

    print(json.dumps({
        "width": width, "height": height,
        "spacing": round(float(spacing), 2), "centre": round(float(centre), 1),
        "rowMiddle": float(middle), "rowSpread": float(spread),
        "evenShare": round(even_share, 3),
        "dotsByBrightness": round(float((image * seen).sum() / one_dot)),
        "columnCorrelationWithForecast": round(agreement, 4),
        "rowCorrelationWithForecast": round(row_agreement, 4),
        "profile": profile.tolist(),
    }))


if __name__ == "__main__":
    main()
