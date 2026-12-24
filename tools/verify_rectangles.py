"""Optional independent check against the published Janus PAIR and core readers.

Put the checkout of observer-patch-holography on PYTHONPATH. Each selected
example is tested using the original twelve bins, with the extremal cases of
the interpolation control kept visible.
"""

import argparse
import json
from pathlib import Path
from model.candidate_laws.janus.fields import pair, cores


def audit(row, records):
    path = records / f"{row['run']}-{row['seed']}.txt"
    cases = row["examples"]
    events = {}
    for e in cases.values():
        for i in (e["home"], e["neighbour"]):
            for v in (e["start"], e["end"]):
                events[i, v] = None
    with path.open() as stream:
        for line in stream:
            h, t, rest = line.split(maxsplit=2)
            key = int(h), int(t)
            if key in events:
                bins = [int(x) for x in rest.split()][2:]
                assert len(bins) == 24 and events[key] is None
                events[key] = tuple(bins[:12]), tuple(bins[12:])
    readings = []
    for label, e in cases.items():
        i, j, a, b = e["home"], e["neighbour"], e["start"], e["end"]
        points = tuple(events[h, t] for h, t in ((i, a), (j, a), (j, b), (i, b)))

        def degree(commands):
            return sum(pair.crossing(p, q) for p, q in pair.edges(commands))

        k = degree(points)
        assert k == e["degree"] == -degree(points[::-1])
        assert k == -degree(tuple((y, x) for x, y in points))
        try:
            counts = sorted(cores.possible_counts(points))
        except ValueError:
            counts = None
        if counts:
            assert all(pos - neg == k for pos, neg in counts)
        readings.append(dict(label=label, **e, counts=counts))
    return dict(run=row["run"], seed=row["seed"], examples=readings)


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Use enabled assertions.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("report", type=Path)
    parser.add_argument("--records", type=Path, default=Path("records"))
    parser.add_argument("--out", type=Path, default=Path("rectangle-examples.json"))
    args = parser.parse_args()
    data = json.loads(args.report.read_bytes())
    rows = [audit(row, args.records) for row in data["runs"]]
    cases = [case for row in rows for case in row["examples"]]
    print(
        "Verified",
        len(cases),
        "examples. Robust with one simple zero on either diagonal:",
        sum(
            case["label"] == "robust" and case["counts"] in ([(1, 0)], [(0, 1)])
            for case in cases
        ),
    )
    args.out.write_text(json.dumps(rows, separators=(",", ":")) + "\n")
