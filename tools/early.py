"""Reconstruct early readings from one verified final book per archive.

Run from the site root with the detector revision on PYTHONPATH.
See EARLY.md for all inputs and the exact domain of the comparisons.
"""

import argparse
import json
import subprocess
from collections import Counter
from hashlib import sha256
from pathlib import Path

import numpy as np

from cubic import A, B, certify, form, turns
from download import PIN, verify
from rectangles import across
from windows import batches
from survey import R, oblique, identity, J, detector

SEEDS = [321, 881, 20261224]


def neighbours(depth, i):
    return [across(depth, i, k)[0] for k in range(3)]


def ball(depth, i, v):
    ids = {i}
    for _ in range(v - 4):
        ids.update(j for h in list(ids) for j in neighbours(depth, h))
    return sorted(ids)


def commands(codes):
    # One row of packed pages per receiver.
    bins = np.eye(12, dtype="i8")[codes >> 3]
    return tuple(
        np.sum(bins * (2 * ((codes >> s) & 1).astype("i8") - 1)[:, :, None], axis=1)
        for s in (0, 1)
    )


def sectors(x, y):
    h3, m3 = detector(x, y, R, oblique)
    h8, m8 = detector(x, y, 12 * identity - J - 3 * R, -3 * oblique)
    return h3 + 2 * h8, m3, m8


def check_symmetry():
    # P swaps opposite ports. C(Pz,Pz,Pz) = C(z,z,z) on the two exact
    # coefficients separately. Trilinearity then forces C=0 if Pz=-z.
    P = identity - R
    assert np.array_equal(P @ P, identity)
    opp = np.argmax(P, axis=1)
    assert np.array_equal(P, identity[opp])
    for T in (A, B):
        assert np.array_equal(T, T[np.ix_(opp, opp, opp)])


def cubic_zero(x, y):
    # At most 3*(1+3+6+12+24)=138 signed terms in each command.
    # Each contraction is bounded by 40*138**3 before summing the four terms.
    assert max(int(abs(x).max()), int(abs(y).max())) <= 138
    zero = np.ones(len(x), dtype=bool)
    for T in (A, B):

        def tr(p, q, r):
            return np.einsum("ni,nj,nk,ijk->n", p, q, r, T, optimize=True)

        zero &= (tr(x, x, x) == 3 * tr(y, y, x)) & (3 * tr(x, x, y) == tr(y, y, y))
    return zero


def pair_data(depth, pages, i, j):
    first = ball(depth, i, 5)
    later = ball(depth, j, 6)
    assert set(first) < set(later) and len(first) == 4 and len(later) == 10
    added = sorted(set(later) - set(first))

    def read(ids):
        return commands(pages[ids].reshape(1, -1))

    x, y = (np.concatenate(v) for v in zip(read(first), read(later), read(added)))
    assert np.array_equal(x[0] + x[2], x[1]) and np.array_equal(y[0] + y[2], y[1])
    mask, norm, _ = sectors(x, y)
    assert mask[0] & mask[1] & 1
    # Q(a+t(b-a))=t(t-1)Q(b-a) when Q(a)=Q(b)=0.
    # A zero command also has Q=0, even though excluded from the detector.
    line = bool(mask[2] & 1) or not (x[2] @ R).any() and not (y[2] @ R).any()
    mid = sectors(x[:1] + x[1:2], y[:1] + y[1:2])[0][0]
    assert (
        bool(mid & 1) == line
        or line
        and not ((x[0] + x[1]) @ R).any()
        and not ((y[0] + y[1]) @ R).any()
    )
    proj = np.stack((x @ R, y @ R), axis=1)
    rotations = [
        n for n, r in enumerate(turns) if np.array_equal(proj[0][:, list(r)], proj[1])
    ]
    return dict(
        start=i,
        end=j,
        first=first,
        added=added,
        norm=norm[:2].tolist(),
        fresh=int(mask[2]),
        line=line,
        rotations=rotations,
    )


