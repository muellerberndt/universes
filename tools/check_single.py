"""Validate the four issued L3 single-transfer reports and their catalogue.

The compact records support a geometry and score audit. Replaying the
source selection, fields and integer weights requires the sealed surveys.
Only --write replaces single.json. Neither mode changes the reports.
"""

import argparse
from collections import defaultdict, deque
from hashlib import sha256
import json
from math import hypot, isclose, isfinite, sqrt
from pathlib import Path
from statistics import NormalDist

from scipy.special import gammainc, gammaincc

if __package__:
    from . import check_home
    from .route_forecast import FACES
else:
    import check_home
    from route_forecast import FACES

SITE = Path(__file__).resolve().parents[1]
ROOT = SITE / "single"
FREEZE = "769620a6adaebe67ad2bf78898dbf55000d105c96d75aef86e6db30791ab4bca"
REPORTS = {
    "L3-1804": "e391949072bcaaf32ae4d1fcd5cb7854ec403aaa4f9611e3106efc879258e95e",
    "L3-2804": "6c39933b79c094ff76b8b4f3e00d2d36e266b1eb2881b9a3d954bfd26a5d3460",
    "L3-3804": "262cbb63474576977d052bb2ce1b1f08bf5ce17d6a1cb25263ecfb8938e5dc72",
    "L3-41004": "fd3d32e44e4dcda755023dc53215f2aa3f260cfa4b0dd2f4630ba9a4458376c0",
}
RIVALS = ("omit", "advance", "delay", "reverse", "move_plus", "move_minus")
MODELS = ("recorded", *RIVALS)
METHODS = ("native", "independent")
METERS = ("electric", "loop")
RINGS = ("0", "1", "2", "4", "8", "12")
GROUPS = (*RINGS, "home")
LOCAL = ("local0", "local1", "local2")
WINDOWS = ((1, 4), (5, 8), (9, 16), (17, 32), (33, 64))
ALPHA = 0.005 / (4 * 10 * 5 * 2 * 2 * 13)
Z = -NormalDist().inv_cdf(ALPHA / 2)
TESTS = 4 * 2 * 14
Z_CIRC = -NormalDist().inv_cdf(0.005 / (2 * TESTS))


def check(ok, message):
    if not ok:
        raise ValueError(message)


def close(x, y):
    check(isclose(x, y, rel_tol=2e-11, abs_tol=1e-13), f"{x} differs from {y}")


def frozen(name, digest):
    raw = (ROOT / name).read_bytes()
    check(sha256(raw).hexdigest() == digest, "changed " + name)
    return json.loads(raw)


def triangle_edges(face):
    return [tuple(sorted((a, b))) for a, b in zip(face, face[1:] + face[:1])]


