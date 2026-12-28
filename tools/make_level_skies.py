"""Draw the microwave sky of each baby universe (Levels 4 to 8) on its own holographic screen.

    python3 tools/make_level_skies.py            # writes figures/sky-level{4..8}.png, small copies and figures/level-skies.json
    python3 tools/make_level_skies.py --check    # recomputes the pictures and compares them with the saved files

What each picture is. Every universe on the site is built with the same lab recipe for the old light:
how strong the spots of each size are (the angular power spectrum of tools/make_kit_sky.py, the one
that paints the Level 202 picture). Each universe differs from the others in two ways, and this script
puts both into its picture.

  Its own dice.   Where the spots land is a random draw. Level n draws with seed n.
  Its own homes.  The screen of Level n has 20 * 4**n triangles, its homes. The edge of the scientist's
                  map has room for one patch of sky per home, so the whole sky holds 20 * 4**n numbers.
                  The spots of every size up to multipole l take (l + 1)**2 numbers, so the sky keeps
                  the sizes up to l = floor(sqrt(20 * 4**n)) - 1 and none finer. Each home then shows
                  one temperature, the value of that sky at the centre of its triangle.

The finished sky is blurred with the 1 degree beam of the WMAP nine-year map, like the Level 202 picture,
and painted with the colours and the colour scale of that picture (NASA's colour steps, read off for the
spread of the Level 202 recipe). A sky that has lost its smaller spots therefore also looks paler.

The check printed at the end reads every finished picture back and compares the strength of the spots
by size with the recipe cut at that level's limit. Above the limit the picture must be nearly empty.

Needs numpy, pillow and camb (pip install camb), and tools/make_kit_sky.py beside this file.
"""
import argparse
import hashlib
import json
from math import isqrt
from pathlib import Path
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import make_kit_sky as K  # noqa: E402

HERE = K.HERE
LEVELS = (4, 5, 6, 7, 8)
OUT = HERE / "figures"
BOOK = HERE / "figures" / "level-skies.json"
CHUNK = 1 << 18  # pixels per pass through the screen


