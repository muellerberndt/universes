"""Compare affine interpolation and the shared outer boundary.

Usage with OPH on PYTHONPATH: python tools/continuation.py RAW
"""

import argparse
from collections import Counter
from itertools import combinations
from functools import cache
from hashlib import sha256
import json
from pathlib import Path

import numpy as np

from download import PIN, verify
from early import ball, pair_data, neighbours
from early_controls import pair, read
from rings import loop


def boundary(depth, a, b):
    # Union of all elementary faces incident at either endpoint. The two
    # orientations on an interior edge cancel. Demand one simple outer cycle.
    faces = {tuple(loop(depth, h, k)) for h in [a, b] for k in range(3)}
    edges = [(i, j) for ring in faces for i, j in pair.edges(ring)]
    assert len(edges) == len(set(edges))
    keep = {(i, j) for i, j in edges if (j, i) not in edges}
    follow = dict(keep)
    assert len(keep) == len(follow) == len(set(follow.values()))
    sequence = [min(follow)]
    while follow[sequence[-1]] != sequence[0]:
        sequence.append(follow[sequence[-1]])
        assert len(sequence) <= len(follow)
    assert len(sequence) == len(keep) and not {a, b}.intersection(sequence)
    assert {h for face in faces for h in face} == set(sequence) | {a, b}
    return sequence


def winding(points):
    try:
        return sum(pair.crossing(p, q) for p, q in pair.edges(points))
    except ValueError:
        return None


def separated_side(nodes, depth=12):
    # Corners in cyclic order. All bilinear mixtures in each subrectangle
    # are convex mixtures of its corners. Homogeneity allows one common
    # denominator to be dropped on every subdivision.
    if pair.separated(nodes):
        return True
    if not depth:
        return False
    doubled = [pair.plus(p, p) for p in nodes]
    mid = [pair.plus(p, q) for p, q in pair.edges(doubled)]
    centre = pair.plus(pair.plus(nodes[0], nodes[1]), pair.plus(nodes[2], nodes[3]))
    return all(
        separated_side([pair.plus(v, v), mid[k], centre, mid[k - 1]], depth - 1)
        for k, v in enumerate(doubled)
    )


def relation(p, q):
    # Coefficients in pair.project are (a,b) for a+b√5.
    def phi(v):
        return tuple((a + 5 * b, a + b) for a, b in v)  # twice phi times v

    def diff(x, y):
        return tuple((2 * (a - c), 2 * (b - d)) for (a, b), (c, d) in zip(x, y))

    x, y = map(pair.project, p)
    u, v = map(pair.project, q)
    if u == tuple((-a, -b) for a, b in y) and v == x:
        return "i"
    if diff(x, u) == phi(y) and diff(v, y) == phi(x):
        return "1+i*phi"
    return None


def straight(a, b):
    (x, y), (u, v) = a, b
    if not (pair.sign(x) or pair.sign(y)) or not (pair.sign(u) or pair.sign(v)):
        return None

    def product(p, q):
        i, j = p
        k, m = q
        return i * k + 5 * j * m, i * m + j * k

    def cross(a, b, c, d):
        i, j = product(a, b)
        k, m = product(c, d)
        return pair.sign((i - k, j - m))

    z = cross(x, v, y, u)
    if z == 0 and cross(x, u, tuple(-i for i in y), v) < 0:
        return None
    n = int(pair.sign(v) > 0) - int(pair.sign(y) > 0)
    return n if n * z > 0 else 0


def local_indices(depth, i, t, point):
    # For each incident face, a triangulation can join the hit to any
    # subset of its non-neighbouring vertices. The remaining regions can
    # always be triangulated. Count each such fan once.
    p = point(i, t)
    assert pair.polar(p, p) == ((0, 0), (0, 0))
    values = Counter({0: 1})
    for k in range(3):
        face = loop(depth, i, k)
        j = face.index(i)
        chain = face[j + 1 :] + face[:j]
        vectors = [pair.polar(p, point(h, t)) for h in chain]
        subtotal = Counter()
        for length in range(len(vectors) - 1):
            for subset in combinations(vectors[1:-1], length):
                path = (vectors[0], *subset, vectors[-1])
                increments = [straight(a, b) for a, b in zip(path, path[1:])]
                subtotal[None if None in increments else sum(increments)] += 1
        new = Counter()
        for a, n in values.items():
            for b, m in subtotal.items():
                new[None if a is None or b is None else a + b] += n * m
        values = new
    return {str(k) if k is not None else "unresolved": v for k, v in values.items()}


