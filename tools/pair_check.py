"""Recount the faces of every moving index cycle and check one core transfer."""

import argparse
import json
from functools import lru_cache
from hashlib import sha256
from pathlib import Path

from continuation import separated_side
from curved import channels, read_journals, totals, verified
from model.candidate_laws.janus.fields import cores, pair
from pair_cycles import PIN, chart, release


@lru_cache(None)
def records(root, level):
    meta = release(root)
    run = next(r for r in meta["runs"] if r["run"] == f"sphere-L{level}-every-journal")
    n = run["homes_in_this_run"]
    a = read_journals(verified(root, run, "journals-all.u32"), n)
    return run, n, a


@lru_cache(None)
def inputs(root, level, seed):
    run, n, a = records(root, level)
    obs = totals(a, channels(verified(root, run, f"pages-{seed}.bin"), n))
    rings = chart(level)[0]

    def point(i, t):
        assert t - 4 <= a[i].max()
        row = obs[i, t - 4].tolist()
        return tuple(row[1:13]), tuple(row[13:])

    return point, rings


def examine(root, c):
    point, rings = inputs(root, c["level"], c["seed"])
    faces = {}
    nonzero = []
    multi = []
    failed = []
    home = {}
    for u, t in c["cells"]:
        home[u] = rings[u]
        for v in (t, t + 1):
            faces[(u, v)] = [(i, v) for i in rings[u]]
        for i, j in pair.edges(rings[u]):
            i, j = sorted((i, j))
            faces[(i, j, t)] = [(i, t), (j, t), (j, t + 1), (i, t + 1)]
    for key, face in faces.items():
        nodes = [point(*p) for p in face]
        d = sum(pair.crossing(p, q) for p, q in pair.edges(nodes))
        if d:
            nonzero.append([key, d])
        try:
            counts = cores.possible_counts(nodes)
        except ValueError:
            failed.append(key)
            continue
        assert all(a - b == d for a, b in counts)
        if len(counts) > 1:
            multi.append([key, sorted(counts)])
    assert len(nonzero) == len(c["cells"])
    assert {(*k, d) for k, d in nonzero if len(k) == 2} == {
        (u, t, s) for t, x, y in c["rows"] for u, s in ((x, 1), (y, -1))
    }
    return dict(
        **c, rings=home, nonzero=nonzero, faces=len(faces), multi=multi, failed=failed
    )


def hop(root, level, seed, u, v, t, sign):
    point, rings = inputs(root, level, seed)
    edges = set(e for f in (u, v) for e in pair.edges(rings[f]))
    outer = sorted((i, j) for i, j in edges if (j, i) not in edges)
    shared = sorted((i, j) for i, j in edges if (j, i) in edges)
    assert len(shared) == 2 and len(outer) == len(rings[u]) + len(rings[v]) - 2
    sides = []
    for i, j in outer:
        clear = separated_side(
            [point(i, t), point(j, t), point(j, t + 1), point(i, t + 1)]
        )
        sides.append([i, j, clear])
    counts = []
    for f in (u, v):
        for tt in (t, t + 1):
            p = [point(i, tt) for i in rings[f]]
            try:
                degree = sum(pair.crossing(a, b) for a, b in pair.edges(p))
            except ValueError:
                degree = None
            try:
                options = sorted(cores.possible_counts(p))
                assert all(a - b == degree for a, b in options)
            except ValueError:
                options = None
            counts.append([f, tt, degree, options])
    target_count = (max(sign, 0), max(-sign, 0))
    passes = all(x[-1] for x in sides) and [c[-1] for c in counts] == [
        [target_count],
        [(0, 0)],
        [(0, 0)],
        [target_count],
    ]
    return dict(
        level=level,
        sign=sign,
        version=t,
        seed=seed,
        origin=u,
        target=v,
        rings=[rings[u], rings[v]],
        contact=shared[0],
        outer=sides,
        counts=counts,
        certified=passes,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("release", type=Path)
    parser.add_argument("cycles", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    meta = release(args.release)
    raw = args.cycles.read_bytes()
    runs = json.loads(raw)
    assert runs["manifestSha256"] == PIN and runs["release"] == meta["release"]
    tests = [c for c in runs["cycles"] if c["moves"]]
    assert len(tests) == runs["counts"]["moving"]
    results = [examine(args.release, c) for c in tests]
    # One additional transfer, selected from the map, plus two preparation controls.
    hops = [hop(args.release, 3, seed, 541, 208, 40, -1) for seed in meta["seeds"]]
    # Test every single-contact relocation inside the closed cycle catalogue.
    steps = []
    for c in results:
        rings = c["rings"]
        for r, q in zip(c["rows"], c["rows"][1:]):
            for sign, x, y in zip((1, -1), r[1:], q[1:]):
                if x == y or len(set(rings[x]).intersection(rings[y])) != 2:
                    continue
                steps.append(hop(args.release, c["level"], c["seed"], x, y, r[0], sign))
    print(len(steps), sum(h["certified"] for h in steps))

    report = dict(
        manifestSha256=PIN,
        cyclesSha256=sha256(raw).hexdigest(),
        moving=len(tests),
        ambiguous=sum(bool(r["multi"]) for r in results),
        unresolved=sum(bool(r["failed"]) for r in results),
        transfer=hops,
        cycleTransfers=steps,
        cycles=results,
    )
    print(
        report["moving"],
        report["ambiguous"],
        report["unresolved"],
        [h["certified"] for h in hops],
    )
    args.out.write_text(json.dumps(report, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
