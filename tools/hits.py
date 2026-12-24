"""Independent v5 check. Read the two initial batches and the original sign bytes."""

from pathlib import Path
import json
from struct import unpack
import sys
from curved import OPP, NEAR, verified


def dot(x, y):
    a = b = 0
    for i, c in enumerate(x):
        for j, d in enumerate(y):
            if i == j or i == OPP[j]:
                a += c * d * (1 if i == j else -1)
            else:
                b += c * d * (1 if i in NEAR[j] else -1)
    return a, b


def sources(raw):
    words = unpack(f"<{len(raw) // 4}I", raw)
    k = 0
    while k < len(words):
        i, length = words[k : k + 2]
        k += 2
        seq = []
        offset = k
        for v in (4, 5):
            version, m = words[offset : offset + 2]
            assert version == v
            offset += 2
            for _ in range(m):
                first, end = words[offset : offset + 2]
                offset += 2
                seq.extend(range(first, end))
        assert seq[0] == i and len(set(seq)) == len(seq) == 4
        yield i, seq
        k += length


def event(raw, ids):
    x = [0] * 12
    y = [0] * 12
    for j in ids:
        for p in raw[3 * j : 3 * j + 3]:
            x[p >> 3] += 1 if p & 1 else -1
            y[p >> 3] += 1 if p & 2 else -1
    norm = dot(x, x)
    if norm != (0, 0) and norm == dot(y, y) and dot(x, y) == (0, 0):
        return dict(receiver=ids[0], version=5, seals=ids, X=x, Y=y, squared_norm=norm)


def find(root):
    summary = json.loads(
        (Path(__file__).resolve().parents[1] / "data" / "curved.json").read_text()
    )
    index = {
        r["run"]: r for r in json.loads((root / "manifest.json").read_text())["runs"]
    }
    hits = []
    for row in summary["levels"]:
        run = index[row["run"]]
        ids = list(sources(verified(root, run, "journals-all.u32")))
        for r in row["seeds"]:
            raw = verified(root, run, f"pages-{r['seed']}.bin")
            found = [hit for _, group in ids if (hit := event(raw, group))]
            assert len(found) == r["nontrivial_zeros"] == r["zero_versions"].get("5", 0)
            hits.extend(
                dict(level=row["level"], seed=r["seed"], **hit) for hit in found
            )
    return dict(
        note="Squared norm is a + b/sqrt(5), stored as [a,b] for both projected vectors. Dot product is zero.",
        hits=hits,
    )


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Leave assertions enabled")
    print(json.dumps(find(Path(sys.argv[1])), indent=2))
