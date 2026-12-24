"""Verify every protected interval on retained full_rings.py --save outputs.

The inputs are the published full-ring analysis and C++ bin sums.
This step only checks the field detector. It does not independently derive
the reconstruction chart. Put the public Janus source checkout on PYTHONPATH.
"""

import argparse
import json
from pathlib import Path

from model.candidate_laws.janus.fields import cores, pair
from full_rings import decode


def measure(row, book, slot):
    times = sorted(set(row["clear"]) | {v + 1 for v in row["clear"]})
    points = {}
    counts = {}
    for v in times:
        p = []
        for h in row["ring"]:
            entries = book[h][v - 4, slot, 2:].tolist()
            p.append((tuple(entries[:12]), tuple(entries[12:])))
        k = sum(pair.crossing(a, b) for a, b in pair.edges(p))
        assert k == row["w"][v - 4]
        points[v] = p
        try:
            counts[v] = sorted(cores.possible_counts(p))
            assert all(a - b == k for a, b in counts[v])
        except ValueError as e:
            counts[v] = dict(unresolved=str(e))
    for v in row["clear"]:
        assert row["w"][v - 4] == row["w"][v - 3]
        for side in pair.edges(list(range(len(row["ring"])))):
            assert pair.clear_hull(
                tuple(points[t][i] for t in (v, v + 1) for i in side)
            )
    return dict(ring=row["ring"], clear=row["clear"], counts=counts)


def verify(report, books):
    doc = json.loads(report.read_bytes())
    cases = []
    for run in doc["runs"]:
        name, seed = run["run"], run["seed"]
        slot = (321, 881, 20261224).index(seed)
        for star in run["stars"]:
            if not star["protected"]:
                continue
            home = star["home"]
            binary = (books / f"{name}-{home}.bin").read_bytes()
            visits = {h for r in star["history"] for h in r["ring"]}
            book = decode(binary, home, star["measurements"], visits)
            for row in star["history"]:
                if row["clear"]:
                    cases.append(
                        dict(run=name, seed=seed, home=home, **measure(row, book, slot))
                    )
    endpoints = [item for c in cases for item in c["counts"].values()]
    n = sum(len(c["clear"]) for c in cases)
    assert n == doc["totals"]["protected"]
    return dict(
        intervals=n,
        endpoints=len(endpoints),
        unique=sum(e in ([(1, 0)], [(0, 1)]) for e in endpoints),
        unresolved=sum(isinstance(e, dict) for e in endpoints),
        cases=cases,
    )


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Use enabled assertions")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("report", type=Path)
    parser.add_argument("books", type=Path)
    parser.add_argument("--out", type=Path, default=Path("full-ring-cores.json"))
    args = parser.parse_args()
    result = verify(args.report, args.books)
    args.out.write_text(json.dumps(result, separators=(",", ":")) + "\n")
    print({k: v for k, v in result.items() if k != "cases"})
