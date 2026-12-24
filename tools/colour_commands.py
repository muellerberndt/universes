"""Janus v1. The colour bracket of two delivered commands.

From the Universes root with the OPH checkout on PYTHONPATH:
    python tools/colour_commands.py RELEASE > data/colour-commands.json

A command is a reading of a detector. No transport or order reversal is
inserted into the archive. See COLOUR.md for the meaning of the test.
"""

import json
import sys
from collections import Counter
from hashlib import sha256
from pathlib import Path

import numpy as np
from curved import MANIFEST, channels, read_journals, totals, verified
from model.archived_laws.fold.instrument import A0, A1, _brackets
from survey import J, R, identity, oblique

# 60 P8 = A + sqrt(5) B, 2 D = E + sqrt(5) F.
A, B = 60 * identity - 5 * J - 15 * R, -3 * oblique
E, F = (2 * A0 + A1)[:, :12, :12], A1[:, :12, :12]


def project(x, y):
    return x @ A + 5 * (y @ B), x @ B + y @ A


def certify():
    _brackets()
    assert np.array_equal(A @ A + 5 * B @ B, 60 * A)
    assert np.array_equal(A @ B + B @ A, 60 * B)
    # Projector intertwines every bracket action. Thus P8[X,Y]=[P8X,P8Y].
    assert not (E @ A + 5 * (F @ B) - A @ E - 5 * (B @ F)).any()
    assert not (E @ B + F @ A - B @ E - A @ F).any()
    assert not (E + E.transpose(2, 1, 0)).any() and not (F + F.transpose(2, 1, 0)).any()
    assert A.trace() == 480 and B.trace() == 0


def bracket(x, y):
    # einsum on bounded integers, output 120 [P8 X,P8 Y].
    assert 12**3 * 200 * int(abs(x).max()) * int(abs(y).max()) < 2**63
    a, b = [np.einsum("ni,ijk,nk->nj", x, m, y) for m in (E, F)]
    return project(a, b)


def census(x, y):
    u, v = bracket(x, y)
    commutes = ~((u != 0) | (v != 0)).any(1)

    def gram(a, b):
        return [(a @ m * b).sum(1) for m in (A, B)]

    p, q = gram(x, x)
    r, s = gram(y, y)
    m, n = gram(x, y)
    assert max(int(abs(z).max()) for z in (p, q, r, s, m, n)) < 2**29
    both = ((p != 0) | (q != 0)) & ((r != 0) | (s != 0))
    hit = both & (p == r) & (q == s) & (m == 0) & (n == 0)
    independent = (p * r + 5 * q * s != m * m + 5 * n * n) | (
        p * s + q * r != 2 * m * n
    )
    assert not (hit & ~independent).any() and not (~independent & ~commutes).any()
    return (
        dict(
            readings=len(x),
            bothNonzero=int(both.sum()),
            independent=int(independent.sum()),
            noncommuting=int((~commutes).sum()),
            independentCommuting=int((independent & commutes).sum()),
            colourZeros=int(hit.sum()),
            noncommutingZeros=int((hit & ~commutes).sum()),
        ),
        hit,
        commutes,
        independent,
    )


def rank(x, y, p, k):
    assert (k * k - 5) % p == 0 and 120 % p
    P = (A + k * B) % p
    D = (E + k * F) % p
    x = np.array(x) @ P % p
    y = np.array(y) @ P % p
    rows = {}
    todo = [x, y]
    while todo:
        u = todo.pop()
        for i, w in rows.items():
            u = (u - u[i] * w) % p
        nz = np.flatnonzero(u)
        if len(nz):
            j = nz[0]
            u = u * pow(int(u[j]), -1, p) % p
            for w in rows.values():
                todo.append(np.einsum("i,ijk,k->j", w, D, u) % p)
            rows[j] = u
            if len(rows) == 8:
                break
    return len(rows)


