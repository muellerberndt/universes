"""Independent mixed-group sensitivity audit after complete block_checks.run."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
import time
import numpy as np

import block_checks as bc
from block_checks import require, ex
from . import bounds, capture, forms

TRIALS = tuple(range(13))


def digest(v):
    return sha256(bc.encoded(v).encode()).hexdigest()


def check_campaign(work, src, record):
    """Bind compact outputs to the verified projection when using analyse.py."""
    root = work.parent
    marker = root / "analysis.json"
    if work.name != "fits" or not marker.exists():
        return None
    receipt = marker.read_bytes()
    a = json.loads(receipt)
    for name in (
        "geometry.json",
        "projected.json",
        "fits/identity.json",
        "fits/complete.json",
    ):
        require(
            sha256((root / name).read_bytes()).hexdigest() == a["products"][name],
            "wrong campaign product " + name,
        )
    measured = (root / "spindle.json").read_bytes()
    require(
        sha256(measured).hexdigest() == a["records"]["spindle"],
        "changed campaign result",
    )
    saved = json.loads(measured)
    if "spindle" in a["files"]:
        # Native archives have a separate manifest per law. The verified
        # aggregate receipt binds those manifests and all eight original files.
        blob = (root / "native.json").read_bytes()
        intake = json.loads(blob)
        manifest_digest = sha256(blob).hexdigest()
        require(
            intake["sphere"] == saved["sphere"]
            and intake["settled"]
            and intake["seals_checked"]
            and intake["receipts"]["spindle"] == saved["receipts"]
            and intake["files"] == a["files"]
            and {law: ref["manifest_sha256"] for law, ref in intake["archive"].items()}
            == a["source"]["delivered"],
            "wrong native receipt",
        )
        inputs = a["files"]["spindle"]
    else:
        inputs = a["files"]
        manifest_digest = inputs["manifest.json"]
    require(
        {k: saved[k] for k in record} == record
        and saved["sphere"] == a["sphere"]
        and saved["files"] == inputs,
        "campaign result mismatch",
    )
    projection = bc.read_json(root / "projected.json")
    require(
        projection["source"] == a["source"]
        and projection["manifest"] == manifest_digest
        and projection["source"]["basis"] == src["spec"]["basis"]
        and all(
            projection["files"][key] == src["source"][key] for key in bc.ft.CHANNELS
        ),
        "different projected input",
    )
    geometry = json.loads((root / "geometry.json").read_bytes())
    require(
        all(geometry[key] == src["meta"][key] for key in ("basis", "mesh", "mixed")),
        "different campaign geometry",
    )
    return dict(
        analysis_sha256=sha256(receipt).hexdigest(),
        record_sha256=a["records"]["spindle"],
        delivered_sha256=a["source"]["delivered"],
        manifest_sha256=projection["manifest"],
    )


def group_meta(spec, params, groups):
    available = []
    k = params["k"]
    require(
        len(k) == spec["K"] and np.array_equal(params["s"], ex.smooth(params["s_raw"])),
        "wrong projected parameters",
    )
    ids = params["group_of"]
    require(
        ids[0] == 0 and np.all(np.isin(np.diff(ids), [0, 1])), "unordered multiplets"
    )
    roster = np.split(np.arange(len(k)), np.where(np.diff(ids))[0] + 1)
    for i, g in enumerate(roster):
        if np.ptp(k[g] ** 2) > 1.0001e-11:
            available.append(i)
    selected = [m["index"] for m in groups]
    require(
        selected == sorted(set(selected)) and set(available) <= set(selected),
        "capture missing mixed groups",
    )
    for m in groups:
        g = roster[m["index"]]
        require(
            np.array_equal(g, capture.columns(m))
            and np.array_equal(k[g], np.sqrt(m["k2"]))
            and np.allclose(
                params["alpha"][g],
                np.array(m["gram"]) * ex.ALPHA,
                rtol=1e-11,
                atol=1e-13,
            ),
            "wrong captured group",
        )
    return roster


def source_checks(work, root, record):
    spec = bc.read_json(work / "identity.json")
    original = bc.read_json(work / "inputs.json")
    phase = bc.read_json(work / "phase.json")
    complete = bc.read_json(work / "complete.json")
    meta = bc.read_json(root / "capture.json")
    require(spec["plan"] == ex.PLAN_SHA == bc.PLAN_SHA, "changed frozen plan")
    for key in ("T", "parameters", "basis", "mesh", "level"):
        require(meta[key] == spec[key], "capture identity mismatch")
    params = capture.read(root / "parameters.npz", meta, spec["parameters"])
    for k, v in params.items():
        require(bc.digest_array(v) == spec["parameters"][k], "parameter mismatch")
    mixed = meta["mixed"]
    roster = group_meta(spec, params, mixed)
    require(mixed, "no mixed groups selected")
    d = dict(T=spec["T"], s_raw=params["s_raw"], groups=roster)
    gain = ex.model_gain(original["A"])
    parts = bc.merge(d, work, spec["tiles"], original, phase, gain)
    require(digest(parts) == complete["record_sha256"], "reader result digest mismatch")
    require({k: record[k] for k in parts} == parts, "not the original block result")
    if set(record) != set(parts):
        require(
            record["plan_sha256"] == spec["plan"]
            and record["seed"] == spec["seed"]
            and record["writes"] == spec["T"]
            and record["level"] == spec["level"]
            and record["law"] == "spindle",
            "wrong original booking",
        )
    checks = dict(original["checks"])
    checks.update({f"phase-{i}": x for i, x in enumerate(phase["checks"])})
    rng = phase["after"]
    for j in range(9, 13):
        ctrl = bc.read_json(work / f"control-{j}.json")
        require(ctrl["before"] == rng, "broken random stream")
        for key in ("process", "O", "G", "C"):
            lane = bc.read_json(work / f"control-{j}-{key}.json")
            require(
                lane["before"] == rng and lane["checks"] == ctrl["checks"][key],
                "wrong control identity",
            )
            checks[f"noise-{j}-{key}"] = lane["checks"]
            rng = lane["after"]
        require(ctrl["after"] == rng, "incorrect control boundary")
    require(complete["after"] == rng, "wrong final RNG state")
    return dict(
        work=work,
        root=root,
        meta=meta,
        params=params,
        spec=spec,
        gain=gain,
        orders=phase["orders"],
        checks=checks,
        binding=bc.tile_binding(work / "inputs.json"),
        parts=parts,
        binding_record=complete["record_sha256"],
        source=original["source"],
    )


def checkpoints(src):
    """Bind one archived line and all 108 early scores per mode to each trial."""
    work, spec = src["work"], src["spec"]
    mixed = src["meta"]["mixed"]
    groups = {}
    terms = np.zeros((13, 2, spec["T"] - 1))
    for i, tile in enumerate(spec["tiles"]):
        start, stop, lo, _ = tile
        found = [g for g in mixed if start <= g["index"] < stop]
        for g in found:
            groups[g["index"]] = (g, i, [])
        for j in (0, 9, 10, 11, 12):
            path = bc.done_path(work, j, i)
            with np.load(path, allow_pickle=False) as z:
                meta = json.loads(z["meta"].tobytes())
                require(
                    meta["binding"] == src["binding"]
                    and meta["tile"] == tile
                    and meta["control"] == j,
                    "tile identity mismatch",
                )
                n = 9 if j == 0 else 1
                terms[j : j + n] += z["contributions"]
                if not found:
                    continue
                grid = z["early"]
                for g in found:
                    idx = g["index"]
                    sl = slice(g["start"] - lo, g["stop"] - lo)
                    for r in range(n):
                        row = meta["results"][r]["B"]["lines"][idx - start]
                        require(row["multiplet"] == idx, "misidentified control")
                        scores = grid[r, :, :, sl].reshape(108, -1).copy()
                        groups[idx][2].append((row, scores))
    require(
        len(groups) == len(mixed) and all(len(t[2]) == 13 for t in groups.values()),
        "missing trial evidence",
    )
    return list(groups.values()), terms


def check_memory(trial, gain, level, j, branches, grid, line):
    """No B3 rotation claim if its identity score fails the numerical check."""
    held = [x for b in branches for x in b["held"]]
    failed = [x for x in held if "failed_memory_check" in x]
    if not failed:
        return None
    require(j in (9, 11) and len(failed) == 1, "unexpected audit mismatch")
    from tempfile import TemporaryDirectory

    n = len(trial["k"])
    data = dict(trial, groups=[np.arange(n)], base=line["multiplet"], level=level)
    for key in bc.ft.CHANNELS:
        data[key] = trial[key].copy(order="C")
    q = np.full(n, branches[0]["generated_q"])
    with TemporaryDirectory() as tmp, bc.ft.compile_kernel(Path(tmp), 1) as call:
        bc.ft.synthetic(call, data, trial["process"], gain, q, False)
        b, _, early, guard = bc.ft.check(call, data, gain)
    require(np.array_equal(grid, early.reshape(108, n)), "different early scores")
    require(bc.encoded(ex.jsonable(b["lines"][0])) == bc.encoded(line),
            "different single-group replay")
    for x in held:
        x["intervals"][2] = [None, None]
        f = x["flags"]
        f.update(b3=None, lasting=bounds.combine([f["b1"], f["b2"], None]))
    bc.log("withheld rotation B3", j, line["multiplet"], failed[0]["failed_memory_check"])
    return dict(reason="B3 identity failed numerical check", grid_and_line_identical=True,
                replay_guard=guard, original_line_sha256=digest(line))


def read_group(src, item, dll):
    g, i, ref = item
    p = src["params"]
    ix = capture.columns(g)
    group = capture.member(g)
    hashes = {}

    def array(key):
        path = capture.path_for(src["root"], i, key)
        label = dict(
            binding=src["binding"], name=key, tile=i, digest=src["checks"][key][i]
        )
        data = capture.read(path, label, [group])[group]
        hashes[key] = bc.digest_array(data)
        return data

    d = {k: p[k][ix] for k in ("x0", "k", "alpha")}
    d.update(T=src["spec"]["T"], s=p["s"])
    d.update({key: array(key) for key in bc.ft.CHANNELS})
    fit = {}
    qs = []
    shifts = {}
    gain = src["gain"]
    raw = p["s_raw"]
    for j in TRIALS:
        line, grid = ref[j]
        trial = dict(d)
        if j in (1, 3, 5, 7):
            seq = np.asarray(src["orders"][(j - 1) // 2])
            require(
                np.array_equal(np.sort(seq), np.arange(d["T"])), "not a permutation"
            )
            trial["s"] = ex.smooth(raw[seq])
            for key in bc.ft.CHANNELS:
                trial[key] = np.take(d[key], seq, axis=1)
        elif j in (2, 4, 6, 8):
            uniform = array(f"phase-{j // 2 - 1}")
            require(uniform.shape == (1, d["T"] // 2 + 1), "wrong phase length")
            phase = np.exp(2j * np.pi * uniform)
            phase[0, 0] = 1.0
            if d["T"] % 2 == 0:
                phase[0, -1] = 1.0
            trial["G"] = np.ascontiguousarray(
                np.fft.irfft(np.fft.rfft(d["G"], axis=1) * phase, n=d["T"], axis=1)
            )
        elif j >= 9:
            trial.update(
                {k: array(f"noise-{j}-{k}") for k in ("process", "O", "G", "C")}
            )
        branches = []
        choices = [None] if j < 9 else qs
        for q in choices:
            f = forms.Responses(dll, trial, gain, q, j in (10, 12))
            check = (grid, line) if not branches else (None, None)
            result = bounds.b_test(f, *check)
            result["generated_q"] = q
            if j == 0:
                q0 = forms.Q[result["winner"]]
                qs = [q0] + sorted(set(forms.Q[result["possible"]]) - {q0})
            if j >= 9:
                measured, interval = bounds.a_changes(f)
                if not branches:
                    ref_a = measured
                    hull = interval
                else:
                    hull[0] = np.minimum(hull[0], interval[0])
                    hull[1] = np.maximum(hull[1], interval[1])
            branches.append(result)
            del f
        if j >= 9:
            shifts[j] = hull - ref_a[None]
        replay = check_memory(trial, gain, src["spec"]["level"], j, branches, grid, line)
        flags = bounds.fixed_flags(branches)
        require(
            all(v is None or v == line[k] for k, v in flags.items()),
            "rotation contradicts original",
        )
        fit[j] = dict(
            index=j,
            name=bc.NAMES[j],
            branches=branches,
            decisions=flags,
            original={key: line[key] for key in bounds.B_KEYS if key in line},
        )
        if replay:
            fit[j]["memory_replay"] = replay
    require(len(hashes) == 24, "missing original or control records")
    return dict(
        group=g["index"],
        columns=[g["start"], g["stop"]],
        sectors=[[s.start, s.stop] for s in forms.sectors(d["alpha"])],
        inputs_sha256=digest(hashes),
        trials=list(fit.values()),
    ), shifts


def summarize(rows, parts, terms, changes):
    tests = []
    for j in TRIALS:
        trial = [g["trials"][j] for g in rows]
        live = [g for g in trial if g["branches"][0]["eligible"]]
        ambiguous = {
            key: [
                g["group"]
                for g in rows
                if key in g["trials"][j]["decisions"]
                and g["trials"][j]["decisions"][key] is None
            ]
            for key in bounds.B_KEYS
        }
        fixed_fit = sum(
            len({i for b in x["branches"] for i in b["possible"]}) == 1 for x in trial
        )
        a = dict(invariant_by_contraction=True)
        if j >= 9:
            expected = parts["controls"][bc.NAMES[j]][(j - 9) // 2]
            a = bounds.a_test(terms[j], changes[j], expected)
        tests.append(
            dict(
                index=j,
                name=bc.NAMES[j],
                eligible=len(live),
                measured_lasting=sum(x["original"]["lasting"] for x in live),
                fixed_fits=fixed_fit,
                unresolved=ambiguous,
                A=a,
            )
        )
    return tests


def run(work, root, record, workers=8):
    require(1 <= workers <= 128, "use 1..128 workers")
    started = time.monotonic()
    src = source_checks(Path(work), Path(root), record)
    campaign = check_campaign(Path(work), src, record)
    jobs, terms = checkpoints(src)
    rows = []
    changes = np.zeros((13, 2, 2, 16))
    with forms.kernel() as dll, ThreadPoolExecutor(max_workers=workers) as pool:
        for g, shifts in pool.map(lambda item: read_group(src, item, dll), jobs):
            rows.append(g)
            for j in shifts:
                changes[j] += shifts[j]
            bc.log(
                "rotation audit",
                len(rows),
                "/",
                len(jobs),
                "group",
                g["group"],
                "elapsed",
                round(time.monotonic() - started, 1),
            )
    trials = summarize(rows, src["parts"], terms, changes)
    paths = [
        Path(__file__),
        Path(bounds.__file__),
        Path(capture.__file__),
        Path(forms.__file__),
        forms.SOURCE,
    ]
    result = dict(
        scope="Numerical bounds for captured mixed groups on original projected records",
        code={p.name: sha256(p.read_bytes()).hexdigest() for p in paths},
        seed=src["spec"]["seed"],
        level=src["spec"]["level"],
        writes=src["spec"]["T"],
        plan=src["spec"]["plan"],
        campaign=campaign,
        checkpoint_binding=src["binding"],
        early_scores=13 * 108 * sum(len(g["k2"]) for g in src["meta"]["mixed"]),
        orientations="Orthogonal within sorted alpha gaps <= 1e-10. Fixed k, noise and groups.",
        numerical_allowance=dict(absolute=bounds.ABS, relative=bounds.REL),
        projector=src["spec"]["basis"],
        mesh=src["spec"]["mesh"],
        source=src["source"],
        capture_metadata=digest(src["meta"]),
        record_parts_sha256=src["binding_record"],
        record_sha256=digest(record),
        groups=len(rows),
        trials=trials,
        details=rows,
    )
    return ex.jsonable(result)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--work", type=Path, required=True)
    ap.add_argument("--capture", type=Path, required=True)
    ap.add_argument("--record", type=Path, required=True)
    ap.add_argument("--output", type=Path, required=True)
    ap.add_argument("--workers", type=int, default=8)
    args = ap.parse_args()
    require(not args.output.exists(), "choose a new output file")
    data = args.record.read_bytes()
    record = json.loads(data)
    result = run(args.work, args.capture, record, args.workers)
    result["record_file_sha256"] = sha256(data).hexdigest()
    with bc.atomic(args.output) as f:
        f.write((bc.encoded(result) + "\n").encode())
    print(bc.encoded({k: v for k, v in result.items() if k != "details"}))


if __name__ == "__main__":
    main()
