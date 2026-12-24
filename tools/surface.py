"""Measure signed winding lifetimes from Janus v1 released pages and arrivals.

Usage: python surface.py RELEASE_DIRECTORY --out surface.json
Only numpy and the standard library are required. No simulator inputs are read.
"""

import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import numpy as np

# Chart conventions from model/archived_laws/hinge/screen.py and
# model/candidate_laws/janus/fields/readings.py. See the release README.
BASE = (
    (0, 1, 2),
    (0, 3, 1),
    (0, 2, 4),
    (0, 6, 3),
    (0, 4, 6),
    (1, 5, 2),
    (1, 3, 7),
    (1, 7, 5),
    (2, 8, 4),
    (2, 5, 8),
    (3, 6, 9),
    (3, 9, 7),
    (4, 10, 6),
    (4, 8, 10),
    (5, 7, 11),
    (5, 11, 8),
    (6, 10, 9),
    (7, 9, 11),
    (8, 11, 10),
    (9, 10, 11),
)
OPP = (3, 2, 1, 0, 7, 6, 5, 4, 11, 10, 9, 8)
NEAR = (
    (1, 5, 7, 10, 11),
    (0, 5, 7, 8, 9),
    (3, 4, 6, 10, 11),
    (2, 4, 6, 8, 9),
    (2, 3, 5, 9, 11),
    (0, 1, 4, 9, 11),
    (2, 3, 7, 8, 10),
    (0, 1, 6, 8, 10),
    (1, 3, 6, 7, 9),
    (1, 3, 4, 5, 8),
    (0, 2, 6, 7, 11),
    (0, 2, 4, 5, 10),
)
AXES = (0, 1, 4, 5, 8, 9)
GRAM = np.array(
    [[0 if i == j else 1 if j in NEAR[i] else -1 for i in AXES] for j in AXES],
    dtype="i8",
)
ABSENT, UNRESOLVED = 126, 127


def chart(level):
    triangles = BASE
    count = 12
    for _ in range(level):
        links = sorted(
            {tuple(sorted((a, b))) for ring in triangles for a, b in edges(ring)}
        )
        middle = {pair: k + count for k, pair in enumerate(links)}
        count += len(links)
        children = []
        for tri in triangles:
            x, y, z = (middle[tuple(sorted(edge))] for edge in edges(tri))
            a, b, c = tri
            children.extend(((a, x, z), (b, y, x), (c, z, y), (x, y, z)))
        triangles = children
    corner = {(a, b): h for h, tri in enumerate(triangles) for a, b in edges(tri)}
    followers = [dict() for _ in range(count)]
    adjacent = [set() for _ in triangles]
    for (a, b), i in corner.items():
        j = corner[b, a]
        followers[a][i] = j
        adjacent[i].add(j)
    rings = []
    for mapping in followers:
        loop = [min(mapping)]
        while mapping[loop[-1]] != loop[0]:
            assert len(loop) < 6
            loop.append(mapping[loop[-1]])
        assert set(loop) == mapping.keys()
        rings.append(loop)
    assert (
        all(len(r) in (5, 6) for r in rings) and sum(len(r) == 5 for r in rings) == 12
    )
    assert len(corner) == 3 * len(triangles)
    if level == 0:
        assert [rings[0], rings[2]] == [[0, 1, 3, 4, 2], [0, 2, 8, 9, 5]]
    pairs = sorted((a, b) for a, b in corner if a < b)
    # Orient each home contact from the first ring in the pair.
    contacts = [(corner[a, b], corner[b, a]) for a, b in pairs]
    return rings, np.array(pairs), np.array(contacts), adjacent


def edges(loop):
    return zip(loop, loop[1:] + loop[:1])


def load_file(root, run, name):
    raw = (root / run["run"] / name).read_bytes()
    meta = next(f for f in run["files"] if f["name"] == name)
    assert len(raw) == meta["bytes"] and sha256(raw).hexdigest() == meta["sha256"]
    return raw


