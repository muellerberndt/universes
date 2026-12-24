"""Check the v1 early survey using exact OPH port sums.

From the site root with the OPH checkout on PYTHONPATH, run
    python tools/early_controls.py RAW RECORDS
where RECORDS is the directory of hit lists emitted by early.py.
Book versions are local updates. These are reconstructions under the same
contact and delivery assumptions as early.py. Relabeling seeds, removing
authors or restricting a book to new arrivals are detector controls only.
"""

import argparse
from hashlib import sha256
from itertools import combinations
import json
from pathlib import Path

import numpy as np
from model.candidate_laws.janus.fields import pair

from cubic import certify, form, turns
from download import PIN, verify
from early import SEEDS, ball, neighbours
from rectangles import across


def read(codes):
    """Independent integer test. Norm coefficients denote r + s/sqrt(5)."""
    a, b = pair.commands(
        (2 * (n & 1) - 1, n >> 3, (n & 2) - 1, (n & 4) // 2 - 1)
        for n in codes.tobytes()
    )
    x, y = pair.project(a), pair.project(b)

    def bilinear(u, v, projection):
        # 4 P3 and 12 P8 = 12 I - J - 3 (4 P3).
        r = sum(i * j[1] for i, j in zip(u, projection))
        s = sum(i * j[0] for i, j in zip(u, projection))
        dot = sum(i * j for i, j in zip(u, v))
        return (r, s), (12 * dot - sum(u) * sum(v) - 3 * r, -3 * s)

    xx, yy, xy = bilinear(a, a, x), bilinear(b, b, y), bilinear(a, b, y)
    mask = sum(1 << k for k in (0, 1) if xx[k] == yy[k] != (0, 0) and xy[k] == (0, 0))
    assert bool(mask & 1) == (
        pair.polar((a, b), (a, b)) == ((0, 0), (0, 0)) and xx[0] != (0, 0)
    )
    return mask, (a, b), xx


def central(p):
    return [sum(z) for z in p]


def triple_check(name, case, pages, depth):
    s, i, v = case["seed"], case["home"], case["v"]
    ids = ball(depth, i, v)
    codes = pages[s][ids]
    assert ids == case["authors"] and codes.ravel().tolist() == case["pages"]
    mask, point, norms = read(codes)
    assert mask == 3 and not any(form(point, point, point))
    assert point == (tuple(case["X"]), tuple(case["Y"]))
    assert norms == (tuple(case["norm3"]), tuple(case["norm8"]))

    # Bits 0 and 1 represent nonzero rank-three and rank-eight quadratic
    # hits. Bit 2 tests the cubic only when both quadratic tests pass.
    def status(data):
        m, p, _ = read(data)
        return m + 4 * int(m == 3 and not any(form(p, p, p)))

    # One deletion changes page parity, so also remove pairs and exchange
    # one author's whole seal for its counterpart in another released seed.
    removed = [status(np.delete(codes, k, axis=0)) for k in range(len(ids))]
    pairs = [
        status(np.delete(codes, ks, axis=0)) for ks in combinations(range(len(ids)), 2)
    ]
    replaced = []
    for t in SEEDS:
        if t == s:
            continue
        for k, h in enumerate(ids):
            alt = codes.copy()
            alt[k] = pages[t][h]
            replaced.append(status(alt))
    return dict(
        run=name,
        seed=s,
        home=i,
        v=v,
        central=central(point),
        removeOne=removed,
        removeTwo=pairs,
        replaceOne=replaced,
    )


def link_check(link, pages, depth):
    s, i, j = link["seed"], link["start"], link["end"]
    first, later = ball(depth, i, 5), ball(depth, j, 6)
    added = sorted(set(later) - set(first))
    assert first == link["first"] and added == link["added"] and set(first) < set(later)

    def mask(t, ids):
        return read(pages[t][ids])[0]

    m, p, n = read(pages[s][first])
    k, q, o = read(pages[s][later])
    assert m & k & 1 and link["norm"] == [list(n[0]), list(o[0])]
    left, right = [tuple(map(pair.project, pt)) for pt in (p, q)]
    fitted = [
        r
        for r, g in enumerate(turns)
        if tuple(tuple(z[h] for h in g) for z in left) == right
    ]
    assert fitted == link["rotations"] and mask(s, added) == link["fresh"]
    # Added relative to the source book differs from the recipient's new
    # arrivals when the two receivers are neighbours.
    arrivals = [set(first) - {i}, set(later) - set(ball(depth, j, 5))]
    return dict(
        seed=s,
        start=i,
        end=j,
        norm=link["norm"],
        central=[central(p), central(q)],
        unchanged=left == right,
        rotations=fitted,
        addedMask=link["fresh"],
        line=link["line"],
        arrivalMasks=[mask(s, sorted(ids)) for ids in arrivals],
        arrivalOverlap=len(set.intersection(*arrivals)),
        alternateMasks=[[mask(t, first), mask(t, later)] for t in SEEDS if t != s],
    )


def compare(matrix):
    # Each start seed is paired with a different endpoint seed in each
    # cyclic shift. Neither the six cells nor the run levels are iid trials.
    shifts = [sum(int(matrix[i, (i + k) % 3]) for i in range(3)) for k in range(3)]
    return dict(matrix=matrix.tolist(), matched=shifts[0], crossed=shifts[1:])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("raw", type=Path)
    parser.add_argument("records", type=Path)
    parser.add_argument("--out", type=Path, default=Path("data/controls.json"))
    args = parser.parse_args()
    if not __debug__:
        raise RuntimeError("Keep assertions enabled")
    manifest = Path("data/manifest.json").read_bytes()
    survey = Path("data/early.json").read_bytes()
    early = json.loads(survey)
    assert sha256(manifest).hexdigest() == early["manifestSha256"] == PIN
    assert early["seeds"] == SEEDS
    meta = {r["run"]: r for r in json.loads(manifest)["runs"]}
    certify()
    joint, links, triple = set(), {}, []
    raw = np.zeros((3, 3), dtype=int)
    distinct = np.zeros_like(raw)
    seen = set()
    total = both = zero = 0
    for run in early["runs"]:
        name = run["run"]
        source = meta[name]
        depth = source["depth"] or source["level"]
        path = args.records / (name + ".txt")
        assert sha256(path.read_bytes()).hexdigest() == run["receipt"]
        pages = {}
        files = {f["name"]: f for f in source["files"]}
        for s in SEEDS:
            f = args.raw / name / f"pages-{s}.bin"
            assert verify(f, files[f.name])
            pages[s] = np.memmap(f, dtype="u1", mode="r").reshape(-1, 3)
        rows = np.loadtxt(path, skiprows=1, dtype="i8", ndmin=2).tolist()
        hits = {(s, i, v): m for s, i, v, m in rows}
        assert len(hits) == len(rows)
        total += len(rows)
        matrix = np.zeros_like(raw)
        matched = {(a["seed"], a["start"], a["end"]): a for a in run["links"]}
        cases = {(a["seed"], a["home"], a["v"]): a for a in run["triple"]}
        for seq, (s, i, v, m) in enumerate(rows):
            if seq % 2048 == 0:
                across.cache_clear()
            ids = ball(depth, i, v)
            codes = pages[s][ids]
            mask, p, _ = read(codes)
            assert m == mask
            key = (s, tuple(ids), codes.tobytes())
            if m == 3:
                both += 1
                zero += int(central(p) == [0, 0])
                joint.add(key)
                if not any(form(p, p, p)):
                    triple.append(
                        triple_check(name, cases.pop((s, i, v)), pages, depth)
                    )
            if not m & 1 or v != 5:
                continue
            for j in [i, *neighbours(depth, i)]:
                for t in SEEDS:
                    if not hits.get((t, j, 6), 0) & 1:
                        continue
                    a, b = SEEDS.index(s), SEEDS.index(t)
                    matrix[a, b] += 1
                    dest = ball(depth, j, 6)
                    pair_key = (key, t, tuple(dest), pages[t][dest].tobytes())
                    if pair_key not in seen:
                        seen.add(pair_key)
                        distinct[a, b] += 1
                    if s == t:
                        data = link_check(matched.pop((s, i, j)), pages, depth)
                        link = links.setdefault(pair_key, dict(runs=[], **data))
                        assert all(link[k] == v0 for k, v0 in data.items())
                        link["runs"].append(name)
        assert not matched and not cases
        assert matrix.tolist() == run["crossSeed"]
        raw += matrix
        print(name, len(rows), len(joint), len(links), len(triple), flush=True)
    values = list(links.values())
    assert len(values) == np.trace(distinct)

    def equal(p):
        return p[0] == p[1]

    alternate = [m for a in values for m in a["alternateMasks"]]
    summary = dict(
        checked=total,
        both=both,
        bothCentralZero=zero,
        distinctBoth=len(joint),
        triple=len(triple),
        rawLinks=int(np.trace(raw)),
        links=len(values),
        sameHome=sum(a["start"] == a["end"] for a in values),
        sameNorm=sum(equal(a["norm"]) for a in values),
        sameCentral=sum(equal(a["central"]) for a in values),
        sameNormAndCentral=sum(
            equal(a["central"]) and equal(a["norm"]) for a in values
        ),
        unchanged=sum(a["unchanged"] for a in values),
        rotated=sum(bool(a["rotations"]) for a in values),
        addedRank3=sum(a["addedMask"] & 1 for a in values),
        lines=sum(a["line"] for a in values),
        arrivalHits=sum(bool(m) for a in values for m in a["arrivalMasks"]),
        alternatePairs=len(alternate),
        alternateHits=sum(any(m) for m in alternate),
    )
    controls = {
        key: dict(
            tests=len(status),
            triple=status.count(7),
            both=sum((m & 3) == 3 for m in status),
        )
        for key in ["removeOne", "removeTwo", "replaceOne"]
        for status in [[m for x in triple for m in x[key]]]
    }
    out = dict(
        manifestSha256=PIN,
        earlySha256=sha256(survey).hexdigest(),
        seeds=SEEDS,
        summary=summary,
        raw=compare(raw),
        distinct=compare(distinct),
        tripleControls=controls,
        triple=triple,
        links=values,
    )
    print(summary, out["raw"], out["distinct"], controls)
    args.out.write_text(json.dumps(out, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