def span(x, y, commutes, independent):
    """Exact closure size on these data. Never infer low rank from a prime."""
    if commutes:
        if independent:
            return 2
        return int(any(z.any() for z in (x @ A, x @ B, y @ A, y @ B)))
    # All minors live in Z[sqrt(5)] after scaling. A nonzero minor after
    # reduction gives a lower bound. The projector supplies the upper bound.
    for p, k in [(31, 6), (41, 13), (11, 7), (19, 9), (29, 11)]:
        if rank(x, y, p, k) == 8:
            return 8
    raise ValueError("No full-rank witness. Exact lower-dimensional analysis needed.")


def direct_check(x, y, a, b):
    # Separately multiply the two angular detector matrices in both orders
    # for the saved examples. Use twice the OPH generator.
    def matrix(u, v):
        def angular(w, m):
            return np.einsum("i,ijk->jk", w, m)

        return angular(u, E) + 5 * angular(v, F), angular(u, F) + angular(v, E)

    def multiply(uv, rs):
        u, v = uv
        r, s = rs
        return u @ r + 5 * (v @ s), u @ s + v @ r

    assert max(abs(x).max(), abs(y).max()) < 100
    X, Y = matrix(x @ A, x @ B), matrix(y @ A, y @ B)
    # [2D(60 P8 X),2D(60 P8 Y)] = 60 * 2D(120 [P8 X,P8 Y]).
    for left, right, result in zip(
        multiply(X, Y), multiply(Y, X), matrix(a, b), strict=True
    ):
        assert np.array_equal(left - right, 60 * result)


def detail(h, v, row):
    x, y = row[1:13][None, :], row[13:][None, :]
    a, b = bracket(x, y)
    c, d = bracket(y, x)
    assert not (a + c).any() and not (b + d).any()
    assert not any(z.any() for z in bracket(x, x))
    direct_check(x[0], y[0], a[0], b[0])
    return dict(
        home=int(h),
        v=int(v),
        x=x[0].tolist(),
        y=y[0].tolist(),
        commutator120=[a[0].tolist(), b[0].tolist()],
    )


def main(root):
    if not __debug__:
        raise RuntimeError("Run with assertions enabled")
    certify()
    raw = (root / "manifest.json").read_bytes()
    assert sha256(raw).hexdigest() == MANIFEST
    manifest = json.loads(raw)
    runs = []
    dimensions = Counter()
    for level in range(4):
        run = next(
            r for r in manifest["runs"] if r["run"] == f"sphere-L{level}-every-journal"
        )
        n = run["homes_in_this_run"]
        arrivals = read_journals(verified(root, run, "journals-all.u32"), n)
        H, T = np.where(
            np.arange(int(arrivals.max()) + 1)[None, :] <= arrivals.max(1)[:, None]
        )
        for seed in manifest["seeds"]:
            src = channels(verified(root, run, f"pages-{seed}.bin"), n)
            full = totals(arrivals, src)
            Z = full[H, T]
            x, y = Z[:, 1:13], Z[:, 13:]
            counts, hit, comm, ind = census(x, y)
            subset = T == 1
            result = dict(
                level=level, seed=seed, all=counts, v5=census(x[subset], y[subset])[0]
            )
            histogram = Counter(
                span(x[i], y[i], comm[i], ind[i]) for i in np.flatnonzero(subset)
            )
            assert sum(histogram.values()) == n
            dimensions.update(histogram)
            result["v5Dimensions"] = dict(sorted(histogram.items()))
            result["controls"] = [
                detail(H[i], T[i] + 4, Z[i])
                for i in np.flatnonzero(comm & ind & subset)[:1]
            ]
            result["targets"] = []
            for i in np.flatnonzero(hit):
                h, t = H[i], T[i]
                result["targets"].append(
                    dict(
                        readings=[
                            detail(h, j + 4, full[h, j]) for j in (t - 1, t, t + 1)
                        ],
                        origins=np.flatnonzero(arrivals[h] <= t).tolist(),
                    )
                )
            runs.append(result)
    summary = {
        s: {k: sum(r[s][k] for r in runs) for k in runs[0][s]} for s in ("all", "v5")
    }
    summary["v5Dimensions"] = dict(sorted(dimensions.items()))
    print(
        json.dumps(dict(manifestSha256=MANIFEST, summary=summary, runs=runs), indent=2)
    )


if __name__ == "__main__":
    main(Path(sys.argv[1]))
