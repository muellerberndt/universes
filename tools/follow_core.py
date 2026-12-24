"""Recheck the longest joined transfers directly from delivered Janus pages."""

from collections import Counter
from functools import cache
from fractions import Fraction
from itertools import permutations
from hashlib import sha256
import json
from pathlib import Path
import sys
import numpy as np

from model.candidate_laws.janus.fields import cores, pair
from continuation import separated_side
from pair_cycles import PIN, release
from surface import load_file, deliveries, chart

DATA = Path(__file__).resolve().parents[1] / "data"


def paths():
    transfers = json.loads((DATA / "core-transfers.json").read_bytes())
    stays = json.loads((DATA / "recurrence.json").read_bytes())
    assert transfers["manifestSha256"] == stays["manifestSha256"] == PIN
    for run in transfers["runs"]:
        ls = run["level"], run["seed"]
        links = {
            (x["version"], x["origin"], x["target"], x["sign"])
            for x in run["transfers"]
        }
        links.update(
            (t, x["loop"], x["loop"], x["w"])
            for x in stays["tracks"]
            if (x["level"], x["seed"]) == ls and x["one"]
            for t in range(x["first"], x["last"])
        )

        def extend(t, seq, sign):
            targets = sorted(
                v for j, u, v, q in links if j == t and u == seq[-1] and q == sign
            )
            if not targets and len(set(seq)) > 1:
                yield [*ls, t + 1 - len(seq), sign, seq]
            for v in targets:
                yield from extend(t + 1, seq + [v], sign)

        for t, u, v, s in sorted(links):
            if not any(j == t - 1 and b == u and q == s for j, _, b, q in links):
                yield from extend(t + 1, [u, v], s)


def check(root, run, lead, seeds):
    level, seed, first, sign, seq = lead
    rings, _, _, adj = chart(level)
    stamp, last = deliveries(load_file(root, run, "journals-all.u32"), len(adj), adj)
    homes = sorted({h for loop in seq for h in rings[loop]})
    replies = {}
    for tag in seeds:
        pages = []
        for b in load_file(root, run, f"pages-{tag}.bin"):
            x, y, w = [1 if b & i else -1 for i in (1, 2, 4)]
            assert x * y == w and b >> 3 < 12
            pages.append((x, b >> 3, y, w))
        replies[tag] = pages

    @cache
    def record(tag, h, t, fresh):
        assert 4 <= t <= last[h]
        mask = (stamp[h] == t - 4) if fresh else (stamp[h] <= t - 4)
        return pair.commands(
            replies[tag][3 * i + k] for i in np.flatnonzero(mask) for k in range(3)
        )

    @cache
    def outside(p, q, r, s):
        return separated_side([p, q, r, s])

    @cache
    def inspect(nodes, target):
        try:
            degree = sum(pair.crossing(a, b) for a, b in pair.edges(nodes))
            if degree != target:
                return "index"
            if cores.possible_counts(nodes) != {(max(target, 0), max(-target, 0))}:
                return "multiple"
        except ValueError:
            return "unresolved"
        return "pass"

    def follow(tag, offset=0, shifted=None, fresh=False):
        def at(i, t):
            return record(tag, i, t + (offset if shifted in (None, i) else 0), fresh)

        for t, (u, v) in enumerate(zip(seq, seq[1:]), first):
            edges = {e for f in {u, v} for e in pair.edges(rings[f])}
            for f in sorted({u, v}):
                for tt, active in ((t, u), (t + 1, v)):
                    status = inspect(
                        tuple(at(i, tt) for i in rings[f]), sign if f == active else 0
                    )
                    if status != "pass":
                        return status
            for i, j in sorted(edges):
                if (j, i) not in edges and not outside(
                    at(i, t), at(j, t), at(j, t + 1), at(i, t + 1)
                ):
                    return "boundary"
        return "pass"

    @cache
    def mean(h, t):
        # Three nonconstant Walsh coordinates of the empirical sign-pair law.
        pages = [
            replies[seed][3 * i + k]
            for i in np.flatnonzero(stamp[h] <= t - 4)
            for k in range(3)
        ]
        return tuple(Fraction(sum(p[j] for p in pages), len(pages)) for j in (0, 2, 3))

    def count_means(group, t):
        return [sum(mean(h, t)[j] for h in group) / len(group) for j in range(3)]

    def rank_test(rows):
        assert len(rows) == 4
        m = [[x - y for x, y in zip(row, rows[0])] for row in rows[1:]]
        det = 0
        for p in permutations(range(3)):
            inv = sum(p[i] > p[j] for i in range(3) for j in range(i + 1, 3))
            det += (-1) ** inv * m[0][p[0]] * m[1][p[1]] * m[2][p[2]]
        return dict(rows=[list(map(str, row)) for row in rows], determinant=str(det))

    local = []
    contrast = []
    reference = {}
    for t, f in enumerate(seq, first):
        ring = rings[f]
        ref = []
        for h in ring:
            (outside_home,) = adj[h].difference(ring)
            ref.append(outside_home)
        reference[f] = ref
        local.append(count_means(ring, t))
        contrast.append([x - y for x, y in zip(local[-1], count_means(ref, t))])
    assert follow(seed) == "pass"
    shifts = [[i, dt, follow(seed, dt, i)] for i in homes for dt in (-1, 1)]
    return dict(
        level=level,
        seed=seed,
        first=first,
        sign=sign,
        loops=seq,
        rings={i: rings[i] for i in seq},
        clockChanges=shifts,
        references=reference,
        local=rank_test(local),
        contrast=rank_test(contrast),
        counts=Counter(x[-1] for x in shifts),
        otherSeeds={s: follow(s) for s in seeds if s != seed},
        freshOnly=follow(seed, fresh=True),
        allEarlier=follow(seed, -1),
        allLater=follow(seed, 1),
    )


def main(root):
    meta = release(root)
    chains = list(paths())
    longest = max(len(x[-1]) for x in chains)
    reports = []
    for lead in chains:
        if len(lead[-1]) == longest:
            (run,) = [
                r
                for r in meta["runs"]
                if r["run"] == f"sphere-L{lead[0]}-every-journal"
            ]
            reports.append(check(root, run, lead, meta["seeds"]))
    print(
        json.dumps(
            dict(
                manifestSha256=PIN,
                inputs={
                    name: sha256((DATA / name).read_bytes()).hexdigest()
                    for name in ["core-transfers.json", "recurrence.json"]
                },
                lengths=Counter(len(x[-1]) for x in chains),
                longest=reports,
                chains=chains,
            ),
            separators=(",", ":"),
        )
    )


if __name__ == "__main__":
    main(Path(sys.argv[1]))
