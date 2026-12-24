"""Three angular rings from the entire final book of each primary receiver.

Compile full_rings.cpp first. Use the manifest and tables from the original
Janus reader, plus rings.json for the independent 65-reading comparison:
python full_rings.py MANIFEST RAW_DIR RECORDS RINGS_JSON --out full-rings.json

On the settled spheres, stop at the earliest last reading of any ring member.
On the Level 202 slice, stop three versions before the primary's last reading.
The retrospective reconstruction uses the chart and a full union per version.
Only the four named histories in each group are directly archived.
"""

import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import subprocess

import numpy as np
from download import PIN, verify
from rectangles import contact_graph, edge_readings
from rings import loop
from surface import AXES, OPP, UNRESOLVED, edges, segments
from hulls import protected


def decode(data, home, size, visits):
    words = np.frombuffer(data, dtype="<i4")
    assert words[:3].tolist() == [home, size, len(visits)]
    pos = 3
    books = {}
    for h in sorted(visits):
        who, n = map(int, words[pos : pos + 2])
        assert who == h and n >= 65
        pos += 2
        rows = words[pos : pos + 78 * n].reshape(n, 3, 26)
        pos += 78 * n
        assert np.all(rows[0, :, 0] == 1) and np.all(rows[1, :, 0] == 4)
        assert np.all(rows[:, :, 0] == rows[:, 0:1, 0]) and np.all(
            np.diff(rows[:, 0, 0]) > 0
        )
        books[h] = rows
    assert pos == len(words)
    return books


def measure(rings, books, seed_slot, cap, reference):
    history = []
    best = None
    for ring, ref in zip(rings, reference["history"], strict=True):
        assert ring == ref["ring"]
        n = min(len(books[h]) for h in ring)
        if cap is not None:
            assert n >= cap
            n = cap
        v = (
            np.stack([books[h][:n, seed_slot, 2:] for h in ring])
            .astype("i8")
            .reshape(len(ring), n, 2, 12)
        )
        cmd = (v - v[:, :, :, OPP])[:, :, :, AXES].reshape(len(ring), n, 12)
        k, bad, robust, _, _ = edge_readings(cmd, np.roll(cmd, -1, axis=0))
        degrees = k.sum(axis=0)
        degrees[bad.any(axis=0)] = UNRESOLVED
        active = (degrees != 0) & (degrees != UNRESOLVED)
        safe = np.flatnonzero(robust.all(axis=0) & active)
        repeats = np.flatnonzero(active[:-1] & (degrees[:-1] == degrees[1:]))
        clear = [
            int(t) + 4
            for t in repeats
            if all(
                protected(cmd, i, j, int(t)) for i, j in edges(list(range(len(ring))))
            )
        ]
        w = [None if x == UNRESOLVED else x for x in degrees.tolist()]
        stable = (safe + 4).tolist()
        assert w[:65] == ref["w"]
        assert [v for v in stable if v <= 68] == ref["robust"]
        assert [v for v in clear if v <= 67] == ref["clear"]
        flags = np.zeros(n - 1, dtype=int)
        for start in clear:
            flags[start - 4] = 1
        for a, b, *_ in segments(flags):
            if best is None or b - a + 2 > best["length"]:
                best = dict(
                    ring=ring, start=a, end=b + 1, length=b - a + 2, winding=w[a - 4]
                )
        history.append(dict(ring=ring, w=w, clear=clear, robust=stable, last=n + 3))
    return dict(
        home=reference["home"],
        measurements=int(books[reference["home"]][-1, 0, 0]),
        history=history,
        protected=sum(len(r["clear"]) for r in history),
        best=best,
    )


def summary(runs):
    readings = Counter()
    lengths = Counter()
    clear_lengths = Counter()
    repeated = clear = robust = 0
    last = None
    for run in runs:
        for star in run["stars"]:
            for row in star["history"]:
                w = np.array([UNRESOLVED if x is None else x for x in row["w"]])
                readings.update(w.tolist())
                robust += len(row["robust"])
                for a, b, k, *_ in segments(w):
                    lengths[b - a + 1] += 1
                    repeated += b - a
                    if last is None or b > last["end"]:
                        last = dict(
                            run=run["run"],
                            home=star["home"],
                            seed=run["seed"],
                            ring=row["ring"],
                            start=a,
                            end=b,
                            degree=k,
                        )
                flags = np.zeros(len(w) - 1, dtype=int)
                for v in row["clear"]:
                    flags[v - 4] = 1
                clear += int(flags.sum())
                for a, b, *_ in segments(flags):
                    clear_lengths[b - a + 2] += 1
    assert (
        sum(k * v for k, v in lengths.items())
        == sum(readings.values()) - readings[0] - readings[UNRESOLVED]
    )
    assert sum((k - 1) * v for k, v in clear_lengths.items()) == clear
    return dict(
        samples=sum(readings.values()),
        unresolved=readings[UNRESOLVED],
        nonzero=sum(readings.values()) - readings[0] - readings[UNRESOLVED],
        robust=robust,
        histogram=dict(sorted((k, v) for k, v in readings.items() if k != UNRESOLVED)),
        lengths=dict(sorted(lengths.items())),
        repeats=repeated,
        protected=clear,
        protectedLengths=dict(sorted(clear_lengths.items())),
        last=last,
    )


