"""Verify and summarize signed first-opening statistics by level."""

import argparse
from hashlib import sha256
import json
from pathlib import Path

from reach import PLAN, CUT, pool, require


def load(path):
    return json.loads(path.read_bytes())


def collect(root):
    source = load(root / "transfers.json")["spheres"]
    by_level = {}
    out = dict(plan_sha256=PLAN, cut=CUT, levels={}, files={})
    for key, record in source.items():
        level = record["level"]
        if level < 2:
            continue
        path = root / "reach" / (key + ".json")
        row = load(path)
        ref = record["archive"]
        pin = (
            ref["paired_manifest_sha256"]
            if level == 7
            else {k: m["manifest_sha256"] for k, m in ref["manifests"].items()}
        )
        require(
            row["sphere"] == key
            and row["level"] == level
            and row["writes"] == record["writes"]
            and row["receipts"] == record["receipts"]
            and row["manifests"] == pin
            and row["seed"] == record["seed"]
            and row["plan_sha256"] == PLAN,
            "mismatched source " + key,
        )
        for d in row["distances"]:
            t = min(row["writes"], 32)
            require(
                d["sources"] <= row["even"]
                and len(d["cut"]["S"]) == len(d["cut"]["V"]) == t
                and ("sum" in d) == (d["distance"] > 0 and t >= 3 * d["distance"] + 2),
                "incomplete scores",
            )
        out["files"][key] = sha256(path.read_bytes()).hexdigest()
        by_level.setdefault(level, []).append(row)
    for level, rows in by_level.items():
        out["levels"][str(level)] = pool(sorted(rows, key=lambda r: r["seed"]))
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    ap.add_argument("--write", action="store_true")
    args = ap.parse_args()
    out = collect(args.root)
    path = args.root / "reach.json"
    for key, r in out["levels"].items():
        print(
            key,
            r["usable"],
            "positive",
            round(r["control"] or 0, 2),
            "early",
            r["early_flag"],
            "hits",
            [
                (d["distance"], j + 1)
                for d in r["distances"][1:]
                for j, x in enumerate(d["scores"])
                if abs(x or 0) >= CUT
            ],
        )
        if "followup" in r:
            print(r["followup"])
    if args.write:
        path.write_text(
            json.dumps(out, sort_keys=True, allow_nan=False, separators=(",", ":"))
            + "\n"
        )
    else:
        require(load(path) == out, "wrong scores")


if __name__ == "__main__":
    main()
