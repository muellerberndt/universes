"""Retrospective paired last-contact test. Requires verified complete deliveries."""

import math
from dataclasses import dataclass
from pathlib import Path


import numpy as np

HERE = Path(__file__).resolve().parent
FROZEN = "9eff32d7a623ae1b6a3a7e5fd27a4a4ac9569b525086db0e1e71e5806b7dc1cf"
PREFIX = 5
LIMIT = math.log(20)
LAWS = ("spindle", "loom")
GROUPS = ("all", "late", "swaps", "late_swaps")
HEADINGS = ("all", "return", "other")
METERS = ("closing", "next_opening")


def require(ok, message):
    if not ok:
        raise ValueError(message)


def check_receipts(receipts, n, t):
    for law in LAWS:
        pair = receipts[law]
        require([r["receiver"] for r in pair] == [0, n - 1], "observer pair")
        for r in pair:
            require(
                r["first"] == 0
                and r["last_repair"] == t
                and r["last_receipt"] >= t
                and r["seal"] == r["last_receipt"] + 1
                and r["active_sha256"] == pair[0]["active_sha256"]
                and len(bytes.fromhex(r["active_sha256"])) == 32
                and len(bytes.fromhex(r["local_sha256"])) == 32,
                "incomplete or mismatched receipts",
            )


