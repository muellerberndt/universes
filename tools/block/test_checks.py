"""Compare the streamed full A/B run to the published records and original filter."""

import argparse
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from time import perf_counter
from unittest.mock import patch
import numpy as np

from test_projector import blocked_observe, ex, draws, walk
import block_checks as bc


class Interrupted(Exception):
    pass


def compare(expected, trial, label):
    report = dict(exact=[], floats=0, float_diff=0, max_rel=(0, "", 0, 0))
    walk(expected, trial, label, report)
    if report["exact"] or report["max_rel"][0] > 1e-7:
        raise AssertionError((label, report["exact"][:4], report["max_rel"]))
    return report["floats"], report["max_rel"][0]


def reference_controls(d, seed, work, target):
    """Compare each early score and B line, including every control, to NumPy."""
    rng = np.random.default_rng([seed, 783])
    gain = ex.model_gain(ex.check_a(d))

    def analysis(e, j):
        grid = ex.grid_scores(e, gain * e["s"], e["T"] // 2)
        b, (q, _) = ex.check_b(e, gain, early=grid)
        reconstructed = []
        lines = []
        for i, tile in enumerate(bc.tiles(d["groups"], target)):
            p = bc.done_path(work, 0 if j < 9 else j, i)
            with np.load(p, allow_pickle=False) as z:
                row = j if j < 9 else 0
                reconstructed.append(z["early"][row])
                lines.extend(
                    json.loads(z["meta"].tobytes())["results"][row]["B"]["lines"]
                )
        candidate = np.concatenate(reconstructed, axis=-1)
        np.testing.assert_allclose(grid, candidate, rtol=1.0e-12, atol=1.0e-9)
        compare(ex.jsonable(b["lines"]), lines, f"control{j}")
        return q, float(np.max(abs(candidate - grid))), grid.size

    def all_runs():
        q, err, count = analysis(d, 0)
        yield err, count
        for j in range(1, 9):
            e = ex.time_shuffle(d, rng) if j % 2 else ex.phase_randomize(d, rng)
            yield analysis(e, j)[1:]
        for j in range(9, 13):
            with patch.object(ex, "unit_draws", draws):
                e = ex.synthetic(
                    d, gain, q, rng, lifetime_periods=None if j % 2 else 0.5
                )
            yield analysis(e, j)[1:]

    rows = list(all_runs())
    np.testing.assert_equal(
        bc.read_json(work / "complete.json")["after"], rng.bit_generator.state
    )
    print(
        "all individual scores compared",
        sum(size for _, size in rows),
        "max absolute",
        max(e for e, _ in rows),
        "same final RNG state",
        flush=True,
    )


def one(folder, workers, deep):
    start = perf_counter()
    d = blocked_observe(folder)
    pub = json.loads(
        (ex.SITE / "records" / "spindle" / (folder.name + ".json")).read_text()
    )
    seed = pub["seed"]
    target = 51 if d["level"] < 3 else 223
    with TemporaryDirectory(dir=Path(__file__).resolve().parent) as temp:
        tmp = Path(temp)
        work = tmp / "audit"
        for name in bc.ft.CHANNELS:
            raw = d[name]
            mm = np.lib.format.open_memmap(
                tmp / (name + ".npy"), mode="w+", dtype=np.float64, shape=raw.shape
            )
            mm[:] = raw
            mm.flush()
            d[name] = mm

        def run():
            return bc.run(
                d, d["projector"], seed, work, workers=workers, mode_target=target
            )

        if deep:
            write = bc.write_json

            def after_lane(path, result):
                write(path, result)
                if path.name == "control-9-O.json":
                    raise Interrupted()

            try:
                with patch.object(bc, "write_json", after_lane):
                    run()
            except Interrupted:
                pass
            else:
                raise AssertionError("missing draw-lane interruption")
            save = bc.save_tile

            def interrupted(path, control, tile, *args):
                save(path, control, tile, *args)
                if control == 9:
                    raise Interrupted()

            try:
                with patch.object(bc, "save_tile", interrupted):
                    run()
            except Interrupted:
                pass
            else:
                raise AssertionError("interruption missing")
            spool = next(work.glob("noise-9-G.00001.bin"))
            with spool.open("r+b") as f:
                first = f.read(1)
                f.seek(0)
                f.write(bytes([first[0] ^ 1]))
            try:
                run()
            except ValueError as error:
                assert "wrong spool digest" in str(error)
            else:
                raise AssertionError("altered draw spool accepted")
            with spool.open("r+b") as f:
                f.write(first)
        result = run()
        stats = compare({key: pub[key] for key in result}, result, folder.name)
        if deep:
            reference_controls(d, seed, work, target)
            if run() != result:
                raise AssertionError("resume changed record")
            d["O"][0, 0] += 1.0
            try:
                run()
            except ValueError as error:
                assert "source changed" in str(error)
            else:
                raise AssertionError("changed input accepted")
            print(
                "resumed after draw lane and synthetic tile, corrupt draw and changed input detected",
                flush=True,
            )
        print(
            folder.name,
            "published A/B/controls/series identical decisions, floats/max rel",
            stats,
            "seconds",
            round(perf_counter() - start, 2),
            flush=True,
        )
        return stats


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("root", type=Path)
    ap.add_argument("--workers", type=int, default=3)
    ap.add_argument("--levels", nargs="+", type=int, default=[0, 1, 2, 3])
    ap.add_argument("--l4-reference", type=Path)
    args = ap.parse_args()
    rows = []
    with patch.object(bc, "log", lambda *args: None):
        for level in args.levels:
            if not 0 <= level <= 3:
                raise ValueError("local test limited to levels 0 to 3")
            for base in (1801, 2801, 3801, 41001):
                folder = args.root / f"L{level}-{base + level}"
                rows.append(one(folder, args.workers, folder.name == "L2-3803"))
        if args.l4_reference:
            if args.l4_reference.name != "L4-1805":
                raise ValueError("expected L4-1805")
            rows.append(one(args.l4_reference, args.workers, False))
    print(
        "total",
        len(rows),
        "numeric comparisons",
        sum(n for n, _ in rows),
        "max relative",
        max(v for _, v in rows),
    )
