"""Verify the simple all-step certificates against the published measurements."""

from fractions import Fraction
import json
from pathlib import Path
from math import sqrt

SITE = Path(__file__).resolve().parents[1]
CUT = Fraction(417529, 100000)
PLAN = "d0b97a9cdb45037a5ee45b800c4cb7c3a11f48b7e20669e54ceab1a2e12df7ff"


def check(ok, why):
    if not ok:
        raise ValueError(why)


def load(path):
    return json.loads((SITE / path).read_bytes())


def witnesses(row):
    """One direction with two strict endpoint inequalities excludes every g ≥ 0."""
    seen = set()
    for x in row["contrasts"]:
        check(x["k"] not in seen, "duplicate direction")
        seen.add(x["k"])
        if not x["informative"]:
            continue
        a, b = map(Fraction, x["mean"])
        sa, sb = map(Fraction, x["mean_error"])
        p, cross, q = map(Fraction, x["gram"])
        u, h, v = map(Fraction, x["gram_error"])
        check(
            min(sa, sb, p, q, u, h, v) >= 0
            and (p + u) * (q + v) >= max(0, abs(cross) - h) ** 2,
            "covariance",
        )
        if a * b <= 0:
            continue
        ca, cb = abs(a) - sa, abs(b) - sb
        if min(ca, cb) <= 0 or min(p + u, q + v) <= 0:
            continue
        za2 = ca**2 / (3 * (p + u))
        zb2 = cb**2 / (3 * (q + v))
        if min(za2, zb2) > CUT**2:
            yield x["k"], sqrt(za2), sqrt(zb2)


def main():
    records = load("transfers.json")["spheres"]
    expected = {k for k, r in records.items() if 3 <= r["level"] <= 6}
    seen = set()
    for level in sorted(set(records[k]["level"] for k in expected)):
        d = load(f"wave/L{level}.json")
        check(
            d["plan"] == PLAN and d["reader"] == load("wave/freeze.json"),
            "changed test",
        )
        check(len(d["records"]) == 4, "missing preparations")
        for row in d["records"]:
            key = row["sphere"]
            r = records[key]
            check(key in expected and key not in seen and r["level"] == level, key)
            seen.add(key)
            check(
                row["writes"] == r["writes"]
                and row["receipts"] == r["receipts"]
                and row["plan"] == PLAN
                and row["cutoff"] == float(CUT)
                and len(row["contrasts"]) <= 21,
                key,
            )
            check(row["source"] == r["archive"]["manifests"], "wrong release " + key)
            for law in ("spindle", "loom"):
                ref = load(f"records/{law}/{key}.json")
                files = {
                    name: v["sha256"] for name, v in row["source"][law]["files"].items()
                }
                check(
                    set(files) - set(ref["files"]) in (set(), {"receipts.json"})
                    and all(files[n] == v for n, v in ref["files"].items()),
                    "wrong source " + key,
                )
            checks = list(witnesses(row))
            check(bool(row["excluded"]) == (not row["outer_cells"]), "inconsistent set")
            check(bool(checks) == row["excluded"], "check all-step certificate " + key)
            print(
                key,
                row["writes"],
                "excluded" if row["excluded"] else "open",
                len(checks),
                "simple witnesses",
                checks[:1],
            )
    check(seen == expected, "wrong panel")


if __name__ == "__main__":
    main()
