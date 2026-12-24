"""Read the released versions. No inferred batches."""

from pathlib import Path
from download import PIN, verify
from hashlib import sha256
import json
import sys
import subprocess


def load(manifest, root, out, reader, selected):
    raw = manifest.read_bytes()
    assert sha256(raw).hexdigest() == PIN
    doc = json.loads(raw)
    out.mkdir(exist_ok=True, parents=True)
    for run in doc["runs"]:
        name = run["run"]
        if run["level"] < 4 or selected and name not in selected:
            continue
        fs = {f["name"]: f for f in run["files"]}
        homes = run["observers"]
        for o in homes:
            f = o["journal"]
            assert verify(root / name / f, fs[f]), (name, f)
        for seed in doc["seeds"]:
            f = f"pages-{seed}.bin"
            assert verify(root / name / f, fs[f]), (name, f)
            cmd = [
                str(reader.resolve()),
                str(root),
                name,
                str(run["homes_in_this_run"]),
                str(seed),
                *[str(o["home"]) for o in homes],
            ]
            result = subprocess.check_output(cmd)
            rows = iter(result.splitlines())
            for o in homes:
                for v in range(4, o["last_version"] + 1):
                    row = next(rows).split()
                    assert (
                        len(row) == 28 and int(row[0]) == o["home"] and int(row[1]) == v
                    )
                assert int(row[2]) == o["seals_held"]
            assert next(rows, None) is None
            (out / f"{name}-{seed}.txt").write_bytes(result)
            print(name, seed, sha256(result).hexdigest(), flush=True)


if __name__ == "__main__":
    if not __debug__:
        raise ValueError("Use assertions")
    load(*map(Path, sys.argv[1:5]), sys.argv[5:])
