"""Janus v1. Census of transfers between neighbours, with local clock controls."""

from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from functools import cache
from pathlib import Path
import json
import sys
import numpy as np

from model.candidate_laws.janus import law
from pair_check import inputs, pair, cores, separated_side, release, PIN, records
from surface import ABSENT, chart, commands, deliveries, load_file, windings


def survey(args):
    root, level, seed = args
    point, rings = inputs(root, level, seed)
    run, n, arrival = records(root, level)
    loops, pairs, contacts, adj = chart(level)
    assert loops == rings
    book, last = deliveries(load_file(root, run, "journals-all.u32"), n, adj)
    assert np.array_equal(book, arrival)
    raw = load_file(root, run, f"pages-{seed}.bin")
    degree = windings(commands(raw, book), last, pairs, contacts, rings)
    versions = np.where(degree == ABSENT, None, degree).tolist()
    native = 0
    if level <= 1:
        # Compare every version's membership and every author's record with
        # actual Janus replay, including schedules not used to find the leads.
        for order in range(3):
            _, balls, _, clocks = law.run(level, law.opening(n, seed), order)
            for h in range(n):
                assert clocks[h][3:] == list(range(4, int(last[h]) + 1))
                for k, seals in enumerate(balls[h]):
                    assert set(seals) == set(np.flatnonzero(book[h] <= k))
                for k, (x, q, y, w) in enumerate(balls[h][0][h][0]):
                    assert raw[h * 3 + k] == (q << 3) | (int(x > 0)) | (
                        int(y > 0) << 1
                    ) | (int(w > 0) << 2)
            native += 1

    @cache
    def clear(i, j, t0, t1):
        return separated_side(
            [point(i, t0), point(j, t1), point(j, t1 + 1), point(i, t0 + 1)]
        )

    @cache
    def face(f, times, target):
        nodes = [point(i, t) for i, t in zip(rings[f], times, strict=True)]
        try:
            if sum(pair.crossing(a, b) for a, b in pair.edges(nodes)) != target:
                return "index"
            if cores.possible_counts(nodes) != {(max(target, 0), max(-target, 0))}:
                return "multiple"
        except ValueError:
            return "unresolved"
        return "pass"

    def check(u, v, s, t, outer, change=-1, dt=0):
        def time(i):
            return t + (dt if change == i else 0)

        if change >= 0 and (time(change) < 4 or time(change) + 1 > last[change]):
            return "absent"
        if not all(clear(i, j, time(i), time(j)) for i, j in outer):
            return "boundary"
        for f, delta, m in ((u, 0, s), (v, 0, 0), (u, 1, 0), (v, 1, s)):
            status = face(f, tuple(time(i) + delta for i in rings[f]), m)
            if status != "pass":
                return status
        return "pass"

    out = []
    results = Counter()
    for a, b in pairs.tolist():
        for k in range(len(versions[a]) - 1):
            for u, v in ((a, b), (b, a)):
                sign = versions[u][k]
                if not (
                    sign in (1, -1)
                    and versions[v][k] == versions[u][k + 1] == 0
                    and versions[v][k + 1] == sign
                ):
                    continue
                t = k + 4
                edges = {e for f in (u, v) for e in pair.edges(rings[f])}
                outer = sorted((i, j) for i, j in edges if (j, i) not in edges)
                contact = sorted((i, j) for i, j in edges if (j, i) in edges)
                assert (
                    len(contact) == 2
                    and len(outer) == len(rings[u]) + len(rings[v]) - 2
                )
                status = check(u, v, sign, t, outer)
                results[status] += 1
                if status == "pass":
                    out.append(
                        dict(
                            origin=u,
                            target=v,
                            version=t,
                            sign=sign,
                            contact=contact[0],
                            observers=sorted(i for i, j in outer),
                        )
                    )
    print(level, seed, dict(results), file=sys.stderr, flush=True)
    for r in out:
        u, v, t, s = (r[k] for k in ("origin", "target", "version", "sign"))
        edges = {e for f in (u, v) for e in pair.edges(rings[f])}
        outer = sorted((i, j) for i, j in edges if (j, i) not in edges)
        # Shift a single home by one journal entry at both ends.
        r["alignments"] = [
            [i, dt, check(u, v, s, t, outer, i, dt)]
            for i in r["observers"]
            for dt in [-1, 1]
        ]
    return dict(
        level=level, seed=seed, nativeReplays=native, outcomes=results, transfers=out
    )


if __name__ == "__main__":
    root = Path(sys.argv[1])
    meta = release(root)
    with ProcessPoolExecutor(4) as pool:
        runs = list(
            pool.map(
                survey,
                [(root, level, s) for level in [0, 3, 2, 1] for s in meta["seeds"]],
            )
        )
    print(json.dumps(dict(manifestSha256=PIN, runs=runs), separators=(",", ":")))
