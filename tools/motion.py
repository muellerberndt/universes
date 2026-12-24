"""Read paths of signed scalar extrema. Requires scalar.py alongside or in ../scalar/.
Run python motion.py path/to/release > motion.json on Python 3.10+.
"""

from collections import Counter
from hashlib import sha256
from itertools import accumulate
from pathlib import Path
import json
import sys

if not Path(__file__).with_name("scalar.py").is_file():
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scalar"))
from scalar import checked, decisions, journals, peak


def paths(field, neighbours):
    # Rows are compared only until the first missing record of each quartet.
    signs = [
        [peak(z) for z in zip(field[h], *(field[p] for p in peers))]
        for h, peers in enumerate(neighbours)
    ]
    events = sorted(
        (v, h) for h, row in enumerate(signs) for v, s in enumerate(row) if s
    )
    candidates = [[h] + list(peers) for h, peers in enumerate(neighbours)]

    def available(h, t):
        return 0 <= t < len(signs[h])

    def peers(h, v, t):
        return [
            p for p in candidates[h] if available(p, t) and signs[p][t] == signs[h][v]
        ]

    nxt = {(v, h): peers(h, v, v + 1) for v, h in events}
    prev = {(v, h): peers(h, v, v - 1) for v, h in events}
    edges = []
    predecessors = {"any": {}, "isolated": {}, "moving": {}}
    possible = [
        nxt[v, h] for v, h in events if all(available(p, v + 1) for p in candidates[h])
    ]
    for v, h in events:
        for p in nxt[v, h]:
            assert h in prev[v + 1, p]
            # No absent alternative can create apparent uniqueness.
            complete = all(available(a, v + 1) for a in candidates[h]) and all(
                available(a, v) for a in candidates[p]
            )
            certain = complete and len(nxt[v, h]) == len(prev[v + 1, p]) == 1
            edges.append((complete, certain, h != p))
            for name, eligible in [
                ("any", True),
                ("isolated", certain),
                ("moving", certain and h != p),
            ]:
                if eligible:
                    predecessors[name].setdefault((v + 1, p), []).append(h)

    def best(table):
        optimum = {}
        for v, h in events:
            choices = [(1, 0, (h,))]
            for p in table.get((v, h), []):
                k, m, route = optimum[v - 1, p]
                choices.append((k + 1, m + int(h != p), route + (h,)))
            optimum[v, h] = max(choices)
        (end, h), (length, moves, route) = max(
            optimum.items(), key=lambda pair: pair[1]
        )
        start = end + 1 - length
        return dict(
            length=length,
            moves=moves,
            start=start + 4,
            end=end + 4,
            homes=list(route),
            sign=signs[h][end],
            values=[field[p][v] for v, p in enumerate(route, start)],
            branches=sum(len(nxt[v, p]) > 1 for v, p in enumerate(route[:-1], start)),
            merges=sum(len(prev[v, p]) > 1 for v, p in enumerate(route[1:], start + 1)),
        )

    lengths = Counter()
    successors = {(v - 1, p[0]): h for (v, h), p in predecessors["isolated"].items()}
    for v, h in events:
        if (v, h) in predecessors["isolated"]:
            continue
        length = 1
        while (v, h) in successors:
            h = successors[v, h]
            v += 1
            length += 1
        lengths[length] += 1
    assert sum(k * n for k, n in lengths.items()) == len(events)
    assert sum(n * (k - 1) for k, n in lengths.items()) == len(successors)
    results = {name: best(table) for name, table in predecessors.items()}
    assert results["isolated"]["length"] == max(lengths)
    return dict(
        events=len(events),
        links=len(edges),
        complete=sum(c for c, _, _ in edges),
        ambiguous=sum(c and not i for c, i, _ in edges),
        isolatedLinks=len(successors),
        movingLinks=sum(i and m for _, i, m in edges),
        eligible=len(possible),
        forks=sum(len(choices) > 1 for choices in possible),
        successorHistogram=dict(sorted(Counter(map(len, possible)).items())),
        isolatedHistogram=dict(sorted(lengths.items())),
        **results,
    )


def main(root):
    if not __debug__:
        raise RuntimeError("Enable assertions")
    raw = (root / "manifest.json").read_bytes()
    manifest = json.loads(raw)
    assert manifest["release"] == "20261224-janus-v1"
    runs = []
    for level in range(4):
        name = f"sphere-L{level}-every-journal"
        rec = next(row for row in manifest["runs"] if row["run"] == name)
        assert rec["settled"] and json.loads(checked(root, rec, "check.json"))["ok"]
        arrivals, nbr = journals(root, rec)
        for seed in rec["seeds"]:
            marks = decisions(
                checked(root, rec, f"pages-{seed['seed']}.bin"),
                len(arrivals),
                seed["disagreements"],
            )
            increments = [
                [sum(marks[i] for i in new) for new in row] for row in arrivals
            ]
            sums = [list(accumulate(row)) for row in increments]
            assert all(row[-1] == sum(marks) for row in sums)
            runs.append(
                dict(
                    run=name,
                    level=level,
                    seed=seed["seed"],
                    homes=len(nbr),
                    **paths(sums, nbr),
                    fresh=paths(increments, nbr),
                )
            )
    return dict(
        release=manifest["release"], manifest_sha256=sha256(raw).hexdigest(), runs=runs
    )


if __name__ == "__main__":
    print(json.dumps(main(Path(sys.argv[1])), separators=(",", ":")))
