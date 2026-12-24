"""Full measured trajectories of all released named Janus receivers."""

from pathlib import Path
import sys
import json
from hashlib import sha256
from itertools import groupby
import numpy as np
from curved import OPP, NEAR, exact_zeros
from rectangles import contact_graph
from download import PIN
from scalar import count, peak

R = np.eye(12, dtype="i8")
R = R - R[OPP]
oblique = R[NEAR].sum(axis=1)
identity = np.eye(12, dtype="i8")
J = np.ones_like(identity)
# G = R+oblique/sqrt(5). P3 = G/4. P1=J/12. P8=identity-P3-P1.
assert np.array_equal(5 * R @ R + oblique @ oblique, 20 * R)
assert np.array_equal(R @ oblique + oblique @ R, 4 * oblique)
assert not np.any(J @ R) and not np.any(J @ oblique)
assert R.trace() == 12 and oblique.trace() == 0


def detector(x, y, m1, m2):
    # Test both irrational coefficients separately. Bounds all reductions.
    assert max(int(abs(x).max()), int(abs(y).max())) ** 2 * 144 * 32 < 2**63
    nonzero = np.zeros(len(x), dtype=bool)
    same = np.ones(len(x), dtype=bool)
    values = []
    for g in (m1, m2):
        xx = ((x @ g) * x).sum(axis=1)
        yy = ((y @ g) * y).sum(axis=1)
        xy = ((x @ g) * y).sum(axis=1)
        values.append(xx)
        nonzero |= xx != 0
        same &= (xx == yy) & (xy == 0)
    return same & nonzero, np.column_stack(values)


def runs_of(values):
    pos = 4
    for k, group in groupby(values):
        n = len(list(group))
        if k:
            yield dict(sign=int(k), start=pos, length=n)
        pos += n


def read(r, seed, records, stars):
    name = r["run"]
    file = records / f"{name}-{seed}.txt"
    raw = np.loadtxt(file, dtype="i8")
    assert raw.shape == (sum(a["last_version"] - 3 for a in r["observers"]), 28)
    x, y = raw[:, 4:16], raw[:, 16:28]
    core, mag = detector(x, y, R, oblique)
    other, mag8 = detector(x, y, 12 * identity - J - 3 * R, -3 * oblique)
    z, null = exact_zeros(raw[None, :, 3:])
    assert np.array_equal(core, (z & ~null)[0])
    hits = []
    for i in np.flatnonzero(core | other):
        hits.append(
            dict(
                home=int(raw[i, 0]),
                v=int(raw[i, 1]),
                seals=int(raw[i, 2]),
                rank3=mag[i].tolist() if core[i] else None,
                rank8=mag8[i].tolist() if other[i] else None,
                central=[int(x[i].sum()), int(y[i].sum())],
                bins=raw[i, 4:].tolist(),
            )
        )
    table = {}
    for o in r["observers"]:
        h = o["home"]
        values = raw[raw[:, 0] == h]
        assert np.array_equal(values[:, 1], np.arange(4, o["last_version"] + 1))
        assert values[-1, 2] == o["seals_held"]
        table[h] = values
    centres = []
    for h, peers in stars.items():
        members = [h] + peers
        n = min(len(table[j]) for j in members)
        u = np.array([table[j][:n, 3] for j in members])
        fresh = np.diff(u, axis=1, prepend=0)
        readings = [peak(row) for row in u.T]
        new = [peak(row) for row in fresh.T]
        common = [a if a == b else 0 for a, b in zip(readings, new)]
        track = list(runs_of(readings))
        top = max(track, key=lambda s: s["length"], default=None)
        if top:
            top = top.copy()
            i = top["start"] - 4
            top["u"] = u[:, i : i + top["length"]].tolist()
            top["fresh"] = new[i : i + top["length"]]
        # Preserve the exact integer traces for an interactive lookup.
        centres.append(
            dict(
                home=h,
                peers=peers,
                first=4,
                last=n + 3,
                trace=u.tolist(),
                stats=count([readings]),
                fresh=count([new]),
                supported=count([common]),
                example=top,
            )
        )
    return dict(
        run=name,
        seed=seed,
        level=r["level"],
        homes=r["homes_in_this_run"],
        receivers=len(table),
        events=len(raw),
        last=int(raw[:, 1].max()),
        sha256=sha256(file.read_bytes()).hexdigest(),
        hits=hits,
        null=int(null.sum()),
        centres=centres,
    )


def main(manifest, archive, records, out):
    doc = manifest.read_bytes()
    assert sha256(doc).hexdigest() == PIN
    meta = json.loads(doc)
    result = []
    for r in meta["runs"]:
        if r["level"] < 4:
            continue
        stars = contact_graph(r, archive)
        for s in meta["seeds"]:
            a = read(r, s, records, stars)
            print(
                r["run"],
                s,
                a["events"],
                len(a["hits"]),
                [y["stats"]["longest"] for y in a["centres"]],
                flush=True,
            )
            result.append(a)
    out.write_text(
        json.dumps(dict(manifestSha256=PIN, runs=result), separators=(",", ":")) + "\n"
    )


if __name__ == "__main__":
    if not __debug__:
        raise ValueError("Use assertions")
    main(*map(Path, sys.argv[1:]))
