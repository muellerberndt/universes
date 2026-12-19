"""Distant electric circulation after one transfer on a paired L3 survey.

The caller verifies the common opening means, source and seven drives.
Both implementations predict those same measurements, counted once.
Delays are differences of active origin labels. Only 33–64 enter.
"""

from hashlib import sha256
from math import sqrt
from statistics import NormalDist

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import shortest_path

from model.candidate_laws.unison_loom import reader

SEEDS = (1804, 2804, 3804, 41004)
ALTERNATIVES = ("omit", "advance", "delay", "reverse", "move_plus", "move_minus")
MODELS = ("recorded", *ALTERNATIVES)
TESTS = 4 * 2 * 14
ERROR = 0.005
Z = -NormalDist().inv_cdf(ERROR / (2 * TESTS))
LIMIT = 0.1


def geometry(info, edge):
    if info["level"] != 3 or ("seed" in info and info["seed"] not in SEEDS):
        raise ValueError("outside the four L3 pairs")
    if (
        not isinstance(edge, (int, np.integer))
        or isinstance(edge, bool)
        or not 0 <= edge < 1920
    ):
        raise ValueError("bad L3 source edge")
    mesh = reader.layout(
        dict(
            level=3,
            faces=info["faces"],
            partners=[list(row) for row in info["partners"]],
        )
    )
    if (mesh.n, len(mesh.pair), mesh.corners) != (1280, 1920, 642):
        raise ValueError("wrong L3 layout")
    entries = [
        (
            ids.ravel(),
            np.repeat(corners, ids.shape[1]),
            np.where(backwards, -1, 1).ravel(),
        )
        for corners, ids, backwards in mesh.rings
    ]
    rows, cols, signs = map(np.concatenate, zip(*entries))
    A = csr_matrix((signs, (rows, cols)), shape=(1920, 642), dtype=np.int64)
    B = csr_matrix(
        (np.tile([1, -1], 1920), (mesh.pair.ravel(), np.repeat(np.arange(1920), 2))),
        shape=(1280, 1920),
        dtype=np.int64,
    )
    if np.any(np.diff(A.indptr) != 2) or np.any(abs(A.data) != 1) or (B @ A).nnz:
        raise ValueError("bad oriented ring")
    # Each edge joins the two corners whose rings contain it. Measure
    # shortest paths on that graph, starting from both source corners.
    ends = A.indices.reshape(-1, 2)
    links = csr_matrix((np.ones(1920), ends.T), shape=(642, 642))
    radial = shortest_path(
        links, directed=False, unweighted=True, indices=ends[edge]
    ).min(axis=0)
    if not np.isfinite(radial).all():
        raise ValueError("disconnected sphere")
    near = radial[ends].min(axis=1) < 12
    keep = (abs(A.T) @ near.astype(int)) == 0
    return A, B, keep


def weights(A, B, keep, d):
    raw = np.rint(1024 * (A.T @ d.T))
    raw[~keep] = 0
    # Two rings per edge and three edges per home. This bound keeps
    # centering, mapping, divergence and time sums within signed int64.
    if not np.isfinite(raw).all() or np.max(abs(raw)) >= 2**24:
        raise ValueError("ring weights risk overflow")
    raw = raw.astype(np.int64)
    w = A @ (32 * raw - raw.sum(axis=1, keepdims=True))
    if np.any(w.sum(axis=1)) or np.any(B @ w):
        raise ArithmeticError("offset or gradient leakage")
    return np.ascontiguousarray(w.T, dtype="<i8")


def assess(w, y, p, q):
    # Accumulate squares in arbitrary precision even when weights fit int64.
    squares = sum(int(v) ** 2 for v in w.ravel())
    result = dict(
        digest=sha256(w.tobytes()).hexdigest(), squares=squares, detected=False
    )
    if not squares:
        return result
    c, full, other = (float(np.sum(w * v)) for v in (y, p, q))
    se = sqrt(3 * squares)
    a, b = (c - full) / se, (c - other) / se
    if not np.isfinite([a, b]).all():
        raise ValueError("nonfinite contrast")
    result.update(
        contrast=c,
        se=se,
        expected=full,
        alternative=other,
        full_z=a,
        other_z=b,
        full_ok=abs(a) <= Z,
        reject_other=abs(b) > Z,
        detected=abs(a) <= Z and b > Z and full > other,
    )
    return result


def late(values):
    arr = np.asarray(values)
    if arr.shape != (64, 1920) or arr.dtype.kind != "f":
        raise ValueError("need 64 L3 opening means in native edge order")
    out = np.asarray(arr[32:], dtype=np.float64)
    if not np.isfinite(out).all():
        raise ValueError("nonfinite opening")
    return out


def compare(info, edge, y, pred, independent):
    """Compare fixed forecasts, conditional on the supplied other currents.

    move_plus and move_minus relocate the single coefficient to the same
    preselected distant edge with either sign. The caller constructs these
    controls before seeing the held measurements.
    """
    A, B, keep = geometry(info, edge)
    y = late(y)
    if set(pred) != set(MODELS) or set(independent) != set(MODELS):
        raise ValueError("wrong forecast set")
    u, v = ({name: late(m[name]) for name in MODELS} for m in (pred, independent))
    # As in Shuttle, the numerical gate covers the whole scored forecast,
    # including edges outside the circulation detector.
    gap = {k: sqrt(float(np.sum((u[k] - v[k]) ** 2)) / 3) for k in MODELS}
    if not np.isfinite(list(gap.values())).all():
        raise ValueError("nonfinite implementation gap")
    gap_ok = max(gap.values()) < LIMIT

    def tests(models):
        p = models["recorded"]
        rivals = {"zero": np.zeros_like(p), **{k: models[k] for k in ALTERNATIVES}}
        return {
            name: assess(weights(A, B, keep, p - q), y, p, q)
            for name, q in rivals.items()
        }

    native, second = tests(u), tests(v)
    detected = [
        k for k in native if gap_ok and native[k]["detected"] and second[k]["detected"]
    ]
    edges = int(np.count_nonzero(abs(A) @ keep.astype(int)))
    return dict(
        edge=int(edge),
        delays=[33, 64],
        min_steps=12,
        corners=int(keep.sum()),
        edges=edges,
        samples=32 * edges,
        mask=sha256(keep.tobytes()).hexdigest(),
        family_error=ERROR,
        tests=TESTS,
        threshold=Z,
        gap=gap,
        gap_limit=LIMIT,
        gap_ok=gap_ok,
        native=native,
        independent=second,
        detected=detected,
        joint=len(detected) == len(native),
    )