def recipe(dl):
    """C_l of the Level 202 recipe (camera-book powers for l = 30..359, CAMB elsewhere) and the beam."""
    target = np.loadtxt(K.PLANCK_TABLE, usecols=1, skiprows=1, max_rows=K.BOOK_BANDS)
    ell = np.arange(K.LMAX + 1)
    cl = np.zeros(K.LMAX + 1)
    cl[2:] = 2.0 * np.pi * dl[2:] / (ell[2:] * (ell[2:] + 1.0))
    for l in range(K.BOOK_FIRST, K.BOOK_LAST + 1):
        cl[l] = 2.0 * np.pi * target[(l - K.BOOK_FIRST) // K.BOOK_WIDTH] / (l * (l + 1.0))
    sigma = np.radians(K.BEAM_FWHM_DEG) / np.sqrt(8.0 * np.log(2.0))
    beam = np.exp(-0.5 * ell * (ell + 1.0) * sigma * sigma)
    return cl, beam


def icosahedron():
    """The 20 faces of the icosahedron, each as three unit vectors, counter-clockwise seen from outside."""
    t = (1.0 + 5 ** 0.5) / 2.0
    v = np.array([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t],
                  [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]], float)
    v /= np.linalg.norm(v, axis=1)[:, None]
    f = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2),
         (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5),
         (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    faces = v[np.array(f)]
    assert all(np.dot(np.cross(a, b), c) > 0 for a, b, c in faces)
    return faces


def unit(x):
    return x / np.linalg.norm(x, axis=-1, keepdims=True)


def score(a, b, c, p):
    """How far inside the spherical triangle (a, b, c) the direction p lies (negative: outside)."""
    return np.minimum(np.minimum(np.einsum("ij,ij->i", np.cross(a, b), p),
                                 np.einsum("ij,ij->i", np.cross(b, c), p)),
                      np.einsum("ij,ij->i", np.cross(c, a), p))


def home_of(p, level, faces):
    """Index of the home (triangle of the Level `level` screen) that holds each direction p, and its centre.

    Homes are numbered face * 4**level + the child chosen at each halving (corner a, b, c, middle)."""
    s = np.stack([score(*(np.broadcast_to(faces[i, k], p.shape) for k in range(3)), p) for i in range(20)], axis=1)
    index = np.argmax(s, axis=1)
    a, b, c = (faces[index, k] for k in range(3))
    for _ in range(level):
        ab, bc, ca = unit(a + b), unit(b + c), unit(c + a)
        kids = [(a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca)]
        pick = np.argmax(np.stack([score(*k, p) for k in kids], axis=1), axis=1)
        index = index * 4 + pick
        rows = np.arange(len(p))
        a, b, c = (np.stack([k[j] for k in kids], axis=1)[rows, pick] for j in range(3))
    return index, unit(a + b + c)


def sample(sky, x, lat, lon):
    """Bilinear value of a ring-grid sky (rings at x = sin(latitude), longitudes 2 pi k / n) at (lat, lon)."""
    pos = np.interp(lat, np.arcsin(x), np.arange(len(x)))
    r0 = np.clip(np.floor(pos).astype(int), 0, len(x) - 2)
    fr = pos - r0
    n_lon = sky.shape[1]
    cpos = (lon % (2.0 * np.pi)) / (2.0 * np.pi) * n_lon
    c0 = np.floor(cpos).astype(int) % n_lon
    fc = cpos - np.floor(cpos)
    c1 = (c0 + 1) % n_lon
    return (sky[r0, c0] * (1 - fr) * (1 - fc) + sky[r0, c1] * (1 - fr) * fc
            + sky[r0 + 1, c0] * fr * (1 - fc) + sky[r0 + 1, c1] * fr * fc)


def level_sky(level, cl, beam, x):
    """The beam-blurred sky of one level on the fine ring grid, and its own limit in l."""
    homes = 20 * 4 ** level
    limit = isqrt(homes) - 1
    top = min(limit, K.LMAX)
    gen = np.random.Generator(np.random.PCG64(level))
    alm = np.zeros((top + 1, top + 1), dtype=complex)
    for l in range(2, top + 1):
        modes = (gen.standard_normal(l + 1) + 1j * gen.standard_normal(l + 1)) / np.sqrt(2.0)
        modes[0] = gen.standard_normal()
        alm[l, : l + 1] = modes * np.sqrt(cl[l]) * beam[l]
    return K.synthesize(alm, x, K.FINE * K.N_LON), homes, limit


def paint(level, sky, x, faces, palette, steps, boundaries):
    """Mollweide picture in which every pixel shows the temperature of the home that holds it."""
    lat, lon, inside = K.mollweide_grid()
    value = np.zeros(lat.shape)
    flat_lat, flat_lon = lat[inside], lon[inside]
    out = np.empty(flat_lat.shape)
    seen = set()
    for start in range(0, len(flat_lat), CHUNK):
        la, lo = flat_lat[start:start + CHUNK], flat_lon[start:start + CHUNK]
        p = np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], axis=1)
        index, centre = home_of(p, level, faces)
        seen.update(np.unique(index).tolist())
        out[start:start + CHUNK] = sample(sky, x, np.arcsin(np.clip(centre[:, 2], -1, 1)),
                                          np.arctan2(centre[:, 1], centre[:, 0]))
    value[inside] = out
    index = steps[np.searchsorted(boundaries, value)].astype(np.uint8)
    index[~inside] = 0
    picture = Image.fromarray(index, mode="P")
    picture.putpalette(palette.astype(np.uint8).ravel().tolist())
    return picture, len(seen)


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--check", action="store_true", help="compare with the saved pictures and change nothing")
    args = parser.parse_args()

    nasa = Image.open(K.NASA)
    palette = np.array(nasa.getpalette()).reshape(-1, 3)[:256]
    profile = nasa.info.get("icc_profile")
    cl, beam = recipe(K.kit_spectrum())
    ell = np.arange(K.LMAX + 1)
    sigma202 = float(np.sqrt(((2 * ell + 1) * cl * beam * beam).sum() / (4 * np.pi)))
    steps, boundaries, middles = K.nasa_scale(nasa, sigma202)
    fine_x, _ = np.polynomial.legendre.leggauss(K.FINE * K.N_LAT)
    x, w = np.polynomial.legendre.leggauss(K.N_LAT)
    faces = icosahedron()
    edges = np.array([2, 6, 12, 20, 35, 60, 90, 120, 150, 180, 210, 250])
    book = {"made_by": "tools/make_level_skies.py", "recipe": "tools/make_kit_sky.py (the Level 202 recipe)",
            "beam_fwhm_degrees": K.BEAM_FWHM_DEG, "colour_spread_microK": round(sigma202, 3),
            "band_edges_l": edges.tolist(), "levels": {}}
    same = True
    print(f"colour scale: NASA's steps for the Level 202 spread of {sigma202:.1f} microkelvin")
    for level in LEVELS:
        sky, homes, limit = level_sky(level, cl, beam, fine_x)
        picture, shown = paint(level, sky, fine_x, faces, palette, steps, boundaries)
        big, small = OUT / f"sky-level{level}.png", OUT / f"sky-level{level}-small.webp"
        if args.check:
            ok = np.array_equal(np.asarray(Image.open(big)), np.asarray(picture))
            same &= ok
            print(f"Level {level}: saved picture matches a fresh run: {ok}")
            continue
        picture.save(big, optimize=True, icc_profile=profile)
        picture.convert("RGB").resize((640, 320), Image.LANCZOS).save(small, quality=82, method=6, icc_profile=profile)
        back = K.read_back(picture, x, steps, middles)
        cut = cl * beam * beam
        cut[limit + 1:] = 0.0
        b_pic = K.bands(K.analyse(back, x, w, int(edges[-1])), edges)
        b_rec = K.bands(cut[: int(edges[-1]) + 1], edges)
        spread = float(np.sqrt(((2 * ell + 1) * cut).sum() / (4 * np.pi)))
        tile = float(np.degrees(np.sqrt(4 * np.pi / homes)))
        print(f"Level {level}: {homes:,} homes ({shown:,} of them cover a pixel), sizes up to l = {limit}"
              f" (spots about {180 / limit:.2f} degrees), tile about {tile:.2f} degrees, spread {spread:.1f} microkelvin")
        print("  degrees l      recipe at this level   picture")
        for a, b, r, o in zip(edges[:-1], edges[1:], b_rec, b_pic):
            print(f"  {a:3d} to {b - 1:3d}   {r:10.0f}   {o:10.0f}")
        book["levels"][str(level)] = {
            "homes": homes, "seed": level, "l_limit": limit, "smallest_spot_degrees": round(180 / limit, 3),
            "home_width_degrees": round(tile, 3), "spread_microK": round(spread, 2),
            "band_power_recipe_microK2": [round(float(v), 1) for v in b_rec],
            "band_power_picture_microK2": [round(float(v), 1) for v in b_pic],
            "picture": big.name, "picture_sha256": hashlib.sha256(big.read_bytes()).hexdigest(),
            "small": small.name, "small_sha256": hashlib.sha256(small.read_bytes()).hexdigest()}
    if args.check:
        sys.exit(0 if same else 1)
    BOOK.write_text(json.dumps(book, indent=1) + "\n")
    print(f"wrote {BOOK.relative_to(HERE)}")


if __name__ == "__main__":
    main()
