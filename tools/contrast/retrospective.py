"""Read a previous settlement release using its two native law manifests."""

from argparse import ArgumentParser
import base64
from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack
from hashlib import sha256
import json
from pathlib import Path
import resource
import sys
import time
import zipfile
import zlib

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from contrast import Contrast, FROZEN, LAWS, pool, require  # noqa: E402

PIN = "ad0be4a676dfa995d58907dda97a70cce3b62c97"
FIELDS = ("lo", "hi", "close")
FILES = {"home.json", "pass.npz", "versions.npz", "receipts.json"}


def digest(path):
    h = sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(8 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def verified(path, record):
    require(
        path.stat().st_size == record["bytes"] and digest(path) == record["sha256"],
        f"changed source {path}",
    )
    return path


def manifests(folder):
    result = {}
    for law in LAWS:
        raw = (folder / law / "manifest.json").read_bytes()
        item = json.loads(raw)
        require(
            item["key"] == law
            and item["rer_commit"] == PIN
            and set(item["files_per_run"]) == FILES,
            "unexpected manifest",
        )
        result[law] = (sha256(raw).hexdigest(), item["runs"])
    return result


def source_info(base, listings, key):
    refs, receipts = {}, {}
    for law, (signature, runs) in listings.items():
        run = runs[key]
        root = base / law / key
        files = run["files"]
        require(
            set(files) == FILES
            and run["settled"]
            and key == f"L{run['level']}-{run['seed']}"
            and 0 <= run["level"] <= 6,
            "booking",
        )
        rec = json.loads(
            verified(root / "receipts.json", files["receipts.json"]).read_bytes()
        )
        require(
            rec["reader"] == "model.candidate_laws.unison_dwell.read.receive"
            and rec["law"] == law
            and rec["receipts"] == run["receipts"]
            and all(rec[k] == run[k] for k in ("seed", "level", "homes"))
            and rec["writes"] == run["active_writes"]
            and all(
                r["active_sha256"] == run["active_sha256"] for r in rec["receipts"]
            ),
            "unmatched delivery",
        )
        receipts[law] = rec["receipts"]
        refs[law] = dict(manifest_sha256=signature, files=files)
    files = refs["spindle"]["files"]
    for name in ("home.json", "pass.npz"):
        require(files[name] == refs["loom"]["files"][name], "different fields")
    root = base / "spindle" / key
    require(files["home.json"]["bytes"] < 1 << 30, "oversized metadata")
    info = json.loads(verified(root / "home.json", files["home.json"]).read_bytes())
    run = listings["spindle"][1][key]
    require(
        all(info[k] == run[k] for k in ("level", "seed"))
        and len(info["faces"]) == run["homes"]
        and info["passes"] == run["active_writes"]
        and len(info["stop_flags"]) == info["passes"] + 1
        and all(f == 3 for f in info["stop_flags"][:-1])
        and info["stop_flags"][-1] != 3,
        "bad preparation or stop",
    )
    path = verified(root / "pass.npz", files["pass.npz"])
    return info, receipts, refs, path


def code_map(info):
    """Inflate the signed home log in place in a single home-major byte array."""
    n, t = len(info["faces"]), info["passes"]
    size = 3 * n * t
    require(0 <= size <= 20 << 30, "code map exceeds memory budget")
    data = np.empty(size, dtype=np.uint8)
    out = memoryview(data)
    stream = zlib.decompressobj()
    text = info.pop("records")
    position = 0
    for offset in range(0, len(text), 4 << 20):
        source = base64.b64decode(text[offset : offset + (4 << 20)], validate=True)
        while source:
            chunk = stream.decompress(source, 8 << 20)
            out[position : position + len(chunk)] = chunk
            position += len(chunk)
            source = stream.unconsumed_tail
    require(
        stream.eof
        and not stream.unused_data
        and position == size
        and sha256(out).hexdigest() == info["records_sha256"],
        "bad transaction log",
    )
    return data.reshape(n, t, 3).transpose(1, 0, 2)


def member(stack, path, name, shape):
    # A separate file descriptor per meter allows parallel inflation.
    z = stack.enter_context(zipfile.ZipFile(path))
    require(
        sorted(z.namelist()) == sorted(k + ".npy" for k in (*FIELDS, "rate")),
        "pass members",
    )
    f = stack.enter_context(z.open(name + ".npy"))
    version = np.lib.format.read_magic(f)
    require(version in ((1, 0), (2, 0)), "npy version")
    header = (
        np.lib.format.read_array_header_1_0
        if version == (1, 0)
        else np.lib.format.read_array_header_2_0
    )
    require(header(f) == (shape, False, np.dtype("<f8")), "meter layout")
    return f


def read_rows(stream, count, seams):
    raw = stream.read(count * seams * 8)
    return np.frombuffer(raw, dtype="<f8").reshape(count, seams)


def booking(base, listings, key, block=32):
    require(1 <= block <= 96, "block count")
    info, reports, references, path = source_info(base, listings, key)
    words = code_map(info)
    observer = Contrast(info)
    t, seams = info["passes"], 3 * len(info["faces"]) // 2
    with ExitStack() as stack, ThreadPoolExecutor(max_workers=3) as workers:
        streams = [member(stack, path, field, (t, seams)) for field in FIELDS]
        for j in range(0, t, block):
            count = min(t - j, block)
            jobs = [workers.submit(read_rows, f, count, seams) for f in streams]
            observer.add(j, *(job.result() for job in jobs), words[j : j + count])
            del jobs
        require(all(f.read(1) == b"" for f in streams), "trailing meter bytes")
    result = observer.finish(reports)
    result["archive"] = dict(
        key=key,
        rer_commit=PIN,
        records_sha256=info["records_sha256"],
        manifests=references,
    )
    return result


def write(path, obj):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(obj, allow_nan=False, indent=1) + "\n")
    tmp.replace(path)


def main():
    p = ArgumentParser(description=__doc__)
    p.add_argument("--source", required=True, type=Path)
    p.add_argument("--manifests", required=True, type=Path)
    p.add_argument("--out", required=True, type=Path)
    p.add_argument("--block", type=int, default=32)
    p.add_argument("keys", nargs="*")
    args = p.parse_args()
    require(digest(HERE.parent / "ASSESSMENT.md") == FROZEN, "assessment changed")
    book = manifests(args.manifests)
    available = set(book["spindle"][1])
    require(available == set(book["loom"][1]), "unmatched booking sets")
    keys = args.keys or sorted(available)
    require(
        set(keys) <= available and len(set(keys)) == len(keys),
        "duplicate or unknown booking",
    )
    args.out.mkdir(parents=True, exist_ok=True)
    by_level = {}
    for key in keys:
        start = time.monotonic()
        result = booking(args.source, book, key, args.block)
        write(args.out / (key + ".json"), result)
        by_level.setdefault(result["level"], []).append(result)
        rss = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
        print(
            json.dumps(
                dict(
                    key=key,
                    seconds=round(time.monotonic() - start, 3),
                    max_rss_bytes=rss if sys.platform == "darwin" else rss * 1024,
                    pairs=result["paired"]["persistence"]["all"]["pairs"],
                )
            ),
            flush=True,
        )
    # A pool names the exact seeds used, including when invoked on a subset.
    write(
        args.out / "levels.json",
        {str(level): pool(books) for level, books in by_level.items()},
    )


if __name__ == "__main__":
    main()