def deliveries(raw, n, adjacent):
    words = np.frombuffer(raw, dtype="<u4").tolist()
    pos = 0
    expected_count = 0
    arrival = np.full((n, n), -1, dtype=np.int16)
    last = np.full(n, -1, dtype=np.int16)
    while pos < len(words):
        home, length = words[pos : pos + 2]
        assert 0 <= home < n and last[home] == -1
        pos += 2
        stop = pos + length
        expected = 4
        while pos < stop:
            v, count = words[pos : pos + 2]
            assert v == expected and count > 0
            pos += 2
            for k in range(count):
                low, high = words[pos], words[pos + 1]
                pos += 2
                assert 0 <= low < high <= n
                # Validate duplicate deliveries with the final seal count.
                arrival[home, low:high] = v - 4
                expected_count += high - low
            expected += 1
        assert pos == stop
        last[home] = v
    assert np.all(arrival >= 0) and expected_count == n * n
    assert np.all(np.diag(arrival) == 0) and np.count_nonzero(arrival == 0) == n
    assert all(
        set(np.flatnonzero(row == 1)) == adjacent[i] for i, row in enumerate(arrival)
    )
    assert np.array_equal(arrival, arrival.T)
    return arrival, last


def commands(raw, arrival):
    n = len(arrival)
    words = np.frombuffer(raw, dtype="u1").reshape(n, 3)
    assert (words < 96).all()
    x, y, w = [((words >> k) & 1).astype("i8") * 2 - 1 for k in range(3)]
    assert np.array_equal(x * y, w)
    basis = np.eye(12, dtype="i8")
    basis = (basis - basis[:, OPP])[:, AXES]
    dirs = basis[(words >> 3) & 15]
    local = np.concatenate(
        [(dirs * sign[:, :, None]).sum(axis=1) for sign in (x, y)], axis=1
    )
    # Only the journal supplies the arrival time, not contact distance.
    out = np.zeros((n, int(arrival.max()) + 1, 12), dtype="i8")
    for i, t in enumerate(arrival):
        np.add.at(out[i], t, local)
    out = out.cumsum(axis=1)
    assert np.all(out[:, -1, :] == out[0, -1, :])
    return out


def project(p):
    return np.concatenate([p[..., :6] @ GRAM, p[..., 6:] @ GRAM], axis=-1)


def polar(p, q, g):
    # Exact real and imaginary parts, each in 1,sqrt(5), for sqrt(5) Z.
    a, b = p[..., :6], p[..., 6:]

    def real(t):
        return np.sum(a * t[..., :6] - b * t[..., 6:], axis=-1)

    def imag(t):
        return np.sum(a * t[..., 6:] + b * t[..., :6], axis=-1)

    return np.stack([real(g), real(q), imag(g), imag(q)], axis=-1)


def sgn(r, s):
    t = r if r * r > 5 * s * s else s
    return (t > 0) - (t < 0)


def subdivide(a, b, c, depth):
    # Quadratic Bezier arc with controls a,b,c. Midpoint subdivision
    # clears denominators by multiplying all new controls by four.
    xa, ya = sgn(*a[:2]), sgn(*a[2:])
    xc, yc = sgn(*c[:2]), sgn(*c[2:])
    if (xa == ya == 0) or (xc == yc == 0):
        return None
    if xa and xa == xc == sgn(*b[:2]):
        return int(yc > 0) - int(ya > 0) if xa > 0 else 0
    if ya and ya == yc == sgn(*b[2:]):
        return 0
    if depth == 0:
        return None
    m = [i + 2 * j + k for i, j, k in zip(a, b, c)]
    left = subdivide(
        [4 * i for i in a], [2 * (i + j) for i, j in zip(a, b)], m, depth - 1
    )
    if left is None:
        return None
    right = subdivide(
        m, [2 * (j + k) for j, k in zip(b, c)], [4 * k for k in c], depth - 1
    )
    return None if right is None else left + right


def signs(x):
    assert np.max(np.abs(x)) < 1_000_000_000
    r, s = x[..., ::2], x[..., 1::2]
    return np.sign(np.where(r * r > 5 * s * s, r, s))


