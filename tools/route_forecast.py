"""Compare two position forecasts on every published replay path."""

import argparse
from functools import lru_cache
from hashlib import sha256
import json
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
PLAN = "dc76c50ef609ab058272b50221947b059d24b16071b93230ccd79bf2b911632c"
G = (1 + math.sqrt(5)) / 2
VERTICES = [
    (-1, G, 0),
    (1, G, 0),
    (-1, -G, 0),
    (1, -G, 0),
    (0, -1, G),
    (0, 1, G),
    (0, -1, -G),
    (0, 1, -G),
    (G, 0, -1),
    (G, 0, 1),
    (-G, 0, -1),
    (-G, 0, 1),
]
FACES = [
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


def require(ok, what):
    if not ok:
        raise ValueError(what)


def midpoint(a, b):
    return tuple((x + y) / 2 for x, y in zip(a, b))


@lru_cache(maxsize=8192)
def direction(home, level):
    """Same radial chart as motion.js. Overall edge length cancels."""
    divisor = 4**level
    a, b, c = [VERTICES[i] for i in FACES[home // divisor]]
    while divisor > 1:
        divisor //= 4
        x, y, z = midpoint(a, b), midpoint(b, c), midpoint(c, a)
        a, b, c = [(a, x, z), (b, y, x), (c, z, y), (x, y, z)][home // divisor % 4]
    v = [sum(t) for t in zip(a, b, c)]
    return tuple(x / math.hypot(*v) for x in v)


def angle(a, b):
    # Robust near coincident and opposite unit directions.
    return 2 * math.atan2(math.dist(a, b), math.hypot(*(x + y for x, y in zip(a, b))))


def forecast(a, b, c):
    twice = 2 * sum(x * y for x, y in zip(a, b))
    p = tuple(twice * y - x for x, y in zip(a, b))
    return angle(c, p), angle(c, b), angle(c, a)


def combined(rows):
    n = sum(r["windows"] for r in rows)
    out = {k: sum(r[k] for r in rows) for k in ["windows", "closer", "ties"]}
    for k in ["continue", "stay", "span"]:
        out[k] = (
            math.sqrt(
                math.fsum(r[k] ** 2 * r["windows"] for r in rows if r["windows"]) / n
            )
            if n
            else None
        )
    return out


def score(homes, level, h):
    rows = []
    for i in range(0, len(homes) - 2 * h, 2 * h):
        f, s, d = forecast(*(direction(homes[k], level) for k in (i, i + h, i + 2 * h)))
        rows.append(
            {
                "windows": 1,
                "closer": int(f < s - 1e-12),
                "ties": int(abs(f - s) <= 1e-12),
                "continue": f,
                "stay": s,
                "span": d,
            }
        )
    return combined(rows)


def positions(path, r, total, n):
    a, b = r["first"], r["last"]
    require(
        5 < a <= b <= total
        and len(path) == r["moves"] > 0
        and path[0][0] == a
        and path[-1] == [b, r["end"]],
        "different track",
    )
    j = a
    previous = r["start"]
    homes = []
    for t, home in path:
        require(j <= t <= b and 0 <= home < n and home != previous, "invalid move")
        homes.extend([previous] * (t - j))
        j, previous = t, home
    require(len(homes) == b - a, "wrong interval")
    return homes


def read(root):
    require(
        sha256((HERE / "ROUTE_PLAN.md").read_bytes()).hexdigest() == PLAN, "route plan"
    )
    source = (root / "tracks.json").read_bytes()
    out = {
        "plan_sha256": PLAN,
        "tracks_sha256": sha256(source).hexdigest(),
        "spheres": {},
        "levels": {},
    }
    pool = {}
    data = json.loads(source)
    require(data["prefix"] == 5, "wrong opening")
    for key, panel in data["spheres"].items():
        payload = (root / "motion" / (key + ".json")).read_bytes()
        mapped = json.loads(payload)
        require(
            mapped["active_sha256"] == panel["active_sha256"]
            and len(mapped["paths"]) == len(panel["tracks"]),
            "replay mismatch",
        )
        for law, column in [
            ("spindle", "active_sha256"),
            ("loom", "loom_active_sha256"),
        ]:
            meta = json.loads((root / "records" / law / (key + ".json")).read_bytes())
            n, t, level = meta["homes"], meta["writes"], meta["level"]
            require(
                key == meta["sphere"] == f"L{level}-{meta['seed']}"
                and n == 20 * 4**level
                and law == meta["law"]
                and [r["receiver"] for r in meta["receipts"]] == [0, n - 1]
                and all(
                    r["active_sha256"] == mapped[column] and r["last_repair"] == t
                    for r in meta["receipts"]
                )
                and [len(v) for v in mapped["local"]] == [t, t],
                f"receipts {key}/{law}",
            )
            if law == "spindle":
                require(meta["loom_field_identical"], "different fields")
        h = 2**level
        sizes = [x for x in (h // 2, h, h * 2) if x]
        rows = []
        for path, track in zip(mapped["paths"], panel["tracks"]):
            homes = positions(path, track, t, n)
            rows.append(
                {
                    "sign": track["sign"],
                    "scores": {j: score(homes, level, j) for j in sizes},
                }
            )
        stats = {j: combined([r["scores"][j] for r in rows]) for j in sizes}
        out["spheres"][key] = dict(
            motion_sha256=sha256(payload).hexdigest(), h=h, tracks=rows, scores=stats
        )
        pool.setdefault(level, []).append(stats)
    for level, rows in pool.items():
        require(len(rows) == 4, "incomplete level")
        out["levels"][level] = {j: combined([r[j] for r in rows]) for j in rows[0]}
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", type=Path, default=HERE.parent)
    ap.add_argument("--write", action="store_true")
    args = ap.parse_args()
    data = read(args.root)
    for level, rows in data["levels"].items():
        print(level, rows[2**level])
    path = args.root / "routes.json"
    contents = json.dumps(data, separators=(",", ":"), allow_nan=False) + "\n"
    if args.write:
        path.write_text(contents)
    else:
        require(path.read_text() == contents, "route results differ")


if __name__ == "__main__":
    main()
