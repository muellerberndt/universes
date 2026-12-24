"""Recheck all L0–3 boundary certificates against released Janus v1 records.

Set PYTHONPATH to the OPH checkout and run from the website repository:
    python tools/recurrence.py RELEASE_ROOT --out data/recurrence.json

Each receiver starts at v4 and adds exactly the authors listed in its journal.
The site supplies the oriented loops. Check their contacts against the journals
and every winding against the displayed maps. Read the OPH reference detector
on every endpoint of a certified interval. Compare the same locations and
versions under the two other published preparations.

The address calculation is a descriptive control over these measurements.
It generates no new records and presumes no independence between loops.
"""

import argparse
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from functools import cache
from hashlib import sha256
from itertools import combinations, groupby
from pathlib import Path
import json
import struct

from model.candidate_laws.janus.fields import pair, cores

SITE = Path(__file__).resolve().parents[1] / "data"
PIN = "1fbbb43b4047ebe05820a0b051f195b08a27d1792c22b53c7c4394d038757a1b"
SEEDS = [321, 881, 20261224]


def read(root, run, file):
    meta = next(i for i in run["files"] if i["name"] == file)
    b = (root / run["run"] / file).read_bytes()
    assert sha256(b).hexdigest() == meta["sha256"] and len(b) == meta["bytes"]
    return b


def histories(root, run, seed, chart):
    n = run["homes_in_this_run"]
    pages = read(root, run, f"pages-{seed}.bin")
    assert len(pages) == 3 * n
    # Build additive prefix vector over the published author indices. Only
    # the delivered disjoint intervals enter each receiver's field.
    prefix = [[0] * 25]
    for i in range(n):
        u = prefix[-1][:]
        for p in pages[3 * i : 3 * i + 3]:
            q = p >> 3
            x, y, w = (1 if p & s else -1 for s in (1, 2, 4))
            assert w == x * y and 0 <= q < 12
            u[q] += x
            u[q + 12] += y
            u[24] += w
        prefix.append(u)
    contacts = set()
    result = {}
    raw = read(root, run, "journals-all.u32")
    words = struct.unpack(f"<{len(raw) // 4}I", raw)
    i = 0
    while i < len(words):
        home, length = words[i : i + 2]
        assert 0 <= home < n and home not in result
        i += 2
        stop = i + length
        seen = bytearray(n)
        cmd = [0] * 25
        prev = 3
        track = {}
        while i < stop:
            v, k = words[i : i + 2]
            assert v == prev + 1 and k > 0
            prev = v
            i += 2
            for _ in range(k):
                a, b = words[i : i + 2]
                i += 2
                assert 0 <= a < b <= n and not any(seen[a:b])
                seen[a:b] = b"\x01" * (b - a)
                if v == 4:
                    assert k == 1 and (a, b) == (home, home + 1)
                elif v == 5:
                    contacts.update((home, h) for h in range(a, b))
                x, y = prefix[a], prefix[b]
                for j in range(25):
                    cmd[j] += y[j] - x[j]
            assert chart["u"][home][v - 4] == cmd[24]
            track[v] = tuple(cmd[:12]), tuple(cmd[12:24])
        assert i == stop and all(seen) and cmd == prefix[-1]
        result[home] = track
    assert len(result) == n
    directed = Counter(e for loop in chart["rings"] for e in pair.edges(loop))
    assert directed == Counter(contacts)
    return result


def replay(task):
    root, run, seed = task
    level = run["level"]
    name = f"sphere-L{level}-every-journal"
    assert run["run"] == name
    chart = json.loads((SITE / f"map-L{level}-{seed}.json").read_text())
    history = histories(root, run, seed, chart)

    @cache
    def crossing(i, j, v):
        try:
            return pair.crossing(history[i][v], history[j][v])
        except ValueError:
            return None

    @cache
    def clear(i, j, v):
        return pair.clear_hull(tuple(history[h][t] for t in (v, v + 1) for h in (i, j)))

    matches = []
    protected = []
    active = []
    endpoints = {}
    readings = 0
    unresolved = 0
    for idx, loop in enumerate(chart["rings"]):
        prev = None
        last = min(max(history[h]) for h in loop)
        trajectory = chart["w"][idx]
        assert all(x is None for x in trajectory[last - 3 :])
        for v in range(4, last + 1):
            readings += 1
            w = 0
            for i, j in pair.edges(loop):
                val = crossing(min(i, j), max(i, j), v)
                if val is None:
                    w = 127
                    unresolved += 1
                    break
                w += val if i < j else -val
            assert w == trajectory[v - 4], (idx, level, seed, v, w, trajectory[v - 4])
            if w not in (0, 127):
                active.append((idx, v, w))
                if prev == w:
                    matches.append((idx, v - 1, w))
                    if all(
                        clear(min(i, j), max(i, j), v - 1) for i, j in pair.edges(loop)
                    ):
                        protected.append((idx, v - 1, w))
            prev = w
    print(
        "Checked winding data",
        level,
        seed,
        readings,
        unresolved,
        len(matches),
        len(protected),
        flush=True,
    )
    for idx, v, w in protected:
        for t in (v, v + 1):
            key = f"{idx}/{t}"
            if key in endpoints:
                continue
            try:
                counts = sorted(
                    cores.possible_counts([history[h][t] for h in chart["rings"][idx]])
                )
                assert all(a - b == w for a, b in counts)
                endpoints[key] = counts
            except ValueError as e:
                endpoints[key] = str(e)
    return dict(
        level=level,
        seed=seed,
        readings=readings,
        unresolved=unresolved,
        matches=matches,
        active=active,
        protected=protected,
        endpoints=endpoints,
    )