def crossings(a, b, c):
    sa, sb, sc = map(signs, (a, b, c))
    easy = np.any((sa != 0) & (sa == sb) & (sa == sc), axis=-1)
    delta = (sc[..., 1] > 0).astype("i8") - (sa[..., 1] > 0).astype("i8")
    counted = np.where(sa[..., 0] > 0, delta, 0)
    bad = np.zeros_like(easy)
    for idx in zip(*np.where(~easy)):
        aa, bb, cc = (arr[idx].tolist() for arr in (a, b, c))
        k = subdivide(aa, bb, cc, 18)
        rev = subdivide(cc, bb, aa, 18)
        assert (k is None and rev is None) or (k is not None and rev == -k)
        if k is None:
            bad[idx] = True
        else:
            counted[idx] = k
    return counted, bad


def windings(cmd, last, pairs, contacts, rings):
    g = project(cmd)
    z = polar(cmd, cmd, g)
    f1, f2 = pairs.T
    i, j = contacts.T
    coeff = polar(cmd[i], cmd[j], g[j])
    turns, bad = crossings(z[i], coeff, z[j])
    deg = np.zeros((len(rings), cmd.shape[1]), dtype="i8")
    lost = np.zeros_like(deg)
    for indices, factor in [(f1, 1), (f2, -1)]:
        np.add.at(deg, indices, factor * turns)
        np.add.at(lost, indices, bad)
    limit = np.array([last[loop].min() for loop in rings])
    present = np.arange(cmd.shape[1]) + 4 <= limit[:, None]
    deg[lost > 0] = UNRESOLVED
    deg[~present] = ABSENT
    for row in deg.T:
        if np.max(row) < ABSENT:
            assert row.sum() == 0
    # Each settled observer retains the same complete set.
    assert np.all((deg[:, -1] == 0) | (deg[:, -1] >= ABSENT))
    return deg


def segments(row):
    """Maximal runs of one nonzero signed integer. Missing samples interrupt."""
    row = row.tolist()
    p = 0
    while p < len(row):
        start = p
        k = row[p]
        p += 1
        while p < len(row) and row[p] == k:
            p += 1
        if k == 0 or k >= ABSENT:
            continue
        left = row[start - 1] if start and row[start - 1] < ABSENT else None
        right = row[p] if p < len(row) and row[p] < ABSENT else None
        yield start + 4, p + 3, k, left, right


