"""Full frozen reader and synthetic RNG tests on small Spindle deliveries."""

import argparse
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from unittest.mock import patch

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from compare_records import walk
import excitations as ex
import full_modes
import block_modes as bm


def blocked_observe(folder):
    """The same small-sphere delivery and fields as ex.observe, with the block transform."""
    info, tape, signs, receipts = ex.receive(Path(folder))
    if 0 in info["final_loads"] and 2 in info["final_loads"]:
        raise ValueError("not settled")
    C, sgn = full_modes.oriented(info)
    M = np.asarray(abs(C).sum(axis=0)).ravel() / 6
    m = bm.solve(C, M)
    slots, side = ex.endpoints(info)
    n, T = len(info["faces"]), info["passes"]
    code = ex.sphere._codes(info).reshape(n, T, 3).transpose(1, 0, 2).astype(int)
    gain = code // 3 % 3 - code // 27
    i, pos = np.where(side == 1)
    flux = np.zeros_like(tape["lo"])
    flux[:, slots[i, pos]] = gain[:, i, pos]
    np.testing.assert_array_equal(flux[:, slots] * side, gain)
    rate = tape["rate"]
    z = (2 * rate[:, :, 1] - 3 * rate[:, :, 3]) / 5
    stiff = ((2 / 3) * rate[:, :, 0] + 1.5 * rate[:, :, 2]).mean(axis=1) / 5
    return dict(
        key=Path(folder).name,
        info=info,
        tape=tape,
        signs=signs,
        receipts=receipts,
        level=info["level"],
        homes=n,
        corners=len(M),
        seams=C.shape[0],
        T=T,
        k=m.k,
        groups=m.groups,
        group_of=m.group_of,
        projector=m,
        M=M,
        alpha=m.alpha,
        O=m.seam((tape["lo"] + tape["hi"]) / 2),
        G=m.corner(z * sgn),
        C=m.seam(tape["close"]),
        J=m.seam(flux),
        x0=m.seam(np.sqrt(1 / 3) * (tape["lo"][0] - tape["hi"][0]) / 2),
        s_raw=stiff,
        s=ex.smooth(stiff),
        flux=flux,
        code=code,
    )


def draws(d, rng):
    m = d["projector"]
    out = np.empty((d["T"], len(m.k)))
    for start in range(0, d["T"], ex.DRAW_ROWS):
        rows = min(ex.DRAW_ROWS, d["T"] - start)
        out[start : start + rows] = m.normal(rng.normal(size=(rows, len(m.M))))
    return out


def compare(folder):
    reference = json.loads(
        (ex.SITE / "records" / "spindle" / (folder.name + ".json")).read_text()
    )
    with (
        patch.object(ex, "observe", blocked_observe),
        patch.object(ex, "unit_draws", draws),
    ):
        measured = ex.run_sphere(
            folder, "spindle", loom_root=folder.parent.parent / "loom"
        )
    if {name: len(rows) for name, rows in measured["controls"].items()} != dict(
        positive=2, short_lived=2, time_shuffle=4, phase_random=4
    ):
        raise AssertionError("missing controls")
    result = dict(exact=[], floats=0, float_diff=0, max_rel=(0, "", 0, 0))
    walk(reference, measured, folder.name, result)
    print(
        folder.name,
        "exact differences",
        len(result["exact"]),
        "float comparisons",
        result["floats"],
        "max relative",
        result["max_rel"],
        flush=True,
    )
    if result["exact"] or result["max_rel"][0] > 1.0e-7:
        raise AssertionError((result["exact"][:4], result["max_rel"]))
    return result["floats"], result["max_rel"][0]


def reject(fn, *args):
    try:
        fn(*args)
    except ValueError:
        return
    raise AssertionError("damaged input accepted")


