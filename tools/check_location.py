"""Recompute the two-distance study from the published summaries using Python alone.

No simulation or analysis module is imported. The checks start at the signed
sums, design norms and QR factors. Reconstructing those inputs, the comparison
signs and the actual delivery chains requires the original archives.
"""

import argparse
from hashlib import sha256
import json
from math import erfc, fsum, hypot, isclose, isfinite, log, sqrt
from pathlib import Path
from sys import float_info

SITE = Path(__file__).resolve().parents[1]
DATA = SITE / "location"
FREEZE = "a1cba9fa14ca25e93eecbd6bd8cf0b0cf552b30ebe0b7068ed8f279edce50805"
TRAINING = "6c0b62d3e560ff7a51ed672516de766ae1210f7a865b4f8905abdff9d3136010"
CUT = sqrt(2 * log(2 * 512 / 0.01))
EPS = 128 * float_info.epsilon
DISTANCES = ("near", "far")
VARIANCES = {"opening": 3.0, "close": 3.0, "mean": 1.5}


def check(ok, label):
    if not ok:
        raise ValueError(label)


def match(got, expected, path):
    """Allow rounding in independent sums. Require exact keys and decisions."""
    if isinstance(expected, float):
        ok = (
            type(got) in (float, int)
            and isfinite(got)
            and isclose(got, expected, abs_tol=2e-11, rel_tol=2e-11)
        )
    elif isinstance(expected, dict):
        check(isinstance(got, dict) and got.keys() == expected.keys(), path)
        for key, value in expected.items():
            match(got[key], value, f"{path}.{key}")
        return
    elif isinstance(expected, list):
        check(isinstance(got, list) and len(got) == len(expected), path)
        for i, value in enumerate(expected):
            match(got[i], value, f"{path}[{i}]")
        return
    else:
        ok = type(got) is type(expected) and got == expected
    check(ok, f"{path} differs from the independent calculation")


def encode(obj):
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()


def packet(name):
    raw = (DATA / f"{name}.json").read_bytes()
    obj = json.loads(raw)
    value = obj["value"]
    digest = sha256(encode(value)).hexdigest()
    check(raw == encode(dict(value=value, sha256=digest)) + b"\n", f"{name} digest")
    return value, digest


def frozen():
    raw = (DATA / "freeze.sha256").read_bytes()
    check(sha256(raw).hexdigest() == FREEZE, "changed file list")
    check(sha256((DATA / "training.json").read_bytes()).hexdigest() == TRAINING, "changed training")
    reader = {}
    for line in raw.decode().splitlines():
        pin, name = line.split()
        path = (SITE if "/" in name else SITE / "tools") / name
        check(sha256(path.read_bytes()).hexdigest() == pin, name)
        if path.name in ("location.py", "DESIGN.md", "reach.py", "full_modes.py"):
            reader[path.name] = pin
    return reader


def dot(a, b):
    return fsum(x * y for x, y in zip(a, b, strict=True))


def inputs(row, reach):
    """Check launch counts, ring geometry and identities visible in the summaries."""
    stats = row["stats"]
    key = row["sphere"]
    far = 10 * 4 ** (row["level"] - 3) + 2
    near = 6 * far - 12
    direct = reach["distances"][2]
    check(
        direct["distance"] == 2
        and direct["targets"] == far
        and direct["sources"] == stats["far"]["first"]["sources"],
        key + " reach",
    )
    if row["level"] == 6:
        for arm, name in (("first", "signal"), ("second", "control")):
            counts = [p["sources"] for p in reach["followup"][name] if p["distance"] == 2]
            check(counts == [stats["far"][arm]["sources"]], key + " follow-up")
    for d, count in (("near", near), ("far", far)):
        panel = stats[d]
        blanks = {"initial"} if d == "near" else {"initial", "close", "opening"}
        check(set(panel["blanks"]) == blanks, key + " blank roster")
        for name, blank in panel["blanks"].items():
            n = panel["first"]["sources"]
            check(blank["V"] >= 0 and blank["S"] ** 2 <= n * blank["V"] + 1e-8, key)
            if name != "initial":
                match(blank["S"], panel["first"]["meters"][name]["S"][0], key)
        for source in ("first", "second"):
            arm = panel[source]
            n, a, c = (arm[k] for k in ("sources", "a2", "ca2"))
            check(
                type(n) is int
                and 0 < n <= 5 * near
                and arm["listeners"] == count
                and n == stats["far"][source]["sources"]
                and a > 0
                and 0 < c <= 12 * a
                and 4 * a == int(4 * a)
                and 4 * c == int(4 * c),
                key + " design",
            )
            # Far rings share no edges. Their degrees are five or six.
            if d == "far":
                check(a % 2 == n % 2 and 5 * a <= c <= 6 * a and c == int(c), key)
            meters = arm["meters"]
            check(meters.keys() == VARIANCES.keys(), key + " meters")
            for m in meters.values():
                W = m["W"]
                check(
                    len(m["S"]) == 17
                    and len(W) == min(n, 13)
                    and all(len(r) == 13 and not any(r[:i]) for i, r in enumerate(W)),
                    key,
                )
                # X has squared norm n. A signed sum cannot exceed this bound.
                for s, column in zip(m["S"][2:15], zip(*W), strict=True):
                    check(s * s <= n * dot(column, column) + 1e-8, key + " sign scale")
            for x, y, z in zip(*(meters[k]["S"] for k in VARIANCES), strict=True):
                match(z, (x + y) / 2, key + " average")
            # QR preserves each column norm. The norm of the sum of both
            # readings lies between the difference and sum of their norms.
            for x, y, z in zip(*(zip(*meters[k]["W"]) for k in VARIANCES), strict=True):
                a, b, twice = hypot(*x), hypot(*y), 2 * hypot(*z)
                check(abs(a - b) - 1e-8 <= twice <= a + b + 1e-8, key + " meter norms")


