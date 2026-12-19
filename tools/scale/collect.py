"""Match the launch and charge comparisons to the published two-receiver evidence."""

from dataclasses import fields
import argparse
import json
import math
from pathlib import Path

import numpy as np
from heading.heading import Score, LIMIT, PLAN as HEADING, TILT
from impulse import PLAN as IMPULSE, CUT, _panels, pool

HERE = Path(__file__).resolve().parent
SITE = HERE.parents[1]


def need(ok, reason):
    if not ok:
        raise ValueError(reason)


def load(path):
    return json.loads(path.read_bytes())


def check_numbers(actual, expected):
    if isinstance(expected, dict):
        need(actual.keys() == expected.keys(), "different keys")
        for k, v in expected.items():
            check_numbers(actual[k], v)
    elif isinstance(expected, float):
        need(
            math.isclose(actual, expected, abs_tol=5e-10, rel_tol=1e-12),
            "different score",
        )
    else:
        need(actual == expected, "different count")


def heading_score(row):
    s = Score(**{f.name: row[f.name] for f in fields(Score)})
    check_numbers(row, s.result())
    return s


def summarize(key, record, item):
    a, b = item["heading"], item["impulse"]
    l = record["level"]
    need(
        a["receipts"] == b["receipts"] == record["receipts"]
        and a["sphere"] == b["sphere"] == key == f"L{l}-{record['seed']}"
        and a["writes"] == b["writes"] == record["writes"]
        and a["plan_sha256"] == HEADING
        and b["plan_sha256"] == IMPULSE
        and a["limit"] == LIMIT
        and a["tilt"] == TILT
        and a["block"] == 2**l
        and b["cut"] == CUT,
        "different readings " + key,
    )
    ref = record["archive"]
    if l < 7:
        need(
            b["archive_sha256"]
            == {law: arm["manifest_sha256"] for law, arm in ref["manifests"].items()},
            "wrong manifests",
        )
    else:
        need(
            ref["paired_manifest_sha256"] == item["manifest_sha256"],
            "wrong paired archive",
        )
    check_numbers(b["panels"], _panels(np.asarray(b["terms"])))
    for protocol in ("first", "repeated"):
        heading_score(a[protocol])
    return dict(heading=a["repeated"], response=b["panels"]["all"])


def build(root, paths):
    transfers = load(root / "transfers.json")["spheres"]
    by_level = {}
    out = dict(spheres={}, levels={}, heading_limit=LIMIT, response_limit=CUT)
    for key, record in transfers.items():
        item = load(paths / (key + ".json"))
        out["spheres"][key] = summarize(key, record, item)
        by_level.setdefault(record["level"], []).append(item)
    for l, items in by_level.items():
        combined = Score()
        for r in items:
            combined.add(heading_score(r["heading"]["repeated"]))
        p = pool([r["impulse"] for r in items])
        out["levels"][l] = dict(heading=combined.result(), response=p["panels"]["all"])
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", type=Path, default=SITE)
    ap.add_argument("--write", action="store_true")
    args = ap.parse_args()
    out = build(args.root, args.root / "comparisons")
    path = args.root / "comparisons.json"
    if args.write:
        path.write_text(
            json.dumps(out, sort_keys=True, allow_nan=False, separators=(",", ":"))
            + "\n"
        )
    else:
        check_numbers(load(path), json.loads(json.dumps(out)))
    for level, r in out["levels"].items():
        p = r["response"]
        h = r["heading"]
        print(
            level,
            h["headings"],
            p["n"],
            *(
                round(v, 5)
                for v in (
                    [p["real"], p["remote"]["mean"], p["remote"]["scatter"]]
                    + [p[k]["arrival"] for k in ["remote", "loop", "prior", "earlier"]]
                    if p["n"]
                    else []
                )
            ),
        )


if __name__ == "__main__":
    main()