def run(args):
    if not __debug__:
        raise RuntimeError("Use enabled assertions")
    raw = args.manifest.read_bytes()
    assert sha256(raw).hexdigest() == PIN
    doc = json.loads(raw)
    assert doc["seeds"] == [321, 881, 20261224]
    prior = json.loads(args.reference.read_bytes())
    assert prior["manifestSha256"] == PIN
    prior = {
        (r["run"], r["seed"], s["home"]): s for r in prior["runs"] for s in r["stars"]
    }
    names = [f"sphere-L{depth}" for depth in range(4, 10)] + ["slice-L202-R3072"]
    result = []
    for name in names:
        meta = next(r for r in doc["runs"] if r["run"] == name)
        root = args.raw / name
        for f in meta["files"]:
            if f["name"].startswith(("journal-", "pages-")):
                assert verify(root / f["name"], f), (name, f["name"])
        stars = contact_graph(meta, args.raw)
        size = meta["homes_in_this_run"]
        level = meta["depth"] or meta["level"]
        radius = 0 if meta["settled"] else meta["radius"]
        records = {}
        for seed in doc["seeds"]:
            data = np.loadtxt(args.records / f"{name}-{seed}.txt", dtype="i8")
            records[seed] = {h: data[data[:, 0] == h] for h in np.unique(data[:, 0])}
        by_seed = {s: [] for s in doc["seeds"]}
        direct = 0
        for home, peers in stars.items():
            held = next(o["seals_held"] for o in meta["observers"] if o["home"] == home)
            rings = [loop(level, home, k) for k in range(3)]
            visits = {h for r in rings for h in r}
            if args.saved:
                binary = (args.saved / f"{name}-{home}.bin").read_bytes()
            else:
                binary = subprocess.check_output(
                    [
                        str(args.reader.resolve()),
                        str(root),
                        *map(str, (level, size, home, radius, held)),
                    ]
                )
            if args.save:
                args.save.mkdir(parents=True, exist_ok=True)
                (args.save / f"{name}-{home}.bin").write_bytes(binary)
            books = decode(binary, home, held, visits)
            if not radius:
                assert all(row[-1, 0, 0] == held for row in books.values())
            for seed_slot, seed in enumerate(doc["seeds"]):
                for h in [home, *peers]:
                    rows = records[seed][h]
                    assert np.array_equal(rows[:, 1], np.arange(4, len(rows) + 4))
                    assert np.array_equal(rows[:, 2:], books[h][:, seed_slot]), (
                        name,
                        seed,
                        h,
                    )
                    direct += len(rows)
                ref = prior[name, seed, home]
                item = measure(
                    rings, books, seed_slot, radius - 2 if radius else None, ref
                )
                by_seed[seed].append(item)
        part = [dict(run=name, seed=s, stars=by_seed[s]) for s in doc["seeds"]]
        for item in part:
            item["directReadings"] = direct // len(part)
        result.extend(part)
        print(name, direct, summary(part), flush=True)
    return dict(
        manifestSha256=PIN,
        runs=result,
        directReadings=sum(row["directReadings"] for row in result),
        matchedShortReadings=sum(
            65 * len(s["history"]) for r in result for s in r["stars"]
        ),
        totals=summary(result),
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("raw", type=Path)
    parser.add_argument("records", type=Path)
    parser.add_argument("reference", type=Path)
    parser.add_argument("--reader", type=Path, default=Path("./full_rings"))
    parser.add_argument(
        "--saved",
        type=Path,
        help="Reuse this run's saved C++ output files instead of invoking the reader",
    )
    parser.add_argument(
        "--save",
        type=Path,
        help="Retain C++ bin sums for the optional reference core audit",
    )
    parser.add_argument("--out", type=Path, default=Path("full-rings.json"))
    args = parser.parse_args()
    result = run(args)
    print(result["totals"])
    args.out.write_text(json.dumps(result, separators=(",", ":")) + "\n")
