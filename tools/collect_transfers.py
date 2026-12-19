"""Join retrospective contact decisions to both published receiver pairs."""

import argparse
from hashlib import sha256
import json
from pathlib import Path

from contrast import FROZEN, LAWS, pool, require

BASE = Path(__file__).resolve().parents[1]


def read(p):
    return json.loads(p.read_bytes())


def collect(folders):
    require(
        sha256((BASE / "tools/ASSESSMENT.md").read_bytes()).hexdigest() == FROZEN,
        "changed assessment",
    )
    rows = {}
    for folder in folders:
        for path in sorted(folder.glob("L*-*.json")):
            r = read(path)
            name = f"L{r['level']}-{r['seed']}"
            require(
                path.stem == name and name not in rows, "unmatched or duplicate booking"
            )
            require(
                r["retrospective"] and r["assessment_sha256"] == FROZEN,
                "wrong analysis",
            )
            for law in LAWS:
                rec = read(BASE / "records" / law / path.name)
                require(
                    rec["sphere"] == name
                    and rec["law"] == law
                    and rec["receipts"] == r["receipts"][law]
                    and rec["homes"] == r["homes"]
                    and r["writes"] == rec["writes"],
                    "receipt mismatch",
                )
                if law == "spindle":
                    require(rec["loom_field_identical"], "different field inputs")
                files = r["archive"]["manifests"][law]["files"]
                require(
                    all(files[k]["sha256"] == v for k, v in rec["files"].items()),
                    "wrong archive",
                )
            for cohort in r["cohort"].values():
                require(
                    cohort["enrolled"]
                    == sum(cohort[k] for k in ("cancellation", "meeting", "stop")),
                    "path missing",
                )
            rows[name] = r
    require(
        set(rows) == {p.stem for p in (BASE / "records/spindle").glob("L*-*.json")},
        "missing or extra bookings",
    )
    levels = {}
    for level in sorted({r["level"] for r in rows.values()}):
        group = sorted(
            [r for r in rows.values() if r["level"] == level], key=lambda x: x["seed"]
        )
        levels[str(level)] = pool(group)
    return dict(spheres=rows, levels=levels)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("folders", nargs="+", type=Path)
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    result = collect(args.folders)
    path = BASE / "transfers.json"
    if args.check:
        require(read(path) == result, "changed release")
    else:
        path.write_text(
            json.dumps(result, allow_nan=False, separators=(",", ":")) + "\n"
        )
    print(len(result["spheres"]), "paired records")
