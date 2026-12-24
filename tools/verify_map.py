"""Local audit of chart coordinates, cumulative readings and detected spectra."""

from itertools import accumulate
import sys
import json
from pathlib import Path
import numpy as np
import scalar
import surface
from model.archived_laws.hinge.screen import Screen


def read(name):
    return json.loads(Path(name).read_text())


root = Path(sys.argv[1])
manifest = read(root / "manifest.json")
surface_results = read("data/surface.json")["runs"]
scalar_results = read("data/scalar.json")["runs"]
nw = nu = 0
for sr, ar in zip(surface_results, scalar_results, strict=True):
    level, seed = sr["level"], sr["seed"]
    assert ar["level"] == level and ar["seed"] == seed
    screen = Screen(level)
    m = read(f"data/map-L{level}-{seed}.json")
    for name, values in [("homes", screen.centres()), ("vertices", screen.points)]:
        assert np.max(abs(np.array(m[name]) - values)) < 6e-10
    for (i, j), (a, b) in zip(m["contacts"], m["pairs"], strict=True):
        x, side = screen.slot(a, b)
        assert x == i and screen.across[x, side] == j

    record = next(r for r in manifest["runs"] if r["run"] == sr["run"])
    details = next(s for s in record["seeds"] if s["seed"] == seed)
    arrivals, neighbours = scalar.journals(root, record)
    mark = scalar.decisions(
        scalar.checked(root, record, f"pages-{seed}.bin"),
        sr["homes"],
        details["disagreements"],
    )
    for h, row in enumerate(m["u"]):
        vals = list(accumulate(sum(mark[i] for i in new) for new in arrivals[h]))
        assert vals + [None] * (len(row) - len(vals)) == row
        nu += len(vals)
    totals = [[q for q in row if q is not None] for row in m["u"]]
    measured = scalar.count(
        [
            [scalar.peak(c) for c in zip(totals[i], *(totals[j] for j in peers))]
            for i, peers in enumerate(neighbours)
        ]
    )
    assert all(ar[k] == v for k, v in measured.items())
    w = np.array([[surface.ABSENT if x is None else x for x in row] for row in m["w"]])
    report = json.loads(
        json.dumps(surface.lifetime(w, np.array(m["pairs"]), m["rings"]))
    )
    assert all(sr[k] == v for k, v in report.items())
    nw += report["samples"]
    print(level, seed, "OK", flush=True)
print(nw, "winding readings", nu, "scalar readings")
