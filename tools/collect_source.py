"""Match the two long-wave source readings to their signed deliveries."""

from hashlib import sha256
import argparse
import json
from pathlib import Path
from source import PLAN, CUT, summarize, require

SITE = Path(__file__).resolve().parents[1]


def load(p):
    return json.loads(p.read_bytes())


def validate(path, key, r, compact=None):
    row = load(path)
    require(
        row["plan"] == PLAN
        and row["sphere"] == key
        and row["writes"] == r["writes"]
        and row["receipts"] == r["receipts"]
        and len(bytes.fromhex(row["basis"])) == 32
        and len(row["alpha"]) == len(row["k"]) == 8,
        "different booking",
    )
    require(
        all(0.52 - 1e-8 <= a <= 0.624 + 1e-8 for a in row["alpha"])
        and all(k > 0 for k in row["k"]),
        "invalid meter calibration",
    )
    t = r["writes"]
    for name, count in [("dipole", 3), ("quadrupole", 5)]:
        for span, size in [("all", t), ("early", t // 2), ("late", t - t // 2)]:
            require(
                row["panels"][name][span]["df"] == count * size,
                "incomplete time interval",
            )
    if r["level"] < 6:
        require(row["projection"] is None, "unexpected binding")
    else:
        pin = row["projection"]
        require(
            len(bytes.fromhex(pin["projection_sha256"])) == 32
            and len(bytes.fromhex(pin["manifest_sha256"])) == 32,
            "bad binding",
        )
        if compact is not None:
            folder = compact / key
            marker = folder / "projected.json"
            projected = load(marker)["value"]
            require(
                pin["projection_sha256"] == sha256(marker.read_bytes()).hexdigest()
                and pin["manifest_sha256"] == projected["manifest"]
                and projected["source"]["basis"] == row["basis"],
                "different projection",
            )
        if r["level"] == 7:
            require(
                pin["manifest_sha256"] == r["archive"]["paired_manifest_sha256"],
                "wrong final archive",
            )
    return row["panels"]


def collect(compact6=None, compact7=None):
    data = load(SITE / "transfers.json")["spheres"]
    require(
        sha256(
            Path(__file__).with_name("source").joinpath("PLAN.md").read_bytes()
        ).hexdigest()
        == PLAN,
        "changed plan",
    )
    groups = {}
    singles = {}
    for key, r in data.items():
        n = r["level"]
        row = validate(
            SITE / "source" / (key + ".json"), key, r, compact6 if n == 6 else compact7
        )
        singles[key] = summarize([row])
        groups.setdefault(n, {})[r["seed"]] = row
    totals = {}
    for n, rows in groups.items():
        require(
            sorted(rows) == [n + b for b in (1801, 2801, 3801, 41001)],
            "nonstandard starts",
        )
        totals[str(n)] = summarize([rows[s] for s in sorted(rows)])
    return dict(cut=CUT, plan=PLAN, spheres=singles, levels=totals)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--write", action="store_true")
    for i in [6, 7]:
        p.add_argument("--compact" + str(i), type=Path)
    args = p.parse_args()
    data = collect(args.compact6, args.compact7)
    dest = SITE / "source.json"
    if args.write:
        for i in [6, 7]:
            if str(i) in data["levels"]:
                require(
                    getattr(args, "compact" + str(i)) is not None,
                    "compare private projection hashes first",
                )
        dest.write_text(
            json.dumps(data, sort_keys=True, separators=(",", ":"), allow_nan=False)
            + "\n"
        )
    require(load(dest) == data, "changed data")
    for n, row in sorted(data["levels"].items()):
        for name, panels in row.items():
            print(
                n,
                name,
                *[
                    (
                        s,
                        round(v["zero"], 2) if v and v["zero"] is not None else None,
                        v["resolved"] if v else None,
                    )
                    for s, v in panels.items()
                ],
            )
