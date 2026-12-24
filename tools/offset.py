"""Exact one-version comparison of released Janus journals.

python3 offset.py latest.json raw records > offset.json   # Python 3.10+, NumPy
Requires the 28-column tables produced by reader.cpp. For the main case it also
recomputes every channel directly from the issued pages, independently of those
tables. No graph distances or simulated events are used.
"""

from collections import Counter, defaultdict
from hashlib import sha256
from itertools import groupby
import json
from pathlib import Path
import struct
import sys
import numpy as np

PIN = "1fbbb43b4047ebe05820a0b051f195b08a27d1792c22b53c7c4394d038757a1b"
PRIMARY = 262143


def batches(path, f, o, homes):
    """One released journal, sorted disjoint source intervals per growth event."""
    digest = sha256()
    with path.open("rb") as stream:
        assert path.stat().st_size == f["bytes"]
        for v in range(4, o["last_version"] + 1):
            hdr = stream.read(8)
            ver, k = struct.unpack("<II", hdr)
            assert ver == v and 0 < k <= homes
            buf = stream.read(8 * k)
            digest.update(hdr)
            digest.update(buf)
            runs = np.frombuffer(buf, dtype="<u4").reshape(k, 2)
            start, end = runs.T
            assert (
                (start < end).all()
                and (end[:-1] <= start[1:]).all()
                and end[-1] <= homes
            )
            lengths = end - start
            # Flatten just this event, with no dependence on the shape of the screen.
            offsets = np.cumsum(lengths, dtype=np.int64)
            new = np.arange(offsets[-1]) + np.repeat(end - offsets, lengths)
            if v == 4:
                assert new.tolist() == [o["home"]]
            if v == 5:
                assert len(new) == 3
            yield new
        assert stream.read(1) == b"" and digest.hexdigest() == f["sha256"]


def direct(pages, ids):
    b = pages[ids].ravel()
    assert np.all(b < 96)
    a = (2 * (b & 1)).astype("i8") - 1
    z = (b & 2).astype("i8") - 1
    assert np.array_equal((b & 4) > 0, a == z)
    values = [int(a @ z)]
    for sign in (a, z):
        values.extend(np.bincount(b >> 3, weights=sign, minlength=12).astype("i8"))
    return values


def sets(run, folder, centre, obs, meta):
    """Check ID containment, monotonicity and exact equality at every version.
    Each source has four seen bits. A neighbour first getting a source at v
    must find it already seen by the centre at v+1. Count differences then
    give the exact set differences. No hash equality stands in for set equality.
    """
    n = run["homes_in_this_run"]

    def journal(h):
        o = obs[h]
        return batches(folder / o["journal"], meta[o["journal"]], o, n)

    primary = journal(centre)
    root = next(primary)
    adjacent = next(primary)
    peers = sorted(int(h) for h in adjacent)
    receivers = [centre, *peers]
    logs = [primary] + [journal(h) for h in peers]
    lengths = [obs[h]["last_version"] - 3 for h in receivers]
    length = lengths[0] - 1
    assert all(m in (length, length + 1) for m in lengths[1:])
    seen = np.zeros(n, dtype="u1")
    totals = np.zeros((4, length + 1), dtype="i8")
    check = run["run"] == "sphere-L9" and centre == PRIMARY
    independent = None
    if check:
        f = "pages-321.bin"
        assert sha256((folder / f).read_bytes()).hexdigest() == meta[f]["sha256"]
        pages = np.memmap(folder / f, dtype=np.uint8, mode="r", shape=(n, 3))
        independent = np.zeros((4, length + 1, 25), dtype="i8")

    def add(i, t, ids):
        old = seen[ids]
        assert not np.any(old & (1 << i))
        if i > 0:
            # The ONLY containment premise, checked against every ID.
            assert np.all(old & 1)
        seen[ids] = old | (1 << i)
        totals[i, t] = (totals[i, t - 1] if t else 0) + len(ids)
        if check:
            independent[i, t] = direct(pages, ids)

    add(0, 0, root)
    for t in range(length):
        add(0, t + 1, adjacent if t == 0 else next(primary))
        for i in (1, 2, 3):
            ids = next(logs[i])
            if t == 1:
                assert centre in ids
            add(i, t, ids)
    for i, (log, h, m) in enumerate(zip(logs, receivers, lengths, strict=True)):
        if i and m == length + 1:
            add(i, length, next(log))
        assert next(log, None) is None and totals[i, m - 1] == obs[h]["seals_held"]
    delta = totals[0, 1:] - totals[1:, :length]
    assert np.all(delta >= 0)
    if check:
        independent = independent.cumsum(axis=1)
    return receivers, totals, delta, independent


def groups(values):
    t = 0
    for value, items in groupby(values):
        end = t + sum(1 for _ in items)
        if value:
            yield t, end
        t = end