def cert(c):
    if isinstance(c, str):
        return "unresolved"
    if len(c) == 1 and sum(c[0]) == 1:
        return "one"
    if len(c) > 1:
        return "varies"
    return "several"


def stretches(table):
    for (level, s), row in table.items():
        byloop = defaultdict(list)
        for (i, t), w in sorted(row.items()):
            byloop[i, w].append(t)
        for (i, w), versions in byloop.items():
            for _, group in groupby(enumerate(versions), key=lambda x: x[1] - x[0]):
                vals = [v for _, v in group]
                yield level, s, i, vals[0], vals[-1] + 1, w


def controls(maps, events, level, s, i, a, b, w):
    pos = range(a, b + 1)
    out = []
    for q in SEEDS:
        if q == s:
            continue
        ws = [maps[level, q]["w"][i][v - 4] for v in pos]
        assert all(x is not None for x in ws)
        unclear = 127 in ws
        repeats = len(set(ws)) == 1 and ws[0] not in (0, 127)
        same = repeats and ws[0] == w
        clear = all((i, v) in events["protected"][level, q] for v in range(a, b))
        assert not clear or repeats
        out.append(
            dict(
                seed=q,
                w=ws,
                unresolved=unclear,
                repeat=repeats,
                same=same,
                protected=clear,
                protected_same=clear and same,
            )
        )
    return out


def summarize(records):
    ref = json.loads((SITE / "hulls.json").read_text())["runs"]
    maps = {
        (level, seed): json.loads((SITE / f"map-L{level}-{seed}.json").read_text())
        for level, seed in records
    }
    events = {
        kind: {k: {(i, t): w for i, t, w in r[kind]} for k, r in records.items()}
        for kind in ("active", "matches", "protected")
    }
    summaries = []
    endpoint_hist = Counter()
    pair_rows = {}
    for k, r in records.items():
        level, s = k
        chart = maps[k]
        assert chart["rings"] == maps[level, 321]["rings"]
        mark = next(x for x in ref if (x["level"], x["seed"]) == k)
        assert [len(r["matches"]), len(r["protected"])] == [
            mark["intervals"],
            mark["protected"],
        ]
        endpoints = Counter(cert(v) for v in r["endpoints"].values())
        endpoint_hist.update(endpoints)
        ok = events["protected"][k]
        pairs = {
            (j, t): w
            for j, (i, ii) in enumerate(chart["pairs"])
            for (h, t), w in ok.items()
            if h == i and abs(w) == 1 and ok.get((ii, t)) == -w
        }
        pair_rows[k] = pairs
        assert len(pairs) == mark["pairProtected"]
        summaries.append(
            dict(
                level=level,
                seed=s,
                readings=r["readings"],
                unresolved=r["unresolved"],
                active=len(r["active"]),
                matches=len(r["matches"]),
                protected=len(r["protected"]),
                cores=endpoints,
                pairs=len(pairs),
            )
        )
    tracks = []
    for level, s, i, a, b, w in stretches(events["protected"]):
        r = records[level, s]
        ws = maps[level, s]["w"][i]
        counts = [r["endpoints"][f"{i}/{v}"] for v in range(a, b + 1)]
        core = [cert(c) for c in counts]
        tracks.append(
            dict(
                level=level,
                seed=s,
                loop=i,
                first=a,
                last=b,
                length=b - a + 1,
                w=w,
                before=ws[a - 5] if a > 4 else None,
                after=ws[b - 3] if b - 3 < len(ws) else None,
                one=all(c == "one" for c in core),
                core=core,
                counts=counts,
                controls=controls(maps, events, level, s, i, a, b, w),
            )
        )
    comparisons = {}
    for kind, d in events.items():
        at = defaultdict(list)
        for (level, s), row in d.items():
            for (i, v), w in row.items():
                at[level, i, v].append([s, w])
        shared = [
            dict(level=level, loop=i, v=v, seeds=rows)
            for (level, i, v), rows in at.items()
            if len(rows) > 1
        ]
        pairs = Counter(
            "same" if w == q else "opposite" if w == -q else "magnitude_differs"
            for rows in at.values()
            for (_, w), (_, q) in combinations(rows, 2)
        )
        comparisons[kind] = dict(
            frequency=Counter(map(len, at.values())),
            pairs=pairs,
            shared=shared if kind == "protected" else None,
        )
    comparisons["pairIntervals"] = Counter(
        b - a + 1 for _, _, _, a, b, w in stretches(pair_rows)
    )
    trial = {}
    for n in sorted(set(t["length"] for t in tracks)):
        selected = [r for r in tracks if r["length"] == n]
        rep = Counter(
            k
            for r in selected
            for ctrl in r["controls"]
            for k in ("unresolved", "repeat", "same", "protected", "protected_same")
            if ctrl[k]
        )
        counted = Counter(
            k
            for r in selected
            for k in ("unresolved", "repeat", "same", "protected", "protected_same")
            if any(c[k] for c in r["controls"])
        )
        trial[n] = dict(
            maximalStretches=len(selected),
            one=sum(r["one"] for r in selected),
            otherTrials=2 * len(selected),
            successes=rep,
            stretchesWithAtLeastOne=counted,
        )
    return dict(
        manifestSha256=PIN,
        totals={
            k: sum(r[k] for r in summaries)
            for k in (
                "readings",
                "unresolved",
                "active",
                "matches",
                "protected",
                "pairs",
            )
        },
        matched={
            kind: address_control(kind, maps, events)
            for kind in ("matches", "protected")
        },
        summaries=summaries,
        cores=endpoint_hist,
        trial=trial,
        comparisons=comparisons,
        tracks=tracks,
    )


