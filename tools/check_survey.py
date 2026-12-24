"""Check the displayed totals and examples using only the committed receipts."""

from collections import Counter
from hashlib import sha256
import json
from pathlib import Path

from download import PIN

DATA = Path(__file__).resolve().parents[1] / "data"


def load(name):
    p = DATA / (name + ".json")
    data = json.loads(p.read_bytes())
    if isinstance(data, dict) and "manifestSha256" in data:
        assert data["manifestSha256"] == PIN
    return data


def totals(rows):
    return sum(r["events"] for r in rows), sum(
        c["stats"]["tracks"] for r in rows for c in r["centres"]
    )


def check():
    assert sha256((DATA / "manifest.json").read_bytes()).hexdigest() == PIN
    small = load("small_sectors")["runs"]
    assert sum(r["events"] for r in small) == 193320
    for rank, count in [("rank3", 8), ("rank8", 1)]:
        hits = [h for r in small for h in r[rank]["hits"]]
        assert len(hits) == count and all(h["v"] == 5 for h in hits)
    assert hits[0]["home"] == 411 and hits[0]["scaledNorm"] == [72, -24]
    runs = load("survey")["runs"]
    assert len(runs) == 39 and not any(r["hits"] for r in runs)
    assert sum(r["receivers"] for r in runs if r["seed"] == 321) == 132
    assert totals(runs) == (422901, 19662)
    shorter = {"slice-L202-R1024", "slice-L202-R2048", "observers-L9-R1024"}
    assert totals([r for r in runs if r["run"] not in shorter]) == (349158, 16144)
    hist = load("offset")["settled"]
    for minimum, expected in [(4, (44, 54)), (6, (12, 12))]:
        rows = [r[1:] for r in hist if r[0] >= minimum]
        assert (sum(r[0] for r in rows), sum(map(sum, rows))) == expected
    rect = load("rectangles")["unique"]
    assert rect["samples"] - rect["unresolved"] == 261568
    assert rect["positive"] + rect["negative"] == 569
    full = load("full-rings")
    histories = [h for r in full["runs"] for s in r["stars"] for h in s["history"]]
    values = Counter(x for h in histories for x in h["w"])
    assert sum(values.values()) == 178704
    assert values[None] == 32 and values[0] == 177952
    assert sum(len(h["clear"]) for h in histories) == 28
    core = load("full-ring-cores")
    assert (core["endpoints"], core["unique"], core["unresolved"]) == (53, 42, 1)
    cubic = load("cubic")
    bins = Counter()
    for x in cubic["large"]:
        bins[None if x["W3"] is None else bool(x["W3"])] += x["count"]
    assert bins == {False: 561, True: 142, None: 17}
    joint = load("joint")
    assert len(joint) == 57 and sum(x["triangles"] for x in joint) == 1100
    assert all(x["unresolved"] == 0 for x in joint)
    for name, seed, start, end, pair in [
        ("sphere-L4", 881, 4, 5, (-1, 1)),
        ("sphere-L8", 321, 41, 44, (1, 0)),
        ("sphere-L9", 321, 501, 503, (1, 0)),
        ("slice-L202-R3072", 881, 48, 49, (1, 0)),
        ("slice-L202-R3072", 881, 92, 93, (-1, 0)),
    ]:
        home = 67108863 if name.startswith("slice-") else 0
        rows = [
            x for x in joint if (x["run"], x["seed"], x["home"]) == (name, seed, home)
        ]
        for v in range(start, end + 1):
            assert any(x["v"] == v and (x["W2"], x["W3"]) == pair for x in rows)
    print("Survey totals and the five displayed winding examples agree.")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run with assertions enabled")
    check()
