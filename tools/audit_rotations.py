"""Numerical sensitivity of the real L5 group 1637 under all Gram-basis rotations.

No simulation, no new observation and no revision of PLAN. See AUDIT.md.
"""

import argparse
import base64
from contextlib import ExitStack
from hashlib import sha256
import json
from pathlib import Path
import sys
from zipfile import ZipFile
import zlib

import numpy as np


# The default is the workspace layout. --tools also works on a separate reader host.
def load_tools(tools):
    global ex, full_modes
    sys.path.insert(0, str(tools.resolve()))
    import excitations as ex
    import full_modes


PLAN = "39f833d0b1377f5822789f83ca63c2219a281ea1d227867cec2cf311420140f0"
RER = "ad0be4a676dfa995d58907dda97a70cce3b62c97"
EXPECTED_L5 = np.repeat([7.528385031840778, 7.528385128138157], 3)
TILE = 16


def require(test, why):
    if not test:
        raise ValueError(why)


def digest(path):
    h = sha256()
    with path.open("rb") as f:
        for buf in iter(lambda: f.read(4 << 20), b""):
            h.update(buf)
    return h.hexdigest()


def verify(folder, manifest, record):
    key = folder.name
    m = json.loads(manifest.read_text())
    pub = json.loads(record.read_text())
    run = m["runs"][key]
    require(m["key"] == "spindle" and m["rer_commit"] == RER, "unexpected generator")
    require(ex.PLAN_SHA == pub["plan_sha256"] == PLAN, "changed PLAN or record")
    require(
        pub["sphere"] == key
        and pub["law"] == "spindle"
        and pub["loom_field_identical"] is True,
        "unpaired release record",
    )
    names = {"home.json", "pass.npz", "versions.npz", "receipts.json"}
    require(
        set(run["files"]) == names and set(pub["files"]) == names - {"receipts.json"},
        "incomplete digests",
    )
    hashes = {}
    for name in sorted(names):
        path = folder / name
        expected = run["files"][name]
        require(path.stat().st_size == expected["bytes"], f"changed size {name}")
        hashes[name] = digest(path)
        require(hashes[name] == expected["sha256"], f"manifest mismatch {name}")
        if name != "receipts.json":
            require(
                hashes[name] == pub["files"][name], f"published digest mismatch {name}"
            )
    info = json.loads((folder / "home.json").read_text())
    receipt = json.loads((folder / "receipts.json").read_text())
    n = len(info["faces"])
    t = info["passes"]
    require(
        key == f"L{info['level']}-{info['seed']}" and receipt["law"] == "spindle",
        "wrong release key",
    )
    for field, value in [
        ("seed", info["seed"]),
        ("level", info["level"]),
        ("homes", n),
    ]:
        require(pub[field] == receipt[field] == run[field] == value, f"wrong {field}")
    require(
        t == run["active_writes"] == run["passes"] == pub["writes"] == receipt["writes"]
        and n == 20 * 4 ** info["level"]
        and run["last_home"] == n - 1
        and pub["corners"] == n // 2 + 2
        and pub["seams"] == 3 * n // 2,
        "wrong dimensions",
    )
    require(
        run["settled"] is True
        and info["stop_flags"][:-1] == [3] * t
        and info["stop_flags"][-1] != 3
        and not (0 in info["final_loads"] and 2 in info["final_loads"]),
        "unsettled",
    )
    require(
        receipt["reader"] == "model.candidate_laws.unison_dwell.read.receive"
        and pub["receipts"] == run["receipts"] == receipt["receipts"]
        and [r["receiver"] for r in pub["receipts"]] == [0, n - 1],
        "wrong receipts",
    )
    # This reuses the two prior complete deliveries exactly pinned above.
    # It checks their active and local roots, without claiming a fresh delivery.
    with np.load(folder / "versions.npz", allow_pickle=False) as book:
        active, local, seal = book["active_root"], book["local_root"], book["seal"]
        require(
            int(book["passes"]) == t
            and active.shape == local.shape == (n, 32)
            and active.dtype == local.dtype == np.uint8
            and seal.shape == (n,),
            "bad journal arrays",
        )
        h = sha256(active.tobytes()).hexdigest()
        for r in pub["receipts"]:
            i = r["receiver"]
            require(
                r["first"] == 0
                and r["last_repair"] == t
                and r["seal"] == r["last_receipt"] + 1 == seal[i]
                and r["active_sha256"] == h == run["active_sha256"]
                and r["local_sha256"] == local[i].tobytes().hex(),
                "unverified journal root",
            )
    provenance = dict(
        manifest_sha256=digest(manifest),
        record_sha256=digest(record),
        plan_sha256=PLAN,
        rer_commit=RER,
        files=hashes,
        receipts=pub["receipts"],
        reader_sha256=digest(Path(ex.__file__)),
        incidence_reader_sha256=digest(Path(full_modes.__file__)),
        audit_sha256=digest(Path(__file__)),
    )
    return info, pub, provenance


