"""Test signed information carried by the field with the load history held fixed."""

from hashlib import sha256
import math
from pathlib import Path
import numpy as np
from full_modes import oriented

PLAN = "9bfaa0eacaa3c626660fd4d3d03ab8097a3e1291085d03db3e1bfa057d49216e"
CUT = math.sqrt(2 * math.log(2 * 6 * 8 * 33 / 0.01))
WINDOW = 32
FOLLOW = "a2bc95b7a1440736d9dadb9195acc97dbe558eb7336a15496a1cf8a6b521c8ec"
FOLLOW_CUT = math.sqrt(2 * math.log(32 / 0.01))
# distance, start of earlier window, start of later window, predicted sign
CONTRASTS = [(0, 3, 6, 1), (1, 3, 6, -1), (1, 6, 10, 1), (2, 6, 10, -1)]


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def sites(level, d):
    k = (2 * d + 1).bit_length()
    return 10 * 4 ** (level - k) + 2 if level >= k else 0


def masks(C, count, d):
    """All outward edges of disjoint radius-d balls in the ring graph."""
    ends = C.indices.reshape(-1, 2)
    a, b = ends.T
    n = C.shape[1]
    require(
        np.all(a < b) and np.all(C.data[::2] == -C.data[1::2]),
        "invalid coherent ring graph",
    )
    owners = np.full(n, -1, np.int32)
    owners[:count] = np.arange(count)
    distance = np.full(n, -1, np.int32)
    distance[:count] = 0
    for j in range(d + 1):
        left, right = owners[a], owners[b]
        require(
            not np.any((left >= 0) & (right >= 0) & (left != right)),
            "touching target balls",
        )
        edges = np.flatnonzero((left >= 0) != (right >= 0))
        nearer = np.where(left[edges] >= 0, 0, 1)
        inner = ends[edges, nearer]
        outer = ends[edges, 1 - nearer]
        dest = owners[inner]
        require(
            (distance[inner] == j).all() and len(np.unique(dest)) == count,
            "incomplete boundary",
        )
        if j == d:
            return edges, dest, C.data[edges * 2 + nearer]
        owners[outer] = dest
        distance[outer] = j + 1
        require((owners[outer] == dest).all(), "overlapping target balls")


def exposure(edges, dest, polarity, count, choice, even):
    active = even[edges]
    n = np.bincount(dest[active], minlength=count)
    a = np.bincount(
        dest[active], weights=(choice[edges] * polarity)[active], minlength=count
    )
    return a, n


def stats(a, n, values):
    y = np.asarray(values, dtype=float).reshape(-1, len(a))
    return {"S": (y @ a).tolist(), "V": (np.square(y) @ n).tolist()}