def unit_test(folder):
    """Numerical identities on small delivered bases, including actual RNG order."""
    dense = ex.observe(folder)
    other = blocked_observe(folder)
    m = other["projector"]
    M = m.M
    C = m.C
    V = m.corner(np.eye(len(M)))
    Q = (dense["V"].T * M) @ V
    np.testing.assert_allclose(Q.T @ Q, np.eye(len(m.k)), rtol=0, atol=1.0e-10)
    np.testing.assert_allclose(
        Q * (m.group_of[:, None] != m.group_of), 0.0, rtol=0, atol=1.0e-9
    )
    np.testing.assert_allclose(m.k, dense["k"], rtol=1.0e-11, atol=1.0e-12)
    np.testing.assert_allclose(m.alpha, dense["alpha"], rtol=1.0e-11, atol=1.0e-12)
    np.testing.assert_allclose(C.T @ (C @ V), M[:, None] * V * m.k**2, atol=1e-10)
    for key in ("G", "O", "C", "J", "x0"):
        np.testing.assert_allclose(dense[key] @ Q, other[key], atol=1e-9, rtol=1e-10)
    rng = np.random.default_rng(123)
    z = rng.normal(size=(137, len(M)))
    y = rng.normal(size=(137, C.shape[0]))
    np.testing.assert_allclose(
        m.seam(y), y @ ((C @ V) / m.k), rtol=1.0e-10, atol=1.0e-10
    )
    np.testing.assert_allclose(
        m.normal(z), (np.sqrt(M) * z) @ V, rtol=1.0e-10, atol=1.0e-10
    )
    np.testing.assert_allclose(m.corner(z), z @ V, rtol=1.0e-10, atol=1.0e-10)
    np.testing.assert_allclose(m.corner(M), 0.0, atol=1.0e-9)
    # The exact controls draw four shuffled/phase pairs, then positive/short
    # pairs. Check RNG state separately from covariant output coordinates.
    seed = int(folder.name.split("-")[1])
    left, right = (np.random.default_rng([seed, 783]) for _ in range(2))
    for _ in range(4):
        for fn in (ex.time_shuffle, ex.phase_randomize):
            d1 = fn(dense, left)
            d2 = fn(other, right)
            np.testing.assert_allclose(d1["G"] @ Q, d2["G"], rtol=1.0e-10, atol=1.0e-9)
            np.testing.assert_equal(left.bit_generator.state, right.bit_generator.state)
    pub = json.loads(
        (ex.SITE / "records" / "spindle" / (folder.name + ".json")).read_text()
    )
    q = np.asarray([line["q"] for line in pub["B"]["lines"]])[m.group_of]
    gain = pub["B"]["gain"]
    worst = 0.0
    for life in (None, 0.5, None, 0.5):
        d1 = ex.synthetic(dense, gain, q, left, life)
        with patch.object(ex, "unit_draws", draws):
            d2 = ex.synthetic(other, gain, q, right, life)
        np.testing.assert_equal(left.bit_generator.state, right.bit_generator.state)
        for key in ("O", "G", "C"):
            np.testing.assert_allclose(d1[key] @ Q, d2[key], rtol=1.0e-9, atol=1.0e-8)
            worst = max(worst, float(np.max(abs(d1[key] @ Q - d2[key]))))
    print(
        folder.name,
        "seeded states equal, max rotated synthetic error",
        worst,
        flush=True,
    )
    # Reading an unchanged post-solve cache must preserve its exact numerical identity.
    with TemporaryDirectory(dir=Path(__file__).resolve().parent) as tmp:
        first = bm.solve(C, M, tmp)
        second = bm.solve(C, M, tmp)
        np.testing.assert_equal(first.fingerprint, second.fingerprint)
        if not all(row["cache_hit"] for row in second.checks["blocks"]):
            raise AssertionError("missed cache")
        path = next(Path(tmp).rglob("*.npz"))
        with np.load(path, allow_pickle=False) as f:
            w, s = f["w"], f["z"]
        s[:, 0] *= 2
        np.savez(path, w=w, z=s)
        reject(bm.solve, C, M, tmp)
    bad = C.copy()
    bad.data[0] *= -1
    reject(bm.solve, bad, M)
    perm = np.arange(len(M))
    perm[[1, 2]] = perm[[2, 1]]
    bad = C[:, perm]
    bad.sort_indices()
    reject(bm.solve, bad, M[perm])
    reject(bm.solve, C, M + 1e-10)
    reject(m.corner, np.full(len(M), np.nan))
    reject(m.seam, np.zeros(len(M)))
    print(
        "damaged cache, incidence, numbering, masses and two bad projection inputs rejected",
        flush=True,
    )


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument(
        "root",
        type=Path,
        help="Spindle release folder containing L2-1803 and its siblings",
    )
    ap.add_argument("--levels", type=int, nargs="+", default=[0, 1, 2, 3])
    args = ap.parse_args()
    unit_test(args.root / "L2-3803")
    observed = []
    for level in args.levels:
        for base in (1801, 2801, 3801, 41001):
            observed.append(compare(args.root / f"L{level}-{base + level}"))
    print(
        "records",
        len(observed),
        "floats",
        sum(n for n, _ in observed),
        "worst",
        max(v for _, v in observed),
    )
