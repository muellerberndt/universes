"""Bounded-memory A and B with all controls, after complete delivered projection.

Inputs are immutable T by K float64 arrays. Use a private work directory per
booking. Saves all early scores, outputs and RNG boundaries. See CHECKS.md.
"""

from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack, contextmanager
import fcntl
from hashlib import sha256
import json
import os
from pathlib import Path
import platform
import subprocess
import sys
import time

import numpy as np
import excitations as ex

if __package__:
    from . import filter_tile as ft
else:
    import filter_tile as ft

require = ft.require
PLAN_SHA = "39f833d0b1377f5822789f83ca63c2219a281ea1d227867cec2cf311420140f0"
SURROGATES = ("time_shuffle", "phase_random")
SYNTHETIC = ("positive", "short_lived")
NAMES = ("real",) + SURROGATES * 4 + SYNTHETIC * 2


def log(*items):
    print(time.strftime("%FT%TZ", time.gmtime()), *items, file=sys.stderr, flush=True)


def encoded(data):
    return json.dumps(data, sort_keys=True, allow_nan=False, separators=(",", ":"))


def digest_bytes(b):
    return sha256(b).hexdigest()


def digest_array(a):
    return digest_bytes(memoryview(np.ascontiguousarray(a)).cast("B"))


def read_json(path):
    wrapper = json.loads(path.read_text())
    require(
        digest_bytes(encoded(wrapper["value"]).encode()) == wrapper["sha256"],
        "invalid checkpoint " + path.name,
    )
    return wrapper["value"]


@contextmanager
def atomic(path):
    tmp = path.with_suffix(path.suffix + ".part")
    with tmp.open("wb") as f:
        yield f
        f.flush()
        os.fsync(f.fileno())
    tmp.replace(path)


def write_json(path, data):
    text = encoded(dict(value=data, sha256=digest_bytes(encoded(data).encode())))
    with atomic(path) as f:
        f.write(text.encode())


def tiles(groups, target):
    start = base = 0
    for i, g in enumerate(groups):
        if i > base and g[-1] + 1 - start > target:
            yield (base, i, start, int(g[0]))
            start = int(g[0])
            base = i
    yield (base, len(groups), start, int(groups[-1][-1]) + 1)


def verify(d, m, seed, tile_list):
    n = len(m.k)
    t = d["T"]
    require(ex.PLAN_SHA == PLAN_SHA and ex.DRAW_ROWS == 64, "wrong frozen reader")
    require(
        t >= 2 and m.level == d["level"] and n == 10 * 4**m.level + 1,
        "wrong dimensions",
    )
    require(
        np.array_equal(np.concatenate(m.groups), np.arange(n)), "invalid group order"
    )
    require(
        len(d["groups"]) == len(m.groups)
        and all(np.array_equal(a, b) for a, b in zip(d["groups"], m.groups)),
        "wrong groups",
    )
    for name in ("k", "alpha", "group_of"):
        require(np.array_equal(d[name], getattr(m, name)), "wrong " + name)
    for name in ft.CHANNELS:
        a = d[name]
        require(
            a.shape == (t, n) and a.dtype == np.float64 and a.flags.c_contiguous,
            "expected float64 T by K " + name,
        )
        if isinstance(a, np.memmap):
            a.flush()
    for name in ("x0", "k", "alpha", "s", "s_raw"):
        ft.checked(d[name], (n if name in ("x0", "k", "alpha") else t,))
    require(np.array_equal(d["s"], ex.smooth(d["s_raw"])), "wrong stiffness smoothing")
    sources = [Path(__file__), Path(ft.__file__), ft.SOURCE, Path(ex.__file__)]
    return dict(
        T=int(t),
        K=n,
        seed=int(seed),
        level=int(m.level),
        basis=m.fingerprint,
        mesh=m.mesh_key,
        plan=PLAN_SHA,
        tiles=[list(x) for x in tile_list],
        code={p.name: digest_bytes(p.read_bytes()) for p in sources},
        compiler=subprocess.check_output(["c++", "--version"], text=True).splitlines()[
            0
        ],
        machine=platform.machine(),
        python=platform.python_version(),
        numpy=np.__version__,
        parameters={
            name: digest_array(d[name])
            for name in ("x0", "k", "alpha", "s", "s_raw", "group_of")
        },
    )


# Optional copy of authenticated modal columns for numerical sensitivity tests.
capture = None


