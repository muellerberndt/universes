"""A conservative two-distance test. See location/SHAPE.md."""

import argparse
from fractions import Fraction as F
from hashlib import sha256
import json

import check_location as audit
from check_common_profile import center, dot


def times(c, t):
    return tuple(c * x for x in t)


def plus(*terms):
    return tuple(map(sum, zip(*terms, strict=True)))


def gram(x, y):
    return dot(x, x), dot(x, y), dot(y, y)


def det(q):
    return q[0] * q[2] - q[1] ** 2


def positive(q):
    return q[0] > 0 and det(q) > 0


def certify(near, far):
    """Find a strictly positive combination. All three entries are rational."""
    # Restrict to the part of [0,1] where the first diagonal is nonnegative.
    delta = plus(near, times(-1, far))
    lo, hi = F(0), F(1)
    if delta[0] > 0:
        lo = max(lo, -far[0] / delta[0])
    elif delta[0] < 0:
        hi = min(hi, -far[0] / delta[0])
    if hi < lo:
        return None
    candidates = [lo, hi]
    # The determinant on this interval is quadratic in the mixing weight.
    a = det(delta)
    b = det(near) - det(far) - a
    if a < 0:
        peak = -b / (2 * a)
        if lo < peak < hi:
            candidates.append(peak)
    for weight in candidates:
        if positive(plus(far, times(weight, delta))):
            return weight
    return None


def kernel(s, v):
    if not positive(v):
        return None
    raw = plus((s[0] ** 2, s[0] * s[1], s[1] ** 2), times(-25, v))
    margin = (dot(s, s) + 25 * (v[0] + v[2])) / 10**10
    return plus(raw, (-margin, 0, -margin))


def project(rows, d, meter, basis):
    parts = [r["stats"][d]["first"] for r in rows]
    meters = [a["meters"][meter] for a in parts]
    totals = plus(*(item["S"][2:15] for item in meters))
    s = tuple(dot(p, totals) for p in basis)
    noise = 3 * sum(a["ca2"] for a in parts)
    v_meter = times(noise, gram(*basis))
    # Stack QR factors vertically. Each sign contributes once to a row.
    cols = [[dot(w, p) for m in meters for w in m["W"]] for p in basis]
    return dict(meter=kernel(s, v_meter), sign=kernel(s, gram(*cols)))


def panel(rows, basis, allow):
    weights = {}
    for meter in ("opening", "close"):
        a, b = (project(rows, d, meter, basis) for d in ("near", "far"))
        for kind in ("meter", "sign"):
            w = None if a[kind] is None or b[kind] is None else certify(a[kind], b[kind])
            weights[meter + "_" + kind] = str(w) if w is not None else None
    return dict(weights=weights, joint=allow and None not in weights.values())


def read(name):
    text = (audit.DATA / (name + ".json")).read_bytes()
    return json.loads(text, parse_int=F, parse_float=F)["value"]


def report():
    reader = audit.frozen()
    profiles, training = audit.development(reader)
    audit.held(reader, profiles, training)
    scores, digest = audit.packet("scores")
    model = read("training")["profile"]
    basis = [center(model[d]["h"][1:-1]) for d in ("near", "far")]
    audit.check(positive(gram(*basis)), "degenerate basis")
    info = dict(training=training, scores=digest, q=25)
    if scores["status"] == "unresolved":
        return dict(info, status="unresolved")
    allow = scores["replicated"] and scores["all_blanks_clear"]
    rows = {k: read(k) for k in scores["held"]}
    return dict(info, status="scored" if allow else "withheld",
                pool=panel(list(rows.values()), basis, allow),
                individual={k: panel([row], basis, allow) for k, row in rows.items()})


def verify_plan():
    for line in (audit.DATA / "shape.sha256").read_text().splitlines():
        pin, name = line.split()
        audit.check(sha256((audit.SITE / name).read_bytes()).hexdigest() == pin, name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    verify_plan()
    summary = report()
    data = audit.encode(summary) + b"\n"
    dest = audit.DATA / "shape.json"
    if args.write and not dest.exists():
        dest.write_bytes(data)
    audit.check(dest.read_bytes() == data, "unexpected result")
    for key, row in [*summary.get("individual", {}).items(), ("pool", summary.get("pool"))]:
        if row:
            print(key, row["joint"], {k: w is not None for k, w in row["weights"].items()})
    print(summary["status"], sha256(data).hexdigest())
