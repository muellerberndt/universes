"""Fetch the measured inputs from the pinned Janus release. No openings are read."""

from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys

BASE = "https://dovybzrnzxfo1.cloudfront.net/local-replays/janus/20261224-janus-v1/"
PIN = "1fbbb43b4047ebe05820a0b051f195b08a27d1792c22b53c7c4394d038757a1b"


def inputs(r):
    n = r["homes_in_this_run"]
    if r["run"].endswith("-every-journal"):
        for f in ("kernel.json", "journals-all.u32", "check.json"):
            yield f, None
    elif r["level"] >= 4:
        assert set(range(n - 4, n)) <= {a["home"] for a in r["observers"]}
        yield "kernel.json", None
        for h in range(n - 4, n):
            yield f"journal-{h}.u32", (0, 32768)
    for seed in (321, 881, 20261224):
        yield f"pages-{seed}.bin", (max(0, n - 16384) * 3, n * 3)


def fetch(root):
    manifest = (root / "manifest.json").read_bytes()
    assert sha256(manifest).hexdigest() == PIN

    def one(r):
        name = r["run"]
        hashes = {i["name"]: i for i in r["files"]}
        receipts = {}
        for f, span in inputs(r):
            meta = hashes[f]
            length = meta["bytes"]
            part = span and span[1] - span[0] < length
            if not part:
                span = (0, length)
            path = name + "/" + f
            local = root / path
            args = ["curl", "-fsSL", "--max-time", "100", "--retry", "3"]
            if part:
                local = local.with_name(f + ".part")
                args.extend(
                    [
                        "--range",
                        f"{span[0]}-{span[1] - 1}",
                        "--max-filesize",
                        str(span[1] - span[0]),
                    ]
                )
            data = (
                local.read_bytes()
                if local.exists()
                else subprocess.check_output(args + [BASE + path])
            )
            digest = sha256(data).hexdigest()
            assert len(data) == span[1] - span[0] and (
                part or digest == meta["sha256"]
            ), path
            if not local.exists():
                local.parent.mkdir(parents=True, exist_ok=True)
                local.write_bytes(data)
            receipts[f] = dict(
                start=span[0], end=span[1], wholeBytes=length, sha256=digest
            )
        print(name, len(receipts), flush=True)
        return name, receipts

    with ThreadPoolExecutor(max_workers=5) as pool:
        files = dict(pool.map(one, json.loads(manifest)["runs"]))
    return dict(manifestSha256=PIN, files=files)


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Use assertions")
    root = Path(sys.argv[1])
    receipts = fetch(root)
    previous = Path(__file__).resolve().parents[1] / "data" / "inputs.json"
    assert receipts == json.loads(previous.read_text()), "Input digest mismatch"
    (root / "inputs.json").write_text(
        json.dumps(receipts, indent=2, sort_keys=True) + "\n"
    )
