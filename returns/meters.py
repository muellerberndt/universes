"""Electric readings along one verified lineage on a paired settled sphere.

The caller authenticates both deliveries, transaction words and lineage.
Close s and opening s+1 are two meters of a common conditional prediction.
The aligned indices are active origin labels. No trajectory is fitted here.
"""

from hashlib import sha256
from math import fsum, sqrt

import numpy as np
from scipy.sparse import csr_matrix

from model.candidate_laws.unison_loom import reader

BLOCK = 64


def _matrices(info):
    """Lower-home divergence D and native loop orientation A."""
    mesh = reader.layout(
        dict(
            level=info["level"],
            faces=info["faces"],
            partners=[list(r) for r in info["partners"]],
        )
    )
    e = len(mesh.pair)
    D = csr_matrix(
        (np.tile([1, -1], e), (mesh.pair.ravel(), np.repeat(np.arange(e), 2))),
        shape=(mesh.n, e),
        dtype=np.int64,
    )
    rows, cols, signs = map(
        np.concatenate,
        zip(
            *[
                (ids.ravel(), np.repeat(c, ids.shape[1]), np.where(back, -1, 1).ravel())
                for c, ids, back in mesh.rings
            ]
        ),
    )
    A = csr_matrix((signs, (rows, cols)), shape=(e, mesh.corners), dtype=np.int64)
    if (D @ A).nnz or np.any(np.diff(A.indptr) != 2):
        raise ValueError("broken ring")
    return D, A


class _Reading:
    """One shared weight stream, two measurements with variance 3 each."""

    def __init__(self, e):
        self.digest = sha256()
        self.squares = 0
        self.sums = np.zeros(e, dtype=np.int64)
        self.terms = {"close": [], "opening": []}

    def add(self, w, measured):
        if w.dtype != np.int64 or w.size * int(abs(w).max()) ** 2 >= 2**63:
            raise ValueError("integer weight overflow")
        self.squares += int(np.sum(w * w))
        self.sums += w.sum(axis=0)
        self.digest.update(np.ascontiguousarray(w, dtype="<i8"))
        for key, y in measured.items():
            self.terms[key].append(float(np.sum(w * y)))

    def finish(self, key, **extra):
        if self.sums.any():
            raise ArithmeticError("static offsets did not cancel")
        c = fsum(self.terms[key])
        se = sqrt(3 * self.squares)
        if not np.isfinite(c):
            raise ValueError("invalid electric reading")
        return dict(
            squares=self.squares,
            digest=self.digest.hexdigest(),
            se=se,
            contrast=c,
            z=c / se if se else None,
            **extra,
        )


def _quiet(A, incident, sizes, rings, words, rate):
    # Every participant must have zero transfers on all three appointments,
    # even when the moving side is outside this ring.
    moved = np.any(words // 27 != words // 3 % 3, axis=2)
    quiet = (incident.T @ moved.T) == 0
    z = (2 * rate[:, rings, 1] - 3 * rate[:, rings, 3]) / 5
    if not np.isfinite(z).all() or np.any(abs(z) >= 1024):
        raise ValueError("invalid loop reading")
    u = np.rint(-2048 * z / sizes).astype(np.int64)
    return (A @ (u.T * quiet)).T, int(quiet.sum())


def score(info, codes, tape, first, path, sign):
    """Score closes first…last and the immediately following opening means.

    Positive and negative signs denote loads 2 and 0. Time centering removes
    each home's fixed initial load from both predictions. Only the circulation
    has zero divergence. It is orthogonal to each of the two path contrasts.
    """
    D, A = _matrices(info)
    n, e = D.shape
    t = info["passes"]
    homes = np.asarray(path)
    if (
        homes.ndim != 1
        or homes.dtype.kind not in "iu"
        or not homes.size
        or homes.min() < 0
        or homes.max() >= n
        or not isinstance(first, (int, np.integer))
        or isinstance(first, bool)
        or not 1 <= first <= t - len(homes)
        or sign not in (-1, 1)
        or isinstance(sign, (bool, np.bool_))
    ):
        raise ValueError("invalid path, labels or sign")
    if codes.shape != (t, n, 3) or codes.dtype != np.uint8:
        raise ValueError("expected chronological uint8 words")
    for k in ("lo", "hi", "close", "rate"):
        expected = (t, A.shape[1], 4) if k == "rate" else (t, e)
        if tape[k].shape != expected or tape[k].dtype.kind != "f":
            raise ValueError("wrong meter shape or type")
    sign = int(sign)
    start = int(first) - 1
    m = len(homes)
    homes = homes.astype(np.int64)
    counts = np.bincount(homes, minlength=n)
    rings = np.unique(np.asarray(info["faces"])[homes])
    A = A[:, rings]
    sizes = np.asarray(abs(A).sum(axis=0)).ravel()
    incident = abs(D) @ abs(A)
    if not np.isin(sizes, (5, 6)).all() or not (incident.data == 2).all():
        raise ValueError("wrong participants")
    route, reverse, near = (_Reading(e) for _ in range(3))
    expected_path = expected_reverse = retained = 0
    carry = np.zeros(e, dtype=np.int64)

    for j in range(0, m, BLOCK):
        k = min(j + BLOCK, m)
        a, b = start + j, start + k
        measured = dict(
            close=tape["close"][a:b],
            opening=(tape["lo"][a + 1 : b + 1] + tape["hi"][a + 1 : b + 1]) / 2,
        )
        words = codes[a:b]
        if np.any(words > 80):
            raise ValueError("invalid transaction")
        q = words[:, :, 2].astype(np.int64) // 3 % 3 - 1
        row = np.arange(k - j)
        forward = homes[j:k]
        if np.any(q[row, forward] != sign):
            raise ValueError("path sign absent at close")
        h = np.zeros_like(q)
        h[row, forward] = sign
        d = h.copy()
        d[row, homes[::-1][j:k]] -= sign
        h *= m
        h -= sign * counts
        expected_path += int(np.sum(q * h))
        expected_reverse += int(np.sum(q * d))
        w = (D.T @ h.T).T
        r = (D.T @ d.T).T

        # An event on write s in first+1…last multiplies Y_s - Y_(s-1).
        # Keep just one edge row across adjacent blocks, padding each end
        # of the whole path with zero. Count each quiet ring-label once.
        stop = b + 1 if k < m else b
        v, count = _quiet(
            A, incident, sizes, rings, codes[a + 1 : stop], tape["rate"][a + 1 : stop]
        )
        retained += count
        x = np.empty((k - j + 1, e), dtype=np.int64)
        x[0], x[-1] = carry, 0
        x[1 : 1 + len(v)] = v
        carry = x[-1].copy()
        c = x[:-1] - x[1:]
        route.add(w, measured)
        reverse.add(r, measured)
        near.add(c, measured)
        # Each individual sum of squares fits int64 on this block, so
        # Cauchy also bounds the absolute sums of products by that limit.
        if np.any(D @ c.T) or np.sum(c * w) != 0 or np.sum(c * r) != 0:
            raise ArithmeticError("circulation leaked into a charge contrast")

    return {
        key: dict(
            path=route.finish(key, prediction=expected_path),
            reverse=reverse.finish(key, prediction=expected_reverse),
            near=near.finish(key, rings=retained),
        )
        for key in ("close", "opening")
    }
