"""All 108 early fits, the held B1 test, B2 and two B3 forecasts, for a complete group tile."""

from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
import ctypes
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np
import excitations as ex

SOURCE = Path(__file__).with_name("filters.cpp")
FLAGS = ("-std=c++17", "-O3", "-ffp-contract=off", "-fno-fast-math", "-fPIC", "-shared")
CHANNELS = ("O", "G", "C", "J")


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


@contextmanager
def compile_kernel(work, workers):
    require(isinstance(workers, int) and workers >= 1, "workers must be positive")
    with (
        TemporaryDirectory(dir=work) as tmp,
        ThreadPoolExecutor(max_workers=workers) as pool,
    ):
        dll = Path(tmp) / "filters.so"
        subprocess.run(["c++", *FLAGS, str(SOURCE), "-o", str(dll)], check=True)
        lib = ctypes.CDLL(str(dll))
        vec = np.ctypeslib.ndpointer(
            dtype=np.float64, flags=("C_CONTIGUOUS", "ALIGNED")
        )
        for name, count in (("early", 11), ("spread", 12), ("held", 16), ("synth", 11)):
            fn = getattr(lib, name)
            fn.argtypes = [ctypes.c_int64] * (4 if name == "early" else 3) + [
                vec
            ] * count
            fn.restype = None

        def call(name, n, t, *arrays):
            fn = getattr(lib, name)
            step = max(1, (n + workers * 4 - 1) // (workers * 4))
            numbers = (t, 108) if name == "early" else (t,)

            def unit(i):
                fn(i, min(i + step, n), *numbers, *arrays)

            list(pool.map(unit, range(0, n, step)))

        yield call


def checked(values, shape):
    require(
        values.shape == shape
        and values.dtype == np.float64
        and values.flags.c_contiguous
        and values.flags.aligned,
        "wrong numeric tile layout",
    )
    # Bound temporaries for large channels.
    for i in range(0, len(values), 128):
        require(np.isfinite(values[i : i + 128]).all(), "nonfinite tile")
    return values


def synthetic(call, d, process, gain, q, short):
    n, t = len(d["k"]), d["T"]
    for name in CHANNELS:
        checked(d[name], (n, t))
    for values in (d["k"], d["alpha"], d["x0"], q):
        checked(values, (n,))
    checked(process, (n, t))
    s = checked(gain * d["s"], (t,))
    if short:
        theta = 2 * np.arcsin(np.minimum(1, np.sqrt(max(s.mean(), 0)) * d["k"] / 6))
        r = np.exp(-theta / (2 * np.pi * 0.5))
    else:
        r = np.ones(n)
    require(
        all(d[k].flags.writeable for k in ("O", "G", "C")),
        "read-only synthetic buffers",
    )
    call(
        "synth",
        n,
        t,
        d["k"],
        d["alpha"],
        d["x0"],
        s,
        d["J"],
        q,
        r,
        process,
        d["O"],
        d["G"],
        d["C"],
    )


def reference_group(d, g):
    return dict(
        T=d["T"],
        level=d["level"],
        groups=[np.arange(len(g))],
        s=d["s"],
        **{name: d[name][g] for name in ("k", "alpha", "x0")},
        **{name: d[name][g].T for name in CHANNELS},
    )


def reference_grid(d, g, s):
    single = reference_group(d, g)
    scores = [
        ex.kalman(single, s, q, r, stop=d["T"] // 2, total=True)[0]
        for q in ex.Q_GRID
        for r in ex.R_GRID
    ]
    return np.array(scores).reshape(len(ex.Q_GRID), len(ex.R_GRID), len(g))


def causal_means(s):
    out = np.zeros(len(s))
    first = min(len(s), ex.SMOOTH)
    for t in range(1, first):
        out[t] = s[max(0, t - ex.SMOOTH) : t].mean()
    if len(s) > first:
        out[first:] = np.lib.stride_tricks.sliding_window_view(s[:-1], ex.SMOOTH).mean(
            axis=1
        )
    return out


def check(call, d, gain):
    """Return (B, best q by mode, full early scores, numerical guard counts).

    All four channel arrays are C-contiguous, mode-major within this tile.
    Group ranges are local. The resulting rows carry global multiplet IDs.
    """
    k, alpha, x0 = d["k"], d["alpha"], d["x0"]
    n, t = len(k), d["T"]
    half = t // 2
    require(
        n > 0 and t >= 2 and np.array_equal(np.concatenate(d["groups"]), np.arange(n)),
        "bad tile",
    )
    for arr in (k, alpha, x0):
        checked(arr, (n,))
    st = checked(gain * d["s"], (t,))
    series = [checked(d[key], (n, t)) for key in CHANNELS]
    qgrid = np.repeat(ex.Q_GRID, len(ex.R_GRID))
    rgrid = np.tile(ex.R_GRID, len(ex.Q_GRID))
    require(len(qgrid) == len(rgrid) == 108, "wrong grid")
    early = np.empty((n, 108))
    call("early", n, t, k, alpha, x0, st, *series, qgrid, rgrid, early)
    checked(early, (n, 108))
    early = early.T.copy().reshape(len(ex.Q_GRID), len(ex.R_GRID), n)
    q, r = np.empty(n), np.empty(n)
    theta = 2 * np.arcsin(np.minimum(1.0, np.sqrt(max(0.0, st.mean())) * k / 6))
    segments = np.full(n, t, dtype=np.float64)
    guards = {"grid": [], "held": []}
    for i, g in enumerate(d["groups"]):
        score = early[:, :, g].sum(axis=2).ravel()
        top = np.partition(score, -2)[-2:]
        if top[1] - top[0] <= 1.0e-8 + 1.0e-11 * max(abs(top)):
            guards["grid"].append(d["base"] + i)
            source = reference_grid(d, g, st)
            np.testing.assert_allclose(
                source, early[:, :, g], atol=1.0e-8, rtol=1.0e-11
            )
            early[:, :, g] = source
            score = source.sum(axis=2).ravel()
        win = int(np.argmax(score))
        q[g], r[g] = qgrid[win], rgrid[win]
        if theta[g[0]] > 0:
            segments[g] = min(t, int(np.ceil(2 * np.pi / theta[g[0]])))
    state, spread = np.empty((n, 6)), np.empty((n, 2, 2))
    call("spread", n, t, k, alpha, x0, st, *series, q, r, state, spread)
    checked(state, (n, 6))
    checked(spread, (n, 2, 2))
    for g in d["groups"]:
        spread[g] = spread[g].mean(axis=0)
    full = np.empty((n, t - half))
    carried, reset = np.empty(n), np.empty(n)
    call(
        "held",
        n,
        t,
        k,
        alpha,
        st,
        *series,
        q,
        r,
        state,
        spread,
        segments,
        causal_means(st),
        full,
        carried,
        reset,
    )
    checked(full, (n, t - half))
    checked(carried, (n,))
    checked(reset, (n,))
    G = d["G"]
    lines = []
    for i, g in enumerate(d["groups"]):
        # Mode-major storage matches the reduction order of the advanced
        # indexed arrays G[:,g] and full[half:][:,g] in the original reader.
        ident = d["base"] + i
        j = g[0]
        take = slice(j, g[-1] + 1)
        y = G[take]
        th = float(theta[j])
        period = 2 * np.pi / th if th > 0 else np.inf
        life = np.inf if r[j] == 1 else float(-1 / np.log(r[j]))
        noise = float((3 * alpha[g]).mean())
        row = dict(
            multiplet=ident,
            dim=len(g),
            k=float(k[j]),
            theta=th,
            theta_scaled=th * 2 ** d["level"],
            period=float(period),
            q=float(q[j]),
            r=float(r[j]),
            lifetime=life,
            lifetime_periods=float(life / period),
            signal_over_noise=float(((y**2).mean() - noise) / noise),
            eligible=bool(half >= period and t - half >= period),
        )
        if row["eligible"]:
            model = float(full[take].sum())
            v0 = float((y[:, :half] ** 2).mean())
            vp = float(((y[:, 1:half] - y[:, : half - 1]) ** 2).mean())
            require(v0 > 0 and vp > 0, "zero null variance")
            zero = float(
                (-0.5 * (np.log(2 * np.pi * v0) + y[:, half:] ** 2 / v0)).sum()
            )
            pers = float(
                (
                    -0.5
                    * (
                        np.log(2 * np.pi * vp)
                        + (y[:, half:] - y[:, half - 1 : -1]) ** 2 / vp
                    )
                ).sum()
            )
            mem = float(carried[g].sum() - reset[g].sum())
            row.update(
                b1_vs_zero=model - zero, b1_vs_persistence=model - pers, b3_memory=mem
            )
            row["b1"] = bool(min(model - zero, model - pers) >= ex.LOG20)
            row["b2"] = bool(life >= period)
            row["b3"] = bool(mem >= ex.LOG20)
            row["lasting"] = bool(row["b1"] and row["b2"] and row["b3"])
            margin = 1.0e-8 + 1.0e-11 * max(
                abs(model),
                abs(zero),
                abs(pers),
                abs(carried[g].sum()),
                abs(reset[g].sum()),
            )
            if (
                min(abs(v - ex.LOG20) for v in (model - zero, model - pers, mem))
                <= margin
            ):
                guards["held"].append(ident)
                b, _ = ex.check_b(reference_group(d, g), gain, early=early[:, :, g])
                row = b["lines"][0]
                row["multiplet"] = ident
        lines.append(row)
    eligible = [x for x in lines if x["eligible"]]
    b = dict(
        s_eff_mean=float(st.mean()),
        lines=lines,
        eligible=len(eligible),
        present=sum(x["b1"] for x in eligible),
        long_lived=sum(x["b2"] for x in eligible),
        memory=sum(x["b3"] for x in eligible),
        lasting=sum(x["lasting"] for x in eligible),
    )
    return b, q, early, guards
