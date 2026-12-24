"""Janus v1. Compare the detectors on the same recorded events.

Run with the Janus checkout on PYTHONPATH:
python tools/candidate_tests.py RELEASE > data/candidate-tests.json
"""

from collections import Counter
from hashlib import sha256
from itertools import combinations
from pathlib import Path
import json
import sys
import numpy as np

from cubic import compare, certify, pair
from curved import channels, read_journals, totals, verified
from download import PIN
from joint import clear
from model.candidate_laws.janus.fields import cores

DATA = Path(__file__).resolve().parents[1] / "data"


def load(name):
    data = json.loads((DATA / (name + ".json")).read_bytes())
    assert data.get("manifestSha256", PIN) == PIN
    return data


def commands(values):
    return [(tuple(col[1:13]), tuple(col[13:])) for col in values.tolist()]


def degree(points):
    try:
        return sum(pair.crossing(p, q) for p, q in pair.edges(points))
    except ValueError:
        return None


def boundary(samples):
    for p, q in zip(samples, samples[1:]):
        for i, j in pair.edges(list(range(len(p)))):
            if not pair.clear_hull((p[i], p[j], q[i], q[j])):
                return False
    return True


def core_count(points):
    try:
        return sorted(cores.possible_counts(points))
    except ValueError:
        return None


def screen(root):
    raw = (root / "manifest.json").read_bytes()
    assert sha256(raw).hexdigest() == PIN
    manifest = json.loads(raw)
    certify()
    cases = [r for r in load("recurrence")["tracks"] if r["one"]]
    rows = []
    for level in range(4):
        name = f"sphere-L{level}-every-journal"
        run = next(r for r in manifest["runs"] if r["run"] == name)
        n = run["homes_in_this_run"]
        arrival = read_journals(verified(root, run, "journals-all.u32"), n)
        for seed in manifest["seeds"]:
            rings = load(f"map-L{level}-{seed}")["rings"]
            source = channels(verified(root, run, f"pages-{seed}.bin"), n)
            sums = totals(arrival, source)
            for case in cases:
                if (case["level"], case["seed"]) != (level, seed):
                    continue
                ring = rings[case["loop"]]
                values = []
                subsets = {"fresh": [], "newToLoop": []}
                used = set()
                for v in range(case["first"], case["last"] + 1):
                    t = v - 4
                    batch = arrival[ring]
                    assert (batch.max(1) >= t).all()
                    obs = sums[ring, t]
                    points = commands(obs)
                    assert degree(points) == case["w"]
                    # Check all triangle choices without adding new vertices.
                    tests = [clear(*triangle) for triangle in combinations(points, 3)]
                    cubic = compare(obs[:, 1:].tolist(), case["w"])
                    # Local additions and the subset which is new to everyone
                    # on this loop. Recompute the detector on each subset.
                    added = (batch == t).astype("i8")
                    unseen = added * (batch.min(0) >= t)
                    fresh = added @ source
                    assert np.array_equal(fresh, obs - (sums[ring, t - 1] if t else 0))
                    novel = unseen @ source
                    authors = set(np.flatnonzero(unseen.any(0)).tolist())
                    assert not used.intersection(authors)
                    used.update(authors)
                    subsets["fresh"].append(commands(fresh))
                    subsets["newToLoop"].append(commands(novel))
                    values.append(
                        dict(
                            v=v,
                            cubic=cubic,
                            triangles=len(tests),
                            undecided=tests.count(None),
                            fresh=degree(commands(fresh)),
                            newToLoop=degree(commands(novel)),
                            newAuthors=int(unseen.any(0).sum()),
                            newAtAll=bool(unseen.any(1).all()),
                        )
                    )
                checks = {}
                for key, points in subsets.items():
                    if all(x[key] == case["w"] for x in values):
                        checks[key] = {
                            "clear": boundary(points),
                            "sideDegrees": [
                                [
                                    degree([a[i], a[j], b[j], b[i]])
                                    for i, j in pair.edges(list(range(len(a))))
                                ]
                                for a, b in zip(points, points[1:])
                            ],
                            "cores": [core_count(p) for p in points],
                        }
                rows.append(
                    {
                        **{
                            k: case[k]
                            for k in ("level", "seed", "loop", "first", "last", "w")
                        },
                        "readings": values,
                        "checks": checks,
                    }
                )
        print(name, len(rows), file=sys.stderr, flush=True)
    assert len(cases) == len(rows)
    all_points = [v for r in rows for v in r["readings"]]
    out = dict(
        tracks=len(rows),
        samples=len(all_points),
        triangles=sum(v["triangles"] for v in all_points),
        undecided=sum(v["undecided"] for v in all_points),
        cubic=Counter(str(v["cubic"]) for v in all_points),
        allCubicZero=sum(all(v["cubic"] == 0 for v in r["readings"]) for r in rows),
    )
    for key in ["fresh", "newToLoop"]:

        def status(r):
            values = [t[key] for t in r["readings"]]
            if any(x not in (None, r["w"]) for x in values):
                return "different"
            if None in values:
                return "unresolved"
            return "same"

        out[key] = Counter(status(r) for r in rows)
    out["both"] = sum(len(r["checks"]) == 2 for r in rows)
    out["clear"] = {
        key: sum(r["checks"].get(key, {}).get("clear", False) for r in rows)
        for key in ("fresh", "newToLoop")
    }
    return out, rows


def central():
    # Derive the two totals from each selected endpoint, with the same
    # authors and delivery cuts as early_controls.py. A common linear
    # detector with a shared relative gain r would annihilate every
    # row U6 - r U5, so every 2x2 minor must vanish at that r.
    tables = load("controls")
    endpoints = load("continuation")
    assert (
        tables["earlySha256"]
        == endpoints["earlySha256"]
        == sha256((DATA / "early.json").read_bytes()).hexdigest()
    )
    selected = []
    for row in endpoints["links"]:
        if not row.get("bilinear"):
            continue
        (match,) = [
            p
            for p in tables["links"]
            if row["run"] in p["runs"]
            and all(row[k] == p[k] for k in ("seed", "start", "end"))
        ]
        selected.append(
            {
                **{k: row[k] for k in ("seed", "start", "end")},
                "central": match["central"],
            }
        )

    def det(x, y):
        return x[0] * y[1] - x[1] * y[0]

    coeff = []
    for x, y in combinations(selected, 2):
        a, b = x["central"]
        c, d = y["central"]
        coeff.append([det(b, d), -det(a, d) - det(b, c), det(a, c)])
    assert len(coeff) == 3
    # If the three coefficients rows span R^3 the minors cannot all
    # vanish at any common (1,r,r^2).
    a, b, c = coeff
    determinant = sum(
        a[k] * det(b[k + 1 :] + b[:k], c[k + 1 :] + c[:k]) for k in range(3)
    )
    assert determinant
    return dict(links=selected, minors=coeff, determinant=determinant)


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Keep assertions enabled")
    centre = central()
    stats, table = screen(Path(sys.argv[1]))
    print(stats, centre, file=sys.stderr)
    print(
        json.dumps(
            dict(manifestSha256=PIN, central=centre, summary=stats, tracks=table),
            separators=(",", ":"),
        )
    )