def analyse(path, root, run):
    name = run["run"]
    depth = run["depth"] or run["level"]
    with path.open() as f:
        header = f.readline().split()
    assert header[0] == "receivers"
    eligible = int(header[1])
    rows = np.loadtxt(path, dtype="i8", skiprows=1, ndmin=2)
    hits = {(s, i, v): m for s, i, v, m in rows.tolist()}
    assert len(hits) == len(rows)
    assert all(
        s in SEEDS and 4 <= v <= 8 and 1 <= m <= 3 for (s, i, v), m in hits.items()
    )
    # Compare actual delivered author IDs against every named journal.
    checks = 0
    for observer in run["observers"]:
        seen = set()
        for v, ids in enumerate(batches(root / observer["journal"], 8), 4):
            assert len(ids) == len(set(ids)) and not seen.intersection(ids)
            seen.update(ids)
            assert sorted(seen) == ball(depth, observer["home"], v)
            checks += 1
    cases = []
    links = []
    three_way = []
    matrix = np.zeros((3, 3), dtype=int)
    for a, s in enumerate(SEEDS):
        pages = np.memmap(root / f"pages-{s}.bin", mode="r", dtype="u1").reshape(-1, 3)
        counts = []
        for v in range(4, 9):
            batch = rows[(rows[:, 0] == s) & (rows[:, 2] == v)]
            tally = Counter()
            for block in range(0, len(batch), 2048):
                part = batch[block : block + 2048]
                ids = [ball(depth, i, v) for i in part[:, 1].tolist()]
                codes = pages[ids].reshape(len(part), -1)
                x, y = commands(codes)
                masks, n3, n8 = sectors(x, y)
                assert np.array_equal(masks, part[:, 3])
                three = (masks & 1) != 0
                eight = (masks & 2) != 0
                cubic = cubic_zero(x, y)
                odd = ((x @ R == 2 * x) & (y @ R == 2 * y)).all(axis=1)
                assert (cubic | ~odd).all()
                # Count common zeros only where the eight-sector command is present.
                proj = 12 * identity - J - 3 * R
                absent = ~(
                    (x @ proj != 0).any(1)
                    | (y @ proj != 0).any(1)
                    | (x @ oblique != 0).any(1)
                    | (y @ oblique != 0).any(1)
                )
                for k in np.flatnonzero(cubic):
                    point = (tuple(x[k].tolist()), tuple(y[k].tolist()))
                    assert not any(form(point, point, point))
                    if masks[k] == 3:
                        three_way.append(
                            dict(
                                seed=s,
                                home=int(part[k, 1]),
                                v=v,
                                authors=ids[k],
                                pages=codes[k].tolist(),
                                X=list(point[0]),
                                Y=list(point[1]),
                                norm3=n3[k].tolist(),
                                norm8=n8[k].tolist(),
                            )
                        )
                tally.update(
                    rank3=int(three.sum()),
                    rank8=int(eight.sum()),
                    both=int((three & eight).sum()),
                    quadraticCubic=int((three & cubic & ~absent).sum()),
                    oddBoth=int((three & eight & odd).sum()),
                    triple=int((three & eight & cubic).sum()),
                )
                for i in part[three, 1].tolist():
                    for j in [i, *neighbours(depth, i)]:
                        for b, t in enumerate(SEEDS):
                            if hits.get((t, j, v + 1), 0) & 1:
                                assert v == 5
                                matrix[a, b] += 1
                                if a == b:
                                    links.append(
                                        dict(seed=s, **pair_data(depth, pages, i, j))
                                    )
                across.cache_clear()
            counts.append(
                dict(
                    v=v,
                    **{
                        key: tally[key]
                        for key in (
                            "rank3",
                            "rank8",
                            "both",
                            "quadraticCubic",
                            "oddBoth",
                            "triple",
                        )
                    },
                )
            )
        cases.append(dict(seed=s, readings=counts))
    assert np.trace(matrix) == len(links)
    return dict(
        run=name,
        receivers=eligible,
        directChecks=checks,
        samples=eligible * 15,
        receipt=sha256(path.read_bytes()).hexdigest(),
        cases=cases,
        links=links,
        crossSeed=matrix.tolist(),
        triple=three_way,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("raw", type=Path)
    parser.add_argument("records", type=Path)
    parser.add_argument("--reader", type=Path, required=True)
    parser.add_argument("--out", type=Path, default=Path("data/early.json"))
    args = parser.parse_args()
    if not __debug__:
        raise RuntimeError("Keep assertions enabled")
    data = args.manifest.read_bytes()
    assert sha256(data).hexdigest() == PIN and json.loads(data)["seeds"] == SEEDS
    certify()
    check_symmetry()
    args.records.mkdir(exist_ok=True, parents=True)
    results = []
    manifest = json.loads(data)
    metadata = {r["run"]: r for r in manifest["runs"]}
    for r in manifest["runs"]:
        if r["level"] < 4 or not (
            r["run"].startswith("sphere-") or r["run"] == "slice-L202-R3072"
        ):
            continue
        root = args.raw / r["run"]
        primary = r["observers"][0]
        fs = {f["name"]: f for f in r["files"]}
        for f in [o["journal"] for o in r["observers"]] + [
            f"pages-{s}.bin" for s in SEEDS
        ]:
            assert verify(root / f, fs[f])
        if r["settled"]:
            before = metadata["sphere-L" + str(r["level"] - 1)]
            for f in before["files"]:
                if f["name"].startswith("pages-"):
                    with (root / f["name"]).open("rb") as stream:
                        assert (
                            sha256(stream.read(f["bytes"])).hexdigest() == f["sha256"]
                        )
        path = args.records / (r["run"] + ".txt")
        with path.open("wb") as out:
            params = [
                r["depth"] or r["level"],
                r["homes_in_this_run"],
                primary["home"],
                r["radius"] or 0,
                primary["seals_held"],
            ]
            subprocess.run(
                [str(args.reader.resolve()), str(root), *map(str, params)],
                check=True,
                stdout=out,
            )
        report = analyse(path, root, r)
        results.append(report)
        print(
            r["run"],
            report["receivers"],
            len(report["links"]),
            len(report["triple"]),
            flush=True,
        )
    args.out.write_text(
        json.dumps(
            dict(manifestSha256=PIN, seeds=SEEDS, runs=results), separators=(",", ":")
        )
        + "\n"
    )


if __name__ == "__main__":
    main()
