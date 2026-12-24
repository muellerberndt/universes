"""Check selected measured pair witnesses against the published PAIR.md detector.

Run with PYTHONPATH set to the checkout directory of observer-patch-holography.
"""

import argparse
import json
from pathlib import Path
from model.candidate_laws.janus.fields import pair, cores
from surface import deliveries, load_file, chart, edges
import numpy as np


def check(root, level, seed, loops, first, last):
    meta = json.loads((root / "manifest.json").read_text())
    run = next(
        row for row in meta["runs"] if row["run"] == f"sphere-L{level}-every-journal"
    )
    rings, _, _, adj = chart(level)
    stamps, _ = deliveries(
        load_file(root, run, "journals-all.u32"), run["homes_in_this_run"], adj
    )
    raw = load_file(root, run, f"pages-{seed}.bin")
    pages = []
    for byte in raw:
        x, y, w = map(lambda b: 1 if byte & b else -1, (1, 2, 4))
        assert x * y == w
        pages.append((x, byte >> 3, y, w))
    footprint = sorted(set().union(*loops))
    rows = {
        v: {
            i: pair.commands(
                pages[3 * h + k]
                for h in np.flatnonzero(stamps[i] <= v - 4)
                for k in range(3)
            )
            for i in footprint
        }
        for v in range(first - 1, last + 2)
        if v >= 4
    }
    receipts = []
    for loop in loops:
        assert loop in rings
        degree = {}
        counts = {}
        for v, row in rows.items():
            try:
                degree[v] = sum(pair.crossing(row[i], row[j]) for i, j in edges(loop))
            except ValueError:
                degree[v] = None
            if first <= v <= last:
                try:
                    counts[v] = sorted(cores.possible_counts([row[i] for i in loop]))
                except ValueError as ex:
                    counts[v] = str(ex)
        receipts.append(dict(loop=loop, degree=degree, simpleZeros=counts))
    sides = sorted(set(tuple(sorted(edge)) for loop in loops for edge in edges(loop)))
    status = {}
    for v in range(first, last):
        status[v] = [
            list(edge)
            for edge in sides
            if pair.clear_hull(tuple(rows[t][i] for t in (v, v + 1) for i in edge))
        ]
    return dict(
        run=run["run"],
        seed=seed,
        first=first,
        last=last,
        receipts=receipts,
        contacts=len(sides),
        protected=status,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("release", type=Path)
    parser.add_argument("--out", type=Path, default=Path("examples.json"))
    args = parser.parse_args()
    single = check(args.release, 3, 321, [[101, 103, 102, 108, 111, 109]], 7, 10)
    loop = single["receipts"][0]
    assert [loop["degree"][v] for v in range(6, 12)] == [1, -1, -1, -1, -1, 1]
    assert all(loop["simpleZeros"][v] == [(0, 1)] for v in range(7, 11))
    assert all(len(single["protected"][v]) == 6 for v in range(7, 10))
    args.out.with_name("core420.json").write_text(json.dumps(single, indent=2) + "\n")
    cases = [
        check(
            args.release,
            2,
            321,
            [[49, 60, 54, 73, 78, 66], [48, 51, 49, 66, 67, 64]],
            12,
            13,
        ),
        check(
            args.release,
            2,
            881,
            [[160, 176, 179, 177, 162, 163], [177, 179, 178, 190, 191, 188]],
            8,
            9,
        ),
        check(
            args.release,
            2,
            321,
            [[8, 88, 91, 89, 10, 11], [89, 91, 90, 93, 95, 94]],
            5,
            8,
        ),
    ]
    args.out.write_text(json.dumps(cases, indent=2) + "\n")
