"""Compare the two spatial interpolations on the same Janus observer readings.

After full_rings.py --save BOOKS, run from the repository root:
    python tools/interpolation.py BOOKS --out data/interpolation.json

Use local versions v4 onward and the one-based loop order of full-rings.json.
Figures are conditional on the chart and reconstruction in FULL_RINGS.md.
A failed chord test concerns spatial interpolation, not the command hull in
time. Other seeds are matched by archive, receiver, ordered loop and versions.
"""

import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path

import numpy as np

from download import PIN
from full_rings import decode
from hulls import protected
from rectangles import edge_readings
from surface import AXES, OPP, edges, polar, project

SEEDS = (321, 881, 20261224)


def canonical(values):
    """Compare vertices exactly, allowing cyclic shifts and either orientation."""
    track = tuple(x.tobytes() for x in values)
    return min(
        row[k:] + row[:k] for row in (track, track[::-1]) for k in range(len(row))
    )


def winding(turns, bad):
    return [
        None if fail else int(value)
        for value, fail in zip(turns.sum(axis=0), bad.any(axis=0), strict=True)
    ]


def interpolation(w, chord):
    if chord is None:
        return "unresolved"
    if w == chord:
        return "same"
    return "zero" if chord == 0 else "changed"


def compare(w, pair):
    if None in pair:
        return "unresolved"
    if pair == [0, 0]:
        return "zero"
    if 0 in pair:
        return "oneZero"
    if pair == [w, w]:
        return "same"
    return "opposite" if pair == [-w, -w] else "changed"


def read(row, book, slot):
    ring = row["ring"]
    n = len(row["w"])
    sums = np.stack([book[h][:n, slot] for h in ring]).astype("i8")
    bins = sums[:, :, 2:].reshape(len(ring), n, 2, 12)
    commands = (bins - bins[..., OPP])[..., AXES].reshape(len(ring), n, 12)
    turns, bad, robust, straight, invalid = edge_readings(
        commands, np.roll(commands, -1, axis=0)
    )
    w = winding(turns, bad)
    assert w == row["w"]
    assert [i + 4 for i, safe in enumerate(robust.all(axis=0)) if safe and w[i]] == row[
        "robust"
    ]
    # Recheck each advertised time interval against all its contact hulls.
    clear = [
        i + 4
        for i, value in enumerate(w[:-1])
        if value
        and w[i + 1] == value
        and all(protected(commands, a, b, i) for a, b in edges(list(range(len(ring)))))
    ]
    assert clear == row["clear"]
    return sums, commands, winding(straight, invalid)


def audit(report, books):
    raw = report.read_bytes()
    data = json.loads(raw)
    assert data["manifestSha256"] == PIN
    groups = defaultdict(dict)
    for run in data["runs"]:
        for star in run["stars"]:
            group = groups[run["run"], star["home"]]
            assert run["seed"] not in group
            group[run["seed"]] = star

    unique = {key: set() for key in ("sums", "commands", "quadratics")}
    totals = Counter(total=0, same=0, zero=0, changed=0, unresolved=0)
    endpoints = totals.copy()
    controls = totals.copy()
    controls.update(oneZero=0, opposite=0, protected=0)
    differences = []
    intervals = []
    triples = []
    digests = {}
    samples = 0
    for (name, home), group in groups.items():
        assert set(group) == set(SEEDS)
        first = group[SEEDS[0]]
        visits = {h for row in first["history"] for h in row["ring"]}
        path = books / f"{name}-{home}.bin"
        binary = path.read_bytes()
        digests[path.name] = sha256(binary).hexdigest()
        book = decode(binary, home, first["measurements"], visits)
        for loop, rows in enumerate(
            zip(*(group[s]["history"] for s in SEEDS), strict=True), 1
        ):
            ref = rows[0]
            assert all(
                r["ring"] == ref["ring"] and len(r["w"]) == len(ref["w"]) for r in rows
            )
            chord_rows = []
            for slot, row in enumerate(rows):
                sums, commands, chords = read(row, book, slot)
                chord_rows.append(chords)
                samples += len(chords)
                for i, w in enumerate(row["w"]):
                    if not w:
                        continue
                    v, chord = i + 4, chords[i]
                    passing = v in row["clear"] or v - 1 in row["clear"]
                    key = dict(
                        run=name, seed=SEEDS[slot], home=home, loop=loop, v=v, w=w
                    )
                    q = commands[:, i]
                    unique["sums"].add(canonical(sums[:, i]))
                    unique["commands"].add(canonical(q))
                    unique["quadratics"].add(canonical(polar(q, q, project(q))))
                    result = interpolation(w, chord)
                    totals["total"] += 1
                    totals[result] += 1
                    if passing:
                        endpoints["total"] += 1
                        endpoints[result] += 1
                    if chord != w:
                        differences.append(dict(**key, chord=chord, protected=passing))
                    if v not in row["clear"]:
                        continue
                    other = []
                    for j, alt in enumerate(rows):
                        if j == slot:
                            continue
                        pair = alt["w"][i : i + 2]
                        clear = v in alt["clear"]
                        other.append(dict(seed=SEEDS[j], w=pair, protected=clear))
                        controls["total"] += 1
                        controls[compare(w, pair)] += 1
                        controls["protected"] += int(clear)
                    intervals.append(dict(**key, other=other))
            # Include all cross-seed agreements at a single nonzero reading,
            # including the follow-up on each seed where available.
            for i, w in enumerate(ref["w"]):
                if w and all(r["w"][i] == w for r in rows):
                    triples.append(
                        dict(
                            run=name,
                            home=home,
                            loop=loop,
                            v=i + 4,
                            w=w,
                            chord=[c[i] for c in chord_rows],
                            next=[r["w"][i + 1] for r in rows]
                            if i + 1 < len(ref["w"])
                            else [],
                        )
                    )

    assert samples == data["totals"]["samples"]
    assert totals["total"] == data["totals"]["nonzero"]
    assert len(intervals) == data["totals"]["protected"]
    assert len(differences) + totals["same"] == totals["total"]
    assert controls["total"] == 2 * len(intervals)
    return dict(
        manifestSha256=PIN,
        fullRingsSha256=sha256(raw).hexdigest(),
        bookSha256=digests,
        seeds=SEEDS,
        scope="All nonzero command windings. One-based loop. Null means unresolved. Protected marks either endpoint of a protected command interval.",
        samples=samples,
        all=totals,
        protected=endpoints,
        unique={k: len(v) for k, v in unique.items()},
        differences=differences,
        controls=controls,
        intervals=intervals,
        tripleMatches=triples,
    )


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run with assertions enabled")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("books", type=Path)
    parser.add_argument("--report", type=Path, default=Path("data/full-rings.json"))
    parser.add_argument("--out", type=Path, default=Path("data/interpolation.json"))
    args = parser.parse_args()
    result = audit(args.report, args.books)
    args.out.write_text(json.dumps(result, separators=(",", ":")) + "\n")
    print(
        {
            k: result[k]
            for k in ("all", "protected", "controls", "unique", "tripleMatches")
        }
    )
