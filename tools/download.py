from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from hashlib import sha256
import json
import sys
import subprocess

PIN = "1fbbb43b4047ebe05820a0b051f195b08a27d1792c22b53c7c4394d038757a1b"


def verify(p, f):
    if not p.exists() or p.stat().st_size != f["bytes"]:
        return False
    h = sha256()
    with open(p, "rb") as fp:
        while chunk := fp.read(1 << 20):
            h.update(chunk)
    return h.hexdigest() == f["sha256"]


def fetch(task):
    base, root, name, f = task
    p = root / name / f["name"]
    p.parent.mkdir(exist_ok=True, parents=True)
    if verify(p, f):
        return
    part = p.with_suffix(p.suffix + ".download")
    subprocess.run(
        [
            "curl",
            "-fsSL",
            "--retry",
            "4",
            "--max-time",
            "900",
            "--max-filesize",
            str(f["bytes"]),
            base + name + "/" + p.name,
            "-o",
            str(part),
        ],
        check=True,
    )
    if not verify(part, f):
        raise ValueError(f"Source mismatch {p}")
    part.replace(p)


if __name__ == "__main__":
    raw = Path(sys.argv[1]).read_bytes()
    if sha256(raw).hexdigest() != PIN:
        raise ValueError("Manifest changed")
    doc = json.loads(raw)
    jobs = [
        (doc["base_url"].rstrip("/") + "/", Path(sys.argv[2]), r["run"], f)
        for r in doc["runs"]
        if r["level"] >= 4
        for f in r["files"]
        if f["name"].startswith(("pages-", "journal-"))
    ]
    with ThreadPoolExecutor(max_workers=8) as pool:
        for job, _ in zip(jobs, pool.map(fetch, jobs)):
            print(job[2], job[3]["name"], flush=True)
