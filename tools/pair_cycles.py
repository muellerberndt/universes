"""Prism network of unit PAIR degrees from the archived Janus records."""

import argparse
import hashlib
import json
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from rectangles import chart, commands, deliveries, edge_readings, load_file

PIN = "1fbbb43b4047ebe05820a0b051f195b08a27d1792c22b53c7c4394d038757a1b"


def release(root):
    if not __debug__:
        raise RuntimeError("Run without -O so archive checks stay enabled")
    raw = (root / "manifest.json").read_bytes()
    assert hashlib.sha256(raw).hexdigest() == PIN
    return json.loads(raw)


def runlevel(root, meta, level, summary):
    run = next(r for r in meta["runs"] if r["run"] == f"sphere-L{level}-every-journal")
    rings, pairs, contacts, adj = chart(level)
    n = len(adj)
    arr, last = deliveries(load_file(root, run, "journals-all.u32"), n, adj)
    i, j = contacts.T
    a, b = pairs.T
    incl = defaultdict(list)
    for k, (u, v) in enumerate(pairs):
        incl[u].append((k, 1, v))
        incl[v].append((k, -1, u))
    for seed in meta["seeds"]:
        p = commands(load_file(root, run, f"pages-{seed}.bin"), arr)
        space, bad, robust, _, _ = edge_readings(p[i], p[j])
        time, lost, steady, _, _ = edge_readings(p[:, :-1], p[:, 1:])
        # Each shared rectangle contributes with opposite signs to its two rings.
        slip = space[:, :-1] + time[j] - space[:, 1:] - time[i]
        miss = bad[:, :-1] | bad[:, 1:] | lost[i] | lost[j]
        hard = robust[:, :-1] & robust[:, 1:] & steady[i] & steady[j]
        w = np.zeros((len(rings), p.shape[1]), dtype="i8")
        invalid = np.zeros((len(rings), p.shape[1] - 1), dtype="i8")
        degree = np.zeros_like(invalid)
        soft = invalid.copy()
        for faces, s in ((a, 1), (b, -1)):
            np.add.at(w, faces, space * s)
            np.add.at(invalid, faces, miss)
            np.add.at(degree, faces, abs(slip))
            np.add.at(soft, faces, ~hard)
        degree += abs(w[:, :-1]) + abs(w[:, 1:])
        end = np.array([last[loop].min() for loop in rings])
        valid = (np.arange(degree.shape[1]) + 5 <= end[:, None]) & (invalid == 0)
        # At each valid prism count outward nonzero faces with multiplicity.
        # A missing neighbour reached through a nonzero face censors the component.
        net = {}
        for u, t in zip(*np.nonzero(valid & (degree > 0))):
            bars = []
            if w[u, t]:
                bars.append((u, t - 1, -w[u, t]))
            if w[u, t + 1]:
                bars.append((u, t + 1, w[u, t + 1]))
            for k, s, v in incl[u]:
                if slip[k, t]:
                    bars.append((v, t, s * slip[k, t]))
            assert sum(x[2] for x in bars) == 0
            net[u, t] = bars
        visited = set()
        stats = Counter(
            dict(
                components=0,
                completePrisms=int(valid.sum()),
                unresolved=int(
                    (~valid & (np.arange(degree.shape[1]) + 5 <= end[:, None])).sum()
                ),
                censored=0,
                branch=0,
                sideOnly=0,
                complex=0,
                pairs=0,
                repeated=0,
                moving=0,
                strict=0,
                strictMoving=0,
            )
        )
        cycles = []
        for start in net:
            if start in visited:
                continue
            cells = set()
            todo = [start]
            complete = True
            simple = True
            while todo:
                f = todo.pop()
                if f in cells:
                    continue
                if f not in net:
                    complete = False
                    continue
                cells.add(f)
                if degree[f] != 2:
                    simple = False
                for u, t, s in net[f]:
                    todo.append((u, t))
            stats["components"] += 1
            visited.update(cells)
            if not complete:
                stats["censored"] += 1
                continue
            if not simple:
                stats["branch"] += 1
                continue
            cuts = defaultdict(list)
            for u, t in cells:
                if w[u, t]:
                    cuts[t + 4].append((u, w[u, t]))
            if not cuts:
                stats["sideOnly"] += 1
                continue
            if max(map(len, cuts.values())) != 2:
                stats["complex"] += 1
                continue
            rows = []
            for v, pair in sorted(cuts.items()):
                assert sorted(s for h, s in pair) == [-1, 1]
                rows.append([v] + [h for h, s in sorted(pair, key=lambda x: -x[1])])
            assert rows[-1][0] - rows[0][0] + 1 == len(rows)
            moves = sum(
                x != y for r, q in zip(rows, rows[1:]) for x, y in zip(r[1:], q[1:])
            )
            strict = all(soft[f] == 0 for f in cells)
            stats["repeated"] += int(len(rows) > 1)
            stats["pairs"] += 1
            stats["moving"] += int(moves > 0)
            stats["strict"] += int(strict)
            stats["strictMoving"] += int(strict and moves > 0)
            cycles.append(
                dict(
                    level=level,
                    seed=seed,
                    rows=rows,
                    moves=moves,
                    strict=strict,
                    cells=sorted((u, t + 4) for u, t in cells),
                )
            )
        assert stats["components"] == sum(
            stats[k] for k in ("censored", "branch", "sideOnly", "complex", "pairs")
        )
        summary.append(dict(level=level, seed=seed, counts=stats))
        yield from cycles


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("release", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    meta = release(args.release)
    summary = []
    cycles = [
        c for level in range(4) for c in runlevel(args.release, meta, level, summary)
    ]
    counts = sum((r["counts"] for r in summary), Counter())
    report = dict(
        release=meta["release"],
        manifestSha256=PIN,
        counts=counts,
        runs=summary,
        cycles=cycles,
    )
    args.out.write_text(json.dumps(report, default=int, separators=(",", ":")) + "\n")
    print(counts)


if __name__ == "__main__":
    main()
