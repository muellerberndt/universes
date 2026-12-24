"""Check every claimed protected interval in rings.json with the Janus readers.

Set PYTHONPATH to the OPH checkout (including model/). No network or simulator.
python verify_rings.py manifest.json raw windows rings.json --out ring-cores.json

raw/RUN must contain the selected observers' authentic journals. With
--check-pages also compare each window against the released pages if on disk.
The window hash alone pins a local extract, not the complete publication.
"""

import argparse
from functools import cache
import hashlib
import json
from math import comb
from pathlib import Path
import struct

from model.archived_laws.hinge.screen import FACES
from model.candidate_laws.janus.fields import cores, pair


PIN = "1fbbb43b4047ebe05820a0b051f195b08a27d1792c22b53c7c4394d038757a1b"


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1048576), b""):
            h.update(block)
    return h.hexdigest()


def journal(path, pin, end=71):
    assert digest(path) == pin
    arrivals = {}
    with path.open("rb") as f:
        for v in range(4, end + 1):
            actual, n = struct.unpack("<II", f.read(8))
            assert actual == v
            for _ in range(n):
                lo, hi = struct.unpack("<II", f.read(8))
                assert lo < hi
                for owner in range(lo, hi):
                    assert owner not in arrivals
                    arrivals[owner] = v - 4
    return arrivals