class Spool:
    """One sequence of row-major slices, one file per complete group tile."""

    def __init__(self, work, name, tile_list, frequency=False):
        self.work = work
        self.name = name
        self.ranges = [
            (base, end) if frequency else (first, last)
            for base, end, first, last in tile_list
        ]
        self.hashes = [sha256() for _ in tile_list]

    def path(self, i):
        return self.work / f"{self.name}.{i:05d}.bin"

    def open(self, stack):
        self.files = [
            stack.enter_context(self.path(i).open("wb"))
            for i in range(len(self.ranges))
        ]
        return self

    def add(self, a):
        for (j, k), h, f in zip(self.ranges, self.hashes, self.files):
            block = np.ascontiguousarray(a[:, j:k])
            raw = memoryview(block).cast("B")
            h.update(raw)
            require(f.write(raw) == len(raw), "short spool write")

    def finish(self):
        for f in self.files:
            f.flush()
            os.fsync(f.fileno())
        return [h.hexdigest() for h in self.hashes]

    def load(self, i, length, checks):
        start, end = self.ranges[i]
        path = self.path(i)
        require(
            path.stat().st_size == 8 * length * (end - start),
            "wrong spool size " + path.name,
        )
        a = np.fromfile(path, dtype=np.float64).reshape(length, end - start)
        require(digest_array(a) == checks[i], "wrong spool digest " + path.name)
        if capture is not None:
            capture(self, i, a, checks[i])
        return np.array(a.T, order="C", copy=True)

    def clear(self):
        for i in range(len(self.ranges)):
            self.path(i).unlink(missing_ok=True)


def a_terms(s, k, g, o, c):
    """Time-major rows. Products in the same order as the nominal A reader."""
    weight = 0.5 * (s[:-1] + s[1:])[:, None] * ex.H * k
    z = weight * o[1:]
    return np.stack(
        (np.sum((g[1:] - g[:-1]) * z, axis=1), np.sum((weight * c[:-1]) * z, axis=1))
    )


def contribution(d):
    """Two per-write contributions from this mode tile, in bounded batches."""
    t = d["T"]
    result = np.empty((2, t - 1))
    for first in range(0, t - 1, 256):
        sl = slice(first, min(t, first + 257))
        g, o, c = (np.ascontiguousarray(d[key][:, sl].T) for key in ("G", "O", "C"))
        result[:, first : sl.stop - 1] = a_terms(d["s"][sl], d["k"], g, o, c)
    return result


def check_a(raw, values):
    t = len(raw)
    half = t // 2
    a = dict(
        writes=t,
        eligible=t >= 16,
        s_mean=float(raw.mean()),
        s_early=float(raw[:half].mean()),
        s_late=float(raw[half:].mean()),
    )
    if t < 16:
        return dict(a, passed=False, reason="fewer than 16 writes")

    def part(start, end):
        x, y = values[:, start : min(t - 1, end)]
        if len(x) < 8:
            return None
        blocks = []
        for block in np.array_split(np.arange(len(x)), 8):
            keep = np.ones(len(x), bool)
            keep[block] = False
            blocks.append(x[keep].sum() / y[keep].sum())
        blocks = np.asarray(blocks)
        se = float(np.sqrt(7 / 8 * ((blocks - blocks.mean()) ** 2).sum()))
        return dict(b=float(x.sum() / y.sum()), se=se, writes=len(x) + 1)

    early, late, full = part(0, half), part(half, t), part(0, t)
    a.update(early=early, held=late, all=full)
    if early is None or late is None:
        return dict(a, passed=False, reason="too few writes in a half")
    held = late["b"] / late["se"] if late["se"] > 0 else 0.0
    diff = abs(late["b"] - early["b"]) / np.hypot(late["se"], early["se"])
    native = abs(late["b"] - 1 / a["s_late"]) / late["se"]
    return dict(
        a,
        held_z=float(held),
        stability_z=float(diff),
        native_z=float(native),
        passed=bool(held >= 5 and diff <= 3),
        speed=float(np.sqrt(max(full["b"], 0) * a["s_mean"])),
    )


def source_rows(x, first, end):
    # Re-open each mapping window separately so the process never retains a
    # fully resident terabyte-scale input. Also handle offset slices cleanly.
    if isinstance(x, np.memmap) and x.filename is not None and x.base is x._mmap:
        offset = x.offset + first * x.shape[1] * 8
        part = np.memmap(
            x.filename,
            dtype=np.float64,
            mode="r",
            offset=offset,
            shape=(end - first, x.shape[1]),
        )
        return np.array(part, copy=True)
    return x[first:end]


