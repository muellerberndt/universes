"""Measure the signed winding of Janus contact-by-version rectangles.

Use with surface.py and text records from the release reader. Example:
    python rectangles.py manifest.json --records records --out rectangles.json
Use --journals RELEASE_DIR to check every named contact on the original files,
and --small RELEASE_DIR to verify the ring balance on the smaller archives.

The only contour corners are delivered readings. Straight interpolation of X,Y
on each edge is the PAIR convention applied also between successive readings.
A nonzero rectangle is one signed term of a discrete winding balance. It does
not on its own identify a spatial vortex, a traveling core or a particle.
"""

import argparse
from collections import Counter
from functools import lru_cache
from hashlib import sha256
import json
from pathlib import Path

import numpy as np

from surface import (
    BASE,
    OPP,
    AXES,
    chart,
    commands,
    deliveries,
    edges,
    load_file,
    polar,
    project,
    sgn,
    subdivide,
)


# Query a directed contact without allocating a high-level sphere.
ORIGINAL = {
    edge: (home, slot)
    for home, tri in enumerate(BASE)
    for slot, edge in enumerate(edges(tri))
}


@lru_cache(None)
def across(level, home, slot):
    if not level:
        a, b = list(edges(BASE[home]))[slot]
        return ORIGINAL[b, a]
    parent, child = divmod(home, 4)
    if child == 3:
        return 4 * parent + (slot + 1) % 3, 1
    if slot == 1:
        return 4 * parent + 3, (child - 1) % 3
    other, side = across(level - 1, parent, (child if slot == 0 else (child - 1) % 3))
    return 4 * other + (side + (slot == 0)) % 3, 2 - slot


def first_contacts(path, i):
    with path.open("rb") as f:
        first = np.fromfile(f, dtype="<u4", count=6).tolist()
        assert first[:5] == [4, 1, i, i + 1, 5] and first[5] in (1, 2, 3)
        intervals = np.fromfile(f, dtype="<u4", count=2 * first[5]).reshape(-1, 2)
        assert sum(int(b) - int(a) for a, b in intervals) == 3
        return {j for a, b in intervals for j in range(a, b)}


def contact_graph(run, journals=None):
    level = run["depth"] or run["level"]
    homes = {o["home"]: o for o in run["observers"]}
    adj = {}
    for i, home in homes.items():
        peers = []
        for slot in range(3):
            j, back = across(level, i, slot)
            assert across(level, j, back) == (i, slot)
            assert 0 <= j < run["homes_in_this_run"]
            peers.append(j)
        assert len(set(peers)) == 3 and i not in peers
        if journals:
            path = journals / run["run"] / home["journal"]
            assert set(peers) == first_contacts(path, i)
        adj[i] = [j for j in peers if j in homes]

    stars = {i: adj[i] for i in homes if homes[i]["primary"]}
    # Each connected component has one centre and three leaves, with no
    # contact among the leaves and no contacts between different components.
    assert all(len(peers) == 3 for peers in stars.values())
    assert all(adj[j] == [i] for i, peers in stars.items() for j in peers)
    assert len(adj) == 4 * len(stars)
    return stars


def signed_component(values):
    """Exact sign of r + sqrt(5) s in int64, with arbitrary precision fallback."""
    r, s = values[..., 0], values[..., 1]
    small = np.maximum(abs(r), abs(s)) < 1_000_000_000
    out = np.empty(r.shape, dtype=np.int8)
    a, b = r[small], s[small]
    out[small] = np.sign(np.where(a * a > 5 * b * b, a, b))
    for i in np.flatnonzero(~small):
        out.flat[i] = sgn(int(r.flat[i]), int(s.flat[i]))
    return out


def det(a, b):
    """Exact sign of a planar determinant in Q(sqrt(5))."""
    x, u, y, v = a
    z, w, t, s = b
    return sgn(x * t + 5 * u * s - y * z - 5 * v * w, x * s + u * t - y * w - v * z)


def edge_readings(p, q):
    """Turns, unresolved flag, strict convex hull clearance, straight Z control."""
    # Each integer coefficient of the polar form is bounded by 60 M².
    bound = int(max(np.abs(p).max(), np.abs(q).max()))
    if 60 * bound**2 >= 2**63:
        raise OverflowError("Command outside the verified int64 bound")
    gp, gq = project(p), project(q)
    aa, ab, bb = polar(p, p, gp), polar(p, q, gq), polar(q, q, gq)
    signs = [signed_component(v.reshape(v.shape[:-1] + (2, 2))) for v in (aa, ab, bb)]
    x0, y0 = signs[0][..., 0], signs[0][..., 1]
    x1, y1 = signs[2][..., 0], signs[2][..., 1]
    robust = np.any(
        (signs[0] != 0) & (signs[0] == signs[1]) & (signs[0] == signs[2]), axis=-1
    )
    turns = np.where(x0 > 0, (y1 > 0).astype("i8") - (y0 > 0).astype("i8"), 0)
    missing = np.zeros_like(robust)
    straight = turns.copy()
    invalid = missing.copy()
    for pos in zip(*np.where(~robust)):
        a, b, c = (v[pos].tolist() for v in (aa, ab, bb))
        t, rev = subdivide(a, b, c, 18), subdivide(c, b, a, 18)
        assert rev == (None if t is None else -t)
        missing[pos] = t is None
        turns[pos] = t or 0
        # A strict separation of the three Bernstein controls from zero
        # allows deforming the curved edge to its chord. Mixed determinant
        # signs certify separation in an oblique open half-plane.
        d = det(a, c)
        orient = {det(a, b), det(b, c), -d}
        robust[pos] = 1 in orient and -1 in orient
        if not d:
            invalid[pos] = not (
                (x0[pos] and x0[pos] == x1[pos]) or (y0[pos] and y0[pos] == y1[pos])
            )
            straight[pos] = 0
        else:
            delta = int(y1[pos] > 0) - int(y0[pos] > 0)
            straight[pos] = delta if delta == d else 0
    assert (turns[robust & ~missing] == straight[robust & ~missing]).all()
    return turns, missing, robust, straight, invalid