def chart(depth, ids):
    """Identify triangle sides by integer barycentric coordinates.

    This avoids the across()/loop() recurrences of the survey. Twelve base
    2**(depth+1) digits encode the barycentric weights, sum 2**depth. Every
    midpoint used here is exact. A slice is a single oriented root triangle.
    """

    @cache
    def triangle(level, i):
        if level == 0:
            return tuple(1 << (depth + j * (depth + 1)) for j in FACES[i])
        a, b, c = triangle(level - 1, i // 4)
        x, y, z = (a + b) // 2, (b + c) // 2, (c + a) // 2
        return ((a, x, z), (b, y, x), (c, z, y), (x, y, z))[i % 4]

    corners = {i: triangle(depth, i) for i in ids}
    triangle.cache_clear()
    sides = {edge: i for i, tri in corners.items() for edge in pair.edges(tri)}
    assert len(sides) == 3 * len(ids)
    graph = {
        i: tuple(sides.get((b, a)) for a, b in pair.edges(tri))
        for i, tri in corners.items()
    }
    return graph, corners


def orient(loop, graph, corners):
    # Follow Screen's directed step from the shared corner to the next
    # vertex of this triangle. Merely checking unordered contacts loses sign.
    assert len(loop) in (5, 6) and len(set(loop)) == len(loop)
    (pole,) = set.intersection(*(set(corners[i]) for i in loop))
    slots = [corners[i].index(pole) for i in loop]
    assert [graph[i][s] for i, s in zip(loop, slots)] == loop[1:] + loop[:1]
    return slots


def distances(graph, start, limit):
    frontier = [start]
    seen = {start: 0}
    for r in range(1, limit + 1):
        next_layer = []
        for i in frontier:
            for j in graph[i]:
                assert j is not None, "Required side outside this observer's prefix"
                if j not in seen:
                    next_layer.append(j)
                    seen[j] = r
        frontier = next_layer
    return seen


def decode(byte):
    x, y, w = (1 if byte & mask else -1 for mask in (1, 2, 4))
    assert byte >> 3 < 12 and x * y == w
    return x, byte >> 3, y, w


def degree(points):
    return sum(pair.crossing(a, b) for a, b in pair.edges(points))


def check(loop, versions, observed, graph, corners, pages):
    slots = orient(loop, graph, corners)
    endpoints = sorted(set(versions) | {v + 1 for v in versions})
    samples = sorted({v + k for v in endpoints for k in (-1, 0, 1) if 4 <= v + k <= 68})
    balls = [distances(graph, i, max(samples) - 4) for i in loop]
    points, counts, windings, cleared = {}, {}, {}, {}
    for v in samples:
        row = [
            pair.commands(
                p for owner, r in ball.items() if r <= v - 4 for p in pages[owner]
            )
            for ball in balls
        ]
        points[v] = row
        try:
            k = degree(row)
        except ValueError:
            assert v not in endpoints
            k = None
        if k is not None:
            assert degree(row[::-1]) == -k
            assert degree([(y, x) for x, y in row]) == -k
        assert k == observed[v - 4]
        windings[v] = k
        if v in endpoints:
            assert k
            try:
                totals = sorted(cores.possible_counts(row))
            except ValueError as err:
                counts[v] = {"unresolved": str(err)}
            else:
                assert totals and all(a - b == k for a, b in totals)
                counts[v] = totals
    for v in versions:
        assert windings[v] == windings[v + 1]
        cleared[v] = sum(
            pair.clear_hull(tuple(points[t][i] for t in (v, v + 1) for i in edge))
            for edge in pair.edges(list(range(len(loop))))
        )
    n = len(loop) - 2
    return dict(
        ring=loop,
        directedSlots=slots,
        triangulations=comb(2 * n, n) // (n + 1),
        winding=windings,
        simpleZeros=counts,
        clearedEdges=cleared,
    )


def audit(manifest, raw, windows, rings, check_pages):
    assert digest(manifest) == PIN
    runs = {r["run"]: r for r in json.loads(manifest.read_bytes())["runs"]}
    report = json.loads(rings.read_bytes())
    assert report["manifestSha256"] == PIN
    cases = []
    for r in report["runs"]:
        name, seed = r["run"], r["seed"]
        if not any(s["protected"] for s in r["stars"]):
            continue
        meta = runs[name]
        pins = {f["name"]: f["sha256"] for f in meta["files"]}
        primary = {o["home"]: o for o in meta["observers"] if o["primary"]}
        window = windows / f"{name}-{seed}.bin"
        assert digest(window) == r["windowSha256"]
        packet = window.read_bytes()
        seals = dict(struct.iter_unpack("<I3s", packet))
        assert len(seals) * 7 == len(packet)
        path = raw / name / f"pages-{seed}.bin"
        verified = check_pages and path.exists()
        if verified:
            assert digest(path) == pins[path.name]
            with path.open("rb") as f:
                for owner, seal in seals.items():
                    f.seek(3 * owner)
                    assert f.read(3) == seal
        pages = {i: tuple(map(decode, row)) for i, row in seals.items()}
        for star in r["stars"]:
            assert sum(len(h["clear"]) for h in star["history"]) == star["protected"]
            if not star["protected"]:
                continue
            home = star["home"]
            file = primary[home]["journal"]
            arrivals = journal(raw / name / file, pins[file])
            assert (
                len(arrivals) == star["measurements"]
                and arrivals.keys() <= pages.keys()
            )
            graph, corners = chart(meta["depth"] or meta["level"], arrivals)
            assert distances(graph, home, 67) == arrivals
            for history in star["history"]:
                if history["clear"]:
                    loop = history["ring"]
                    assert home in loop and max(arrivals[i] for i in loop) <= 3
                    result = check(
                        loop, history["clear"], history["w"], graph, corners, pages
                    )
                    cases.append(
                        dict(
                            run=name,
                            seed=seed,
                            home=home,
                            levelHome=primary[home]["level_home"],
                            fullPagesVerified=verified,
                            **result,
                        )
                    )
    assert len(cases) > 0
    hits = [c for c in cases for v in c["clearedEdges"]]
    frames = [x for c in cases for x in c["simpleZeros"].values()]
    return dict(
        manifestSha256=PIN,
        ringsSha256=digest(rings),
        unit="One row per run, seed, primary and loop. Repeated windows overlap.",
        countsOrder=["positive", "negative"],
        reportedIntervals=len(hits),
        verifiedIntervals=sum(
            k == len(c["ring"]) for c in cases for k in c["clearedEdges"].values()
        ),
        endpoints=len(frames),
        singleCoreEndpoints=sum(x in ([(0, 1)], [(1, 0)]) for x in frames),
        unresolvedEndpoints=sum(isinstance(x, dict) for x in frames),
        cases=cases,
    )


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run with assertions enabled")
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("manifest", "raw", "windows", "rings"):
        parser.add_argument(arg, type=Path)
    parser.add_argument("--out", type=Path, default=Path("ring-cores.json"))
    parser.add_argument("--check-pages", action="store_true")
    args = parser.parse_args()
    data = audit(args.manifest, args.raw, args.windows, args.rings, args.check_pages)
    args.out.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print({k: v for k, v in data.items() if k != "cases"})