def geometry(info):
    """Match the native lexicographic corner-pair order to local appointments."""
    faces = np.asarray(info["faces"], dtype=np.int64)
    n = len(faces)
    p = np.asarray(info["partners"], dtype=np.int64)
    require(
        p.shape == faces.shape == (n, 3)
        and np.array_equal(np.sort(p, axis=1), np.sort(info["neighbors"], axis=1))
        and p.min() >= 0
        and p.max() < n
        and faces.min() == 0
        and faces.max() == n // 2 + 1,
        "geometry",
    )
    # Sort shared sides once, independent of appointment order at either end.
    start, end = faces.ravel(), np.roll(faces, 1, axis=1).ravel()
    key = np.minimum(start, end) * (n // 2 + 2) + np.maximum(start, end)
    idx = np.argsort(key).reshape(-1, 2)
    a, b = idx[:, 0], idx[:, 1]
    require(np.all(key[a] == key[b]) and np.all(np.diff(key[a]) > 0), "seam coverage")
    peers = np.empty(3 * n, dtype=np.int64)
    peers[a], peers[b] = b // 3, a // 3
    slots = np.empty_like(peers)
    slots[a] = slots[b] = np.arange(len(a))
    take = peers.reshape(n, 1, 3) == p[:, :, None]
    require(
        np.all(take.sum(axis=2) == 1) and np.all(take.sum(axis=1) == 1),
        "bad partner list",
    )
    slots = np.take_along_axis(slots.reshape(n, 3), take.argmax(axis=2), axis=1)
    rev = p[p] == np.arange(n)[:, None, None]
    require(np.all(rev.sum(axis=2) == 1), "unmatched endpoint")
    return p.tolist(), slots.tolist(), rev.argmax(axis=2).tolist()


def tails(information):
    if not information:
        return dict(unit_power=None, faded_false_pass=None)

    def tail(mean):
        return 0.5 * math.erfc((LIMIT - mean) / math.sqrt(2 * information))

    return dict(
        unit_power=tail(information / 2), faded_false_pass=tail(-information / 2)
    )


class Score:
    def __init__(self, paired):
        self.meters = METERS if paired else METERS[:1]
        self.direction = {
            k: dict(
                pairs=0, swaps=0, transactions=0.0, **dict.fromkeys(self.meters, 0.0)
            )
            for k in HEADINGS
        }
        self.electric = {
            k: dict(pairs=0, information=0.0, **dict.fromkeys(self.meters, 0.0))
            for k in GROUPS
        }
        self.labels = {k: set() for k in GROUPS}
        self.headings = {k: set() for k in HEADINGS}

    def add(self, age, half, origin, r, x, *meters):
        require(
            len(meters) == len(self.meters) and all(map(math.isfinite, meters)),
            "missing or invalid meter",
        )
        if r:
            for k in ("all", "return" if r < 0 else "other"):
                d = self.direction[k]
                self.headings[k].add(origin)
                d["pairs"] += 1
                d["swaps"] += int(x > 0)
                d["transactions"] += math.log1p(0.2 * r * x)
                for key, y in zip(self.meters, meters):
                    # X stays hidden in the Gaussian mixture score.
                    d[key] += math.log1p(0.2 * r * math.tanh(y / 24))
        g = 2.0 ** (-age / half)
        for k, include in zip(
            GROUPS, (True, age >= half, x > 0, age >= half and x > 0)
        ):
            if include:
                self.labels[k].add(origin)
                d = self.electric[k]
                d["pairs"] += 1
                d["information"] += (1 - g) ** 2 / 24
                for key, y in zip(self.meters, meters):
                    d[key] += (1 - g) * (x * y - (1 + g) / 2) / 24

    def result(self):
        return dict(
            directional={
                k: dict(d, tracks=len(self.headings[k]))
                for k, d in self.direction.items()
            },
            persistence={
                k: dict(d, tracks=len(self.labels[k]), **tails(d["information"]))
                for k, d in self.electric.items()
            },
        )


@dataclass(slots=True)
class Track:
    origin: int
    home: int
    sign: int
    previous: int = -1
    moves: int = 0


class Contrast:
    """One per booking. Only live labels and pending readings survive a block."""

    def __init__(self, info):
        self.info = info
        self.level = int(info["level"])
        self.half = 2**self.level
        self.n = n = len(info["faces"])
        self.T = int(info["passes"])
        self.initial = list(map(int, info["initial_loads"]))
        require(
            self.T >= 0
            and self.level >= 0
            and n == 20 * self.half**2
            and len(self.initial) == n
            and min(self.initial) >= 0
            and max(self.initial) <= 2,
            "invalid opening",
        )
        self.peers, self.seams, self.reverse = geometry(info)
        self.live = []
        self.pending = []
        self.t = 0
        self.paired = Score(True)
        self.terminal = Score(False)
        self.cohort = {
            k: dict(
                enrolled=0, meeting=0, cancellation=0, stop=0, never_moved=0, moves=0
            )
            for k in ("vacancy", "double")
        }
        self.opportunities = self.excluded = 0
        self.latest = None

    def _count(self, sign):
        return self.cohort["vacancy" if sign < 0 else "double"]

    def _end(self, tr, why):
        d = self._count(tr.sign)
        d[why] += 1
        d["never_moved"] += int(tr.moves == 0)
        d["moves"] += tr.moves

    def _meter(self, a, b, s, one, two=None):
        def home(h):
            value = float(self.initial[h] - 1)
            for edge, peer in zip(self.seams[h], self.peers[h]):
                m = float(one[edge])
                if two is not None:
                    m = (m + float(two[edge])) / 2
                value += m if h < peer else -m
            return value

        return s * (home(b) - home(a))

    def _reveal(self, tr, pos, row, lo, hi):
        """Follow a marked/single contact, checking both witnesses and the winner."""
        a = tr.home
        b, e, rev = self.peers[a][pos], self.seams[a][pos], self.reverse[a][pos]
        higher = lo[e] > hi[e]
        require(
            np.isfinite(lo[e]) and np.isfinite(hi[e]) and lo[e] != hi[e], "comparison"
        )
        old = 1 + tr.sign
        new = (old + 1 + int(higher == (a < b))) // 2
        other = old + 1 - new
        require(
            row[a, pos] == old * 27 + 9 + new * 3 + other
            and row[b, rev] == 27 + old * 9 + other * 3 + new,
            "wrong tracked transaction",
        )
        if new == 1:
            tr.previous, tr.home = a, b
            tr.moves += 1
            return 1
        return -1

    def _step(self, row, lo, hi, close):
        # Open the queued meter before consulting any transaction of this write.
        for a, b, s, age, label, r, x, y in self.pending:
            self.paired.add(
                age, self.half, label, r, x, y, self._meter(a, b, s, lo, hi)
            )
        self.pending.clear()
        self.t += 1
        if self.t == PREFIX:
            load = row[:, 2] // 3 % 3
            for h in np.flatnonzero(load != 1).tolist():
                s = int(load[h]) - 1
                self.live.append(Track(h, h, s))
                self._count(s)["enrolled"] += 1
        if self.t <= PREFIX or not self.live:
            return

        # Trace in local slot order. Following a swap resumes immediately after
        # the receiving appointment. No full pass-order sort is necessary.
        waiting, remaining = [], []
        for tr in self.live:
            slot = 0
            while slot < 3:
                a = tr.home
                b = self.peers[a][slot]
                rev = self.reverse[a][slot]
                u, v = divmod(int(row[a, slot]) // 9, 3)
                require(u == 1 + tr.sign, "lost label")
                if v != 1:
                    w = 1 if v != u else u
                    require(
                        row[a, slot] == u * 27 + v * 9 + w * 4
                        and row[b, rev] == v * 27 + u * 9 + w * 4,
                        "meeting",
                    )
                    self._end(tr, "meeting" if v == u else "cancellation")
                    break
                if slot == rev == 2:
                    waiting.append((self.seams[a][slot], tr))
                    break
                x = self._reveal(tr, slot, row, lo, hi)
                slot = (rev if x > 0 else slot) + 1
            else:
                remaining.append(tr)

        # Only entering loads have been inspected on these edges. Select the
        # induced matching before using the closing readings or any winner.
        blocked, keep = set(), []
        waiting.sort(key=lambda z: z[0])
        self.opportunities += len(waiting)
        for _, tr in waiting:
            a = tr.home
            b = self.peers[a][2]
            eligible = a not in blocked and b not in blocked
            keep.append(eligible)
            if eligible:
                blocked.update(self.peers[a])
                blocked.update(self.peers[b])
            else:
                self.excluded += 1

        for (_, tr), eligible in zip(waiting, keep):
            a, s = tr.home, tr.sign
            b = self.peers[a][2]
            if eligible:
                r = 0 if tr.previous < 0 else (-1 if b == tr.previous else 1)
                y = self._meter(a, b, s, close)
            x = self._reveal(tr, 2, row, lo, hi)
            remaining.append(tr)
            if eligible:
                entry = (self.t - PREFIX, tr.origin, r, x, y)
                if self.t == self.T:
                    self.terminal.add(entry[0], self.half, *entry[1:])
                else:
                    self.pending.append((a, b, s, *entry))
        self.live = remaining

    def add(self, start, lo, hi, close, codes):
        b = len(lo)
        require(
            start == self.t
            and 1 <= b <= 96
            and self.t + b <= self.T
            and codes.shape == (b, self.n, 3)
            and codes.dtype == np.uint8
            and all(
                m.shape == (b, 3 * self.n // 2) and m.dtype == np.float64
                for m in (lo, hi, close)
            ),
            "bad block",
        )
        for values in zip(codes, lo, hi, close):
            self._step(*values)
        if self.t == self.T:
            self.latest = codes[-1, :, 2] // 3 % 3

    def finish(self, receipts):
        require(self.t == self.T and not self.pending, "incomplete history")
        check_receipts(receipts, self.n, self.T)
        final = self.initial if not self.T else self.latest
        require(
            np.array_equal(final, self.info["final_loads"])
            and (0 not in final or 2 not in final),
            "wrong stop",
        )
        # A repeated finish with the same receipts must be idempotent.
        for tr in self.live:
            require(int(final[tr.home]) == 1 + tr.sign, "incorrect surviving label")
            self._end(tr, "stop")
        self.live.clear()
        for d in self.cohort.values():
            require(
                d["enrolled"] == d["meeting"] + d["cancellation"] + d["stop"],
                "unaccounted label",
            )
        require(
            self.opportunities - self.excluded
            == sum(
                score.electric["all"]["pairs"] for score in (self.paired, self.terminal)
            ),
            "unaccounted reading",
        )
        return dict(
            assessment_sha256=FROZEN,
            retrospective=True,
            seed=int(self.info["seed"]),
            level=self.level,
            homes=self.n,
            writes=self.T,
            half_life_writes=self.half,
            receivers=[0, self.n - 1],
            receipts=receipts,
            cohort=self.cohort,
            opportunities=self.opportunities,
            adjacent_excluded=self.excluded,
            paired=self.paired.result(),
            terminal=self.terminal.result(),
        )


def pool(rows):
    """Pool disjoint bookings at one level. Never sum across meters or laws."""
    require(
        len(rows) > 0
        and len({r["seed"] for r in rows}) == len(rows)
        and all(
            r["level"] == rows[0]["level"]
            and r["assessment_sha256"] == FROZEN
            and r["retrospective"]
            for r in rows
        ),
        "incompatible bookings",
    )

    def reduce(values):
        first = values[0]
        if isinstance(first, dict):
            out = {
                k: reduce([v[k] for v in values])
                for k in first
                if k not in ("unit_power", "faded_false_pass")
            }
            if "information" in out:
                out.update(tails(out["information"]))
            return out
        return sum(values)

    return dict(
        assessment_sha256=FROZEN,
        retrospective=True,
        level=rows[0]["level"],
        seeds=[r["seed"] for r in rows],
        half_life_writes=rows[0]["half_life_writes"],
        receivers=rows[0]["receivers"],
        **{
            k: reduce([r[k] for r in rows])
            for k in (
                "cohort",
                "opportunities",
                "adjacent_excluded",
                "paired",
                "terminal",
            )
        },
    )
