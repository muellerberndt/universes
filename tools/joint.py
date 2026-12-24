"""Test for a common zero anywhere in any permitted triangulation at each reading."""

from cubic import certify, form, decode, verified, read_journals, channels, totals, pair
from itertools import combinations, combinations_with_replacement
from pathlib import Path
import json
import sys


def clear(p, q, r, remaining=12):
    if pair.separated((p, q, r)):
        return 0
    coeff = [form(*args) for args in combinations_with_replacement((p, q, r), 3)]
    if any(
        len(signs := {pair.sign(v[k : k + 2]) for v in coeff}) == 1 and 0 not in signs
        for k in (0, 2)
    ):
        return 0
    if remaining == 0:
        return None
    a, b, c = pair.plus(p, q), pair.plus(q, r), pair.plus(r, p)
    levels = []
    for tri in (
        (pair.plus(p, p), a, c),
        (a, pair.plus(q, q), b),
        (c, b, pair.plus(r, r)),
        (a, b, c),
    ):
        depth = clear(*tri, remaining - 1)
        if depth is None:
            return None
        levels.append(depth + 1)
    return max(levels)


def audit(data, books, small):
    certify()
    records = json.loads((data / "cubic.json").read_text())["protected"]
    runs = json.loads((data / "full-rings.json").read_text())["runs"]
    manifest = json.loads((small / "manifest.json").read_text())
    r = next(r for r in manifest["runs"] if r["run"] == "sphere-L3-every-journal")
    starts = read_journals(verified(small, r, "journals-all.u32"), 1280)
    obs = totals(starts, channels(verified(small, r, "pages-321.bin"), 1280))
    for e in records:
        name, h, seed, t = e["run"], e["home"], e["seed"], e["v"] - 4
        if name == r["run"]:
            rows = obs[e["ring"], t, 1:].tolist()
        else:
            group = next(
                item for item in runs if item["run"] == name and item["seed"] == seed
            )
            c = next(a for a in group["stars"] if a["home"] == h)
            visits = {a for ring in c["history"] for a in ring["ring"]}
            tab = decode(
                (books / f"{name}-{h}.bin").read_bytes(), h, c["measurements"], visits
            )
            slot = [321, 881, 20261224].index(seed)
            rows = [tab[i][t, slot, 2:].tolist() for i in e["ring"]]
        points = [(tuple(q[:12]), tuple(q[12:])) for q in rows]
        result = [clear(*tri) for tri in combinations(points, 3)]
        e.update(
            triangles=len(result),
            unresolved=result.count(None),
            maxDepth=max(x for x in result if x is not None),
        )
        print(name, e["v"], e["unresolved"], e["maxDepth"], file=sys.stderr, flush=True)
    return records


if __name__ == "__main__":
    if not __debug__:
        raise ValueError("Use assertions")
    print(json.dumps(audit(*map(Path, sys.argv[1:])), separators=(",", ":")))
