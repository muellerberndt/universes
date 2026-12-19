"""Check published home 0 forecasts and build the optional catalogue summary.

This verifies the issued statistics. Reconstructing quiet membership and
all per-write coefficients requires the underlying owner packet.
"""

import argparse
from hashlib import sha256
import json
from math import exp
from pathlib import Path
from statistics import NormalDist

import numpy as np
from scipy.linalg import eigvalsh

SITE = Path(__file__).resolve().parents[1]
PIN = "ad0be4a676dfa995d58907dda97a70cce3b62c97"
FREEZE = "0956e4baf71d8ee099b5645f22804f708cf8a193f7c161fcf80658a4d703b090"
LAWS = {"spindle", "loom"}
ALPHA = 0.01 / (20 * 2 * 2 * 3)
Z = -NormalDist().inv_cdf(ALPHA / 2)
A = 1 / 64
P = np.array([[1, 1], [-1, 1], [0, -2]]) / np.sqrt([2, 6])
# The degree-five corner lies between slots 0 and 2. Each column of K
# contributes -2/m toward the smaller neighbour and +2/m toward the other.
K = np.array([[2 / 5, 1 / 3, 0], [0, -1 / 3, -1 / 3], [-2 / 5, 0, 1 / 3]])
MAG = (39 / 25) * P.T @ K @ K.T @ P


def check(ok, message):
    if not ok:
        raise ValueError(message)


def load(name):
    return json.loads((SITE / name).read_bytes())


def close(actual, expected, atol=1e-11):
    np.testing.assert_allclose(actual, expected, rtol=2e-10, atol=atol, equal_nan=False)


def array(x, shape):
    v = np.asarray(x)
    check(
        v.shape == shape and v.dtype.kind in "fiu" and np.isfinite(v).all(), "bad array"
    )
    return v


def inputs():
    root = SITE / "home"
    raw = (root / "freeze.json").read_bytes()
    check(sha256(raw).hexdigest() == FREEZE, "wrong home test")
    files = json.loads(raw)
    for name, expected in files.items():
        check(
            sha256((root / name).read_bytes()).hexdigest() == expected,
            "changed " + name,
        )
    return files


def bind(key, r, x, files):
    level, seed, t = r["level"], r["seed"], r["writes"]
    archive = r["archive"]
    field = load(f"field/{key}.json")
    prior = load(f"comparisons/{key}.json")
    verifier = prior["impulse"]
    if level == 7:
        pin = archive["paired_manifest_sha256"]
        check(
            pin == prior["manifest_sha256"] == x["manifest_sha256"], "paired manifest"
        )
        release = "20261219-paired-l7-v1"
    else:
        pin = {law: v["manifest_sha256"] for law, v in archive["manifests"].items()}
        check(
            set(pin) == LAWS and pin == verifier["archive_sha256"], "native manifests"
        )
        release = "20261219-settled-v1"
    check(
        x["inputs"] == files
        and x["release"] == verifier["release"] == release
        and x["rer_commit"] == archive["rer_commit"] == PIN
        and x["manifests"] == field["manifests"] == pin
        and x["manifest_sha256"] == verifier["verifier_sha256"],
        "different inputs",
    )
    check(
        key == f"L{level}-{seed}" == x["sphere"] == field["sphere"] == archive["key"]
        and all(
            (v["sphere"], v["level"], v["seed"], v["writes"]) == (key, level, seed, t)
            for v in [x, field["phase"], verifier]
        )
        and t > 0
        and r["homes"] == 20 * 4**level
        and x["owner"] == 0
        and x["peer_contacts"] == 3 * t,
        "wrong history",
    )
    check(
        set(x["receipts"]) == LAWS
        and x["receipts"] == field["receipts"] == r["receipts"] == verifier["receipts"],
        "mismatched receipts",
    )
    for pair in x["receipts"].values():
        check(
            [s["receiver"] for s in pair] == [0, r["homes"] - 1]
            and pair[0]["active_sha256"] == pair[1]["active_sha256"]
            and all(
                s["first"] == 0
                and t == s["last_repair"] <= s["last_receipt"] == s["seal"] - 1
                and all(
                    len(bytes.fromhex(s[k])) == 32
                    for k in ("active_sha256", "local_sha256")
                )
                for s in pair
            ),
            "wrong receiver or clock",
        )


def example(sample, level):
    # Subdivision appends the centre child at slot 3. The other two sides
    # face the descendants of faces 4 and 1 at the original corner.
    check(
        sample["t"] == 65
        and sample["neighbors"] == [4 ** (level + 1), 3, 4**level]
        and type(sample["quiet"]) is bool,
        "bad example",
    )
    c = array(sample["closes_61_64"], (4, 3))
    f = array(sample["gains_62_64"], (3, 3))
    net = array(sample["transfer_sum_65_68"], (3,))
    check(
        f.dtype.kind in "iu"
        and net.dtype.kind in "iu"
        and np.max(abs(f)) <= 1
        and np.max(abs(net)) <= 4
        and abs(net.sum()) <= 2
        and (not sample["quiet"] or not net.any()),
        "impossible transfer",
    )
    # Add later gains to each past close independently.
    w = -np.mean([v + f[j:].sum(0) for j, v in enumerate(c)], axis=0)
    close(array(sample["forecast_65_68"], (3,)), A * w)
    close(array(sample["magnetic_65_68"], (3,)).sum(), 0)
    array(sample["electric_65_68"], (3,))
    return float(w @ w)


