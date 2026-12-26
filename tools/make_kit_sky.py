"""Paint one possible microwave sky from the kit's recipe, in the style of NASA's WMAP picture.

    python3 tools/make_kit_sky.py            # writes figures/level202-sky-kit.png (and a small copy) and prints the checks
    python3 tools/make_kit_sky.py --check    # recomputes the picture and compares it with the saved file

What the picture is. The kit hands every simulated astronomer the same recipe for the old light. The
recipe fixes how strong the spots of each size are (the angular power spectrum). It does not fix where
the spots sit. The picture has two parts:

  degrees 30 to 359   the pattern that the four simulated cameras recorded and that reached the
                      astronomer at home 0 (data/calibrated_sky.js). It is rebuilt here from its public
                      seed and the eleven Planck band powers, and the rebuild is checked against the
                      7,200 published block means of that camera book.
  degrees 2 to 29     filled in from the fixed-area Level 202 reference and supplied flat fluid
  and 360 to 640      (computed with CAMB), with a second fixed seed.

The whole sky is then smoothed with the 1 degree beam of the WMAP nine-year ILC map and painted with
the colours and the oval outline of figures/our-sky-wmap.png.

The colour scale. NASA's picture uses 148 colour steps, and they are not evenly spaced in temperature
(a wide band of sky sits on a few blue steps, then the colour jumps to green). The script reads the
scale off NASA's picture: step k covers the temperatures that a bell-shaped spread of the recipe's
width would put into NASA's share of sky for step k. The same scale then paints the simulated sky.
Each colour therefore covers about the same share of sky in both pictures by construction. That is a
choice of paint. It tests nothing.

What it is not. It is no prediction of where the hot and cold spots of our own sky are, and the
filled-in degrees are no record that travelled through the publication rule.

The check printed at the end reads both finished pictures back through that one scale and compares
the strength of the spots by size (band powers). This is the comparison of detail: it could fail.

Needs numpy, pillow and camb (pip install camb).
"""
import argparse
import hashlib
import json
from pathlib import Path
from statistics import NormalDist
import sys

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent.parent
NASA = HERE / "figures" / "our-sky-wmap.png"
OUT = HERE / "figures" / "level202-sky-kit.png"
SMALL = HERE / "figures" / "level202-sky-kit-small.webp"  # for the row of baby universes

SEED = 202  # for the degrees outside the camera book
LMAX = 640
BOOK = HERE / "data" / "calibrated_sky.js"
PLANCK_TABLE = HERE / "data" / "COM_PowerSpect_CMB-TT-binned_R3.01.txt"
BOOK_SEED, BOOK_FIRST, BOOK_BANDS, BOOK_WIDTH = 731560, 30, 11, 30
BOOK_LAST = BOOK_FIRST + BOOK_BANDS * BOOK_WIDTH - 1
BEAM_FWHM_DEG = 1.0
CAP_UK = 200.0
WIDTH, HEIGHT = 2048, 1024
N_LAT = 1024  # Gauss-Legendre rings of the grid on which both pictures are read back
N_LON = 2048
FINE = 2  # the sky is painted from a grid FINE times finer, so sampling adds no blur of its own

# The unmeasured modes use the published fixed-screen background. The retained
# camera modes still use their independently verified, supplied Planck bands.
PRIMORDIAL = dict(As=2.100e-9, ns=0.9649)


def kit_spectrum():
    """D_l = l(l+1)C_l/2pi in microkelvin squared for l = 0..LMAX, lensed, from CAMB."""
    import camb

    book = (HERE / "data/match_history.js").read_text()
    baseline = json.loads(book.split("=", 1)[1].strip().rstrip(";"))["calibration"]
    assert baseline["referenceLevel"] == 202
    h0 = baseline["h0KmPerSecondPerMpc"]
    matter_density = baseline["omegaMatter"] * (h0 / 100.0)**2
    baryons = 0.02237
    pars = camb.set_params(lmax=LMAX + 200, lens_potential_accuracy=1, H0=h0,
                           TCMB=baseline["endpointTemperatureK"], ombh2=baryons,
                           omch2=matter_density-baryons, mnu=0, nnu=baseline["effectiveMasslessNeutrinos"],
                           num_massive_neutrinos=0, omk=0.0, tau=0.0544, **PRIMORDIAL)
    powers = camb.get_results(pars).get_cmb_power_spectra(CMB_unit="muK", raw_cl=False)
    return powers["total"][: LMAX + 1, 0]


