"""Compare quadratic and cubic winding in the same delivered Janus fields.
Run with the OPH checkout on PYTHONPATH. The cubic is a scalar invariant
of the installed rank-eight Lie algebra. Its winding does not measure triality.
"""

from functools import lru_cache
import itertools
import json
import sys
from pathlib import Path
from collections import Counter
import numpy as np
from model.archived_laws.fold.instrument import turns, A0, A1
from model.candidate_laws.janus.fields import pair
from full_rings import decode
from curved import read_journals, channels, totals, verified
from survey import J, R, oblique

# Symmetric coefficients C_ijk = a + b sqrt(5) on the nine proper-turn orbits.
values = {
    (0, 0, 0): (20, 0),
    (0, 0, 1): (2, -6),
    (0, 0, 2): (2, 6),
    (0, 0, 3): (-40, 0),
    (0, 1, 2): (8, 0),
    (0, 1, 4): (-7, 3),
    (0, 1, 5): (11, 9),
    (0, 1, 8): (-7, -3),
    (0, 2, 8): (11, -9),
}


def build():
    tensor = np.zeros((12, 12, 12, 2), dtype="i8")
    for idx in itertools.product(range(12), repeat=3):
        rep = min(tuple(sorted(g[i] for i in idx)) for g in turns)
        tensor[idx] = values[rep]
    return tensor[:, :, :, 0], tensor[:, :, :, 1]


A, B = build()


def triple(M, C):
    return np.einsum("il,ijk->ljk", M, C)


def certify():
    # Verify annihilation of the centre and of P3=(5R+sqrt(5)oblique)/20.
    for x in [A, B]:
        assert not triple(J, x).any()
        assert np.array_equal(x, x.transpose(1, 0, 2))
        assert np.array_equal(x, x.transpose(0, 2, 1))
    assert not (5 * triple(R, A) + 5 * triple(oblique, B)).any()
    assert not (5 * triple(R, B) + triple(oblique, A)).any()
    # Infinitesimal invariance under every generator on the command algebra.
    for a, b in zip(A0[:, :12, :12], A1[:, :12, :12]):
        D = 2 * a + b
        for x in (triple(D, A) + 5 * triple(b, B), triple(D, B) + triple(b, A)):
            assert not (x + x.transpose(1, 2, 0) + x.transpose(2, 0, 1)).any()
    assert A[0, 0, 0] == 20


@lru_cache(maxsize=2048)
def form(a, b, c):
    # Multilinear complex extension without floating point.
    vectors = [np.array(r, dtype="i8") for r in (a, b, c)]
    bound = 40 * 12**3
    for r in vectors:
        bound *= int(abs(r).max())
    if bound >= 2**63:
        vectors = [r.astype(object) for r in vectors]

    def terms(t):
        values = []
        for i, j, k in itertools.product((0, 1), repeat=3):
            x, y, z = vectors[0][i], vectors[1][j], vectors[2][k]
            values.append(int(x @ (t @ z) @ y))
        z = values
        return z[0] - z[3] - z[5] - z[6], z[1] + z[2] + z[4] - z[7]

    a, b = terms(A), terms(B)
    return a[0], b[0], a[1], b[1]


def edge(controls, depth=20):
    sx = [pair.sign(c[:2]) for c in controls]
    sy = [pair.sign(c[2:]) for c in controls]
    if not (sx[0] or sy[0]) or not (sx[-1] or sy[-1]):
        return None
    if sx[0] and len(set(sx)) == 1:
        return int(sy[-1] > 0) - int(sy[0] > 0) if sx[0] > 0 else 0
    if sy[0] and len(set(sy)) == 1:
        return 0
    if depth == 0:
        return None
    a, b, c, d = controls

    def blend(*weights):
        return tuple(sum(x * y for x, y in zip(weights, col)) for col in zip(*controls))

    m = blend(1, 3, 3, 1)
    first = edge((blend(8), blend(4, 4), blend(2, 4, 2), m), depth - 1)
    if first is None:
        return None
    last = edge((m, blend(0, 2, 4, 2), blend(0, 0, 4, 4), blend(0, 0, 0, 8)), depth - 1)
    return None if last is None else first + last


def compare(rows, w):
    points = [(tuple(q[:12]), tuple(q[12:])) for q in rows]
    assert sum(pair.crossing(p, q) for p, q in pair.edges(points)) == w
    count = 0
    for p, q in pair.edges(points):
        ctrl = (form(p, p, p), form(p, p, q), form(p, q, q), form(q, q, q))
        k = edge(ctrl)
        if k is None:
            return None
        assert edge(ctrl[::-1]) == -k
        count += k
    return count


def read(data, books, small):
    certify()
    report = json.loads((data / "full-rings.json").read_text())
    counts = Counter()
    features = []
    for r in report["runs"]:
        slot = [321, 881, 20261224].index(r["seed"])
        for c in r["stars"]:
            h = c["home"]
            visited = {a for ring in c["history"] for a in ring["ring"]}
            raw = (books / (r["run"] + "-" + str(h) + ".bin")).read_bytes()
            table = decode(raw, h, c["measurements"], visited)
            for ring in c["history"]:
                times = {v + i for v in ring["clear"] for i in (0, 1)}
                for t, w in enumerate(ring["w"]):
                    if not w:
                        continue
                    k = compare(
                        [table[a][t, slot, 2:].tolist() for a in ring["ring"]], w
                    )
                    counts[w, k] += 1
                    if t + 4 in times:
                        features.append(
                            dict(
                                run=r["run"],
                                home=h,
                                seed=r["seed"],
                                ring=ring["ring"],
                                v=t + 4,
                                W2=w,
                                W3=k,
                            )
                        )
    assert sum(counts.values()) == 720
    manifest = json.loads((small / "manifest.json").read_text())
    r = next(r for r in manifest["runs"] if r["run"] == "sphere-L3-every-journal")
    starts = read_journals(verified(small, r, "journals-all.u32"), 1280)
    obs = totals(starts, channels(verified(small, r, "pages-321.bin"), 1280))
    ring = [101, 103, 102, 108, 111, 109]
    for v in range(7, 11):
        k = compare(obs[ring, v - 4, 1:].tolist(), -1)
        features.append(
            dict(run=r["run"], home=101, seed=321, ring=ring, v=v, W2=-1, W3=k)
        )
    return dict(
        large=[dict(W2=w, W3=k, count=count) for (w, k), count in counts.items()],
        protected=features,
    )


if __name__ == "__main__":
    if not __debug__:
        raise ValueError("Enable assertions")
    print(json.dumps(read(*map(Path, sys.argv[1:])), separators=(",", ":")))
