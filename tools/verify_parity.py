"""Independent parity on published records against the existing OPH detector."""

import json
import pathlib
import sys

import surface as s
import numpy as np
from model.candidate_laws.janus.fields import pair as p
from model.archived_laws.hinge.screen import Screen


def check(root):
    manifest = json.loads((root / "manifest.json").read_text())
    results = []
    for level in range(4):
        meta = next(
            row
            for row in manifest["runs"]
            if row["run"] == f"sphere-L{level}-every-journal"
        )
        n = meta["homes_in_this_run"]
        loops, pairs, contacts, adj = s.chart(level)
        screen = Screen(level)
        for loop in loops:
            for (i, j), k in zip(s.edges(loop), loop[2:] + loop[:2]):
                assert screen.across[j][(list(screen.across[j]).index(i) + 1) % 3] == k
        arrival, last = s.deliveries(
            s.load_file(root, meta, "journals-all.u32"), n, adj
        )
        for seed in manifest["seeds"]:
            raw = s.load_file(root, meta, f"pages-{seed}.bin")
            pages = []
            for byte in raw:
                x, y, w = map(lambda b: 1 if byte & b else -1, (1, 2, 4))
                pages.append((x, byte >> 3, y, w))
            ours = s.commands(raw, arrival)
            deg = s.windings(ours, last, pairs, contacts, loops)
            checks = 0
            for t in range(ours.shape[1]):
                if n > 100 and t not in (0, 1, 2, 3, 4, 5, 6, 7, 8):
                    continue
                if n > 100:
                    chosen = loops[:25] + loops[25::29]
                else:
                    chosen = loops
                needed = set(sum(chosen, []))
                cluster = {
                    i: p.commands(
                        pages[3 * h + k]
                        for h in np.flatnonzero(arrival[i] <= t)
                        for k in range(3)
                    )
                    for i in needed
                }
                for loop in chosen:
                    if min(last[loop]) < t + 4:
                        continue
                    try:
                        index = sum(
                            p.crossing(cluster[i], cluster[j])
                            for i, j in p.edges(tuple(loop))
                        )
                        reverse = sum(
                            p.crossing(cluster[i], cluster[j])
                            for i, j in p.edges(tuple(reversed(loop)))
                        )
                        assert index == -reverse
                    except ValueError:
                        index = s.UNRESOLVED
                    assert deg[loops.index(loop), t] == index
                    checks += 1
            results.append([level, seed, checks])
            print(results[-1], flush=True)
    print("TOTAL", sum(r[2] for r in results))


if __name__ == "__main__":
    check(pathlib.Path(sys.argv[1]))
