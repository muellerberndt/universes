"""Match both field tests against two laws and two receivers before pooling."""

from pathlib import Path
from hashlib import sha256
import argparse
import json
import math
import numpy as np
import phase
import flux

SITE = Path(__file__).resolve().parents[1]


def read(p):
    return json.loads(p.read_bytes())


def need(test, key):
    if not test:
        raise ValueError("inconsistent reading " + key)


def phase_row(row, r, k):
    need(
        row["plan_sha256"] == phase.PLAN
        and row["sphere"] == k
        and (row["level"], row["seed"], row["writes"])
        == (r["level"], r["seed"], r["writes"])
        and row["pairs"] == row["corners"] * (row["writes"] // 2)
        and row["corners"]
        == (3 if row["level"] == 0 else 10 * 4 ** (row["level"] - 1) + 2),
        k,
    )
    totals = np.array(
        [[row["stats"][test][key] for key in ("S", "V")] for test in phase.TESTS]
    )
    recomputed = phase._report(totals)
    need(all(row[f] == v for f, v in recomputed.items()), k)


def build(site):
    for module in (phase, flux):
        need(
            sha256(Path(module.__file__).with_name("PLAN.md").read_bytes()).hexdigest()
            == module.PLAN,
            "plan",
        )
    levels = {}
    for k, r in read(site / "transfers.json")["spheres"].items():
        row = read(site / "field" / (k + ".json"))
        f = row["flux"]
        ack = r["receipts"]
        need(
            set(ack) == {"spindle", "loom"}
            and row["receipts"] == ack
            and k == row["sphere"] == f["sphere"] == f"L{r['level']}-{r['seed']}"
            and f["writes"] == r["writes"]
            and f["plan"] == flux.PLAN,
            k,
        )
        for arm in ack.values():
            need(
                [z["receiver"] for z in arm] == [0, 20 * 4 ** r["level"] - 1]
                and arm[0]["active_sha256"] == arm[1]["active_sha256"]
                and all(z["last_repair"] == r["writes"] for z in arm),
                k,
            )
        pin = r["archive"]
        need(
            row["manifests"]
            == (
                pin["paired_manifest_sha256"]
                if r["level"] == 7
                else {law: v["manifest_sha256"] for law, v in pin["manifests"].items()}
            ),
            k,
        )
        phase_row(row["phase"], r, k)
        need(
            len(f["controls"]) == 3
            and all(
                c["df"] == max(0, r["writes"] - 2)
                and c["angular"] is None
                and 0 <= c["linear"] <= c["central"] + 1.0e-9
                and math.isfinite(c["central"])
                for c in f["controls"]
            ),
            k,
        )
        levels.setdefault(r["level"], []).append(row)
    results, singles = {}, {}
    for level, rows in sorted(levels.items()):
        rows.sort(key=lambda x: x["phase"]["seed"])
        a = phase.pool([z["phase"] for z in rows])
        b = flux.pool([z["flux"] for z in rows])
        for z in rows:
            singles[z["sphere"]] = dict(
                phase=z["phase"],
                flux={"integrated": {"1": flux.pool([z["flux"]])["integrated"]["1"]}},
            )
        results[str(level)] = dict(phase=a, flux=b)
    return dict(levels=results, spheres=singles, alpha=flux.ALPHA, cut=phase.CUT)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    data = build(SITE)
    target = SITE / "field.json"
    if args.write:
        target.write_text(
            json.dumps(data, sort_keys=True, allow_nan=False, separators=(",", ":"))
            + "\n"
        )
    need(read(target) == data, "site")
    for l, d in data["levels"].items():
        y = d["phase"]
        print(
            l,
            y["pairs"],
            {
                t: round(v["z"], 2) if v["z"] is not None else None
                for t, v in y["stats"].items()
            },
            [
                f"{w[0]}{b}/{k}"
                for w in flux.WEIGHTS
                for b, r in d["flux"][w].items()
                for k in flux.NAMES
                if r[k] and r[k]["over"]
            ],
        )