def address_control(kind, maps, events):
    """Pair seeds at each level, interval and polygon size, omitting missing
    or unresolved endpoints. For n eligible addresses, the mean overlap
    across all address permutations is count1 * count2 / n. Sum per winding
    for the version that also requires equality of the signed integer.
    """
    sums = Counter()
    by_age = defaultdict(Counter)
    for level in range(4):
        for a, b in combinations(SEEDS, 2):
            frames = defaultdict(list)
            for idx, loop in enumerate(maps[level, a]["rings"]):
                x, y = [maps[level, seed]["w"][idx] for seed in (a, b)]
                assert len(x) == len(y)
                for t in range(len(x) - 1):
                    if any(v in (None, 127) for v in (x[t], x[t + 1], y[t], y[t + 1])):
                        continue
                    frames[len(loop), t + 4].append(idx)
            for (arity, v), ids in frames.items():
                a0 = [events[kind][level, a].get((idx, v), 0) for idx in ids]
                b0 = [events[kind][level, b].get((idx, v), 0) for idx in ids]
                x, y = Counter(a0), Counter(b0)
                c = Counter(
                    available=len(ids),
                    same_location=sum(bool(x and y) for x, y in zip(a0, b0)),
                    same_sign=sum(x == y and x != 0 for x, y in zip(a0, b0)),
                    reassigned=(len(ids) - x[0]) * (len(ids) - y[0]) / len(ids),
                    reassigned_sign=sum(x[k] * y[k] for k in x if k) / len(ids),
                )
                sums.update(c)
                by_age[v].update(c)
    return dict(total=sums, by_age=by_age)


def main():
    if not __debug__:
        raise RuntimeError("Keep assertions enabled.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("release", type=Path)
    parser.add_argument("--out", type=Path, default=SITE / "recurrence.json")
    args = parser.parse_args()
    raw = (args.release / "manifest.json").read_bytes()
    assert sha256(raw).hexdigest() == PIN
    manifest = json.loads(raw)
    assert manifest["seeds"] == SEEDS
    tasks = []
    for level in range(4):
        name = f"sphere-L{level}-every-journal"
        run = next(r for r in manifest["runs"] if r["run"] == name)
        tasks.extend((args.release, run, seed) for seed in SEEDS)
    with ProcessPoolExecutor(max_workers=3) as pool:
        records = {(r["level"], r["seed"]): r for r in pool.map(replay, tasks)}
    data = summarize(records)
    args.out.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(data["totals"], data["cores"], data["matched"]["protected"]["total"])


if __name__ == "__main__":
    main()