def legendre_rows(m, x, lmax):
    """Orthonormal associated Legendre functions for one order m, degrees m..lmax, at the nodes x."""
    s = np.sqrt(1.0 - x * x)
    pmm = np.full_like(x, np.sqrt(1.0 / (4.0 * np.pi)))
    for k in range(1, m + 1):
        pmm = -np.sqrt((2.0 * k + 1.0) / (2.0 * k)) * s * pmm
    rows = np.empty((lmax - m + 1, len(x)))
    rows[0] = pmm
    if lmax > m:
        rows[1] = np.sqrt(2.0 * m + 3.0) * x * pmm
    for l in range(m + 2, lmax + 1):
        a = np.sqrt((4.0 * l * l - 1.0) / (l * l - m * m))
        b = np.sqrt(((l - 1.0) ** 2 - m * m) / (4.0 * (l - 1.0) ** 2 - 1.0))
        rows[l - m] = a * (x * rows[l - m - 1] - b * rows[l - m - 2])
    return rows


def synthesize(alm, x, n_lon):
    """Real map on len(x) rings and n_lon longitudes from alm[l, m], m >= 0."""
    lmax = alm.shape[0] - 1
    freq = np.zeros((len(x), n_lon // 2 + 1), dtype=complex)
    for m in range(lmax + 1):
        freq[:, m] = alm[m:, m] @ legendre_rows(m, x, lmax)
    return np.fft.irfft(freq * n_lon, n=n_lon, axis=1)


def analyse(sky, x, w, lmax):
    """Angular power C_l, l = 0..lmax, of a map given on Gauss-Legendre rings."""
    freq = np.fft.rfft(sky, axis=1) * (2.0 * np.pi / N_LON)
    cl = np.zeros(lmax + 1)
    for m in range(lmax + 1):
        a = (legendre_rows(m, x, lmax) * w) @ freq[:, m]
        cl[m:] += (1.0 if m == 0 else 2.0) * np.abs(a) ** 2
    return cl / (2.0 * np.arange(lmax + 1) + 1.0)


def camera_book_modes():
    """The pattern of the delivered camera book, degrees 30 to 359, rebuilt from its public seed.

    Each degree gets exactly the Planck band power of its band (a fixed-power draw)."""
    target = np.loadtxt(PLANCK_TABLE, usecols=1, skiprows=1, max_rows=BOOK_BANDS)
    gen = np.random.Generator(np.random.PCG64(BOOK_SEED))
    alm = np.zeros((LMAX + 1, LMAX + 1), dtype=complex)
    for l in range(BOOK_FIRST, BOOK_LAST + 1):
        modes = (gen.standard_normal(l + 1) + 1j * gen.standard_normal(l + 1)) / np.sqrt(2.0)
        modes[0] = gen.standard_normal()
        norm_sq = abs(modes[0]) ** 2 + 2.0 * np.vdot(modes[1:], modes[1:]).real
        dl = target[(l - BOOK_FIRST) // BOOK_WIDTH]
        alm[l, : l + 1] = modes * np.sqrt((2 * l + 1) * 2.0 * np.pi * dl / (l * (l + 1) * norm_sq))
    return alm, target


def check_against_book(alm):
    """Compare the rebuilt pattern with the 7,200 block means published with the camera book."""
    text = BOOK.read_text()
    book = json.loads(text[text.index("{") : text.rindex("}") + 1])
    published = np.array(book["referenceSky"]["values"]).reshape(60, 120)
    rings, lons = book["latitudeRings"], book["longitudes"]
    x, _ = np.polynomial.legendre.leggauss(rings)
    step = book["detectorQuantumEarthMicroK"]
    readings = np.rint(synthesize(alm[: BOOK_LAST + 1, : BOOK_LAST + 1], x, lons) / step) * step
    blocks = np.rint(readings.reshape(60, 6, 120, 6).mean(axis=(1, 3))[::-1]).astype(int)
    return int((blocks == published).sum()), published.size


def draw_sky(dl, x):
    """The camera book's pattern plus the recipe for the other degrees, in microkelvin, beam applied."""
    ell = np.arange(LMAX + 1)
    cl = np.zeros(LMAX + 1)
    cl[2:] = 2.0 * np.pi * dl[2:] / (ell[2:] * (ell[2:] + 1.0))
    sigma = np.radians(BEAM_FWHM_DEG) / np.sqrt(8.0 * np.log(2.0))
    beam = np.exp(-0.5 * ell * (ell + 1.0) * sigma * sigma)
    alm, target = camera_book_modes()
    matched, total = check_against_book(alm)
    gen = np.random.Generator(np.random.PCG64(SEED))
    for l in range(2, LMAX + 1):
        if BOOK_FIRST <= l <= BOOK_LAST:
            cl[l] = 2.0 * np.pi * target[(l - BOOK_FIRST) // BOOK_WIDTH] / (l * (l + 1.0))
            continue
        modes = (gen.standard_normal(l + 1) + 1j * gen.standard_normal(l + 1)) / np.sqrt(2.0)
        modes[0] = gen.standard_normal()
        alm[l, : l + 1] = modes * np.sqrt(cl[l])
    alm *= beam[:, None]
    return synthesize(alm, x, FINE * N_LON), cl * beam * beam, (matched, total)


def mollweide_grid():
    """Latitude and longitude of every pixel centre, and the mask of the oval."""
    v = 1.0 - 2.0 * (np.arange(HEIGHT) + 0.5) / HEIGHT
    u = 2.0 * (np.arange(WIDTH) + 0.5) / WIDTH - 1.0
    uu, vv = np.meshgrid(u, v)
    inside = uu * uu + vv * vv <= 1.0
    theta = np.arcsin(np.clip(vv, -1.0, 1.0))
    lat = np.arcsin(np.clip((2.0 * theta + np.sin(2.0 * theta)) / np.pi, -1.0, 1.0))
    with np.errstate(divide="ignore", invalid="ignore"):
        lon = np.where(inside, np.pi * uu / np.cos(theta), 0.0)
    return lat, np.clip(lon, -np.pi, np.pi), inside


def nasa_scale(nasa, sigma):
    """The colour steps of NASA's picture with the temperatures they stand for.

    Returns the palette indices in use (cold to hot), the temperature at each boundary between two
    steps and the middle temperature of each step, for a bell-shaped spread of width sigma."""
    index = np.asarray(nasa)
    steps, counts = np.unique(index[index > 0], return_counts=True)
    share = counts / counts.sum()
    upper = np.cumsum(share)
    bell = NormalDist()
    boundaries = np.array([sigma * bell.inv_cdf(c) for c in upper[:-1]])
    middles = np.array([sigma * bell.inv_cdf(c) for c in upper - share / 2.0])
    return steps, boundaries, middles


def to_picture(sky, x, palette, steps, boundaries):
    """Mollweide picture: bilinear sampling of the ring grid, NASA's colour steps, hard oval edge."""
    lat, lon, inside = mollweide_grid()
    ring_lat = np.arcsin(x)  # ascending in x, so ascending in latitude
    pos = np.interp(lat, ring_lat, np.arange(len(x)))
    r0 = np.clip(np.floor(pos).astype(int), 0, len(x) - 2)
    fr = pos - r0
    n_lon = sky.shape[1]
    cpos = (lon % (2.0 * np.pi)) / (2.0 * np.pi) * n_lon
    c0 = np.floor(cpos).astype(int) % n_lon
    fc = cpos - np.floor(cpos)
    c1 = (c0 + 1) % n_lon
    value = (
        sky[r0, c0] * (1 - fr) * (1 - fc)
        + sky[r0, c1] * (1 - fr) * fc
        + sky[r0 + 1, c0] * fr * (1 - fc)
        + sky[r0 + 1, c1] * fr * fc
    )
    index = steps[np.searchsorted(boundaries, value)].astype(np.uint8)
    index[~inside] = 0
    picture = Image.fromarray(index, mode="P")
    picture.putpalette(palette.astype(np.uint8).ravel().tolist())
    return picture


def read_back(picture, x, steps, middles):
    """Temperatures on the ring grid from a finished picture (nearest pixel), in microkelvin."""
    index = np.asarray(picture)
    lat = np.arcsin(x)
    lon = (np.arange(N_LON) + 0.5) / N_LON * 2.0 * np.pi - np.pi
    theta = lat.copy()
    for _ in range(60):  # Newton steps for 2t + sin 2t = pi sin(lat)
        theta -= (2 * theta + np.sin(2 * theta) - np.pi * np.sin(lat)) / (2 + 2 * np.cos(2 * theta) + 1e-12)
    v = np.sin(theta)[:, None]
    u = (lon[None, :] / np.pi) * np.cos(theta)[:, None]
    row = np.broadcast_to(np.clip(((1.0 - v) / 2.0 * HEIGHT).astype(int), 0, HEIGHT - 1), u.shape)
    col = np.clip(((u + 1.0) / 2.0 * WIDTH).astype(int), 0, WIDTH - 1)
    values = index[row, col]
    # A sample just outside the hard edge reads the background; take its inner neighbour.
    for shift in (2, 4, 8):
        outside = values == 0
        if not outside.any():
            break
        inner = np.clip(np.where(u < 0, col + shift, col - shift), 0, WIDTH - 1)
        values = np.where(outside, index[row, inner], values)
    table = np.zeros(256)
    table[steps] = middles
    return table[values]


def bands(cl, edges):
    ell = np.arange(len(cl))
    dl = ell * (ell + 1.0) * cl / (2.0 * np.pi)
    return np.array([dl[a:b].mean() for a, b in zip(edges[:-1], edges[1:])])


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--check", action="store_true", help="compare with the saved picture and change nothing")
    args = parser.parse_args()

    nasa = Image.open(NASA)
    assert nasa.mode == "P" and nasa.size == (WIDTH, HEIGHT)
    palette = np.array(nasa.getpalette()).reshape(-1, 3)[:256]

    x, w = np.polynomial.legendre.leggauss(N_LAT)
    fine_x, _ = np.polynomial.legendre.leggauss(FINE * N_LAT)
    dl = kit_spectrum()
    sky, smoothed_cl, (matched, total) = draw_sky(dl, fine_x)
    print(f"camera book rebuilt from its seed: {matched} of {total} published block means reproduced")
    assert matched == total, "the rebuilt pattern is not the delivered camera book"
    ell = np.arange(LMAX + 1)
    sigma = float(np.sqrt(((2 * ell + 1) * smoothed_cl).sum() / (4 * np.pi)))
    steps, boundaries, middles = nasa_scale(nasa, sigma)
    picture = to_picture(sky, fine_x, palette, steps, boundaries)

    if args.check:
        same = np.array_equal(np.asarray(Image.open(OUT)), np.asarray(picture))  # pixels, not file bytes
        print("saved picture matches a fresh run:", same)
        sys.exit(0 if same else 1)

    # NASA's file carries a colour profile (Adobe RGB). The same profile goes into ours, so that a
    # browser shows the same paint in both.
    profile = nasa.info.get("icc_profile")
    picture.save(OUT, optimize=True, icc_profile=profile)
    digest = hashlib.sha256(OUT.read_bytes()).hexdigest()
    print(f"wrote {OUT.relative_to(HERE)}  {OUT.stat().st_size / 1e6:.2f} MB  sha256 {digest}")
    picture.convert("RGB").resize((640, 320), Image.LANCZOS).save(SMALL, quality=82, method=6, icc_profile=profile)
    print(f"wrote {SMALL.relative_to(HERE)}  {SMALL.stat().st_size / 1e3:.0f} kB")
    print(f"spread of the recipe after the beam: {sigma:.1f} microkelvin")
    print(f"colour scale read off NASA's picture: {len(steps)} steps from {boundaries[0]:.0f} to {boundaries[-1]:.0f} microkelvin")
    linear = (np.asarray(nasa)[np.asarray(nasa) > 0].astype(float) - 127.5) / 126.5 * CAP_UK
    print(f"for comparison, NASA's picture read with an even scale of +-{CAP_UK:.0f}: spread {linear.std():.1f} microkelvin")

    # The check: read both finished pictures back through the same scale.
    edges = np.array([2, 6, 12, 20, 35, 60, 90, 120, 150, 180, 210, 250])
    ours = read_back(picture, x, steps, middles)
    theirs = read_back(nasa, x, steps, middles)
    lmax = int(edges[-1])
    b_ours = bands(analyse(ours, x, w, lmax), edges)
    b_theirs = bands(analyse(theirs, x, w, lmax), edges)
    b_recipe = bands(smoothed_cl[: lmax + 1], edges)
    print("spots by size (band power in microkelvin squared, after the beam; both pictures read back)")
    print("  degrees l      recipe   kit picture   NASA picture   kit/NASA")
    for a, b, r, o, t in zip(edges[:-1], edges[1:], b_recipe, b_ours, b_theirs):
        print(f"  {a:3d} to {b - 1:3d}   {r:8.0f}   {o:10.0f}   {t:11.0f}   {o / t:8.2f}")
    groups = [("deep blue", 1, 60), ("blue", 61, 124), ("green", 125, 190), ("yellow", 191, 232), ("red", 233, 254)]
    kit_index, nasa_index = np.asarray(picture), np.asarray(nasa)
    print("share of each colour inside the oval (alike by construction of the scale)")
    for name, a, b in groups:
        f = lambda im: ((im >= a) & (im <= b)).sum() / (im > 0).sum()
        print(f"  {name:9s}  kit {100 * f(kit_index):5.1f}%   NASA {100 * f(nasa_index):5.1f}%")


if __name__ == "__main__":
    main()
