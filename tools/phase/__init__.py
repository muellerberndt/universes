"""One-step doublet drift on disjoint active pairs of a verified sphere."""

from hashlib import sha256
from pathlib import Path

import numpy as np

PLAN = "c739ad221ad65479b58d15d94ce9a20397249022b2a0e397efa7135f7feef39e"
TESTS = ("0", "-1", "0.5", "1", "1.5", "lag", "omit")
FAMILY = 40 * len(TESTS)
CUT = float(np.sqrt(2 * np.log(2 * FAMILY / 0.01)))
GAIN = (np.arange(81) // 3 % 3 - np.arange(81) // 27).astype(float)


def _require(ok, why):
    if not ok:
        raise ValueError(why)


def _prepare(info, C, signs, n):
    """Thin the supplied orientation. Identify lower-home words for the omission test."""
    k, e = n // 2 + 2, 3 * n // 2
    signs = np.asarray(signs)
    _require(
        C.shape == (e, k)
        and C.format == "csr"
        and C.has_canonical_format
        and (np.diff(C.indptr) == 2).all()
        and (abs(C.data) == 1).all()
        and (C.data[::2] == -C.data[1::2]).all()
        and signs.shape == (k,)
        and (abs(signs) == 1).all(),
        "invalid ring orientation",
    )
    rings = C.T.tocsr()
    degree = np.diff(rings.indptr)
    _require(
        np.isin(degree, (5, 6)).all() and (degree == 5).sum() == 12, "bad ring sizes"
    )

    if n == 20:
        taken, keep = set(), []
        for j in range(k):
            edges = rings.indices[rings.indptr[j] : rings.indptr[j + 1]]
            if taken.isdisjoint(edges):
                taken.update(edges)
                keep.append(j)
        selected = np.asarray(keep)
    else:
        # Each new vertex bisects one preceding edge. All old vertices
        # are mutually nonadjacent, and each new one touches an old one.
        count = n // 8 + 2
        _require(
            (C.indices.reshape(-1, 2)[:, 1] >= count).all(), "adjoining old corners"
        )
        old_to_new = C.indices.reshape(-1, 2)
        selected = slice(count)
        _require(
            (
                np.bincount(old_to_new[old_to_new[:, 0] < count, 1], minlength=k)[
                    count:
                ]
                == 2
            ).all(),
            "bad subdivision",
        )
    op = rings[selected].astype(float)
    _require(len(np.unique(op.indices)) == op.nnz, "overlapping targets")

    faces, peers = (
        np.asarray(info[key], dtype=np.int64) for key in ("faces", "partners")
    )
    _require(faces.shape == peers.shape == (n, 3), "bad geometry")
    a, b = faces.ravel(), np.roll(faces, 1, axis=1).ravel()
    keys = np.minimum(a, b) * k + np.maximum(a, b)
    order = np.argsort(keys, kind="stable").reshape(-1, 2)
    sides, other = keys[order].T
    _require(
        np.array_equal(sides, other)
        and np.array_equal(
            sides, C.indices[::2].astype(np.int64) * k + C.indices[1::2]
        ),
        "wrong contact order",
    )
    # The raw first ring step goes from the smallest home to its
    # smaller incident neighbour, hence contributes +1 before orientation.
    home_pairs = order // 3
    rank = (home_pairs[:, 0] * n + home_pairs[:, 1])[rings.indices]
    first = rank == np.repeat(np.minimum.reduceat(rank, rings.indptr[:-1]), degree)
    _require(np.array_equal(rings.data[first], signs), "inconsistent detector signs")
    left, right = home_pairs[op.indices].T
    match = peers[left] == right[:, None]
    _require(
        (left < right).all() and (match.sum(1) == 1).all(), "missing lower appointment"
    )
    slot = (3 * left + match.argmax(1)).astype(np.int32)
    return op, signs[selected].copy(), slot, selected


def _report(totals):
    _require(np.isfinite(totals).all() and (totals[:, 1] >= 0).all(), "invalid scores")
    stats = {}
    for key, (s, v) in zip(TESTS, totals, strict=True):
        z = float(s / np.sqrt(v)) if v else None
        stats[key] = dict(
            S=float(s),
            V=float(v),
            z=z,
            rejected=(abs(z) > CUT if z is not None else None),
        )
    resolved = stats["1"]["rejected"] is False and all(
        stats[k]["rejected"] is True for k in ("0", "-1")
    )
    return dict(
        plan_sha256=PLAN,
        tests=FAMILY,
        cut=CUT,
        stats=stats,
        direction_resolved=resolved,
    )


class Phase:
    """Call observe on consecutive blocks. Trust output only after full verification."""

    def __init__(self, info, C, signs):
        _require(
            sha256(Path(__file__).with_name("PLAN.md").read_bytes()).hexdigest()
            == PLAN,
            "changed plan",
        )
        self.level, self.seed, self.t = (
            int(info[k]) for k in ("level", "seed", "passes")
        )
        _require(0 <= self.level <= 7 and self.t >= 1, "wrong size or active length")
        self.n = 20 * 4**self.level
        self.op, self.signs, self.slot, self._selected = _prepare(
            info, C, signs, self.n
        )
        self.corners = len(self.signs)
        self.totals = np.zeros((len(TESTS), 2))
        self.cursor = 0
        self._previous = np.zeros(self.corners)
        self._pending = None

    def _read(self, rate):
        r = rate[self._selected]
        return r[:, 2] + 1j * (self.signs * r[:, 3])

    def _save(self, k, u):
        self.totals[k, 0] += u.sum()
        self.totals[k, 1] += np.square(u).sum()

    def _score(self, b, y):
        a, x, j, prev_y = self._pending
        p = b * a.conj()
        r, i = p.real, p.imag
        w = np.sin(y)
        self._save(0, w * i)
        # One half-angle supplies all four prescribed nonzero drifts.
        h = x / 2
        s, c = np.sin(h), np.cos(h)
        sx, cx = 2 * s * c, c * c - s * s
        self._save(1, w * (cx * i - sx * r))
        self._save(2, w * (c * i + s * r))
        self._save(3, w * (cx * i + sx * r))
        self._save(4, w * ((cx * c - sx * s) * i + (sx * c + cx * s) * r))
        self._save(
            5,
            np.sin(y - prev_y)
            * (np.cos(self._previous) * i + np.sin(self._previous) * r),
        )
        angle = (x + y) / 2 - j / 6
        self._save(6, j * (np.cos(angle) * i + np.sin(angle) * r))

    def observe(self, start, rows):
        """Zero-based start. Only the selected ring projections cross block boundaries."""
        count = len(rows["lo"])
        _require(
            start == self.cursor and 1 <= count <= 96 and start + count <= self.t,
            "out of sequence",
        )
        e, k = 3 * self.n // 2, self.n // 2 + 2
        for name in ("lo", "hi", "close", "rate", "codes"):
            dims = {"rate": (k, 4), "codes": (self.n, 3)}.get(name, (e,))
            _require(
                rows[name].shape == (count, *dims)
                and rows[name].dtype == ("u1" if name == "codes" else "f8"),
                "invalid " + name,
            )
        for i in range(count):
            t = start + i + 1
            if t == self.t and t % 2:
                break
            b = self._read(rows["rate"][i])
            x = (self.op @ rows["close"][i]) / 6
            y = (
                (self.op @ (rows["lo"][i] + rows["hi"][i])) / 12
                if t > 1
                else np.zeros_like(x)
            )
            if t % 2:
                word = rows["codes"][i].ravel()[self.slot]
                j = np.add.reduceat(self.op.data * GAIN[word], self.op.indptr[:-1])
                self._pending = b, x, j, y
            else:
                self._score(b, y)
                self._pending = None
                self._previous = x
        self.cursor += count

    def finish(self):
        _require(
            self.cursor == self.t and self._pending is None, "incomplete active writes"
        )
        return dict(
            sphere=f"L{self.level}-{self.seed}",
            level=self.level,
            seed=self.seed,
            writes=self.t,
            corners=self.corners,
            pairs=self.corners * (self.t // 2),
            **_report(self.totals),
        )


def pool(rows):
    """Combine the four distinct campaign bookings within one level."""
    rows = sorted(rows, key=lambda r: r["seed"])
    _require(len(rows) == 4, "four bookings required")
    level = rows[0]["level"]
    _require(
        0 <= level <= 7
        and all(
            r["level"] == level
            and r["seed"] == level + b
            and r["sphere"] == f"L{level}-{level + b}"
            and r["plan_sha256"] == PLAN
            and r["pairs"] == r["corners"] * (r["writes"] // 2)
            and r["corners"] == rows[0]["corners"]
            for r, b in zip(rows, (1801, 2801, 3801, 41001), strict=True)
        ),
        "wrong pool",
    )
    totals = np.array(
        [[[r["stats"][k][x] for x in ("S", "V")] for k in TESTS] for r in rows]
    ).sum(0)
    return dict(
        level=level,
        bookings=[r["sphere"] for r in rows],
        corners=rows[0]["corners"],
        pairs=sum(r["pairs"] for r in rows),
        **_report(totals),
    )