def lifetime(deg, pairs, rings):
    valid = deg < ABSENT
    same = (deg[:, :-1] * deg[:, 1:] < 0) & valid[:, :-1] & valid[:, 1:]
    positive = (deg > 0) & valid
    negative = deg < 0
    tracks = []
    for idx, row in enumerate(deg):
        for a, b, k, p, q in segments(row):
            tracks.append(
                dict(
                    loop=rings[idx],
                    start=a,
                    end=b,
                    length=b - a + 1,
                    winding=k,
                    before=p,
                    after=q,
                    closed=p is not None and q is not None,
                )
            )
    hist = {}
    for t in tracks:
        length = t["length"]
        r = hist.setdefault(
            length, dict(length=length, positive=0, negative=0, closed=0)
        )
        r["positive" if t["winding"] > 0 else "negative"] += 1
        r["closed"] += int(t["closed"])
    assert sum(t["length"] for t in tracks) == int((positive | negative).sum())
    i, j = pairs.T
    p, q = deg[i], deg[j]
    pair_index = np.where((np.abs(p) == 1) & (q == -p), p, 0)
    pair_index[(p >= ABSENT) | (q >= ABSENT)] = UNRESOLVED
    pair_index[(p == ABSENT) | (q == ABSENT)] = ABSENT
    paired = []
    for edge, row in enumerate(pair_index):
        a, b = map(int, pairs[edge])
        for start, end, k, prev, nxt in segments(row):
            left, right = (a, b) if k > 0 else (b, a)
            paired.append(
                dict(
                    loops=[rings[left], rings[right]],
                    start=start,
                    end=end,
                    length=end - start + 1,
                    windings=[1, -1],
                    closed=prev is not None and nxt is not None,
                    before=None
                    if prev is None
                    else deg[[left, right], start - 5].tolist(),
                    after=None if nxt is None else deg[[left, right], end - 3].tolist(),
                )
            )
    ph = Counter(t["length"] for t in paired)
    count = np.count_nonzero(np.abs(pair_index) == 1, axis=0)
    assert sum(t["length"] for t in paired) == int(count.sum())

    def examples(items):
        examples = []
        order = sorted(items, key=lambda t: (-t["length"], not t["closed"], t["start"]))
        for pred in (
            lambda t: True,
            lambda t: t["closed"],
            lambda t: t.get("winding", 1) > 0,
            lambda t: t.get("winding", 1) < 0,
        ):
            item = next((t for t in order if pred(t)), None)
            if item is not None and item not in examples:
                examples.append(item)
        return examples

    def summary(t):
        row = deg[:, t]
        return dict(
            version=t + 4,
            samples=int((row != ABSENT).sum()),
            unresolved=int((row == UNRESOLVED).sum()),
            positive=int(positive[:, t].sum()),
            negative=int(negative[:, t].sum()),
            pairs=int(count[t]),
        )

    return dict(
        faces=len(rings),
        first=4,
        last=deg.shape[1] + 3,
        samples=int((deg != ABSENT).sum()),
        unresolved=int((deg == UNRESOLVED).sum()),
        positive=int(positive.sum()),
        negative=int(negative.sum()),
        flips=int(same.sum()),
        tracks=len(tracks),
        closed=sum(t["closed"] for t in tracks),
        leftOpen=sum(t["before"] is None for t in tracks),
        rightOpen=sum(t["after"] is None for t in tracks),
        histogram=[hist[k] for k in sorted(hist)],
        pairs=len(paired),
        pairSamples=int((pair_index != ABSENT).sum()),
        pairUnresolved=int((pair_index == UNRESOLVED).sum()),
        pairClosed=sum(t["closed"] for t in paired),
        pairHistogram=[dict(length=k, count=ph[k]) for k in sorted(ph)],
        examples=examples(tracks),
        pairExamples=examples(paired),
        windingCounts=dict(sorted(Counter(deg[valid].tolist()).items())),
        series=[summary(t) for t in range(deg.shape[1])],
    )


def survey(root):
    if not __debug__:
        raise RuntimeError("Use enabled assertions.")
    manifest = (root / "manifest.json").read_bytes()
    meta = json.loads(manifest)
    assert meta["release"] == "20261224-janus-v1"
    runs = []
    for level in range(4):
        run = next(
            r for r in meta["runs"] if r["run"] == f"sphere-L{level}-every-journal"
        )
        check = json.loads(load_file(root, run, "check.json"))
        kernel = json.loads(load_file(root, run, "kernel.json"))
        n = run["homes_in_this_run"]
        assert (
            check["ok"]
            and check["journals_equal"] == kernel["homes"] == n == 20 * 4**level
        )
        loops, pairs, contacts, adj = chart(level)
        raw = load_file(root, run, "journals-all.u32")
        arrival, last = deliveries(raw, n, adj)
        assert (
            last.min() == kernel["last_version_min"]
            and last.max() == kernel["last_version_max"]
        )
        for seed in meta["seeds"]:
            data = load_file(root, run, f"pages-{seed}.bin")
            cmd = commands(data, arrival)
            deg = windings(cmd, last, pairs, contacts, loops)
            result = lifetime(deg, pairs, loops)
            print(
                level,
                seed,
                result["tracks"],
                result["pairs"],
                max([t["length"] for t in result["examples"]], default=0),
                flush=True,
            )
            runs.append(
                dict(
                    run=run["run"],
                    level=level,
                    seed=seed,
                    homes=n,
                    pageSha256=sha256(data).hexdigest(),
                    journalSha256=sha256(raw).hexdigest(),
                    **result,
                )
            )
    return dict(
        release=meta["release"],
        baseUrl=meta["base_url"],
        manifestSha256=sha256(manifest).hexdigest(),
        runs=runs,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("release", type=Path)
    parser.add_argument("--out", type=Path, default=Path("surface.json"))
    args = parser.parse_args()
    result = survey(args.release)
    args.out.write_text(json.dumps(result, separators=(",", ":")) + "\n")
