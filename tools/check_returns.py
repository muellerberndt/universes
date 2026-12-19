"""Audit the issued L3–5 return scores using only public files and Python.

The scores omit most contact words, individual electric readings and loop
reports. Full identity, charge predictions and quiet circulation weights
therefore still require the sealed surveys. This checks the available
contacts, movements, aggregate predictions, weights and decisions.
"""

from collections import Counter, defaultdict
from functools import lru_cache
from graphlib import CycleError, TopologicalSorter
from hashlib import sha256
from itertools import combinations, permutations
import json
from math import erfc, isclose, isfinite, sqrt
from pathlib import Path
from statistics import NormalDist
from struct import pack_into


SITE = Path(__file__).resolve().parents[1]
FREEZE = "766e9fa18e9732b14e867a119f8ade2e76c70ab19174fff762dcb30c524996c6"
SCORES = "89960f9f8b59c04e15a1354cfd0fe0ffc5295329472cdfe470c087314aa37024"
TESTS = {
    "test_journeys.py": "ddb4f93f353edfd71837b36234d0344a0d9486b3ba38eefc5763b1a1cc3a53ad",
    "test_meters.py": "5e37c6fff9df0729a69184e439a68a14730821e245d7455d14eaac36d79b5864",
    "reverse_test.py": "c6a51288b57a76ba3c5b17660e7e2330209e4cb5f5bd9f37e9a65150b850669a",
}
PIN = "ad0be4a676dfa995d58907dda97a70cce3b62c97"
LEVELS = (3, 4, 5)
BASES = (1801, 2801, 3801, 41001)
TEST_NAMES = ("path", "reverse", "near")


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def load(name, digest=None):
    raw = (SITE / name).read_bytes()
    if digest:
        check(sha256(raw).hexdigest() == digest, "changed " + name)
    return json.loads(raw)


def close(x, y):
    check(isclose(x, y, rel_tol=1e-12, abs_tol=1e-14), f"{x} differs from {y}")


def bind(row, ref, files):
    key, t = row["sphere"], row["writes"]
    home = load(f"home/{key}.json")
    motion = load(f"motion/{key}.json")
    fields = (
        "sphere",
        "writes",
        "release",
        "rer_commit",
        "manifest_sha256",
        "manifests",
        "receipts",
    )
    check(all(row[k] == home[k] for k in fields), "home receipt")
    check(
        row["inputs"] == files
        and row["release"] == "20261219-settled-v1"
        and row["rer_commit"] == ref["archive"]["rer_commit"] == PIN
        and key == f'L{home["level"]}-{home["seed"]}' == ref["archive"]["key"]
        and (home["level"], home["seed"]) == (ref["level"], ref["seed"])
        and row["receipts"] == ref["receipts"]
        and t == ref["writes"]
        and ref["homes"] == 20 * 4 ** home["level"]
        and home["owner"] == 0
        and set(row["receipts"]) == set(row["manifests"]) == {"spindle", "loom"},
        "wrong survey",
    )
    for law, active in (("spindle", "active_sha256"), ("loom", "loom_active_sha256")):
        pair = row["receipts"][law]
        check(
            row["manifests"][law] == ref["archive"]["manifests"][law]["manifest_sha256"]
            and [r["receiver"] for r in pair] == [0, ref["homes"] - 1]
            and all(
                r["active_sha256"] == motion[active]
                and r["first"] == 0
                and t == r["last_repair"] <= r["last_receipt"] == r["seal"] - 1
                for r in pair
            ),
            "receiver or seal",
        )
    local = dict(zip((0, ref["homes"] - 1), motion["local"], strict=True))
    for rows in local.values():
        check(
            len(rows) == t
            and all(
                len(z) == 6
                and set(z[:4]) <= {0, 1, 2}
                and (not j or rows[j - 1][3] == z[0])
                for j, z in enumerate(rows)
            ),
            "broken local load chain",
        )
    return local


def sides(face):
    return [tuple(sorted(pair)) for pair in zip(face, face[1:] + face[:1])]


