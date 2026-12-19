"""One local origin, all targets. Preserve identity across every ordered contact."""

from collections import defaultdict
from hashlib import sha256
import json
from statistics import NormalDist
import numpy as np

from reverse import previous


def require(x, why):
    if not x:
        raise ValueError(why)


def forward(info, codes):
    peers = info["partners"]
    n = len(peers)
    arrivals = {}
    moves = {}
    require(
        codes.shape == (info["passes"], n, 3) and codes.dtype == np.uint8,
        "bad dimensions",
    )
    for start in range(1, len(codes)):
        load = int(codes[start - 1, 0, -1]) // 3 % 3
        if load == 1:
            continue
        h = 0
        trail = [h]
        marks = []
        for t in range(start, len(codes)):
            k = 0
            visits = 0
            broken = False
            while k < 3:
                visits += 1
                require(visits <= 3 * n, "appointment cycle")
                word = int(codes[t, h, k])
                a, b, c, d = [word // i % 3 for i in (27, 9, 3, 1)]
                j = peers[h][k]
                m = peers[j].index(h)
                require(
                    a == load and a + b == c + d and abs(c - d) <= 1, "invalid split"
                )
                require(int(codes[t, j, m]) == 27 * b + 9 * a + 3 * d + c, "peer word")
                if b != 1:
                    broken = True
                    break
                if c != a:
                    require((c, d) == (1, load), "not a full move")
                    marks.append([t + 1, h, int(j)])
                    h, k = int(j), m
                k += 1
            if broken:
                break
            require(int(codes[t, h, 2]) // 3 % 3 == load, "wrong close")
            trail.append(h)
            if h == 0:
                require(t + 1 not in arrivals, "ambiguous return")
                arrivals[t + 1] = (start, load - 1, trail)
                moves[t + 1] = marks
                break
    return arrivals, moves


def durations(trips):
    # For the same target and a stable difference of offsets, outward
    # and return inequalities can be combined across different trips.
    targets = defaultdict(list)
    for trip in trips:
        start = trip["departure"]
        for h, b, e in trip["visits"]:
            targets[h].append(
                [
                    start,
                    b - start,
                    trip["arrival"] - e,
                    trip["lineage"],
                    trip["arrival"],
                ]
            )

    def measure(legs):
        f = [i[1] for i in legs]
        r = [i[2] for i in legs]
        return dict(
            round_bound_twice=min(f) + min(r),
            aligned_bound=min(f + r),
            fixed_fastest=len(set(f)) == len(set(r)) == 1,
        )

    repeated = []
    for h, legs in sorted(targets.items()):
        legs = [x for x in legs if any(y[4] <= x[0] or x[4] <= y[0] for y in legs)]
        if len(legs) < 2:
            continue
        by = defaultdict(list)
        for leg in legs:
            by[leg[3]].append(leg)
        records = [
            dict(lineage=i, **measure(members))
            for i, members in sorted(by.items())
            if len(members) > 1
        ]
        repeated.append(dict(home=h, legs=legs, **measure(legs), same_mark=records))
    return dict(distinct=len(targets), repeated=repeated)


def journeys(info, codes):
    arr, moves = forward(info, codes)
    require(arr == previous(info, codes), "backward mismatch")
    trips = []
    roots = {}
    for end, (start, sign, path) in sorted(arr.items()):
        roots[end] = roots.get(start, start)
        if len(path) == 2:
            continue
        visits = {}
        for t, b in enumerate(path[1:-1], start + 1):
            require(b != 0, "interrupted")
            if b not in visits:
                visits[b] = [b, t, t]
            visits[b][2] = t
        trips.append(
            dict(
                departure=start,
                arrival=end,
                elapsed=end - start,
                lineage=roots[end],
                sign=sign,
                path=path,
                moves=moves[end],
                visits=list(visits.values()),
            )
        )
    return dict(
        events=int(np.count_nonzero((codes[:, 0, 2] // 3) % 3 != 1)),
        matched=len(arr),
        links_sha256=sha256(
            json.dumps(arr, sort_keys=True, separators=(",", ":")).encode()
        ).hexdigest(),
        trips=trips,
        **durations(trips),
    )


def decisions(n, comparisons):
    if not n:
        return None
    cut = -NormalDist().inv_cdf(0.01 / (20 * n))
    for result in comparisons:
        for trip in result["trips"]:
            scores = trip["scores"]
            trip["decision"] = {k: False for k in ("path", "reverse", "near")}
            trip["joint"] = False
            if scores is None:
                continue
            for k in ("path", "reverse", "near"):

                def pass_meter(x):
                    return (
                        x["z"] is not None
                        and x["z"] > cut
                        and (
                            k == "near"
                            or abs(x["contrast"] - x["prediction"]) <= cut * x["se"]
                        )
                    )

                trip["decision"][k] = all(
                    pass_meter(scores[m][k]) for m in ("close", "opening")
                )
            trip["joint"] = all(trip["decision"].values())
    return cut
