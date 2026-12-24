"""Retrospective observer question from the actual v71 book and supplied chart.

Only the 65 cases v4..68 are read. The main observer by v71 has every
seal needed throughout all three rings by the triangle inequality.
Every direct check uses the original released journal, independently decoded.
"""

import json
import sys
from pathlib import Path
from hashlib import sha256
from collections import deque
import numpy as np
from download import PIN
from windows import batches
from rectangles import across, contact_graph, edge_readings
from surface import chart, AXES, OPP, edges, UNRESOLVED
from curved import channels
from hulls import protected


def loop(level, h, slot):
    a = h
    result = []
    for _ in range(6):
        result.append(a)
        a, s = across(level, a, slot)
        slot = (s + 1) % 3
        if a == h:
            break
    assert a == h and len(result) in (5, 6) and len(set(result)) == len(result)
    k = result.index(min(result))
    return result[k:] + result[:k]


def stencil(level, h, history, adj):
    rings = [loop(level, h, i) for i in range(3)]
    visits = sorted({p for r in rings for p in r})
    assert {h, *adj} <= set(visits)
    ids = [i for row in history for i in row]
    index = {i: j for j, i in enumerate(ids)}
    assert len(ids) == len(index)
    graph = [[index.get(across(level, i, s)[0], -1) for s in range(3)] for i in ids]

    def ball(p, depth):
        d = [-1] * len(ids)
        q = deque([index[p]])
        d[index[p]] = 0
        while q:
            src = q.popleft()
            if d[src] == depth:
                continue
            for j in graph[src]:
                assert j >= 0, "Required seal absent from receiver"
                if d[j] < 0:
                    d[j] = d[src] + 1
                    q.append(j)
        return np.array(d)

    assert np.array_equal(
        ball(h, 67), np.repeat(np.arange(68), list(map(len, history)))
    )
    assert max(ball(h, 3)[index[p]] for p in visits) <= 3
    d = {p: ball(p, 64) for p in visits}
    across.cache_clear()
    return rings, visits, ids, d


def extract(r, seed, h, adj, st, book, table):
    rings, visits, ids, d = st
    local = channels(b"".join(book[i] for i in ids), len(ids))
    cmd = []
    for p in visits:
        batch = np.zeros((65, 26), dtype="i8")
        use = d[p] >= 0
        np.add.at(batch[:, 0], d[p][use], 1)
        np.add.at(batch[:, 1:], d[p][use], local[use])
        cumulative = batch.cumsum(axis=0)
        if p in [h, *adj]:
            assert np.array_equal(cumulative, table[p][:65, 2:]), (r, h, p, seed)
        z = cumulative[:, 2:].reshape(65, 2, 12)
        cmd.append((z - z[:, :, OPP])[:, :, AXES].reshape(65, 12))
    cmd = np.array(cmd)
    history = []
    best = None
    protected_count = 0
    for ring in rings:
        ix = [visits.index(p) for p in ring]
        k, bad, robust, _, _ = edge_readings(cmd[ix], cmd[ix[1:] + ix[:1]])
        degree = k.sum(axis=0)
        degree[bad.any(axis=0)] = UNRESOLVED
        safe = robust.all(axis=0)
        valid = [
            t
            for t in range(64)
            if degree[t] not in (0, UNRESOLVED) and degree[t] == degree[t + 1]
        ]
        clear = [t for t in valid if all(protected(cmd, i, j, t) for i, j in edges(ix))]
        protected_count += len(clear)
        for t in clear:
            stop = t + 1
            while stop in clear:
                stop += 1
            if best is None or stop - t + 1 > best["length"]:
                best = dict(
                    ring=ring,
                    start=t + 4,
                    end=stop + 4,
                    length=stop - t + 1,
                    winding=int(degree[t]),
                )
        history.append(
            dict(
                ring=ring,
                w=[None if x == UNRESOLVED else x for x in degree.tolist()],
                clear=[t + 4 for t in clear],
                robust=[
                    t + 4
                    for t in range(65)
                    if safe[t] and degree[t] not in (UNRESOLVED, 0)
                ],
            )
        )
    return dict(
        home=h,
        measurements=len(ids),
        history=history,
        protected=protected_count,
        best=best,
    )


def audit(manifest, root, records, windows, out):
    doc = manifest.read_bytes()
    assert sha256(doc).hexdigest() == PIN
    meta = json.loads(doc)
    for level in range(4):
        rings = chart(level)[0]
        assert all(
            loop(level, h, slot) in rings
            for h in range(20 * 4**level)
            for slot in range(3)
        )
    runs = []
    for r in meta["runs"]:
        if r["level"] < 4:
            continue
        name = r["run"]
        level = r["depth"] or r["level"]
        stars = contact_graph(r, root)
        maps = {}
        for h, adj in stars.items():
            maps[h] = stencil(level, h, batches(root / name / f"journal-{h}.u32"), adj)
        for seed in meta["seeds"]:
            file = f"{name}-{seed}"
            payload = (windows / (file + ".bin")).read_bytes()
            rec = np.frombuffer(payload, dtype=[("id", "<u4"), ("page", "V3")])
            book = {int(i): p.tobytes() for i, p in zip(rec["id"], rec["page"])}
            rows = np.loadtxt(records / (file + ".txt"), dtype="i8")
            table = {p: rows[rows[:, 0] == p] for p in set(rows[:, 0])}
            stars_read = [
                extract(name, seed, h, adj, maps[h], book, table)
                for h, adj in stars.items()
            ]
            runs.append(
                dict(
                    run=name,
                    seed=seed,
                    windowSha256=sha256(payload).hexdigest(),
                    stars=stars_read,
                )
            )
        print(name, "verified", flush=True)
    out.write_text(
        json.dumps(dict(manifestSha256=PIN, runs=runs), separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    if not __debug__:
        raise ValueError("Use assertions")
    audit(*map(Path, sys.argv[1:]))