def surveys(levels, reader):
    transfers = json.loads((SITE / "transfers.json").read_bytes())["spheres"]
    rows, digests = {}, {}
    for level in levels:
        series = json.loads((SITE / f"wave/L{level}.json").read_bytes())["records"]
        check(len(series) == 4, "wave roster")
        for base, wave in zip((1801, 2801, 3801, 41001), series, strict=True):
            key = f"L{level}-{level + base}"
            row, digests[key] = packet(key)
            home, reach = (
                json.loads((SITE / sub / f"{key}.json").read_bytes()) for sub in ("home", "reach")
            )
            archive = row["archive"]
            manifests = {law: v["manifest_sha256"] for law, v in archive.items()}
            check(
                row["reader"] == reader
                and row["level"] == level
                and row["seed"] == base + level
                and len(bytes.fromhex(row["records_sha256"])) == 32
                and row["release"] == home["release"] == "20261219-settled-v1"
                and archive == wave["source"]
                and manifests == home["manifests"] == reach["manifests"]
                and set(manifests) == set(row["receipts"]) == {"loom", "spindle"}
                and all(
                    r["sphere"] == key
                    and r["receipts"] == row["receipts"]
                    and r["writes"] == row["writes"]
                    for r in (row, home, reach, wave)
                ),
                key,
            )
            if key in transfers:
                ref = transfers[key]["archive"]
                check(
                    row["records_sha256"] == ref["records_sha256"] and archive == ref["manifests"],
                    key + " contacts",
                )
            for pair in row["receipts"].values():
                x, y = pair
                check(
                    [x["receiver"], y["receiver"]] == [0, 20 * 4**level - 1]
                    and x["active_sha256"] == y["active_sha256"]
                    and all(
                        p["first"] == 0
                        and row["writes"] == p["last_repair"] <= p["last_receipt"] == p["seal"] - 1
                        for p in pair
                    ),
                    key + " seals",
                )
            if row["status"] == "ready":
                check(row["writes"] >= 18, key + " short prefix")
                inputs(row, reach)
            else:
                check(row["status"] == "unresolved" and row["reason"], key)
            rows[key] = row
    listed = {p.stem for level in levels for p in DATA.glob(f"L{level}-*.json")}
    check(listed == rows.keys(), "unexpected preparations")
    return rows, digests


def profile(rows):
    result = {}
    for d in DISTANCES:
        arms = [r["stats"][d]["first"] for r in rows]
        den = fsum(a["a2"] for a in arms)
        num = [fsum(v) for v in zip(*(a["meters"]["mean"]["S"] for a in arms), strict=True)]
        b = [x / den for x in num]
        result[d] = dict(
            numerator=num, denominator=den, b=b, h=[fsum(b[i : i + 3]) / 3 for i in range(15)]
        )
    return result


def center(x):
    mean = fsum(x) / len(x)
    return [v - mean for v in x]


def weights(model, d):
    h = model[d]["h"]
    other = model["near" if d == "far" else "far"]["h"]
    u = center(h[1:14])
    primary = u if hypot(*u) > EPS * hypot(*h) else None
    yield "signal", primary
    for name, rival in (("late", h[:13]), ("early", h[2:]), ("other_distance", other[1:14])):
        v = center(rival)
        w = None
        if primary and hypot(*v) > EPS * hypot(*rival):
            slope = dot(u, v) / dot(v, v)
            residual = center([x - slope * y for x, y in zip(u, v, strict=True)])
            if hypot(*residual) > EPS * hypot(*u):
                w = residual
        yield name, w


def power(rows, model):
    result = {}
    for d in DISTANCES:
        arms = [r["stats"][d]["first"] for r in rows]
        a, c = (fsum(r[k] for r in arms) for k in ("a2", "ca2"))
        tests = {}
        for name, w in weights(model, d):
            tests[name] = None
            if w:
                z = {m: a * hypot(*w) / sqrt(c * v) for m, v in VARIANCES.items()}
                tests[name] = dict(
                    w=w,
                    fraction=hypot(*w) / hypot(*tests["signal"]["w"]) if name != "signal" else 1.0,
                    expected_z=z,
                    probability_over_cut={k: erfc((CUT - v) / sqrt(2)) / 2 for k, v in z.items()},
                )
        result[d] = dict(a2=a, ca2=c, contrasts=tests)
    return result