def assess(tables, receivers, totals, delta, independent, seed):
    k = delta.shape[1]
    rows = [tables[h] for h in receivers]
    for i, a in enumerate(rows):
        assert np.array_equal(a[:, 2], totals[i, : len(a)])
        if independent is not None and seed == 321:
            assert np.array_equal(a[:, 3:], independent[i, : len(a)])
    peers = np.array([x[:k, 3:] for x in rows[1:]])
    primary = rows[0][1:, 3:]
    same25 = np.all(peers == primary, axis=2)
    sameIDs = delta == 0
    assert np.all(same25[sameIDs])
    fields = np.array([a[:k, 3] for a in rows])
    mid = fields[0]
    pos = (mid > 0) & (mid > fields[1:].max(axis=0))
    neg = (mid < 0) & (mid < fields[1:].min(axis=0))
    peaks = pos.astype(int) - neg.astype(int)
    if min(map(len, rows)) > k:
        assert len(set(int(a[k, 3]) for a in rows)) == 1  # last settled record, no peak
    items = []
    for start, end in groups(peaks):
        block = sameIDs[:, start:end]
        strength = "all" if block.all() else "partial" if block.any() else "none"
        items.append((start + 4, end - start, int(peaks[start]), strength))
    n25 = int(same25.sum())
    return (
        n25,
        int((same25 & ~sameIDs).sum()),
        int(((peers[:, :, 0] == primary[:, 0]) & ~sameIDs).sum()),
        items,
    )


def run_check(run, archive, records, seeds):
    name = run["run"]
    obs = {o["home"]: o for o in run["observers"]}
    files = {f["name"]: f for f in run["files"]}
    result = dict(
        run=name, links=0, equalIDs=0, equal25=0, extra25=0, extraU=0, windows=[]
    )
    tracks = []
    for centre, o in obs.items():
        if not o["primary"]:
            continue
        receivers, totals, delta, direct25 = sets(
            run, archive / name, centre, obs, files
        )
        result["links"] += int(delta.size)
        result["equalIDs"] += int((delta == 0).sum())
        for i, h in enumerate(receivers[1:]):
            spans = [[a + 4, b + 3] for a, b in groups(delta[i] == 0)]
            if spans:
                result["windows"].append([centre, h, spans])
        for seed in seeds:
            # Only rows for this receiver and its neighbours need be retained.
            def lines():
                names = {str(h).encode() for h in receivers}
                with (records / f"{name}-{seed}.txt").open("rb") as f:
                    for line in f:
                        if line.split(None, 1)[0] in names:
                            yield line

            raw = np.loadtxt(lines(), dtype="i8")
            rows = {h: raw[raw[:, 0] == h] for h in receivers}
            assert raw.shape[1] == 28
            for h, x in rows.items():
                assert np.array_equal(x[:, 1], np.arange(4, obs[h]["last_version"] + 1))
            n25, extra25, extraU, items = assess(
                rows, receivers, totals, delta, direct25, seed
            )
            result["equal25"] += n25
            result["extra25"] += extra25
            result["extraU"] += extraU
            tracks.extend((name, centre, seed, *t) for t in items)
            if direct25 is not None and seed == 321:
                witness = next(t for t in items if t[1] >= 10)
                a = witness[0] - 4
                b = a + witness[1]
                start, stop = next(
                    (x, y)
                    for x, y in groups((delta == 0).all(axis=0))
                    if x <= a < b <= y
                )
                assert 0 < start and stop == len(rows[centre]) - 1
                result["witness"] = dict(
                    home=centre,
                    peers=receivers[1:],
                    seed=seed,
                    window=[start + 4, stop + 3],
                    previousMissing=delta[:, start - 1].tolist(),
                    direct25Rows=sum(map(len, rows.values())),
                    peak=[a + 4, b + 3],
                    centreU=rows[centre][a : b + 1, 3].tolist(),
                    incomingU=np.diff(rows[centre][a : b + 1, 3]).tolist(),
                    incomingN=np.diff(rows[centre][a : b + 1, 2]).tolist(),
                )
    return result, tracks


def histogram(tracks):
    counts = defaultdict(Counter)
    for name, h, seed, start, length, sign, kind in tracks:
        counts[length][kind] += 1
    return [[k, x["all"], x["partial"], x["none"]] for k, x in sorted(counts.items())]


def main(manifest, archive, records):
    data = manifest.read_bytes()
    assert sha256(data).hexdigest() == PIN
    meta = json.loads(data)
    runs = []
    tracks = []
    for r in meta["runs"]:
        if r["level"] < 4:
            continue
        summary, group = run_check(r, archive, records, meta["seeds"])
        summary["hist"] = histogram(group)
        print(r["run"], summary["hist"], file=sys.stderr, flush=True)
        runs.append(summary)
        tracks.extend(group)
    return dict(
        manifestSha256=PIN,
        note="links and equalIDs count seed-independent neighbour v versus centre v+1. equal25, extra25 and extraU pool all three seeds. Extra means channel equality without equality of the source IDs.",
        histogramKey=[
            "peak length",
            "all links match IDs",
            "some links match IDs",
            "no links match IDs",
        ],
        settled=histogram(t for t in tracks if t[0].startswith("sphere-")),
        largestSlice=histogram(t for t in tracks if t[0].endswith("-R3072")),
        namedL10to12=histogram(t for t in tracks if t[0].startswith("observers-L1")),
        longKey=["run", "home", "seed", "first", "length", "sign", "offset"],
        long=[t for t in tracks if t[4] >= 4],
        runs=runs,
    )


if __name__ == "__main__":
    if not __debug__:
        raise ValueError("Use assertions")
    print(json.dumps(main(*map(Path, sys.argv[1:])), separators=(",", ":")))