def inspect(depth, pages, link, used):
    a, b = link["start"], link["end"]
    assert b == a or b in neighbours(depth, a)
    assert pair_data(depth, pages, a, b) == {
        k: v for k, v in link.items() if k != "seed"
    }
    ring = boundary(depth, a, b)

    @cache
    def point(i, t):
        ids = ball(depth, i, t)
        used.update(ids)
        return read(pages[ids])[1]

    p, q = point(a, 5), point(b, 6)
    ratio = relation(p, q)
    assert bool(ratio) == link["line"]
    vertices = {(i, t): point(i, t) for i in ring for t in (5, 6)}
    w = [winding([vertices[i, t] for i in ring]) for t in (5, 6)]
    row = dict(
        seed=link["seed"], start=a, end=b, multiplier=ratio, ring=ring, winding=w
    )
    row["fans"] = [local_indices(depth, a, 5, point), local_indices(depth, b, 6, point)]
    if w[0] and w[0] == w[1]:
        sides = [
            [vertices[i, 5], vertices[j, 5], vertices[j, 6], vertices[i, 6]]
            for i, j in pair.edges(ring)
        ]
        degrees = [winding(s) for s in sides]
        if None not in degrees:
            assert sum(degrees) == 0
        # A nonzero side winding already rules out a zero-free filling on
        # that side with the chosen linear edges. An inconclusive hull test
        # alone would not imply a crossing.
        obstructed = any(degrees)
        hull = not obstructed and all(
            pair.clear_hull((a, b, d, c)) for a, b, c, d in sides
        )
        bilinear = hull or (not obstructed and all(separated_side(s) for s in sides))
        row.update(sides=degrees, convex=hull, bilinear=bilinear)
        if bilinear:
            row["flanks"] = [winding([point(i, t) for i in ring]) for t in (4, 7)]
    return row


def check_delivery(path, used):
    words = np.fromfile(path, dtype="<u4")
    wanted = np.array(sorted(used), dtype="i8")
    found = np.zeros(len(wanted), dtype=int)
    k = 0
    v = 4
    while k < len(words):
        version, count = map(int, words[k : k + 2])
        assert version == v and count > 0
        k += 2
        ends = words[k : k + 2 * count]
        assert np.all(ends[::2] < ends[1::2])
        indices = np.searchsorted(wanted, ends)
        found += np.bincount(indices[::2], minlength=len(wanted) + 1)[:-1]
        found -= np.bincount(indices[1::2], minlength=len(wanted) + 1)[:-1]
        k += 2 * count
        v += 1
    assert k == len(words) and np.all(np.cumsum(found) == 1)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("raw", type=Path)
    cli.add_argument("--out", type=Path, default=Path("data/continuation.json"))
    args = cli.parse_args()
    if not __debug__:
        raise ValueError("Keep assertions enabled")
    raw = Path("data/manifest.json").read_bytes()
    assert sha256(raw).hexdigest() == PIN
    manifest = json.loads(raw)
    early = Path("data/early.json").read_bytes()
    data = json.loads(early)
    assert data["manifestSha256"] == PIN
    rows = []
    for run in data["runs"]:
        if not run["links"]:
            continue
        name = run["run"]
        r = next(x for x in manifest["runs"] if x["run"] == name)
        root = args.raw / name
        journal = r["observers"][0]["journal"]
        pages = {}
        for f in r["files"]:
            if f["name"] == journal or f["name"].startswith("pages-"):
                assert verify(root / f["name"], f)
        for s in data["seeds"]:
            pages[s] = np.memmap(root / f"pages-{s}.bin", dtype="u1", mode="r").reshape(
                -1, 3
            )
        used = set()
        for link in run["links"]:
            item = inspect(r["depth"] or r["level"], pages[link["seed"]], link, used)
            rows.append(dict(run=name, **item))
        check_delivery(root / journal, used)
        print(name, len(used), len(rows), flush=True)
    print(
        Counter(
            (bool(any(r["sides"])), r["convex"], r["bilinear"])
            for r in rows
            if "sides" in r
        )
    )
    args.out.write_text(
        json.dumps(
            dict(manifestSha256=PIN, earlySha256=sha256(early).hexdigest(), links=rows),
            separators=(",", ":"),
        )
        + "\n"
    )


if __name__ == "__main__":
    main()