def prepare(d, work, spools):
    """One sequential source pass. Also authenticates the sources on resume."""
    path = work / "inputs.json"
    saved = read_json(path) if path.exists() else None
    t = d["T"]
    hs = {name: sha256() for name in spools}
    power = np.empty(t)
    terms = np.empty((2, t - 1))
    previous = None
    with ExitStack() as stack:
        if saved is None:
            for spool in spools.values():
                spool.open(stack)
        for first in range(0, t, 128):
            end = min(t, first + 128)
            rows = {}
            for key, spool in spools.items():
                a = source_rows(d[key], first, end)
                require(np.isfinite(a).all(), "non-finite projection")
                hs[key].update(memoryview(a).cast("B"))
                if saved is None:
                    spool.add(a)
                    rows[key] = a
            if saved is None:
                power[first:end] = (rows["J"] ** 2).sum(axis=1)
                g, o, c = (rows[name] for name in ("G", "O", "C"))
                terms[:, first : end - 1] = a_terms(d["s"][first:end], d["k"], g, o, c)
                if first:
                    prev_g, prev_c = previous
                    w = 0.5 * (d["s"][first - 1] + d["s"][first]) * ex.H * d["k"]
                    z = w * o[0]
                    terms[:, first - 1] = (
                        np.sum((g[0] - prev_g) * z),
                        np.sum((w * prev_c) * z),
                    )
                previous = g[-1].copy(), c[-1].copy()
            if first % 8192 == 0:
                log("source rows", end, "/", t)
        digests = {key: h.hexdigest() for key, h in hs.items()}
        if saved is not None:
            require(saved["source"] == digests, "source changed on restart")
            return saved
        result = dict(
            source=digests,
            power=power.tolist(),
            A=check_a(d["s_raw"], terms),
            checks={key: f.finish() for key, f in spools.items()},
        )
    write_json(path, result)
    return result