def statistic(arms, meter, w, primary):
    if w is None:
        return None
    readings = [r["meters"][meter] for r in arms]
    total = fsum(dot(r["S"][2:15], w) for r in readings)
    matrix = [line for r in readings for line in r["W"]]
    variance = fsum(dot(line, w) ** 2 for line in matrix)
    floor = EPS**2 * dot(w, w) * fsum(dot(line, line) for line in matrix)
    result = dict(S=total, V=variance, sign_z=total / sqrt(variance) if variance > floor else None)
    if primary:
        v = VARIANCES[meter] * dot(w, w) * fsum(a["ca2"] for a in arms)
        result.update(meter_variance=v, meter_z=total / sqrt(v))
    return result


def evaluate(rows, model):
    panels = {}
    controls, primary, timing = [], [], []
    for d in DISTANCES:
        data = [r["stats"][d] for r in rows]
        first, second = ([p[k] for p in data] for k in ("first", "second"))
        exposure = {s: sum(p[s]["sources"] for p in data) for s in ("first", "second")}
        blank = {}
        for name in data[0]["blanks"]:
            s, v = (fsum(p["blanks"][name][k] for p in data) for k in ("S", "V"))
            blank[name] = s / sqrt(v) if v else None
        controls.extend(blank.values())
        meters = {m: {} for m in VARIANCES}
        for name, w in weights(model, d):
            for m in meters:
                x = statistic(first, m, w, True)
                y = statistic(second, m, w, False)
                meters[m][name] = dict(first=x, second=y)
                controls.append(y and y["sign_z"])
                scores = [x and x[k] for k in ("meter_z", "sign_z")]
                if name == "signal" and m == "mean":
                    primary.extend(scores)
                if name != "signal" and m != "mean":
                    timing.extend(scores)
        panels[d] = dict(blank=blank, meters=meters, exposure=exposure)
    check((len(controls), len(primary), len(timing)) == (28, 4, 24), "incomplete gates")
    fail = any(z is not None and abs(z) >= CUT for z in controls)
    clear = not fail and None not in controls
    signal = clear and None not in primary and min(primary) >= CUT
    missing = None in controls + primary + timing
    return dict(
        panels=panels,
        blanks_clear=clear,
        signal=signal,
        temporal=signal and not missing and min(timing) >= CUT,
        status="failed blank" if fail else "unresolved" if missing else "scored",
    )


def development(reader):
    rows, pins = surveys((3, 4, 5), reader)
    check(all(r["status"] == "ready" for r in rows.values()), "incomplete development")
    model = profile(rows.values())
    omitted = {}
    for key, r in rows.items():
        if r["level"] == 5:
            other = profile([x for k, x in rows.items() if k != key])
            omitted[key] = dict(profile=other, descriptive=evaluate([r], other))
    train, digest = packet("training")
    match(
        train,
        dict(
            development=pins,
            reader=reader,
            cut=CUT,
            status="ready",
            profile=model,
            leave_one_out=omitted,
        ),
        "training",
    )
    print("Verified 12 development packets and four held-out Level 5 calculations")
    return model, digest


def family(rows, model):
    individuals = {key: evaluate([row], model) for key, row in rows.items()}
    pool = evaluate(rows.values(), model)
    clear = pool["blanks_clear"] and all(r["blanks_clear"] for r in individuals.values())
    count = sum(
        all((p["meters"]["mean"]["signal"]["first"] or {}).get("S", 0) > 0 for p in r["panels"].values())
        for r in individuals.values()
    )
    replicated = clear and count >= 3 and pool["signal"]
    return dict(
        status="scored" if clear else "withheld",
        individual=individuals,
        pool=pool,
        all_blanks_clear=clear,
        concordant=count,
        replicated=replicated,
        temporal=replicated and pool["temporal"],
    )


def held(reader, model, training):
    rows, pins = surveys((6,), reader)
    provenance, _ = packet("provenance")
    for row in rows.values():
        files = {law: v["manifest_sha256"] for law, v in row["archive"].items()}
        match(provenance, dict(template=TRAINING, status="verified", files=files), "provenance")
    forecast, digest = packet("forecast")
    scores, _ = packet("scores")
    base = dict(held=pins, training=training, reader=reader, cut=CUT)
    if all(r["status"] == "ready" for r in rows.values()):
        pred = dict(
            status="ready",
            pool=power(rows.values(), model),
            individual={k: power([r], model) for k, r in rows.items()},
        )
        actual = family(rows, model)
    else:
        pred = actual = dict(status="unresolved", reason="insufficient starts")
    match(forecast, dict(base, **pred), "forecast")
    match(scores, dict(base, forecast=digest, **actual), "scores")
    print("Verified Level 6", actual["status"])
    if "replicated" in actual:
        print("Replicated", actual["replicated"], "Temporal discrimination", actual["temporal"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--development-only", action="store_true")
    args = parser.parse_args()
    reader = frozen()
    model, training = development(reader)
    if not args.development_only:
        held(reader, model, training)
