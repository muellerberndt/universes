"""Descriptive follow-up on fixed detector projections, after the Level 6 test.

Conditional errors only. All signs and field backgrounds stay in the mean.
Uses the signed time sums directly, then checks against the two frozen readers.
"""

import argparse
import json
from math import fsum, hypot, sqrt

import check_location as audit


def coefficient(rows, direction, meter, weight, measured, forecast):
    sources = [r["stats"][direction]["first"] for r in rows]
    values = [a["meters"][meter]["S"][2:15] for a in sources]
    norm = audit.dot(weight, weight)
    scale = norm * fsum(a["a2"] for a in sources)
    signal = audit.dot(weight, list(map(fsum, zip(*values, strict=True))))
    variance = norm * audit.VARIANCES[meter] * fsum(a["ca2"] for a in sources)
    audit.check(scale > 0 and variance > 0, "empty projection")
    mean, se = signal / scale, sqrt(variance) / scale
    z = measured["panels"][direction]["meters"][meter]["signal"]["first"]["meter_z"]
    ref = forecast[direction]["contrasts"]["signal"]["expected_z"][meter]
    audit.match(mean, z / ref, "gain")
    audit.match(se, 1 / ref, "error")
    return dict(
        gain=mean, se=se, lower=mean - audit.CUT * se, upper=mean + audit.CUT * se
    )


def report():
    reader = audit.frozen()
    model, training = audit.development(reader)
    audit.held(reader, model, training)
    result, pin = audit.packet("scores")
    pred, _ = audit.packet("forecast")
    rows = {k: audit.packet(k)[0] for k in result["held"]}
    audit.check(len(rows) == 4 and result["status"] == "scored", "incomplete release")
    table = {}
    for meter in audit.VARIANCES:

        def fit(selected, observed, forecast):
            pair = {}
            for d in audit.DISTANCES:
                h = model[d]["h"][1:-1]
                w = [v - fsum(h) / len(h) for v in h]
                pair[d] = coefficient(selected, d, meter, w, observed, forecast)
            return pair

        pooled = fit(list(rows.values()), result["pool"], pred["pool"])
        single = {
            k: fit([r], result["individual"][k], pred["individual"][k])
            for k, r in rows.items()
        }

        def difference(pair):
            near, far = (pair[d] for d in ("near", "far"))
            # Triangle inequality allows arbitrary dependence across distances.
            return near["gain"] - far["gain"], near["se"] + far["se"]

        delta, errors = zip(*(difference(pair) for pair in single.values()))
        gap = fsum(delta) / len(delta)
        error = hypot(*errors) / len(delta)
        equal = dict(
            gap=gap,
            se_upper=error,
            lower=gap - audit.CUT * error,
            upper=gap + audit.CUT * error,
        )
        table[meter] = dict(pool=pooled, individual=single, equal_weight=equal)
    return dict(scores=pin, cut=audit.CUT, projections=table)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--write", action="store_true")
    args = ap.parse_args()
    data = report()
    path = audit.DATA / "transfer.json"
    if args.write:
        path.write_bytes(audit.encode(data) + b"\n")
    audit.match(json.loads(path.read_bytes()), data, "published transfer")
    for name, v in data["projections"].items():
        print(name, v["pool"], v["equal_weight"])
