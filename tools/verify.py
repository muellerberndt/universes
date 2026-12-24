"""Independent scalar replay using public journal intervals as indices. Requires NumPy."""

import json
from pathlib import Path
import sys
import numpy as np


def audit(directory, run):
    n = run["homes"]
    entries = np.fromfile(directory / "journals-all.u32", dtype="<u4")
    pages = np.fromfile(directory / f"pages-{run['seed']}.bin", dtype="uint8").reshape(
        n, 3
    )
    scores = np.where((pages & 1) == ((pages >> 1) & 1), 1, -1).sum(axis=1)
    at = np.zeros((n, n), dtype=np.int16)
    p = 0
    while p < len(entries):
        i, size = map(int, entries[p : p + 2])
        p += 2
        end = p + size
        while p < end:
            version, count = map(int, entries[p : p + 2])
            p += 2
            for k in range(count):
                left, right = entries[p : p + 2]
                at[i, left:right] = version
                p += 2
    assert np.all(at >= 4)
    nbr = np.where(at == 5)[1].reshape(n, 3)
    assert np.all(at == at.T)
    last = at.max(axis=1)
    limit = np.minimum(last, last[nbr].min(axis=1))
    assert run["samples"] == np.sum(limit - 3)
    fresh = np.zeros((n, int(max(last)) + 1), dtype=np.int64)
    for i in range(n):
        fresh[i] = np.bincount(at[i], weights=scores, minlength=fresh.shape[1])
    cumulative = fresh.cumsum(axis=1)

    def signed(values):
        ok = np.arange(values.shape[1])[None, :] <= limit[:, None]
        high = (values > 0) & (values > values[nbr].max(axis=1)) & ok
        low = (values < 0) & (values < values[nbr].min(axis=1)) & ok
        return high.astype(int) - low.astype(int)

    full = signed(cumulative)
    new = signed(fresh)
    both = np.where(full == new, full, 0)
    for detected, published in [
        (full, run),
        (new, run["fresh"]),
        (both, run["supported"]),
    ]:
        assert np.sum(detected == 1) == published["positive"]
        assert np.sum(detected == -1) == published["negative"]
        hist = {}
        for sign in (-1, 1):
            diff = np.diff((detected == sign).astype(int), axis=1, append=0)
            ids, start = np.where(diff == 1)
            stops, end = np.where(diff == -1)
            assert np.array_equal(ids, stops)
            length = end - start
            closed = (start >= 4) & (end < limit[ids])
            for L in np.unique(length):
                rec = hist.setdefault(
                    int(L), dict(length=int(L), positive=0, negative=0, closed=0)
                )
                rec["negative" if sign == -1 else "positive"] = int((length == L).sum())
                rec["closed"] += int((closed & (length == L)).sum())
        assert [hist[k] for k in sorted(hist)] == published["histogram"]
    total = sum(run["disjoint"][k] for k in ("same", "opposite", "none"))
    assert (
        sum(np.count_nonzero(row[4 : t - 2]) for t, row in zip(limit, full) if t >= 7)
        == total
    )
    event = run["example"]
    h = event["home"]
    assert list(nbr[h]) == event["neighbours"]
    for x in event["series"]:
        i = x["v"]
        assert (
            cumulative[h, i] == x["total"]
            and list(cumulative[nbr[h], i]) == x["neighbours"]
        )
        assert (
            fresh[h, i] == x["fresh"] and list(fresh[nbr[h], i]) == x["freshNeighbours"]
        )
    for i in range(event["start"], event["end"] + 1):
        assert full[h, i] == event["sign"]


if __name__ == "__main__":
    document = json.loads(Path(sys.argv[2]).read_text())
    for run in document["runs"]:
        audit(Path(sys.argv[1]) / run["run"], run)
    print("Independent check passed", len(document["runs"]))
