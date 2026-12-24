"""Check the new observer receipts and build links into the measured surface map."""

from collections import Counter
from fractions import Fraction
from hashlib import sha256
from pathlib import Path
import json

from download import PIN

ROOT = Path(__file__).resolve().parents[1] / "data"


def load(name):
    return json.loads((ROOT / (name + ".json")).read_bytes())


def digest(name):
    return sha256((ROOT / name).read_bytes()).hexdigest()


def verify():
    cycles = load("pair-cycles")
    checks = load("pair-check")
    moves = load("core-transfers")
    results = load("follow-core")
    turns = load("turns")
    colour = load("colour-commands")
    light = load("polarization")
    assert all(
        x["manifestSha256"] == PIN
        for x in [cycles, checks, moves, results, turns, colour]
    )
    assert checks["cyclesSha256"] == digest("pair-cycles.json")
    assert all(digest(name) == d for name, d in results["inputs"].items())
    assert len(checks["cycleTransfers"]) == 41
    assert sum(x["certified"] for x in checks["cycleTransfers"]) == 3
    assert checks["ambiguous"] == checks["moving"] == 20
    assert colour["summary"]["v5Dimensions"] == {"8": 5084, "2": 1, "1": 15}
    assert light["manifest_sha256"] == PIN and light["l0"]["data_sha256"] == digest(
        "polarization-l0.json"
    )
    assert (
        light["l0"]["runs"] == 1728
        and light["l0"]["all_full_replies_second_harmonic_zero"]
    )
    assert light["pooled"]["ring_n"] == 2732485
    assert turns["followup"]["nativeRuns"] == len(turns["followup"]["rows"]) == 720
    for name, n, split in [
        ("sphere-L9", 8736813, 0.39784),
        ("slice-L202-R3072", 23603807, 0.39995),
    ]:
        x = turns["runs"][name]["pooled"]
        assert (
            x["n"] == n
            and x["endpointsWithBothSigns"] == 120
            and round(x["split"]["mean"], 5) == split
        )
    runs = moves["runs"]
    totals = sum((Counter(r["outcomes"]) for r in runs), Counter())
    assert sum(totals.values()) == 1952 and totals["pass"] == 155
    assert sum(r["nativeReplays"] for r in runs) == 18
    changes = Counter()
    hops = set()
    for run in runs:
        assert len(run["transfers"]) == run["outcomes"].get("pass", 0)
        for x in run["transfers"]:
            changes.update(y[-1] for y in x["alignments"])
            assert any(y[-1] != "pass" for y in x["alignments"])
            hops.add(
                (
                    run["level"],
                    run["seed"],
                    x["version"],
                    x["origin"],
                    x["target"],
                    x["sign"],
                )
            )
    assert len(hops) == 155 and sum(k[-1] > 0 for k in hops) == 88
    assert sum(changes.values()) == 3078 and changes["pass"] == 1975
    assert results["lengths"] == {"2": 103, "3": 37, "4": 3}
    assert len(results["longest"]) == 3
    for row in results["longest"]:
        seed = row["seed"]
        assert row["counts"]["pass"] == {321: 9, 881: 14, 20261224: 22}[seed]
        readings = load(f"map-L3-{seed}")["w"]
        for i, loop in enumerate(row["loops"]):
            t = row["first"] + i
            assert readings[loop][t - 4] == row["sign"]
            if i and loop != row["loops"][i - 1]:
                assert (3, seed, t - 1, row["loops"][i - 1], loop, row["sign"]) in hops
        for key in ["local", "contrast"]:
            r = row[key]
            a, b, c, d = [[Fraction(x) for x in line] for line in r["rows"]]
            u, v, w = ([p - q for p, q in zip(z, a, strict=True)] for z in [b, c, d])
            det = sum(
                u[i] * (v[i - 2] * w[i - 1] - v[i - 1] * w[i - 2]) for i in range(3)
            )
            assert det == Fraction(r["determinant"]) != 0


def cards():
    html = []
    for row in sorted(load("follow-core")["longest"], key=lambda x: x["sign"]):
        seed, first = row["seed"], row["first"]
        label = "Negative" if row["sign"] < 0 else "Positive"
        steps = []
        for i, loop in enumerate(row["loops"]):
            v = first + i
            url = f"./?level=3&amp;seed={seed}&amp;v={v}&amp;mode=wind&amp;loop={loop}"
            steps.append(
                f'<a href="{url}" aria-label="L3 seed {seed}, version {v}, ring {loop}"><span>v{v}</span>{loop}</a>'
            )
        keep = row["counts"]["pass"]
        total = len(row["clockChanges"])
        html.append(
            f'<article><h3>{label} · seed {seed}</h3><div class="core-steps">{"".join(steps)}</div><p>Survives {keep} of {total} clock shifts</p></article>'
        )
    return "\n".join(html)