def header(stream, shape):
    fmt = np.lib.format
    version = fmt.read_magic(stream)
    require(version in ((1, 0), (2, 0)), "unexpected npy version")
    read = fmt.read_array_header_1_0 if version == (1, 0) else fmt.read_array_header_2_0
    actual, fortran, dtype = read(stream)
    require(actual == shape and dtype == np.dtype("<f8"), "wrong shape or dtype")
    return fortran


def rows(stream, count, width):
    raw = stream.read(8 * count * width)
    require(len(raw) == 8 * count * width, "truncated member")
    out = np.frombuffer(raw, dtype="<f8").reshape(count, width)
    require(np.isfinite(out).all(), "nonfinite array")
    return out


def dense_key(C):
    # Equivalent to ex.mode_key on the original L5 dense integer matrix.
    h = sha256()
    for start in range(0, C.shape[0], 64):
        h.update(C[start : start + 64].toarray().astype(int, copy=False).tobytes())
    return h.hexdigest()


def basis(info, pub, idx, cache):
    C, sgn = full_modes.oriented(info)
    mass = np.asarray(abs(C).sum(axis=0)).ravel() / 6
    n = len(mass)
    key = dense_key(C)
    details = dict(dense_incidence_sha256=key)
    dims = pub["multiplets"]
    require(
        len(dims) == len(pub["B"]["lines"]) and sum(dims) == n - 1, "wrong group counts"
    )
    first = 1 + sum(dims[:idx])
    m = dims[idx]
    cols = slice(first, first + m)
    require(1 < m <= 6, "expected a small nonsinglet")
    if cache is not None:
        path = cache / (key + ".npz") if cache.is_dir() else cache
        details.update(cache_sha256=digest(path))
        with ZipFile(path) as z:
            require(
                sorted(z.namelist()) == ["V.npy", "k2.npy"], "expected post-Gram cache"
            )
            with z.open("k2.npy") as f:
                header(f, (n,))
                k2 = rows(f, 1, n)[0]
                require(not f.read(1), "extra frequencies")
            V = np.empty((n, m))
            with z.open("V.npy") as f:
                fortran = header(f, (n, n))
                for start in range(0, n, 64):
                    end = min(n, start + 64)
                    a = rows(f, end - start, n)
                    if fortran:
                        lo, hi = max(first, start), min(first + m, end)
                        if hi > lo:
                            V[:, lo - first : hi - first] = a[lo - start : hi - start].T
                    else:
                        V[start:end] = a[:, cols]
                require(not f.read(1), "extra vectors")
    else:
        details.update(rebuilt="original generalized solver and Gram rotation")
        k2, all_V = ex.gram_basis(*ex.eigh((C.T @ C).toarray(), np.diag(mass)))
        V = all_V[:, cols].copy()
        del all_V
    require(
        len(k2) == n
        and abs(k2[0]) < 1e-9
        and k2[1] > 1e-6
        and np.all(np.diff(k2) >= 0),
        "unexpected spectrum",
    )
    groups = ex.multiplets(k2[1:])
    require([len(g) for g in groups] == dims, "altered grouping")
    for i, (g, line) in enumerate(zip(groups, pub["B"]["lines"])):
        require(
            line["multiplet"] == i
            and line["dim"] == len(g)
            and abs(k2[1 + g[0]] - line["k"] ** 2) < 1e-10,
            f"wrong group {i}",
        )
    # A Gram-rotated block can fail columnwise residuals for unequal k.
    # Verify the complete invariant subspace and its Ritz spectrum instead.
    L = (C.T @ C) @ V
    small = V.T @ L
    gram = V.T @ V
    scalar = 1.0 if info["level"] == 5 else np.trace(gram) / m
    errors = dict(
        weighted_gram=np.max(abs(V.T @ (mass[:, None] * V) - np.eye(m))),
        scalar_gram=np.max(abs(gram - scalar * np.eye(m))),
        residual=np.linalg.norm(L - (mass[:, None] * V) @ small, ord=2),
        eigenvalues=np.max(abs(np.linalg.eigvalsh(small) - k2[cols])),
    )
    require(max(errors.values()) < 1e-10, f"bad invariant subspace {errors}")
    if info["level"] == 5:
        require(
            idx == 1637
            and first == 6305
            and m == 6
            and np.max(abs(k2[cols] - EXPECTED_L5)) < 1e-11,
            "wrong L5 merged group",
        )
    details.update(
        errors=errors,
        first_nonconstant_column=first - 1,
        k2=k2[cols].tolist(),
        gram_scalar=scalar,
        selected_vectors_sha256=sha256(V.tobytes()).hexdigest(),
    )
    return C, sgn, mass, V, np.sqrt(k2[cols]), details


