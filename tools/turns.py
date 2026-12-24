"""Janus v1. Test signed memory and a mirror contrast on new replies.

From universes with the pinned OPH checkout on PYTHONPATH:
python tools/turns.py /path/to/20261224-janus-v1 > data/turns.json
"""

from hashlib import sha256
import json
from pathlib import Path
import sys

import numpy as np

from curved import MANIFEST, verified
from model.candidate_laws.janus import law, network


def settle():
    """Intervene on the question of peer 5. Read only the new page at peer 2."""
    near = network.levels()[0][0].across.tolist()
    assert near[0] == [1, 5, 2]
    start = law.opening(20, 321)
    observed = {}
    rows = []
    for b in [7, 5, 10, 11, 0]:
        # Prepare A=0, C=1. Sample the complete middle and final pole support.
        acc = np.zeros(2, dtype=np.int64)
        for u, v in np.ndindex(12, 12):
            tape = ((0, ((0, 0), (b, u), (1, v))),) + start[1:]
            pages, books, _, versions = law.run(0, tape)
            own = books[0][0][0][0]
            for k, peer in enumerate(near[0]):
                incoming = books[peer][0][peer][1][near[peer].index(0)]
                assert versions[peer][3] == 4 and incoming == own[: k + 1]
                assert incoming[-1] == pages[0, peer]
            assert own[0].w == 1
            mid, end = incoming[1:]
            assert mid.q == b and end.q == 1
            x, y = law.weight(b, u)
            i, j = law.weight(1, v)
            acc += end.w * np.array([x * i + 5 * y * j, x * j + y * i])
            rows.append([b, u, v, mid.x, mid.y, mid.w, end.x, end.y, end.w])
        expect = {7: [320, 0], 5: [320, 0], 10: [-320, 0], 11: [-320, 0], 0: [0, 320]}
        observed[b] = acc.tolist()
        assert observed[b] == expect[b]
    index = {tuple(r[:3]): r[3:] for r in rows}
    changes = []
    for v in range(12):
        # Only the requested port differs. The two transmitted signs at the
        # preceding slot, the two private pole draws and final question match.
        a, b = index[7, 0, v], index[10, 0, v]
        assert a[:3] == b[:3] == [1, 1, 1] and a[4] == b[4]
        if a[-1] != b[-1]:
            changes.append(v)
    for (b, u, v), record in index.items():
        blank = index[b, network.opp[u], v]
        assert blank[:2] == [-x for x in record[:2]] and blank[2:] == record[2:]
    assert changes and len(changes) < 12
    return dict(
        nativeRuns=len(rows),
        observer=2,
        source=0,
        peer=5,
        sealVersion=4,
        endWeightNumeratorsOver1600=observed,
        matchedPoleChanges=changes,
        reversedMiddlePoleChanges=0,
        columns="B u v x2 y2 w2 x3 y3 w3",
        rows=rows,
    )


def receipt(root, run):
    """Recover the sealed authors delivered to this observer, including at L202."""
    (o,) = [
        o
        for o in run["observers"]
        if o["role"] in ("home 0", "observer 0") and o["primary"]
    ]
    n = run["homes_in_this_run"]
    raw = np.frombuffer(verified(root, run, o["journal"]), "<u4")
    hits = np.zeros(n + 1, dtype=np.int32)
    idx = 0
    for version in range(4, o["last_version"] + 1):
        t, m = map(int, raw[idx : idx + 2])
        assert t == version and m > 0
        a, b = raw[idx + 2 : idx + 2 + 2 * m].reshape(m, 2).T
        assert np.all((a < b) & (b <= n))
        if t == 4:
            assert m == 1 and (int(a[0]), int(b[0])) == (o["home"], o["home"] + 1)
        np.add.at(hits, a, 1)
        np.add.at(hits, b, -1)
        idx += 2 + 2 * m
    np.cumsum(hits, out=hits)
    assert idx == len(raw) and hits[-1] == 0 and hits.min() == 0 and hits.max() == 1
    assert hits.sum() == o["seals_held"]
    return o, hits[:-1].astype(bool)


