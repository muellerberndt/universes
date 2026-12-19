"""Bind angular results to the common delivered records and recheck the decisions."""

import argparse
import json
from pathlib import Path

import numpy as np
from scipy.stats import chi2

SITE = Path(__file__).resolve().parents[1]
ALPHA = 0.01 / (20 * 16)
READER = "1229ffd5ba3537e64b441bd2e8770385321aa323aaae73f7e6dc460befe654e0"


def load(path):
    return json.loads((SITE / path).read_bytes())


def check(ok, why):
    if not ok:
        raise ValueError(why)


def close(a, b):
    np.testing.assert_allclose(a, b, atol=1e-12, rtol=2e-11)


def reject(x, df):
    check(x["df"] == df and x["stat"] >= 0, "wrong degrees of freedom")
    cutoff = chi2.isf(ALPHA, df)
    close(x["cutoff"], cutoff)
    close(x["tail"], chi2.sf(x["stat"], df))
    check(x["rejected"] == bool(x["stat"] > cutoff), "scalar decision")
    return int(x["rejected"])


def inspect(key, r):
    f = load(f"field/{key}.json")
    x = load(f"angular/{key}.json")
    check(
        x["sphere"] == key
        and x["receipts"] == f["receipts"] == r["receipts"]
        and x["manifests"] == f["manifests"]
        and x["inputs"] == load("angular/freeze.json")
        and x["inputs"]["PLAN.md"] == READER,
        "wrong archive " + key,
    )
    check(
        x["alpha"] == ALPHA
        and x["variance"] == 97 / 300
        and x["writes"] == r["writes"],
        "calibration",
    )
    b = x["basis"]
    check(
        b["inertia"] == [4, 16]
        and b["residual"] < 1e-10
        and b["orthogonality"] < 1e-10
        and b["constant_overlap"] < 1e-10,
        "check basis",
    )
    t = x["writes"]
    check(t >= 4 and len(x["panels"]) == 5 and len(x["gaps"]) == 2, "panel count")
    ranges = [(0, t)] + [(i * t // 4, (i + 1) * t // 4) for i in range(4)]
    scalar = []
    for panel, (a, z) in zip(x["panels"], ranges, strict=True):
        check(
            (panel["first"], panel["last"], panel["count"]) == (a + 1, z, z - a),
            "label interval",
        )
        scalar.append(reject(panel["scalar"], 5))
        q = np.asarray(panel["triplet"])
        close(q.T, q)
        for rank, result in zip((3, 15), panel["bands"], strict=True):
            v = result
            check(
                v["rank"] == rank and v["error"] > 0 and v["smallest"] <= v["largest"],
                "band",
            )
            if rank == 3:
                close(np.linalg.eigvalsh(q)[[0, -1]], [v["smallest"], v["largest"]])
            close(
                [v["smallest"] - v["error"], v["largest"] + v["error"]],
                [v["lower"], v["upper"]],
            )
            check(v["positive"] == (v["lower"] > 0), "directional bound")
    close(
        x["panels"][0]["triplet"],
        sum(np.array(v["triplet"]) * v["count"] for v in x["panels"][1:]) / t,
    )
    for j, g in enumerate(x["gaps"]):
        close(
            g["lower"],
            x["panels"][1]["bands"][j]["lower"] - x["panels"][4]["bands"][j]["upper"],
        )
        check(g["rank"] == (3, 15)[j] and g["decline"] == (g["lower"] > 0), "gap")
    return [
        *[sum(v["bands"][j]["positive"] for v in x["panels"][1:]) for j in range(2)],
        *[int(g["decline"]) for g in x["gaps"]],
        scalar[0],
        sum(scalar[1:]),
        reject(x["label_scalar"], 5 * t),
    ]


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--write", action="store_true")
    args = p.parse_args()
    public = {}
    records = load("transfers.json")["spheres"]
    for n in sorted(set(x["level"] for x in records.values() if x["level"] >= 3)):
        cases = [f"L{n}-{n + b}" for b in (1801, 2801, 3801, 41001)]
        decisions = [inspect(k, records[k]) for k in cases]
        print(
            n,
            "positive quarters (3,15), declines (3,15), scalar failures (mean, quarters, labels)",
            np.sum(decisions, axis=0).tolist(),
        )
        for k, z in zip(cases, decisions):
            x = load(f"angular/{k}.json")
            public[k] = dict(
                level=n,
                declines=x["gaps"][1]["decline"],
                quarters=[
                    [
                        v["first"],
                        v["last"],
                        v["bands"][1]["lower"],
                        v["bands"][1]["upper"],
                    ]
                    for v in x["panels"][1:]
                ],
            )
            print(" ", k, z, "gap", *[round(g["lower"], 6) for g in x["gaps"]])

    check(
        len(public) == sum(v["level"] >= 3 for v in records.values()),
        "incomplete readings",
    )
    if args.write:
        (SITE / "angular.json").write_text(
            json.dumps(public, sort_keys=True, allow_nan=False, separators=(",", ":"))
            + "\n"
        )
    check(load("angular.json") == public, "different chart")
