"""Can interpolation between recorded versions change an apparent winding?

Run next to surface.py with the same arguments. The convex-hull check refuses
to infer continuity wherever a hull cannot be separated from the origin.
"""

import argparse
import json
from collections import Counter
from itertools import combinations
from pathlib import Path
import numpy as np

from surface import (
    chart,
    commands,
    deliveries,
    edges,
    load_file,
    polar,
    project,
    sgn,
    windings,
    segments,
    ABSENT,
)


def add4(a, b):
    return tuple(x + y for x, y in zip(a, b))


def dominates(coeff):
    for k in (0, 2):
        signs = {sgn(v[k], v[k + 1]) for v in coeff}
        if signs in ({1}, {-1}):
            return True
    return False


def safe_hull(mat, points, depth=22):
    """Subdivision of a four-vertex simplex. Polar controls scale by four.

    The matrix has the bilinear form of a pair of input commands at each
    entry. The displayed field on the simplex is a convex average of those
    entries. A common strict sign on either coordinate excludes a zero.
    """
    if dominates([mat[i][j] for i in range(4) for j in range(i, 4)]):
        return True
    if depth == 0:
        return False

    def dist(edge):
        return sum((x - y) ** 2 for x, y in zip(*(points[i] for i in edge)))

    a, b = max(combinations(range(4), 2), key=dist)
    twice = [add4(p, p) for p in points]
    middle = add4(points[a], points[b])
    four = [[tuple(4 * x for x in cell) for cell in row] for row in mat]
    pair = [tuple(2 * x for x in add4(m, n)) for m, n in zip(mat[a], mat[b])]
    for selected in (a, b):
        new = [list(row) for row in four]
        for j in range(4):
            new[selected][j] = new[j][selected] = pair[j]
        new[selected][selected] = add4(
            add4(mat[a][a], mat[b][b]), add4(mat[a][b], mat[a][b])
        )
        local = list(twice)
        local[selected] = middle
        if not safe_hull(new, local, depth - 1):
            return False
    return True


def protected(cmd, i, j, t):
    nodes = cmd[[i, j, i, j], [t, t, t + 1, t + 1]]
    mat = polar(
        nodes[:, None, :], nodes[None, :, :], project(nodes)[None, :, :]
    ).tolist()
    return safe_hull(mat, [[int(a == b) for b in range(4)] for a in range(4)])


def inspect(cmd, deg, rings, pairs):
    clear = {}

    def safe(loop, t):
        for i, j in edges(loop):
            k = (min(i, j), max(i, j), t)
            if k not in clear:
                clear[k] = protected(cmd, min(i, j), max(i, j), t)
            if not clear[k]:
                return False
        return True

    valid = (
        (np.abs(deg[:, :-1]) < ABSENT)
        & (deg[:, :-1] != 0)
        & (deg[:, :-1] == deg[:, 1:])
    )
    ok = np.zeros_like(valid)
    for idx, t in zip(*np.where(valid)):
        ok[idx, t] = safe(rings[int(idx)], int(t))
    first, second = pairs.T
    paired = (
        valid[first]
        & valid[second]
        & (deg[first, :-1] == -deg[second, :-1])
        & (np.abs(deg[first, :-1]) == 1)
    )
    paired_ok = paired & ok[first] & ok[second]

    def profile(flags, indices, both):
        hist = Counter()
        total = 0
        best = None
        for i, row in enumerate(flags):
            for a, b, k, _, _ in segments(row.astype(int)):
                val = int(indices[i, a - 4])
                if both:
                    ring = [rings[int(j)] for j in pairs[i]]
                    ticks = [val, -val]
                else:
                    ring = [rings[i]]
                    ticks = [val]
                hist[b - a + 2] += 1
                total += 1
                entry = dict(
                    start=a, end=b + 1, length=b - a + 2, loops=ring, windings=ticks
                )
                if best is None or entry["length"] > best["length"]:
                    best = entry
        assert (
            sum((length - 1) * count for length, count in hist.items()) == flags.sum()
        )
        return dict(histogram=dict(sorted(hist.items())), stretches=total, example=best)

    return dict(
        intervals=int(valid.sum()),
        protected=int(ok.sum()),
        pairIntervals=int(paired.sum()),
        pairProtected=int(paired_ok.sum()),
        singles=profile(ok, deg, False),
        pairs=profile(paired_ok, deg[first], True),
    )


def measure(root):
    if not __debug__:
        raise RuntimeError("Assertions required")
    meta = json.loads((root / "manifest.json").read_text())
    runs = []
    for level in range(4):
        run = next(
            r for r in meta["runs"] if r["run"] == f"sphere-L{level}-every-journal"
        )
        loops, pairs, contacts, adj = chart(level)
        arrival, last = deliveries(
            load_file(root, run, "journals-all.u32"), run["homes_in_this_run"], adj
        )
        for seed in meta["seeds"]:
            cmd = commands(load_file(root, run, f"pages-{seed}.bin"), arrival)
            deg = windings(cmd, last, pairs, contacts, loops)
            result = inspect(cmd, deg, loops, pairs)
            print(level, seed, result, flush=True)
            runs.append(dict(run=run["run"], level=level, seed=seed, **result))
    return dict(release=meta["release"], runs=runs)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("release", type=Path)
    parser.add_argument("--out", type=Path, default=Path("hulls.json"))
    args = parser.parse_args()
    args.out.write_text(json.dumps(measure(args.release), separators=(",", ":")) + "\n")