def rectangles(p, q):
    """Boundary order i(v), j(v), j(v+1), i(v+1), back to i(v)."""
    cross = edge_readings(p, q)
    left = edge_readings(p[:-1], p[1:])
    right = edge_readings(q[:-1], q[1:])
    result = []
    for k, (c, first, second) in enumerate(zip(cross, left, right)):
        if k in (0, 3):
            result.append(c[:-1] + second - c[1:] - first)
        elif k == 2:
            result.append(c[:-1] & second & c[1:] & first)
        else:
            result.append(c[:-1] | second | c[1:] | first)
    return result


def describe(degree, unresolved, robust, chord, invalid):
    active = ~unresolved & (degree != 0)
    common = ~unresolved & ~invalid
    assert np.all(degree[common & robust] == chord[common & robust])
    return dict(
        samples=len(degree),
        unresolved=int(unresolved.sum()),
        positive=int((active & (degree > 0)).sum()),
        negative=int((active & (degree < 0)).sum()),
        robust=int((active & robust).sum()),
        chordUnresolved=int(invalid.sum()),
        chordNonzero=int((~invalid & (chord != 0)).sum()),
        comparable=int(common.sum()),
        comparableNonzero=int((common & active).sum()),
        changed=int((common & (degree != chord)).sum()),
        changedNonzero=int((common & active & (degree != chord)).sum()),
    )


def measure(path, run, seed, stars, histories):
    rows = np.loadtxt(path, dtype="i8")
    assert rows.shape == (sum(o["last_version"] - 3 for o in run["observers"]), 28)
    by_home, cmd = {}, {}
    for o in run["observers"]:
        i = o["home"]
        r = rows[rows[:, 0] == i]
        assert np.array_equal(r[:, 1], np.arange(4, o["last_version"] + 1))
        assert r[0, 2] == 1 and r[1, 2] == 4 and r[-1, 2] == o["seals_held"]
        assert np.all(np.diff(r[:, 2]) > 0)
        by_home[i] = r
        v = r[:, 4:].reshape(-1, 2, 12)
        cmd[i] = (v - v[:, :, OPP])[:, :, AXES].reshape(-1, 12)
    spokes, histogram, witness = [], Counter(), {}
    for i, peers in stars.items():
        assert np.array_equal(
            by_home[i][1, 2:], sum(by_home[k][0, 2:] for k in [i, *peers])
        )
        for j in peers:
            # Restrict every rectangle to the overlap of the two actual journals.
            n = min(len(cmd[i]), len(cmd[j]))
            p, q = cmd[i][:n], cmd[j][:n]
            result = rectangles(p, q)
            degree, unresolved, robust, chord, invalid = result
            spokes.append(
                dict(home=i, neighbour=j, first=4, last=n + 3, **describe(*result))
            )
            histogram.update(degree[~unresolved].tolist())
            for k in np.flatnonzero(~unresolved & (degree != 0)):
                key = (
                    "robust"
                    if robust[k]
                    else "changed"
                    if not invalid[k] and degree[k] != chord[k]
                    else "other"
                )
                if abs(degree[k]) > 1:
                    key = "multiple"
                if key not in witness:
                    witness[key] = dict(
                        home=i,
                        neighbour=j,
                        start=int(k) + 4,
                        end=int(k) + 5,
                        degree=int(degree[k]),
                        chord=None if invalid[k] else int(chord[k]),
                    )
    totals = {
        key: sum(x[key] for x in spokes)
        for key in spokes[0]
        if key not in ("home", "neighbour", "first", "last")
    }
    # Preserve the receiver identity across nested archives, including the
    # different local addresses of a common Level 202 receiver.
    ordered = sorted((int(o["level_home"]), o["home"]) for o in run["observers"])
    group = (run["level"], seed, tuple(x for x, _ in ordered))
    histories.setdefault(group, []).append(
        (run["run"], [by_home[h][:, 1:] for _, h in ordered])
    )
    return dict(
        run=run["run"],
        seed=seed,
        **totals,
        histogram=dict(sorted(histogram.items())),
        examples=witness,
        spokes=spokes,
    )


