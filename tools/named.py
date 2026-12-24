"""Measure one named receiver and three neighbours at v4..35 for each large run."""

import json
from hashlib import sha256
from pathlib import Path
from struct import unpack
import sys
from hits import dot
from scalar import peak, count


def survey(root):
    files = json.loads((root / "inputs.json").read_text())
    manifest = (root / "manifest.json").read_bytes()
    assert sha256(manifest).hexdigest() == files["manifestSha256"]
    meta = json.loads(manifest)
    records = []
    for r in meta["runs"]:
        name = r["run"]
        if r["level"] < 4:
            if name.endswith("-every-journal"):
                continue
            for seed in meta["seeds"]:
                f = f"pages-{seed}.bin"
                assert (root / name / f).read_bytes() == (
                    root / (name + "-every-journal") / f
                ).read_bytes()
            continue
        n = r["homes_in_this_run"]

        def get(f):
            info = files["files"][name][f]
            end = info["end"]
            start = info["start"]
            if end - start < info["wholeBytes"]:
                f += ".part"
            raw = (root / name / f).read_bytes()
            assert sha256(raw).hexdigest() == info["sha256"] and end - start == len(raw)
            return raw, start

        def journal(h):
            raw, offset = get(f"journal-{h}.u32")
            assert offset == 0
            rows = unpack(f"<{len(raw) // 4}I", raw)
            ix = 0
            seen = set()
            log = []
            for v in range(4, 36):
                ver, m = rows[ix : ix + 2]
                assert ver == v and m > 0
                ix += 2
                new = []
                for _ in range(m):
                    a, b = rows[ix : ix + 2]
                    ix += 2
                    assert 0 <= a < b <= n
                    new.extend(range(a, b))
                assert not seen.intersection(new) and len(set(new)) == len(new)
                seen.update(new)
                log.append(new)
            assert log[0] == [h]
            return log

        logs = [journal(h) for h in range(n - 1, n - 5, -1)]
        assert set(logs[0][1]) == set(range(n - 4, n - 1))
        assert all(n - 1 in x[1] for x in logs[1:])
        for seed in meta["seeds"]:
            raw, start = get(f"pages-{seed}.bin")
            zeros = []
            traces = []
            for j, log in enumerate(logs):
                x, y = [0] * 12, [0] * 12
                u = 0
                series = []
                for v, batch in enumerate(log, 4):
                    for origin in batch:
                        k = 3 * origin - start
                        assert 0 <= k <= len(raw) - 3, (name, origin)
                        for page in raw[k : k + 3]:
                            assert page < 96 and bool(page & 4) == (
                                (page & 3) in (0, 3)
                            )
                            x[page >> 3] += 1 if page & 1 else -1
                            y[page >> 3] += 1 if page & 2 else -1
                            u += 1 if page & 4 else -1
                    series.append(u)
                    xx = dot(x, x)
                    if xx != (0, 0) and xx == dot(y, y) and dot(x, y) == (0, 0):
                        zeros.append([n - 1 - j, v])
                traces.append(series)
            peaks = [peak(row) for row in zip(*traces, strict=True)]
            diffs = [
                [a - b for a, b in zip(row, [0] + row[:-1], strict=True)]
                for row in traces
            ]
            fresh = [peak(row) for row in zip(*diffs, strict=True)]
            records.append(
                dict(
                    run=name,
                    level=r["level"],
                    seed=seed,
                    home=n - 1,
                    primary="observer 0" if r["kind"] == "slice" else "last home",
                    first=4,
                    last=35,
                    traces=traces,
                    peaks=peaks,
                    fresh=fresh,
                    summary=count([peaks]),
                    zeros=zeros,
                )
            )
    for seed in meta["seeds"]:
        data = {r["run"]: r for r in records if r["seed"] == seed}
        for name in ["slice-L202-R3072", "slice-L202-R2048"]:
            assert data[name]["traces"] == data["slice-L202-R1024"]["traces"]
        assert data["sphere-L9"]["traces"] == data["observers-L9-R1024"]["traces"]
    return dict(
        release=meta["release"], manifestSha256=files["manifestSha256"], runs=records
    )


if __name__ == "__main__":
    if not __debug__:
        raise ValueError("Enable assertions")
    print(json.dumps(survey(Path(sys.argv[1])), separators=(",", ":")))