def geometry(info, words, lo, hi):
    from model.candidate_laws.unison_weave.continuity import endpoints

    require(
        sha256(Path(__file__).with_name("REACH_PLAN.md").read_bytes()).hexdigest()
        == PLAN,
        "plan",
    )
    C, sign = oriented(info)
    slot, polarity = endpoints(info)
    count = C.shape[0]
    require(
        len(lo) == len(hi) == count
        and np.isfinite(lo).all()
        and np.isfinite(hi).all()
        and np.all(lo != hi),
        "comparators",
    )
    codes = np.asarray(words)
    require(
        codes.shape == slot.shape and codes.dtype == np.uint8 and codes.max() < 81,
        "contact words",
    )
    require(
        np.array_equal(codes[:, 0] // 27, info["initial_loads"])
        and np.array_equal(codes[:, :2] // 3 % 3, codes[:, 1:] // 27),
        "first pass",
    )
    order = np.empty(count, dtype=int)
    lower = polarity == 1
    side = np.empty(count, dtype=int)
    order[slot[lower]] = np.flatnonzero(lower)
    side[slot[~lower]] = np.flatnonzero(~lower)
    x = codes.ravel()[order].astype(np.int32)
    p, q, r, s = (x // k % 3 for k in (27, 9, 3, 1))
    require(
        np.array_equal(27 * q + 9 * p + 3 * s + r, codes.ravel()[side]),
        "mirrored reports",
    )
    require(
        np.array_equal((p + q + (lo > hi)) // 2, r) and np.array_equal(p + q, r + s),
        "changed split",
    )
    return C, sign, np.where(lo > hi, 1, -1), (p + q) % 2 == 0


def timed(C, choice, even, z, level):
    result = []
    for d, b, c, expected in CONTRASTS:
        n = sites(level, d)
        a, counts = exposure(*masks(C, n, d), n, choice, even)
        y = z[c - 1 : c + 2, :n].mean(0) - z[b - 1 : b + 2, :n].mean(0)
        result.append(
            dict(
                distance=d,
                expected=expected,
                sources=int(counts.sum()),
                **stats(a, counts, y),
            )
        )
    return result


def signed_score(s, v):
    return float(s / math.sqrt(v)) if v > 0 else None


def timing_pool(rows, usable):
    require(all(r["followup"]["plan_sha256"] == FOLLOW for r in rows), "follow-up plan")
    result = dict(cut=FOLLOW_CUT, plan_sha256=FOLLOW)
    for label in ("signal", "control"):
        result[label] = []
        for j, (d, b, c, expected) in enumerate(CONTRASTS):
            data = [r["followup"][label][j] for r in rows]
            require(
                all(v["distance"] == d and v["expected"] == expected for v in data),
                "contrast",
            )
            value = signed_score(*(sum(r[k][0] for r in data) for k in ("S", "V")))
            result[label].append(value)
    result["usable"] = bool(
        usable and all(x is not None and abs(x) < FOLLOW_CUT for x in result["control"])
    )
    aligned = [
        x is not None and x * sign >= FOLLOW_CUT
        for x, (_, _, _, sign) in zip(result["signal"], CONTRASTS, strict=True)
    ]
    result["opposite"] = [
        bool(result["usable"] and all(aligned[i : i + 2])) for i in (0, 2)
    ]
    return result


def measure(info, words, lo, hi, rate):
    level = info["level"]
    t = min(info["passes"], WINDOW)
    require(t > 0 and 2 <= level <= 7, "incomplete forecast interval")
    C, sign, choice, even = geometry(info, words[0], lo[0], hi[0])
    require(
        rate.shape == (t, len(sign), 4) and np.isfinite(rate).all(), "loop readings"
    )
    z = sign * (2 * rate[:, :, 1] - 3 * rate[:, :, 3]) / 5
    distances = []
    for d in range(8):
        n = sites(level, d)
        if not n:
            break
        a, counts = exposure(*masks(C, n, d), n, choice, even)
        panel = z[:, :n]
        report = dict(
            distance=d,
            targets=n,
            sources=int(counts.sum()),
            cut=stats(a, counts, panel),
        )
        if d and t >= 3 * d + 2:
            report["sum"] = stats(a, counts, panel[3 * d - 2 : 3 * d + 2].sum(axis=0))
        distances.append(report)
    row = dict(
        plan_sha256=PLAN,
        level=level,
        seed=info["seed"],
        writes=info["passes"],
        even=int(even.sum()),
        distances=distances,
    )

    if level >= 6:
        require(
            sha256(
                Path(__file__).with_name("REACH_FOLLOWUP.md").read_bytes()
            ).hexdigest()
            == FOLLOW
            and t >= 12,
            "timing plan",
        )
        second = dict(info, initial_loads=words[0][:, 2] // 3 % 3)
        _, _, next_sign, next_even = geometry(second, words[1], lo[1], hi[1])
        row["followup"] = dict(
            plan_sha256=FOLLOW,
            signal=timed(C, choice, even, z, level),
            control=timed(C, next_sign, next_even, z, level),
        )
    return row


def pool(rows):
    level = rows[0]["level"]
    require(
        sorted(r["seed"] - level for r in rows) == [1801, 2801, 3801, 41001]
        and all(r["level"] == level and r["plan_sha256"] == PLAN for r in rows),
        "incomplete pool",
    )
    distances = []
    early = False
    for d, rr in enumerate(zip(*(r["distances"] for r in rows), strict=True)):
        n = sites(level, d)
        require(
            n > 0 and all(r["distance"] == d and r["targets"] == n for r in rr),
            "distance",
        )

        def combine(key):
            length = WINDOW if key == "cut" else 1

            def column(k):
                out = np.zeros(length)
                for r in rr:
                    if key in r:
                        values = r[key][k]
                        out[: len(values)] += values
                return out

            s, v = column("S"), column("V")
            require(
                np.isfinite(s).all()
                and np.isfinite(v).all()
                and (v >= 0).all()
                and len(s) == len(v) == (WINDOW if key == "cut" else 1),
                "statistics",
            )
            return [signed_score(a, b) for a, b in zip(s, v, strict=True)]

        series = combine("cut")
        early |= any(x is not None and abs(x) >= CUT for x in series[:d])
        distances.append(
            dict(
                distance=d,
                sources=sum(r["sources"] for r in rr),
                scores=series,
                window=combine("sum")[0] if d else None,
            )
        )
    require(
        len(distances) == sum(sites(level, d) > 0 for d in range(8)), "missing panel"
    )
    result = dict(
        level=level,
        control=distances[0]["scores"][0],
        early_flag=early,
        usable=abs(distances[0]["scores"][0] or 0) >= CUT and not early,
        distances=distances,
    )
    if level >= 6:
        result["followup"] = timing_pool(rows, result["usable"])
    return result