def small_test(root, meta):
    """Check dW on every complete observed loop with no unresolved boundaries."""
    checked = changed = unresolved = absent = 0
    for level in range(4):
        run = next(
            r for r in meta["runs"] if r["run"] == f"sphere-L{level}-every-journal"
        )
        rings, pairs, contacts, adj = chart(level)
        for home, peers in enumerate(adj):
            assert {across(level, home, k)[0] for k in range(3)} == peers
        n = len(adj)
        arr, last = deliveries(load_file(root, run, "journals-all.u32"), n, adj)
        i, j = contacts.T
        a, b = pairs.T
        for seed in meta["seeds"]:
            p = commands(load_file(root, run, f"pages-{seed}.bin"), arr)
            space, bad, *_ = edge_readings(p[i], p[j])
            time, lost, *_ = edge_readings(p[:, :-1], p[:, 1:])
            slip = space[:, :-1] + time[j] - space[:, 1:] - time[i]
            miss = bad[:, :-1] | bad[:, 1:] | lost[i] | lost[j]
            total = np.zeros((len(rings), p.shape[1]), dtype="i8")
            change = np.zeros((len(rings), p.shape[1] - 1), dtype="i8")
            invalid = np.zeros_like(change)
            for faces, s in ((a, 1), (b, -1)):
                np.add.at(total, faces, space * s)
                np.add.at(change, faces, slip * s)
                np.add.at(invalid, faces, miss)
            end = np.array([last[loop].min() for loop in rings])
            present = np.arange(change.shape[1]) + 5 <= end[:, None]
            valid = present & (invalid == 0)
            assert np.all((total[:, :-1] - total[:, 1:])[valid] == change[valid])
            checked += int(valid.sum())
            changed += int(np.count_nonzero(change[valid]))
            unresolved += int((present & ~valid).sum())
            absent += int((~present).sum())
        print(
            f"Through L{level}: {checked} complete loop balances verified", flush=True
        )
    return dict(checked=checked, changed=changed, unresolved=unresolved, absent=absent)


def summarize(results):
    if not results:
        return {}
    totals = {
        k: sum(r[k] for r in results)
        for k, v in results[0].items()
        if isinstance(v, int) and k != "seed"
    }
    hist = Counter()
    for r in results:
        hist.update(r["histogram"])
    assert totals["samples"] == sum(hist.values()) + totals["unresolved"]
    return dict(**totals, histogram=dict(sorted(hist.items())))


def remove_prefixes(histories, results):
    """Keep one time series per seed, level and tuple of receiver identities."""
    omit = set()
    pairs = []
    for (_, seed, _), entries in histories.items():
        entries.sort(key=lambda x: sum(map(len, x[1])), reverse=True)
        keep, full = entries[0]
        for duplicate, short in entries[1:]:
            assert len(full) == len(short)
            for s, f in zip(short, full):
                assert np.array_equal(s, f[: len(s)]), (duplicate, keep, seed)
            pairs.append(
                dict(
                    seed=seed, prefix=duplicate, longer=keep, rows=sum(map(len, short))
                )
            )
            omit.add((duplicate, seed))
    remaining = [r for r in results if (r["run"], r["seed"]) not in omit]
    return dict(archive=summarize(results), unique=summarize(remaining), prefixes=pairs)


def main():
    if not __debug__:
        raise RuntimeError("Use enabled assertions.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--records", type=Path, default=Path("records"))
    parser.add_argument("--out", type=Path, default=Path("rectangles.json"))
    parser.add_argument("--journals", type=Path)
    parser.add_argument("--small", type=Path)
    parser.add_argument("--available", action="store_true")
    args = parser.parse_args()
    raw = args.manifest.read_bytes()
    meta = json.loads(raw)
    assert meta["release"] == "20261224-janus-v1"
    output = dict(
        release=meta["release"],
        manifestSha256=sha256(raw).hexdigest(),
        graphs=[],
        runs=[],
    )
    histories = {}
    for run in meta["runs"]:
        if run["level"] < 4:
            continue
        journals = args.journals
        if (
            args.available
            and journals
            and not all(
                (journals / run["run"] / o["journal"]).is_file()
                for o in run["observers"]
            )
        ):
            journals = None
        stars = contact_graph(run, journals)
        output["graphs"].append(
            dict(run=run["run"], stars=stars, cycles=0, checkedJournals=bool(journals))
        )
        for seed in meta["seeds"]:
            path = args.records / f"{run['run']}-{seed}.txt"
            if args.available and not path.is_file():
                continue
            result = measure(path, run, seed, stars, histories)
            output["runs"].append(result)
            print(
                run["run"],
                seed,
                result["samples"],
                result["positive"] + result["negative"],
                result["robust"],
                flush=True,
            )
    output["complete"] = len(output["runs"]) == len(output["graphs"]) * len(
        meta["seeds"]
    )
    output.update(remove_prefixes(histories, output["runs"]))
    if args.small:
        output["small"] = small_test(args.small, meta)
    args.out.write_text(json.dumps(output, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