def codes_array(info):
    # One uint8 per original local contact. Bound zlib's output per call.
    n, t = len(info["faces"]), info["passes"]
    code = np.empty((n, t, 3), dtype=np.uint8)
    target = memoryview(code).cast("B")
    h = sha256()
    pos = 0
    stream = zlib.decompressobj()
    text = info["records"]
    for start in range(0, len(text), 1 << 20):
        raw = base64.b64decode(text[start : start + (1 << 20)], validate=True)
        while raw:
            chunk = stream.decompress(raw, 4 << 20)
            raw = stream.unconsumed_tail
            h.update(chunk)
            target[pos : pos + len(chunk)] = chunk
            pos += len(chunk)
    require(
        stream.eof
        and not stream.unused_data
        and pos == len(target)
        and h.hexdigest() == info["records_sha256"],
        "invalid contact codes",
    )
    return code


def transfers(info, P):
    code = codes_array(info)
    slots, side = ex.endpoints(info)
    i, j = np.where(side == 1)
    n, t = len(slots), info["passes"]
    require(
        np.array_equal(code[:, 0, 0] // 27, info["initial_loads"])
        and np.array_equal(code[:, -1, -1] // 3 % 3, info["final_loads"]),
        "wrong initial or final loads",
    )
    out = np.empty((t, P.shape[1]))
    for start in range(0, t, TILE):
        stop = min(t, start + TILE)
        block = code[:, start:stop].transpose(1, 0, 2).astype(np.int16)
        change = block // 3 % 3 - block // 27
        flux = np.empty((stop - start, 3 * n // 2))
        flux[:, slots[i, j]] = change[:, i, j]
        require(np.array_equal(flux[:, slots] * side, change), "unmatched transfers")
        out[start:stop] = flux @ P
    return out


def pooled(t, s, top, bottom):
    def part(start, end):
        times = np.arange(start, min(end, t - 1))
        w = 0.5 * ex.H * (s[times] + s[times + 1])
        x = top[times] * w
        y = bottom[times] * w * w
        pieces = np.asarray(
            [
                (x.sum() - x[b].sum()) / (y.sum() - y[b].sum())
                for b in np.array_split(np.arange(len(x)), 8)
            ]
        )
        return dict(
            b=x.sum() / y.sum(),
            se=np.sqrt(7 / 8 * np.sum((pieces - pieces.mean()) ** 2)),
            writes=len(x) + 1,
        )

    return dict(early=part(0, t // 2), held=part(t // 2, t), all=part(0, t))


def compare(real, want, what):
    require(real.keys() == want.keys(), f"changed keys in {what}")
    for key, v in real.items():
        target = want[key]
        if isinstance(target, float):
            require(
                np.isclose(v, target, rtol=1.0e-7, atol=1.0e-9),
                f"{what}.{key}: {v} vs {target}",
            )
        else:
            require(v == target, f"{what}.{key}: {v} vs {target}")


def project(folder, info, pub, C, sgn, mass, V, k):
    t, e, n, m = info["passes"], C.shape[0], len(mass), len(k)
    P = (C @ V) / k
    d = dict(
        k=k,
        level=info["level"],
        alpha=ex.ALPHA * np.einsum("ij,ij->j", V, V),
        T=t,
        groups=[np.arange(m)],
        J=transfers(info, P),
    )
    d.update({key: np.empty((t, m)) for key in ("G", "O", "C")})
    stiff = np.empty(t)
    top, bottom = np.empty(t), np.empty(t)
    prev_loop = prev_close = None
    shapes = {"lo": (t, e), "hi": (t, e), "close": (t, e), "rate": (t, n, 4)}
    with ZipFile(folder / "pass.npz") as z, ExitStack() as stack:
        require(
            sorted(z.namelist()) == sorted(k + ".npy" for k in shapes),
            "unexpected field members",
        )
        streams = {key: stack.enter_context(z.open(key + ".npy")) for key in shapes}
        for key, f in streams.items():
            require(not header(f, shapes[key]), "expected write-major field rows")
        for start in range(0, t, TILE):
            stop = min(start + TILE, t)
            sl = slice(start, stop)
            lo, hi, close, rate = (
                rows(streams[name], stop - start, width)
                for name, width in [("lo", e), ("hi", e), ("close", e), ("rate", 4 * n)]
            )
            rate = rate.reshape(-1, n, 4)
            opening = (lo + hi) / 2
            loop = (2 * rate[:, :, 1] - 3 * rate[:, :, 3]) / 5 * sgn
            stiff[sl] = ((2 / 3) * rate[:, :, 0] + 1.5 * rate[:, :, 2]).mean(axis=1) / 5
            if start == 0:
                d["x0"] = np.sqrt(1 / 3) * (lo[0] - hi[0]) / 2 @ P
            d["O"][sl], d["C"][sl], d["G"][sl] = opening @ P, close @ P, loop @ V
            # All-mode pooled Check A by completeness. The constant cancels.
            witness = (C.T @ opening.T).T / mass
            cin = (C.T @ close.T).T
            if start:
                top[start - 1] = np.dot(loop[0] - prev_loop, witness[0])
                bottom[start - 1] = np.dot(prev_close, witness[0])
            top[start : stop - 1] = np.sum(np.diff(loop, axis=0) * witness[1:], axis=1)
            bottom[start : stop - 1] = np.sum(cin[:-1] * witness[1:], axis=1)
            prev_loop, prev_close = loop[-1].copy(), cin[-1].copy()
        require(all(not f.read(1) for f in streams.values()), "extra tape rows")
    require(
        np.allclose(stiff, pub["series"]["stiffness"], rtol=1e-12, atol=1e-14),
        "changed stiffness",
    )
    d["s"] = ex.smooth(stiff)
    a = pooled(t, d["s"], top, bottom)
    for name, measurement in a.items():
        compare(measurement, pub["A"][name], f"A.{name}")
    require(
        pub["B"]["gain"] == ex.model_gain(pub["A"])
        and np.isclose(ex.model_gain(a), pub["B"]["gain"], rtol=1e-7, atol=1e-9),
        "wrong gain",
    )
    return d, a


def grid():
    return np.repeat(ex.Q_GRID, len(ex.R_GRID)), np.tile(ex.R_GRID, len(ex.Q_GRID))


def original_scores(d, seff):
    # Batch independent grid points as independent columns in the unmodified reader.
    q, r = grid()
    m = len(d["k"])
    half = d["T"] // 2
    e = dict(d)
    for key in ("x0", "k", "alpha"):
        e[key] = np.tile(d[key], len(q))
    for key in ("O", "C", "J", "G"):
        e[key] = np.tile(d[key][:half], (1, len(q)))
    scores = ex.kalman(e, seff, np.repeat(q, m), np.repeat(r, m), stop=half, total=True)
    return scores.reshape(len(ex.Q_GRID), len(ex.R_GRID), m)


def score_forms(d, seff, alpha, dtype):
    """c_j + u_j^T H_j u_j for any unit column u_j in the common input basis.

    Independent implementation of the early two-state filter, vectorized over
    grid points and each assigned frequency. Each mean holds one response per
    input direction. Covariances do not depend on the measured values.
    """
    q, r = grid()
    m = len(d["k"])
    k = np.tile(d["k"], len(q)).astype(dtype)
    q, r = (np.repeat(x, m).astype(dtype) for x in (q, r))
    n = len(k)
    h = dtype(ex.H)
    # Inputs before division by assigned k. Changes in orientation rotate all
    # columns together and change the order of the divisions by k.
    scale = d["k"].astype(dtype)[None, :] / k[:, None]
    x = d["x0"] * scale
    p = np.zeros_like(x)
    a = np.ones(n, dtype=dtype)
    b = np.zeros_like(a)
    c = np.zeros_like(a)
    const = np.zeros(n, dtype=dtype)
    H = np.zeros((n, m, m), dtype=dtype)
    noise = dtype(3) * np.tile(np.broadcast_to(alpha, (m,)), len(q) // m).astype(dtype)

    def electric(x, p, a, b, c, y):
        v = c + 3
        res = y * scale - p
        return (
            x + (b / v)[:, None] * res,
            p + (c / v)[:, None] * res,
            a - b * b / v,
            3 * b / v,
            3 * c / v,
        )

    for t, st in enumerate(seff[: d["T"] // 2]):
        x, p, a, b, c = electric(x, p, a, b, c, d["O"][t])
        g = st * k
        ax, bx = a * g, b * g
        var = g * ax + q + noise
        e = d["G"][t] - g[:, None] * x
        const -= 0.5 * np.log(2 * np.pi * var)
        H -= (0.5 / var)[:, None, None] * e[:, :, None] * e[:, None, :]
        # First propagate the prior. The conditioning rank-one correction
        # propagates through the same transition. X_new = r X + h P_new.
        kick = h * k
        gamma = kick * g
        proj_p = r * (bx - gamma * ax) - kick * q
        proj_x = r * ax + h * proj_p
        j = d["J"][t] * scale
        p0 = r[:, None] * (p - gamma[:, None] * x) + j
        x0 = r[:, None] * x + h * p0
        c0 = r * r * (c - 2 * gamma * b + gamma * gamma * a) + kick * kick * q
        cross = r * r * (b - gamma * a)
        b0 = cross + h * c0
        a0 = r * r * a + 2 * h * cross + h * h * c0
        x = x0 + (proj_x / var)[:, None] * e
        p = p0 + (proj_p / var)[:, None] * e
        a, b, c = (
            a0 - proj_x * proj_x / var,
            b0 - proj_x * proj_p / var,
            c0 - proj_p * proj_p / var,
        )
        x, p, a, b, c = electric(x, p, a, b, c, d["C"][t])
    require(
        np.all(np.isfinite(H)) and np.all(np.isfinite(const)), "nonfinite score forms"
    )
    return const.reshape(-1, m), H.reshape(-1, m, m, m)


def upper_bound(forms, best):
    # Exact real-arithmetic inequality. For a common matrix R, sum_j u_j^T R u_j
    # equals tr R for every orthogonal matrix U. Bound the remaining symmetric
    # forms individually by their absolute row sums, including unequal k_j.
    c, H = forms
    delta = H - H[best]
    common = delta.mean(axis=1)
    radius = np.abs(delta - common[:, None]).sum(axis=-1).max(axis=-1).sum(axis=-1)
    center = (c - c[best]).sum(axis=1) + np.trace(common, axis1=1, axis2=2)
    return center + radius, radius


def analyze(d, pub, idx, scalar):
    gain = pub["B"]["gain"]
    seff = gain * d["s"]
    early = original_scores(d, seff)
    b, _ = ex.check_b(d, gain, early=early)
    row = ex.jsonable(b["lines"][0])
    row["multiplet"] = idx
    target = pub["B"]["lines"][idx]
    compare(row, target, "B")
    require(
        row["eligible"]
        and np.isclose(b["s_eff_mean"], pub["B"]["s_eff_mean"], rtol=1e-12),
        "group ineligible or wrong mean stiffness",
    )
    q, r = grid()
    scores = early.sum(axis=2).ravel()
    best = int(scores.argmax())
    require(
        len(scores) == 108 and (q[best], r[best]) == (row["q"], row["r"]),
        "wrong early grid",
    )
    eligible_r = r >= np.exp(-1 / row["period"])
    require(eligible_r[best] == row["b2"], "lifetime mismatch")
    # Check independently against the reference filter for all 108 fits.
    forms = score_forms(d, seff, d["alpha"], np.float64)
    ids = np.arange(len(d["k"]))
    predicted = forms[0] + forms[1][:, ids, ids, ids]
    grid_error = float(np.max(abs(predicted - early.reshape(predicted.shape))))
    require(grid_error < 1e-7, "early score reconstruction mismatch")
    actual, _ = upper_bound(forms, best)
    # The exact scalar Gram for L5 g1637 is I. Repeat with wider arithmetic
    # and common alpha. Include both numerical evaluations in the envelope.
    common = score_forms(d, seff, ex.ALPHA * scalar, np.longdouble)
    envelope, radius = upper_bound(common, best)
    consistency = float(np.max(abs(envelope - actual)))
    require(consistency < 1e-6, "inconsistent score bounds")
    # Numerical separation gate, independent of the observed winner gap.
    # This does not purport to be interval arithmetic for the entire reader.
    pad = 1e-7 * (np.abs(scores) + abs(scores[best]) + 1)
    upper = np.maximum(envelope, actual) + pad
    j = int(np.argmax(np.where(eligible_r, upper, -np.inf)))
    others = np.arange(len(scores)) != best
    return dict(
        verified_line=row,
        fits=len(q),
        long_grid_count=int(eligible_r.sum()),
        max_original_score_error=grid_error,
        max_bound_disagreement=consistency,
        wide_mantissa_bits=int(np.finfo(np.longdouble).nmant + 1),
        max_orientation_radius=float(max(radius)),
        original_best_log_score=float(scores[best]),
        original_max_long_minus_best=float(np.max(scores[eligible_r]) - scores[best]),
        worst_long_fit=dict(q=float(q[j]), r=float(r[j]), padding=float(pad[j])),
        padded_upper_long_minus_best=float(upper[j]),
        padded_upper_other_minus_best=float(np.max(upper[others])),
        numerically_excludes_B2_for_all_rotations=bool(upper[j] < 0 and not row["b2"]),
    )


def audit(folder, manifest, records, cache, idx):
    info, pub, provenance = verify(folder, manifest, records / (folder.name + ".json"))
    require(
        (
            info["level"] == 5
            and info["seed"] in (1806, 2806, 3806, 41006)
            and idx == 1637
        )
        or (info["level"] in (2, 3) and 0 <= idx < len(pub["multiplets"])),
        "scope is L5 g1637 or L2/L3 test groups",
    )
    C, sgn, mass, V, k, meta = basis(info, pub, idx, cache)
    d, a = project(folder, info, pub, C, sgn, mass, V, k)
    result = analyze(d, pub, idx, meta["gram_scalar"])
    return ex.jsonable(
        dict(
            sphere=folder.name,
            group=idx,
            provenance=provenance,
            basis=meta,
            pooled_A=a,
            real_B=result,
        )
    )


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("folders", type=Path, nargs="+")
    ap.add_argument("--tools", type=Path, default=Path("universes/tools"))
    ap.add_argument("--manifest", required=True, type=Path)
    ap.add_argument("--records", required=True, type=Path)
    choice = ap.add_mutually_exclusive_group(required=True)
    choice.add_argument(
        "--cache", type=Path, help="post-Gram k2,V NPZ file or cache directory"
    )
    choice.add_argument(
        "--rebuild-basis", action="store_true", help="explicit dense generalized solve"
    )
    ap.add_argument(
        "--group", type=int, default=1637, help="alternate L2/L3 test group"
    )
    args = ap.parse_args()
    load_tools(args.tools)
    for folder in args.folders:
        row = audit(folder, args.manifest, args.records, args.cache, args.group)
        print(json.dumps(row, allow_nan=False), flush=True)


if __name__ == "__main__":
    main()