def directional(d, magnetic, meter, norm):
    B, L, R = [array(d[k], (2, 2)) for k in ("contrast", "left", "right")]
    close(L, L.T)
    close(R, MAG if magnetic else np.eye(2))
    low, high = eigvalsh(L)
    check(low > 1e-12 * high and high > 0, "singular covariance")
    variance = float(np.trace(L @ R))
    if magnetic:
        # K is sum-zero, so projecting preserves the full scalar contrast
        # and the variance of the trace.
        close(np.trace(B), meter["contrast"], atol=1e-8)
        close(variance, meter["se"] ** 2)
    else:
        check(variance <= meter["se"] ** 2 * (1 + 1e-10), "electric projection")
    check(np.trace(L) <= (16 if magnetic else 12) * norm * (1 + 1e-10), "overlap norm")
    # Alternative to whitening and SVD. The generalized eigenvalues are
    # the squared singular values. Both chi-square tails have closed forms.
    powers = eigvalsh(B.T @ np.linalg.solve(L, B), R)[::-1]
    check(powers[-1] >= -1e-10 * max(1, powers[0]), "negative power")
    powers = np.maximum(powers, 0)
    close(array(d["powers"], (2,)), powers)
    u = powers.sum() / 2
    p0, p1 = (1 + u) * exp(-u), exp(-powers[1] / 2)
    close(array(d["tails"], (2,)), [p0, p1], atol=1e-300)
    check(
        d["reject_zero"] is bool(p0 < ALPHA) and d["reject_line"] is (p1 < ALPHA),
        "rank decision",
    )
    return p1 < ALPHA


def panel(row, quiet):
    check(row["quiet"] is quiet, "panel order")
    count, weight = row["count"], row["norm"]
    check(
        type(count) is int
        and count >= 0
        and np.isfinite(weight)
        and weight >= 0
        and (count or not weight),
        "bad count or norm",
    )
    gain_tests, axes_tests = [], []
    signs = []
    for name in ("electric", "magnetic"):
        m = row[name]
        C, se = m["contrast"], m["se"]
        check(
            np.isfinite([C, se]).all() and se >= 0 and (weight or C == se == 0),
            "bad contrast",
        )
        gain = A * (2 * C - A * weight)
        width = 2 * A * Z * se
        close(
            [m[k] for k in ("gain", "width", "lower", "upper")],
            [gain, width, gain - width, gain + width],
        )
        better = bool(gain > width) if weight else None
        check(m["beats_zero"] is better, "single meter decision")
        gain_tests.append(better)
        # Resolve a loss only when the full interval is below zero.
        signs.append(1 if better else -1 if gain + width < 0 else 0)
        d = m["axes"]
        if d is not None:
            check(count >= 2 and weight > 0, "insufficient starts")
            axes_tests.append(directional(d, name == "magnetic", m, weight))
    better = all(gain_tests) if weight else None
    two = all(axes_tests) if len(axes_tests) == 2 else None
    check(row["both_gain"] is better and row["both_axes"] is two, "joint decision")
    # Catalogue booleans mean resolved on both meters. Null remains in the
    # detailed scores and is never treated as evidence for the rival.
    return dict(n=count, better=better is True, two=two is True, meters=signs)


def inspect(key, r, files):
    x = load(f"home/{key}.json")
    bind(key, r, x, files)
    check(x["alpha"] == ALPHA and x["coefficient"] == A, "calibration")
    close(x["cutoff"], Z)
    t = x["writes"]
    if t < 69:
        check(
            x["first"] is x["last"] is x["sample"] is None and not x["rows"],
            "short history",
        )
        return {k: dict(n=0, better=False, two=False, meters=[0, 0]) for k in ("all", "quiet")}
    check((x["first"], x["last"]) == (65, t - 4), "wrong start range")
    norm = example(x["sample"], x["level"])
    a, q = x["rows"]
    result = dict(all=panel(a, False), quiet=panel(q, True))
    check(
        a["count"] == t - 68
        and q["count"] <= a["count"]
        and q["norm"] <= a["norm"] + 1e-9,
        "wrong subsets",
    )
    chosen = q if x["sample"]["quiet"] else a
    check(chosen["count"] and chosen["norm"] + 1e-9 >= norm, "first start missing")
    if not x["sample"]["quiet"]:
        check(
            q["count"] < a["count"] and a["norm"] - q["norm"] + 1e-9 >= norm,
            "first start quiet",
        )
    if q["count"] == a["count"]:
        check(dict(q, quiet=False) == a, "different identical panels")
    return result


def collect():
    files = inputs()
    records = load("transfers.json")["spheres"]
    expected = {k for k, r in records.items() if r["level"] >= 3}
    actual = {p.stem for p in (SITE / "home").glob("L*-*.json")}
    check(actual == expected and bool(expected), "missing or extra home reports")
    public = {}
    for key in sorted(expected):
        r = records[key]
        check(
            3 <= r["level"] <= 7
            and r["seed"] - r["level"] in (1801, 2801, 3801, 41001),
            key,
        )
        try:
            public[key] = inspect(key, r, files)
        except (KeyError, TypeError, ValueError, AssertionError) as e:
            raise ValueError(f"{key} {e}") from e
    return public


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--write", action="store_true")
    args = p.parse_args()
    chart = collect()
    path = SITE / "home.json"
    if args.write:
        path.write_text(
            json.dumps(chart, sort_keys=True, separators=(",", ":"), allow_nan=False)
            + "\n"
        )
    if path.exists():
        check(load("home.json") == chart, "different catalogue")
    for key, row in chart.items():
        print(key, row)