@lru_cache(None)
def mesh(level):
    """Canonical face order, sorting each generation of new edge midpoints."""
    faces = [
        (0, 11, 5),
        (0, 5, 1),
        (0, 1, 7),
        (0, 7, 10),
        (0, 10, 11),
        (1, 5, 9),
        (5, 11, 4),
        (11, 10, 2),
        (10, 7, 6),
        (7, 1, 8),
        (3, 9, 4),
        (3, 4, 2),
        (3, 2, 6),
        (3, 6, 8),
        (3, 8, 9),
        (4, 9, 5),
        (2, 4, 11),
        (6, 2, 10),
        (8, 6, 7),
        (9, 8, 1),
    ]
    for _ in range(level):
        edges = sorted({e for face in faces for e in sides(face)})
        mid = {e: i for i, e in enumerate(edges, 2 + len(faces) // 2)}
        children = []
        for face in faces:
            a, b, c = face
            x, y, z = map(mid.get, sides(face))
            children.extend(((a, x, z), (b, y, x), (c, z, y), (x, y, z)))
        faces = children
    pairs = defaultdict(list)
    for h, face in enumerate(faces):
        for e in sides(face):
            pairs[e].append(h)
    contacts = [{} for _ in faces]
    for edge, (lo, hi) in enumerate(map(pairs.get, sorted(pairs))):
        contacts[lo][hi] = edge, 1
        contacts[hi][lo] = edge, -1
    return faces, contacts


def links(row, local):
    # On these particular surveys, uninterrupted local holdings account
    # for all adjacent links. Check this against the full reader's digest.
    # Matching only the first and last loads would give two extra links.
    held = {}
    events = {}
    for t, z in enumerate(local[0], 1):
        if z[3] != 1:
            events[t] = z[3] - 1
            if t > 1 and len(set(z[:4])) == 1:
                held[t] = (t - 1, z[3] - 1, [0, 0])
    check(len(events) == row["events"], "home 0 events")
    trips = row["trips"]
    check(
        [t["arrival"] for t in trips] == sorted({t["arrival"] for t in trips}),
        "arrivals",
    )
    for trip in trips:
        a, b, s = trip["departure"], trip["arrival"], trip["sign"]
        p = trip["path"]
        check(
            b not in held
            and events.get(a) == events.get(b) == s
            and s in (-1, 1)
            and 2 <= b - a == trip["elapsed"] == len(p) - 1
            and p[0] == p[-1] == 0
            and 0 not in p[1:-1],
            "bad return",
        )
        held[b] = (a, s, p)
    packed = json.dumps(held, sort_keys=True, separators=(",", ":")).encode()
    check(
        len(held) == row["matched"] == len({a for a, _, _ in held.values()})
        and sha256(packed).hexdigest() == row["links_sha256"],
        "link digest",
    )
    for trip in trips:
        t = trip["departure"]
        while t in held:
            t = held[t][0]
        check(t == trip["lineage"], "broken lineage")


def movement(trip, local, faces, contacts, order, slots):
    path, first, sign = trip["path"], trip["departure"], trip["sign"]
    rings = {v for h in path for v in faces[h]}
    cursor, home, possible = 0, 0, 0
    marks = trip["moves"]
    for t, expected in enumerate(path[1:], first + 1):
        before = None
        used, moved = set(), set()
        while cursor < len(marks) and marks[cursor][0] == t:
            _, i, j = marks[cursor]
            check(i == home and j in contacts[i], "impossible move")
            e = contacts[i][j][0]
            check(e not in used, "reused contact")
            used.add(e)
            if before is not None:
                # A through B to C requires A before C in B's fixed list.
                order.add((before, j))
            if 0 in (i, j):
                loads = local[0][t - 1]
                pair = (1 + sign, 1) if i == 0 else (1, 1 + sign)
                peer = j if i == 0 else i
                slots[:] = [
                    p
                    for p in slots
                    if tuple(loads[p.index(peer) : p.index(peer) + 2]) == pair
                ]
            before, home = i, j
            moved.update((i, j))
            cursor += 1
        check(home == expected, "wrong closing home")
        if home in local:
            check(local[home][t - 1][3] == 1 + sign, "wrong local sign")
        moved.update(h for h, z in local.items() if len(set(z[t - 1][:4])) > 1)
        possible += len(rings - {v for h in moved for v in faces[h]})
    check(cursor == len(marks) and slots, "extra move or inconsistent local order")
    return possible


def consistent(order, slots):
    # The fixed appointments sort a home's peers by decreasing ballot.
    # Check that at least one order fits all reported through-moves and
    # the three local appointment slots. The complete ballots are absent.
    for peers in slots:
        graph = TopologicalSorter()
        for earlier, later in order.union(zip(peers, peers[1:])):
            graph.add(later, earlier)
        try:
            graph.prepare()
            return True
        except CycleError:
            continue
    return False


def repeats(row):
    # Build the record from the sequence of closes, including returns to a
    # target after a gap. Each trip contributes at most one leg per target.
    targets = defaultdict(list)
    for trip in row["trips"]:
        a, b = trip["departure"], trip["arrival"]
        dates = defaultdict(list)
        for label, h in enumerate(trip["path"][1:-1], a + 1):
            dates[h].append(label)
        visits = [[h, min(ts), max(ts)] for h, ts in dates.items()]
        check(visits == trip["visits"], "target dates")
        for h, f, r in visits:
            targets[h].append([a, f - a, b - r, trip["lineage"], b])

    def bounds(legs):
        out = {leg[1] for leg in legs}
        back = {leg[2] for leg in legs}
        return dict(
            round_bound_twice=min(out) + min(back),
            aligned_bound=min(out | back),
            fixed_fastest=len(out) == len(back) == 1,
        )

    repeated = []
    for h, legs in sorted(targets.items()):
        used = set()
        for x, y in combinations(legs, 2):
            if x[4] <= y[0] or y[4] <= x[0]:
                used.update((x[0], y[0]))
        if not used:
            continue
        keep = [x for x in legs if x[0] in used]
        same = []
        for lineage in sorted({x[3] for x in keep}):
            members = [x for x in keep if x[3] == lineage]
            if len(members) > 1:
                same.append(dict(lineage=lineage, **bounds(members)))
        repeated.append(dict(home=h, legs=keep, same_mark=same, **bounds(keep)))
    check(row["distinct"] == len(targets) and row["repeated"] == repeated, "repeats")


def weights(trip, local, contacts, reverse):
    """Rebuild both signed edge-weight streams, one sparse close at a time."""
    path, sign = trip["path"], trip["sign"]
    counts = Counter(path)
    digest = sha256()
    squares = center = radius = 0
    for t, (h, j) in enumerate(zip(path, reversed(path)), trip["departure"]):
        if reverse:
            sites = Counter({h: 1})
            sites[j] -= 1
        else:
            sites = Counter({h: len(path)})
            sites.subtract(counts)
        edges = Counter()
        for home, w in sites.items():
            # The path sign and both public local records give some terms
            # exactly. Any other close contributes at most |w|.
            if home == h:
                center += w
            elif home in local:
                center += w * sign * (local[home][t - 1][3] - 1)
            else:
                radius += abs(w)
            for e, d in contacts[home].values():
                edges[e] += d * w * sign
        buf = bytearray(12 * len(contacts))  # 3N/2 signed little-endian int64s
        for e, w in edges.items():
            pack_into("<q", buf, 8 * e, w)
            squares += w * w
        digest.update(buf)
    return digest.hexdigest(), squares, center, radius


def score(trip, local, contacts, possible, last, cut):
    scores = trip["scores"]
    check((scores is None) == (trip["arrival"] == last), "missing next opening")
    result = dict.fromkeys(TEST_NAMES, False)
    if scores is not None:
        check(
            set(scores) == {"close", "opening"}
            and all(set(m) == set(TEST_NAMES) for m in scores.values()),
            "meters",
        )
        for name in TEST_NAMES:
            a, b = scores["close"][name], scores["opening"][name]
            n = a["squares"]
            check(
                type(n) is int
                and n >= 0
                and n % 2 == 0
                and len(bytes.fromhex(a["digest"])) == 32,
                "weight norm",
            )
            check(n == b["squares"] and a["digest"] == b["digest"], "different weights")
            if name == "near":
                check(
                    0 <= a["rings"] == b["rings"] <= possible and (a["rings"] or not n),
                    "quiet count",
                )
                if not n:
                    check(
                        a["digest"]
                        == sha256(
                            bytes(12 * len(contacts) * len(trip["path"]))
                        ).hexdigest(),
                        "zero weights",
                    )
            else:
                digest, squares, center, radius = weights(
                    trip, local, contacts, name == "reverse"
                )
                p = a["prediction"]
                check(
                    n == squares
                    and a["digest"] == digest
                    and type(p) is int
                    and p == b["prediction"]
                    and abs(p - center) <= radius,
                    "path weights or prediction",
                )
            se = sqrt(3 * n)
            ok = bool(n)
            for meter in (a, b):
                y = meter["contrast"]
                close(meter["se"], se)
                check(isfinite(y), "nonfinite reading")
                if not n:
                    check(y == 0 and meter["z"] is None, "zero contrast")
                    continue
                close(meter["z"], y / se)
                if y <= cut * se or (
                    name != "near" and abs(y - meter["prediction"]) > cut * se
                ):
                    ok = False
            result[name] = ok
    check(
        trip["decision"] == result and trip["joint"] is all(result.values()), "decision"
    )


def main():
    files = load("returns/freeze.json", FREEZE)
    for name, digest in {**files, **TESTS}.items():
        check(
            sha256((SITE / "returns" / name).read_bytes()).hexdigest() == digest,
            "changed " + name,
        )
    data = load("returns/scores.json", SCORES)
    rows = data["results"]
    keys = [f"L{n}-{n+b}" for n in LEVELS for b in BASES]
    check([r["sphere"] for r in rows] == keys, "cohort")
    records = load("transfers.json")["spheres"]
    n = sum(len(r["trips"]) for r in rows)
    check(n == data["count"] == 22, "trip count")
    cut = -NormalDist().inv_cdf(0.01 / (2 * n * 2 * 5))
    close(cut, data["cut"])
    close(erfc(cut / sqrt(2)) * n * 2 * 5, 0.01)
    totals = Counter()
    levels = defaultdict(Counter)
    for row in rows:
        key = row["sphere"]
        ref = records[key]
        local = bind(row, ref, files)
        links(row, local)
        repeats(row)
        faces, contacts = mesh(ref["level"])
        order = set()
        slots = list(permutations(contacts[0]))
        for trip in row["trips"]:
            possible = movement(trip, local, faces, contacts, order, slots)
            score(trip, local, contacts, possible, row["writes"], cut)
            totals.update(trip["decision"])
            totals.update(
                moves=len(trip["moves"]),
                visits=len(trip["visits"]),
                joint=int(trip["joint"]),
            )
        check(consistent(order, slots), "inconsistent appointment order " + key)
        same = [v for t in row["repeated"] for v in t["same_mark"]]
        levels[ref["level"]].update(
            trips=len(row["trips"]),
            distinct=row["distinct"],
            repeated=len(row["repeated"]),
            same=len(same),
            fastest=sum(v["fixed_fastest"] for v in row["repeated"]),
            same_fastest=sum(v["fixed_fastest"] for v in same),
        )
        totals.update(events=row["events"], links=row["matched"])
        print(
            key,
            len(row["trips"]),
            "trips,",
            len(row["repeated"]),
            "repeated targets,",
            len(same),
            "same mark",
        )
    for k, expected in zip(LEVELS, [(0, 0, 0, 0), (12, 77, 14, 7), (10, 108, 19, 0)]):
        check(
            tuple(levels[k][v] for v in ("trips", "distinct", "repeated", "same"))
            == expected,
            "level totals",
        )
        totals.update(levels[k])
    check(
        totals
        == Counter(
            events=105,
            links=31,
            trips=22,
            moves=506,
            visits=229,
            distinct=185,
            repeated=33,
            same=7,
            fastest=0,
            same_fastest=0,
            path=0,
            reverse=0,
            near=1,
            joint=0,
        ),
        "cohort totals",
    )
    print("Cutoff", cut, "totals", dict(totals))


if __name__ == "__main__":
    main()