def turns():
    """For each oriented A,C tag a middle turn by shape and handedness.

    Fold B,C onto the five nearest rays surrounding A. Exclude repeated axes.
    Mirror swaps offsets k and -k. Keep the original signs for the return.
    """
    code = np.full((12, 12, 12), -1, dtype=int)
    for a, b, c in np.ndindex(code.shape):
        ring = network.frames.R[a]
        if any(x in (y, network.opp[y]) for x, y in [(a, b), (a, c), (b, c)]):
            continue
        i, j = [ring.index(q if q in ring else network.opp[q]) for q in (b, c)]
        code[a, b, c] = (i - j) % 5 - 1
        assert (code[a, b, c] in (0, 3)) == (
            network.side(a, b) * network.side(b, c) * network.side(a, c) == 1
        )
    assert np.sum(code >= 0) == 960
    return code


def measure(root, run, mask, seed):
    code = turns()
    s = np.array([[network.side(i, j) for i in range(12)] for j in range(12)])
    data = np.frombuffer(verified(root, run, f"pages-{seed}.bin"), "u1").reshape(
        len(mask), 3
    )
    hist = np.zeros(12 * 12 * 4 * 2, dtype=np.int64)
    chunk = 2**19
    for i in range(0, len(mask), chunk):
        part = data[i : i + chunk][mask[i : i + chunk]]
        if not len(part):
            continue
        x, y, w = [2 * ((part >> k) & 1).astype(int) - 1 for k in range(3)]
        assert np.all(x * y == w) and part.max() < 96
        a, b, c = (part.astype(int) >> 3).T
        tag = code[a, b, c]
        value = w[:, 0] * w[:, 2] * s[a, c]
        key = (((a * 12 + c) * 4 + tag) * 2 + (value > 0))[tag >= 0]
        hist += np.bincount(key, minlength=len(hist))
    return hist.reshape(12, 12, 4, 2)


def stats(h):
    # Cells contain the two possible signed returns, minus then plus.
    def mean(z):
        return (z[..., 1] - z[..., 0]) / z.sum(axis=-1)

    pooled = h.sum(axis=(0, 1))
    cells = h[h.sum(axis=(2, 3)) > 0]
    assert cells.shape == (120, 4, 2) and cells.sum(axis=-1).min() > 0
    positive = cells[:, 0] + cells[:, 3]
    negative = cells[:, 1] + cells[:, 2]

    def contrast(a, b):
        return dict(
            mean=float(mean(a) - mean(b)),
            modelSE=float(np.sqrt(0.96 * (1 / a.sum() + 1 / b.sum()))),
        )

    return dict(
        n=int(pooled.sum()),
        byTurn=pooled.tolist(),
        means=mean(pooled).tolist(),
        plus=float(mean(positive.sum(axis=0))),
        minus=float(mean(negative.sum(axis=0))),
        split=contrast(positive.sum(axis=0), negative.sum(axis=0)),
        mirror=[contrast(pooled[0], pooled[3]), contrast(pooled[1], pooled[2])],
        endpointsWithBothSigns=int(np.sum((mean(positive) > 0) & (mean(negative) < 0))),
        minEndpointSplit=float((mean(positive) - mean(negative)).min()),
    )


def main(root):
    assert __debug__
    manifest = (Path(__file__).resolve().parents[1] / "data/manifest.json").read_bytes()
    assert sha256(manifest).hexdigest() == MANIFEST
    release = json.loads(manifest)
    out = dict(manifestSha256=MANIFEST, turnOrder=[1, 2, -2, -1], runs={})
    for name in ["sphere-L9", "slice-L202-R3072"]:
        (run,) = [r for r in release["runs"] if r["run"] == name]
        o, mask = receipt(root, run)
        hist = [measure(root, run, mask, s) for s in release["seeds"]]
        counts = np.sum(hist, axis=0)
        out["runs"][name] = dict(
            observer=o,
            bySeed={s: stats(h) for s, h in zip(release["seeds"], hist, strict=True)},
            pooled=stats(counts),
            byEndpoint={
                f"{a},{c}": counts[a, c].tolist()
                for a, c in np.ndindex(12, 12)
                if counts[a, c].sum()
            },
        )
        print(name, out["runs"][name]["pooled"], file=sys.stderr, flush=True)
    out["followup"] = settle()
    print(json.dumps(out, separators=(",", ":")))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
