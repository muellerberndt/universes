"""Retain only the released author seals held by the selected primary by v71."""

import json
import struct
import sys
import subprocess
from hashlib import sha256
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from download import PIN, verify


def batches(path, end=71):
    rows = []
    with path.open("rb") as f:
        for v in range(4, end + 1):
            a, n = struct.unpack("<II", f.read(8))
            assert a == v
            ids = []
            for _ in range(n):
                i, j = struct.unpack("<II", f.read(8))
                ids.extend(range(i, j))
            rows.append(ids)
    return rows


def pages(root, name, seed, ids, meta, base):
    file = f"pages-{seed}.bin"
    path = root / name / file
    if path.exists():
        assert verify(path, meta[file])
        with path.open("rb") as f:
            return {i: (f.seek(i * 3), f.read(3))[1] for i in ids}
    # This optional path bounds downloads for the two widest observer archives.
    stride = 32768

    def get(k):
        a = 3 * k * stride
        b = min(a + 3 * stride, meta[file]["bytes"])
        response = subprocess.check_output(
            [
                "curl",
                "-fsSL",
                "--range",
                f"{a}-{b - 1}",
                "--retry",
                "3",
                "--max-filesize",
                str(b - a),
                base + name + "/" + file,
            ]
        )
        assert len(response) == b - a
        return k, response

    with ThreadPoolExecutor(max_workers=6) as pool:
        data = dict(pool.map(get, sorted(set(i // stride for i in ids))))
    return {i: data[i // stride][3 * (i % stride) : 3 * (i % stride + 1)] for i in ids}


def export(manifest, root, out):
    data = manifest.read_bytes()
    assert sha256(data).hexdigest() == PIN
    doc = json.loads(data)
    out.mkdir(parents=True, exist_ok=True)
    for r in doc["runs"]:
        if r["level"] < 4:
            continue
        name = r["run"]
        meta = {f["name"]: f for f in r["files"]}
        ids = set()
        for o in r["observers"]:
            if o["primary"]:
                path = root / name / o["journal"]
                assert verify(path, meta[o["journal"]])
                for row in batches(path):
                    ids.update(row)
        ids = sorted(ids)
        for seed in doc["seeds"]:
            table = pages(
                root, name, seed, ids, meta, doc["base_url"].rstrip("/") + "/"
            )
            payload = b"".join(struct.pack("<I", i) + table[i] for i in ids)
            (out / f"{name}-{seed}.bin").write_bytes(payload)
            print(name, seed, len(ids), sha256(payload).hexdigest(), flush=True)


if __name__ == "__main__":
    if not __debug__:
        raise ValueError("Use assertions")
    export(*map(Path, sys.argv[1:4]))