def geometry(source, checks):
    # Reconstruct canonical corner IDs by sorting all sides before each split.
    faces = FACES
    for _ in range(3):
        sides = sorted({e for f in faces for e in triangle_edges(f)})
        ids = {e: j for j, e in enumerate(sides, len(faces) // 2 + 2)}
        children = []
        for f in faces:
            a, b, c = f
            x, y, z = (ids[e] for e in triangle_edges(f))
            children.extend(((a, x, z), (b, y, x), (c, z, y), (x, y, z)))
        faces = children
    incident = defaultdict(list)
    for home, face in enumerate(faces):
        for e in triangle_edges(face):
            incident[e].append(home)
    edges = sorted(incident)
    graph = [set() for _ in range(642)]
    for a, b in edges:
        graph[a].add(b)
        graph[b].add(a)

    def distances(side):
        pending = deque(edges[side])
        steps = [-1] * len(graph)
        for i in pending:
            steps[i] = 0
        while pending:
            i = pending.popleft()
            for j in graph[i]:
                if steps[j] < 0:
                    steps[j] = steps[i] + 1
                    pending.append(j)
        return [min(steps[i], steps[j]) for i, j in edges], steps

    side = source["side"]
    check(0 <= side < 1920 and incident[edges[side]] == source["homes"], "source")
    a, b, c, d = source["loads"]
    check(
        all(v in (0, 1, 2) for v in (a, b, c, d))
        and a + b == c + d
        and (a + b) % 2 == 1
        and abs(c - a) == 1
        and c - a == source["gain"],
        "odd transfer",
    )
    radial = distances(side)
    shift = next(i for i, r in enumerate(radial[0]) if r >= 12)
    check(
        shift == source["shifted"]
        and radial[0][shift] == source["distance"]
        and incident[edges[shift]] == source["shifted_homes"],
        "relocated transfer",
    )
    other = distances(shift)
    local = [i for i, e in enumerate(edges) if 0 in incident[e]], sorted(faces[0])
    check(local == (source["local_edge"], source["local_corner"]), "local sites")
    expected, groups = {}, {}
    for k, kind in enumerate(METERS):
        r = radial[k]

        # Number of scored delays strictly before any possible change.
        def before(dist, edge):
            return [v if k else (0 if i == edge else v + 1) for i, v in enumerate(dist)]

        original = before(r, side)
        moved = before(other[k], shift)
        sites = {"home": local[k], **{tag: [i] for tag, i in zip(LOCAL, local[k])}}
        for tag, low, high in zip(RINGS, (0, 1, 2, 4, 8, 12), (1, 2, 4, 8, 12, 65)):
            sites[tag] = [i for i, v in enumerate(r) if low <= v < high]
        for tag, ids in sites.items():
            groups[kind, tag] = (
                len(ids),
                min(original[i] for i in ids),
                min(moved[i] for i in ids),
            )
        for name in RIVALS:
            counts = original
            if name == "advance":
                counts = [max(0, n - 1) for n in original]
            if name.startswith("move_"):
                counts = list(map(min, original, moved))
            expected[kind + "_" + name] = sum(counts)
    check(checks == expected, "dependency counts")
    # Every edge in the retained ring must be distant, including its far end.
    keep = bytes(all(radial[1][u] >= 12 for u in row) for row in graph)
    touched = sum(bool(keep[a] or keep[b]) for a, b in edges)
    return groups, keep, touched


def meter(score, count):
    power = score["power"]
    check(
        isfinite(power) and power >= 0 and set(score["tests"]) == set(RIVALS), "power"
    )
    x = count / 2, power / 2
    tail = 2 * min(gammainc(*x), gammaincc(*x))
    close(score["tail"], tail)
    ok = bool(tail >= ALPHA)
    for strength, z, rival in score["tests"].values():
        check(isfinite(strength) and strength >= 0, "contrast length")
        if strength == 0:
            check(z is None and rival is None, "zero contrast")
            ok = False
            continue
        check(abs(z) <= sqrt(power) + 1e-11, "projection exceeds residual")
        close(rival, z + strength)
        if abs(z) > Z or z + strength <= Z:
            ok = False
    check(score["passes"] is ok, "meter decision")
    return ok


def panel(row, group):
    size, original, moved = group
    start, end = row["window"]
    count = size * (end - start + 1) * (4 if row["instrument"] == "loop" else 1)
    gap = row["gap"]
    check(
        row["count"] == count
        and set(gap) == set(MODELS)
        and all(isfinite(v) and v >= 0 for v in gap.values()),
        "panel size or implementation gaps",
    )
    results = [meter(row[key], count) for key in METHODS]
    a, b = (row[key] for key in METHODS)
    # Without the substituted drive in range the two relocation predictions
    # must agree with omission. A wholly unreachable change has zero norm.
    for method in (a, b):
        tests = method["tests"]
        for name, (strength, _, _) in tests.items():
            limit = original - int(name == "advance")
            if name.startswith("move_"):
                limit = min(original, moved)
                if end <= moved:
                    check(tests[name] == tests["omit"], "premature substitute")
            if end <= limit:
                check(strength == 0, "premature signal")
    check(
        abs(sqrt(a["power"]) - sqrt(b["power"])) <= gap["recorded"] + 1e-11, "power gap"
    )
    for key in RIVALS:
        diff = abs(a["tests"][key][0] - b["tests"][key][0])
        check(diff <= gap["recorded"] + gap[key] + 1e-11, "strength gap")
    ok = all(results) and max(gap.values()) < 0.1
    check(row["resolved"] is ok, "panel decision")
    return ok


def local_sum(home, sites):
    # Reassemble home 0 from its three disjoint channels before normalization.
    for name in MODELS:
        close(home["gap"][name], hypot(*(s["gap"][name] for s in sites)))
    for key in METHODS:
        close(home[key]["power"], sum(s[key]["power"] for s in sites))
        for name in RIVALS:
            length, z, _ = home[key]["tests"][name]
            items = [s[key]["tests"][name] for s in sites]
            close(length, hypot(*(t[0] for t in items)))
            close(length * (z or 0), sum(t[0] * (t[1] or 0) for t in items))


def contrast(row, name, far):
    n = row["squares"]
    # The 32 weights at an edge are equal modulo 32 after centering.
    check(
        type(n) is int
        and n > 0
        and n % 32 == 0
        and len(bytes.fromhex(row["digest"])) == 32,
        "weights",
    )
    sigma = sqrt(3 * n)
    close(row["se"], sigma)
    y, p, q = (row[k] for k in ("contrast", "expected", "alternative"))
    a, b = (y - p) / sigma, (y - q) / sigma
    close(row["full_z"], a)
    close(row["other_z"], b)
    check(abs(a) <= sqrt(far["power"]) + 1e-10, "far residual")
    if name == "zero":
        check(q == 0, "zero reference")
    else:
        check(abs(b - a) <= far["tests"][name][0] + 1e-10, "far projection")
    passed = abs(a) <= Z_CIRC
    detected = passed and b > Z_CIRC and p > q
    check(
        row["full_ok"] is passed
        and row["reject_other"] is (abs(b) > Z_CIRC)
        and row["detected"] is detected,
        "circulation decision",
    )
    return detected


def circulation(c, source, keep, touched, rows):
    check(
        c["mask"] == sha256(keep).hexdigest()
        and c["corners"] == sum(keep)
        and c["edges"] == touched
        and c["samples"] == 32 * touched
        and c["min_steps"] == 12
        and c["edge"] == source["side"]
        and c["delays"] == [33, 64]
        and c["family_error"] == 0.005
        and c["tests"] == TESTS
        and c["gap_limit"] == 0.1,
        "circulation setup",
    )
    close(c["threshold"], Z_CIRC)
    all_edges = [rows["electric", tag, WINDOWS[-1]] for tag in RINGS]
    gaps = {k: hypot(*(r["gap"][k] for r in all_edges)) for k in MODELS}
    check(set(c["gap"]) == set(gaps), "circulation models")
    for k in gaps:
        close(c["gap"][k], gaps[k])
    gap_ok = max(gaps.values()) < 0.1
    names = ("zero", *RIVALS)
    check(all(set(c[m]) == set(names) for m in METHODS), "circulation contrasts")
    passed = []
    for name in names:
        a, b = (c[m][name] for m in METHODS)
        # These issued calculations produced identical integer weights.
        check(
            all(a[k] == b[k] for k in ("digest", "squares", "contrast")),
            "weight agreement",
        )
        ok = [contrast(c[m][name], name, all_edges[-1][m]) for m in METHODS]
        for field, model in (("expected", "recorded"), ("alternative", name)):
            check(
                abs(a[field] - b[field]) / a["se"] <= gaps.get(model, 0) + 1e-10,
                "circulation gap",
            )
        if gap_ok and all(ok):
            passed.append(name)
    joint = len(passed) == len(names)
    check(
        c["gap_ok"] is gap_ok and c["detected"] == passed and c["joint"] is joint,
        "joint",
    )
    return joint


def inspect(data):
    source = data["source"]
    check(
        data["status"] == "measured"
        and 2 <= source["label"] <= data["writes"] - 64
        and data["alpha"] == ALPHA,
        "exposure or calibration",
    )
    close(data["cutoff"], Z)
    groups, keep, touched = geometry(source, data["checks"])
    rows = {
        (r["instrument"], r["group"], tuple(r["window"])): r for r in data["panels"]
    }
    check(
        len(rows) == len(data["panels"]) == len(groups) * len(WINDOWS), "panel coverage"
    )
    grid = [[0] * len(WINDOWS) for _ in GROUPS]
    for (kind, tag), group in groups.items():
        for j, window in enumerate(WINDOWS):
            row = rows[kind, tag, window]
            if panel(row, group) and tag in GROUPS:
                grid[GROUPS.index(tag)][j] |= 1 if kind == "electric" else 2
            if tag == "home":
                local_sum(row, [rows[kind, site, window] for site in LOCAL])
    joint = circulation(data["circulation"], source, keep, touched, rows)
    return dict(
        label=source["label"], homes=source["homes"], grid=grid, circulation=joint
    )


def collect():
    files = frozen("freeze.json", FREEZE)
    for name, digest in files.items():
        check(
            sha256((ROOT / name).read_bytes()).hexdigest() == digest, "changed " + name
        )
    check({p.stem for p in ROOT.glob("L*-*.json")} == set(REPORTS), "wrong L3 pairs")
    records = check_home.load("transfers.json")["spheres"]
    earlier = check_home.inputs()
    chart = {}
    for key, digest in REPORTS.items():
        data = frozen(key + ".json", digest)
        home = check_home.load(f"home/{key}.json")
        check_home.bind(key, records[key], home, earlier)
        fields = (
            "sphere",
            "writes",
            "release",
            "rer_commit",
            "manifests",
            "manifest_sha256",
            "receipts",
        )
        check(data["inputs"] == files and all(data[k] == home[k] for k in fields), key)
        chart[key] = inspect(data)
    return chart


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    chart = collect()
    path = SITE / "single.json"
    if args.write:
        path.write_text(
            json.dumps(chart, sort_keys=True, separators=(",", ":"), allow_nan=False)
            + "\n"
        )
    if path.exists():
        check(
            json.dumps(json.loads(path.read_bytes()), sort_keys=True)
            == json.dumps(chart, sort_keys=True),
            "different single catalogue",
        )
    for key, item in chart.items():
        print(key, item)