def phases(d, work, spools, rng):
    path = work / "phase.json"
    if path.exists():
        saved = read_json(path)
        rng.bit_generator.state = saved["after"]
        return saved
    t = d["T"]
    orders = []
    checks = []
    for spool in spools:
        orders.append(rng.permutation(t).tolist())
        with ExitStack() as stack:
            spool.open(stack)
            for first in range(0, t // 2 + 1, 256):
                spool.add(rng.random((min(256, t // 2 + 1 - first), len(d["groups"]))))
            checks.append(spool.finish())
    result = dict(orders=orders, checks=checks, after=rng.bit_generator.state)
    write_json(path, result)
    return result


def normals(d, m, work, spools, rng, control):
    """Exactly four full corner-normal series, generated in original order."""
    path = work / f"control-{control}.json"
    if path.exists():
        saved = read_json(path)
        require(saved["before"] == rng.bit_generator.state, "control stream changed")
        rng.bit_generator.state = saved["after"]
        return saved
    result = dict(before=rng.bit_generator.state, checks={})
    t = d["T"]
    for key in ("process", "O", "G", "C"):
        spool = spools[key]
        boundary = work / f"control-{control}-{key}.json"
        if boundary.exists():
            lane = read_json(boundary)
            require(lane["before"] == rng.bit_generator.state, "draw stream changed")
            result["checks"][key] = lane["checks"]
            rng.bit_generator.state = lane["after"]
            continue
        before = rng.bit_generator.state
        with ExitStack() as stack:
            spool.open(stack)
            for first in range(0, t, ex.DRAW_ROWS):
                rows = min(ex.DRAW_ROWS, t - first)
                spool.add(m.normal(rng.normal(size=(rows, len(m.M)))))
                if first % 4096 == 0:
                    log("synthetic", control, key, "through", first + rows, "/", t)
            result["checks"][key] = spool.finish()
        write_json(
            boundary,
            dict(
                before=before,
                checks=result["checks"][key],
                after=rng.bit_generator.state,
            ),
        )
    result["after"] = rng.bit_generator.state
    write_json(path, result)
    return result


def metadata(d, tile):
    base, end, lo, hi = tile
    return dict(
        T=d["T"],
        level=d["level"],
        base=base,
        groups=[g - lo for g in d["groups"][base:end]],
        group_of=d["group_of"][lo:hi] - base,
        s_raw=d["s_raw"],
        s=d["s"],
        **{key: d[key][lo:hi] for key in ("k", "alpha", "x0")},
    )


def random_loop(data, uniform, executor):
    count, t = data["G"].shape
    result = np.empty_like(data["G"])
    phase = np.exp(2j * np.pi * uniform)
    phase[:, 0] = 1.0
    if t % 2 == 0:
        phase[:, -1] = 1.0

    def job(i):
        sl = slice(i, i + 16)
        ft = np.fft.rfft(data["G"][sl], axis=1)
        ft *= phase[data["group_of"][sl]]
        result[sl] = np.fft.irfft(ft, n=t, axis=1)

    list(executor.map(job, range(0, count, 16)))
    return result


def protocols(data, orders, uniform, executor):
    yield data
    for p, order in enumerate(orders):
        raw = data["s_raw"][order]
        shuffled = {key: np.take(data[key], order, axis=1) for key in ft.CHANNELS}
        yield dict(data, s_raw=raw, s=ex.smooth(raw), **shuffled)
        del shuffled
        yield dict(data, G=random_loop(data, uniform(p), executor))


def done_path(work, control, i):
    return work / f"tile.{control:02d}.{i:05d}.npz"


def tile_binding(path):
    return digest_bytes(
        (path.parent / "identity.json").read_bytes()
        + (path.parent / "inputs.json").read_bytes()
    )


def save_tile(path, control, tile, results, sums, grids):
    meta = dict(
        binding=tile_binding(path),
        control=control,
        tile=list(tile),
        results=ex.jsonable(results),
    )
    marker = np.frombuffer(encoded(meta).encode(), np.uint8)
    with atomic(path) as f:
        np.savez(f, meta=marker, contributions=np.array(sums), early=np.array(grids))


def read_tile(path, control, tile):
    with np.load(path, allow_pickle=False) as z:
        meta = json.loads(z["meta"].tobytes())
        require(
            meta["binding"] == tile_binding(path)
            and meta["control"] == control
            and meta["tile"] == list(tile),
            "wrong checkpoint",
        )
        a = z["contributions"]
        # CRC and shape of all saved likelihoods, including nonwinning settings.
        y = z["early"]
        require(
            y.shape == (len(meta["results"]), 9, 12, tile[3] - tile[2])
            and np.isfinite(y).all(),
            "damaged early likelihoods",
        )
    return meta["results"], a


def real_tiles(
    d, work, spools, phase_spools, tile_list, original, random, gain, call, executor
):
    orders = [np.asarray(order) for order in random["orders"]]
    q_all = np.empty(len(d["k"]))
    for i, tile in enumerate(tile_list):
        path = done_path(work, 0, i)
        if not path.exists():
            data = metadata(d, tile)
            data.update(
                {
                    key: f.load(i, d["T"], original["checks"][key])
                    for key, f in spools.items()
                }
            )

            def uniform(p):
                return phase_spools[p].load(i, d["T"] // 2 + 1, random["checks"][p])

            results, sums, grids = [], [], []
            for control, e in enumerate(protocols(data, orders, uniform, executor)):
                t0 = time.monotonic()
                b, q, early, guard = ft.check(call, e, gain)
                results.append(dict(B=b, guard=guard))
                sums.append(contribution(e))
                grids.append(early)
                log(
                    "tile",
                    i + 1,
                    "/",
                    len(tile_list),
                    "control",
                    control,
                    NAMES[control],
                    "seconds",
                    round(time.monotonic() - t0, 2),
                )
                del e
            del data
            save_tile(path, 0, tile, results, sums, grids)
            del results, sums, grids
        rows, _ = read_tile(path, 0, tile)
        require(len(rows) == 9, "incomplete non-synthetic controls")
        lines = rows[0]["B"]["lines"]
        require(
            [r["multiplet"] for r in lines] == list(range(tile[0], tile[1])),
            "wrong multiplets",
        )
        for row in lines:
            q_all[d["groups"][row["multiplet"]]] = row["q"]
    return q_all


def synthetic_tiles(
    d, m, work, spools, tile_list, original, gain, q_all, call, rng, control
):
    nspools = {
        key: Spool(work, f"noise-{control}-{key}", tile_list)
        for key in ("process", "O", "G", "C")
    }
    noise = normals(d, m, work, nspools, rng, control)
    for i, tile in enumerate(tile_list):
        path = done_path(work, control, i)
        if path.exists():
            continue
        t0 = time.monotonic()
        e = metadata(d, tile)
        e["J"] = spools["J"].load(i, d["T"], original["checks"]["J"])
        for key, f in nspools.items():
            e[key] = f.load(i, d["T"], noise["checks"][key])
        ft.synthetic(
            call,
            e,
            e.pop("process"),
            gain,
            q_all[tile[2] : tile[3]],
            NAMES[control] == "short_lived",
        )
        b, _, early, guard = ft.check(call, e, gain)
        save_tile(
            path, control, tile, [dict(B=b, guard=guard)], [contribution(e)], [early]
        )
        log(
            "tile",
            i + 1,
            "/",
            len(tile_list),
            "control",
            control,
            NAMES[control],
            "seconds",
            round(time.monotonic() - t0, 2),
        )
        del e
    # Every completed tile is atomic. Do not discard any noise before the last
    # tile commits. A later resume uses the exact post-control RNG state.
    for f in nspools.values():
        f.clear()


def merge(d, work, tile_list, original, random, gain):
    t = d["T"]
    count = len(NAMES)
    totals = np.zeros((count, 2, t - 1))
    keys = ("eligible", "present", "long_lived", "memory", "lasting")
    bs = [dict.fromkeys(keys, 0) for _ in NAMES]
    real = bs[0]
    real["lines"] = []
    for control in (0, 9, 10, 11, 12):
        for i, tile in enumerate(tile_list):
            results, values = read_tile(done_path(work, control, i), control, tile)
            require(
                len(results) == (9 if control == 0 else 1)
                and values.shape == (len(results), 2, t - 1),
                "incomplete controls",
            )
            for index, item in enumerate(results):
                j = control + index
                b = item["B"]
                require(
                    [x["multiplet"] for x in b["lines"]]
                    == list(range(tile[0], tile[1])),
                    "wrong control group range",
                )
                totals[j] += values[index]
                for key in keys:
                    bs[j][key] += b[key]
                if j == 0:
                    real["lines"].extend(b["lines"])
                    real["s_eff_mean"] = b["s_eff_mean"]
    real["gain"] = gain
    require(len(real["lines"]) == len(d["groups"]), "missing real group")
    control_summary = {name: [] for name in (*SURROGATES, *SYNTHETIC)}
    for j, name in enumerate(NAMES):
        raw = d["s_raw"]
        if name == "time_shuffle":
            raw = raw[random["orders"][(j - 1) // 2]]
        result = check_a(raw, totals[j])
        if j == 0:
            # Independent row-ordered full A is authoritative for the fit.
            require(
                result["passed"] == original["A"]["passed"],
                "tile reduction changed real A",
            )
            for key in ("early", "held", "all"):
                if result.get(key):
                    for field in ("b", "se"):
                        np.testing.assert_allclose(
                            result[key][field],
                            original["A"][key][field],
                            rtol=1.0e-8,
                            atol=1.0e-10,
                        )
        else:
            control_summary[name].append(ex.brief(result, bs[j]))
    return ex.jsonable(
        dict(
            A=original["A"],
            B=real,
            controls=control_summary,
            series=dict(
                stiffness=d["s_raw"].tolist(), transfer_power=original["power"]
            ),
        )
    )


def run(d, m, seed, work, *, workers=64, mode_target=4096, resume=True):
    """Return record fields A, B, controls and series for one verified booking.

    Supply immutable row-major T by K arrays from this exact projector and a
    private work directory. Resume checks the complete input bytes and basis.
    """
    work = Path(work)
    work.mkdir(parents=True, exist_ok=True)
    require(
        isinstance(mode_target, int) and 1 <= mode_target <= 8192,
        "expected mode target 1..8192",
    )
    tile_list = list(tiles(d["groups"], mode_target))
    spec = verify(d, m, seed, tile_list)
    with (work / "run.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        identity = work / "identity.json"
        if identity.exists():
            require(
                resume and read_json(identity) == spec,
                "refusing to mix different inputs, basis or builds",
            )
        else:
            require(
                all(p.name == "run.lock" for p in work.iterdir()),
                "expected a private empty work directory",
            )
            write_json(identity, spec)
        base = {name: Spool(work, name, tile_list) for name in ft.CHANNELS}
        phase = [Spool(work, f"phase-{i}", tile_list, frequency=True) for i in range(4)]
        original = prepare(d, work, base)
        gain = ex.model_gain(original["A"])
        rng = np.random.default_rng([int(seed), 783])
        random = phases(d, work, phase, rng)
        with (
            ft.compile_kernel(work, workers) as call,
            ThreadPoolExecutor(max_workers=min(16, workers)) as transforms,
        ):
            q = real_tiles(
                d,
                work,
                base,
                phase,
                tile_list,
                original,
                random,
                gain,
                call,
                transforms,
            )
            for control in (9, 10, 11, 12):
                synthetic_tiles(
                    d, m, work, base, tile_list, original, gain, q, call, rng, control
                )
        record = merge(d, work, tile_list, original, random, gain)
        write_json(
            work / "complete.json",
            dict(
                after=rng.bit_generator.state,
                record_sha256=digest_bytes(encoded(record).encode()),
            ),
        )
        for spool in (*base.values(), *phase):
            spool.clear()
        log("complete", seed, len(record["B"]["lines"]), "groups; all twelve controls")
        return record
