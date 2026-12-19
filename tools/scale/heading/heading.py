"""A stopped two-block directional comparison. Inputs are delivered contact words."""

from dataclasses import asdict, dataclass, fields
from hashlib import sha256
from pathlib import Path
import math

import numpy as np

PLAN = "8ecd51adbb76c7999305b21a7172fc9be69b032f2d1aa04c95e6c86a9c9886c8"
PREFIX = 5
LIMIT = math.log(32 * 2 * 4 / 0.05)
TILT = 0.5
LAWS = ("spindle", "loom")
FACES = np.array(
    [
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
)
z = np.arange(81)
A, B, C, D = (z // x % 3 for x in (27, 9, 3, 1))
MIRROR = 27 * B + 9 * A + 3 * D + C
VALID = (A + B == C + D) & (abs(C - D) <= 1)
WORDS = [tuple(map(int, row)) for row in zip(A, B, C, D)]


def check(ok, msg):
    if not ok:
        raise ValueError(msg)


def chart(level):
    """Canonical child order. The planar midpoints stay flat until display."""
    p = (1 + math.sqrt(5)) / 2
    v = (
        np.array(
            [
                [-1, p, 0],
                [1, p, 0],
                [-1, -p, 0],
                [1, -p, 0],
                [0, -1, p],
                [0, 1, p],
                [0, -1, -p],
                [0, 1, -p],
                [p, 0, -1],
                [p, 0, 1],
                [-p, 0, -1],
                [-p, 0, 1],
            ]
        )
        / 2
    )
    f = FACES
    for _ in range(level):
        w = np.roll(f, -1, axis=1)
        base = len(v)
        pairs = np.minimum(f, w) * base + np.maximum(f, w)
        unique, ix = np.unique(pairs, return_inverse=True)
        v = np.vstack((v, (v[unique // base] + v[unique % base]) * 0.5))
        x, y, z = (ix.reshape(f.shape) + base).T
        a, b, c = f.T
        f = np.column_stack((a, x, z, b, y, x, c, z, y, x, y, z)).reshape(-1, 3)
    r = v[f].mean(axis=1)
    return f, r / np.linalg.norm(r, axis=1)[:, None]


def vectors(level):
    return chart(level)[1]


def schedule(peers):
    """Return the native pairs in disjoint batches in one legal order."""
    n = len(peers)
    a, i = np.where(peers > np.arange(n)[:, None])
    b = peers[a, i]
    rev = peers[b] == a[:, None]
    check(len(a) * 2 == 3 * n and np.all(rev.sum(axis=1) == 1), "asymmetric contact")
    j = rev.argmax(axis=1)
    cursor = np.zeros(n, dtype="i1")
    order = []
    layers = []
    start = 0
    while start < len(a):
        ix = np.flatnonzero((cursor[a] == i) & (cursor[b] == j))
        check(len(ix) > 0, "cyclic contact order")
        cursor[a[ix]] += 1
        cursor[b[ix]] += 1
        order.append(ix)
        layers.append(slice(start, start + len(ix)))
        start += len(ix)
    order = np.concatenate(order)
    left = (a * 3 + i)[order]
    right = (b * 3 + j)[order]
    return left, right, layers


def forecast(r, a, b, layers, h):
    """Future endpoint difference / 2 per appointment, means and second moments."""
    n = len(r)
    delta = np.empty((h, len(a), 3), dtype="f8")
    values = np.column_stack((r, np.einsum("ni,nj->nij", r, r).reshape(n, 9)))
    for k in reversed(range(h)):
        for sl in reversed(layers):
            x, y = a[sl], b[sl]
            u, v = values[x], values[y]
            delta[k, sl] = (v[:, :3] - u[:, :3]) * 0.5
            values[x] = values[y] = (u + v) * 0.5
    return delta, values[:, :3].copy(), values[:, 3:].reshape(n, 3, 3).copy()


@dataclass(slots=True)
class Score:
    training_blocks: int = 0
    enrolled: int = 0
    training_meeting: int = 0
    training_cancellation: int = 0
    training_stop: int = 0
    forecast_blocks: int = 0
    undefined: int = 0
    headings: int = 0
    meeting: int = 0
    cancellation: int = 0
    stop: int = 0
    full: int = 0
    opportunities: int = 0
    swaps: int = 0
    residual: float = 0.0
    variance: float = 0.0
    log_cosh: float = 0.0
    full_observed: float = 0.0
    full_expected: float = 0.0

    def add(self, other):
        for f in fields(self):
            setattr(self, f.name, getattr(self, f.name) + getattr(other, f.name))

    def event(self, d, swap):
        self.opportunities += 1
        self.swaps += int(swap)
        v = d if swap else -d
        self.residual += v
        self.variance += d * d
        self.log_cosh += math.log(math.cosh(TILT * d))
        return v

    def result(self):
        check(
            self.enrolled
            == self.training_cancellation
            + self.training_meeting
            + self.training_stop
            + self.undefined
            + self.headings,
            "lost training identity",
        )
        check(
            self.headings == self.full + self.meeting + self.cancellation + self.stop,
            "lost forecast identity",
        )
        return dict(
            **asdict(self),
            continuation=TILT * self.residual - self.log_cosh,
            reversal=-TILT * self.residual - self.log_cosh,
        )


@dataclass(slots=True)
class Mark:
    sign: int
    origin: int | None = None
    heading: object = None
    score: float = 0.0


class Heading:
    def __init__(self, info):
        check(
            sha256(Path(__file__).with_name("PLAN.txt").read_bytes()).hexdigest()
            == PLAN,
            "plan changed",
        )
        self.level = level = info["level"]
        self.seed = info["seed"]
        self.h = h = 2**level
        self.n = n = 20 * 4**level
        faces, self.r = chart(level)
        check(np.array_equal(faces, info["faces"]), "home order")
        p = np.asarray(info["partners"])
        nbr = np.asarray(info["neighbors"])
        check(
            p.shape == (n, 3)
            and p.min() >= 0
            and p.max() < n
            and np.array_equal(np.sort(p), np.sort(nbr)),
            "wrong neighbours",
        )
        for slot in range(3):
            adjacent = faces[nbr[:, slot]]
            check(
                np.all(
                    (
                        (adjacent == faces[:, (slot + 1) % 3, None])
                        & (np.roll(adjacent, -1, axis=1) == faces[:, slot, None])
                    ).sum(axis=1)
                    == 1
                ),
                "wrong face",
            )
        left, right, layers = schedule(p)
        self.left, self.right = left, right
        self.rank = rank = np.full(3 * n, -1, dtype="i4")
        rank[left] = np.arange(len(left))
        self.a, self.b = (arr // 3 for arr in (left, right))
        self.endpoints = list(zip(self.a.tolist(), self.b.tolist()))
        self.delta, self.f, self.second = forecast(self.r, self.a, self.b, layers, h)
        self.cursor = 0
        self.strict = 0
        self.first = Score()
        self.repeated = Score()
        self.train = self.test = None
        loads = info["initial_loads"]
        check(len(loads) == n and set(loads) <= {0, 1, 2}, "opening")
        self.live = {i: Mark(int(q) - 1) for i, q in enumerate(loads) if q != 1}
        self.stop = self._flag() != 3
        self.finished = False

    def _flag(self):
        state = {m.sign for m in self.live.values()}
        return int(-1 in state) + 2 * int(1 in state)

    def _close(self, stopped):
        if self.test is None:
            return
        for home, m in self.live.items():
            if m.heading is None:
                continue
            u, sigma, expected = m.heading
            if stopped:
                self.test.stop += 1
            else:
                observed = float(u @ self.r[home])
                check(
                    abs((observed - expected) / sigma - m.score) < 1e-8,
                    "forecast did not telescope",
                )
                self.test.full += 1
                self.test.full_expected += expected
                self.test.full_observed += observed
            m.heading = None
        self.repeated.add(self.test)
        if self.test is self.first_window:
            self.first.add(self.test)

    def _anchor(self):
        self._close(False)
        self.test = self.train
        self.train = Score(training_blocks=1, enrolled=len(self.live))
        if self.test is None:
            self.first_window = self.train
        else:
            self.test.forecast_blocks = 1
        for home, m in self.live.items():
            prior = m.origin
            m.origin = home
            if prior is None:
                continue
            x, y = self.r[home], self.r[prior]
            v = (x @ y) * x - y
            norm = np.linalg.norm(v)
            if norm <= 1e-12:
                self.test.undefined += 1
                continue
            u = v / norm
            expected = float(u @ self.f[home])
            var = float(u @ self.second[home] @ u) - expected**2
            check(math.isfinite(var) and var > 0, "degenerate direction")
            m.heading = (u, math.sqrt(var), expected)
            m.score = 0.0
            self.test.headings += 1

    def _retire(self, h, meeting):
        mark = self.live.pop(h)
        if mark.origin is not None:
            if meeting:
                self.train.training_meeting += 1
            else:
                self.train.training_cancellation += 1
        if mark.heading is not None:
            if meeting:
                self.test.meeting += 1
            else:
                self.test.cancellation += 1
        if meeting:
            self.live[h] = Mark(mark.sign)

    def _row(self, words):
        check(not self.stop, "report after stop")
        offset = self.cursor - PREFIX
        if offset >= 0 and offset % self.h == 0:
            self._anchor()
        flat = words.ravel()
        # The only skipped code is 40 (single with single). Check both copies
        # and every slot at every nonquiet home, including its quiet slots.
        touched = np.flatnonzero(flat != 40)
        homes = (
            touched[np.r_[True, np.diff(touched // 3) != 0]] // 3
            if len(touched)
            else touched
        )
        codes = words[homes]
        check(np.all(codes < 81), "contact range")
        old = codes // 27
        new = codes // 3 % 3
        check(
            np.array_equal(old[:, 1:], new[:, :-1])
            and np.count_nonzero(old[:, 0] != 1) == len(self.live),
            "incomplete load chain",
        )
        indices = self.rank[touched]
        active = np.sort(indices[indices >= 0])
        left = flat[self.left[active]]
        check(
            len(touched) == 2 * len(active)
            and np.all(VALID[left])
            and np.array_equal(MIRROR[left], flat[self.right[active]]),
            "contact copies or rule",
        )
        delta = self.delta[offset % self.h]
        live = self.live
        for i, word in zip(active.tolist(), left.tolist()):
            a, b = self.endpoints[i]
            x, y, z, _ = WORDS[word]
            check(
                (x == 1 or (a in live and live[a].sign == x - 1))
                and (y == 1 or (b in live and live[b].sign == y - 1))
                and (x != 1 or a not in live)
                and (y != 1 or b not in live),
                "wrong incoming identity",
            )
            if x != 1 and y != 1:
                same = x == y
                self._retire(a, same)
                self._retire(b, same)
                self.strict += int(not same)
                continue
            src, dst = (a, b) if x != 1 else (b, a)
            mark = live[src]
            swap = x != z
            if mark.heading is not None:
                u, sigma, _ = mark.heading
                d = float(u @ delta[i]) / sigma
                mark.score += self.test.event(d if src == a else -d, swap)
            if swap:
                live[dst] = live.pop(src)
        self.cursor += 1
        self.stop = self._flag() != 3

    def add(self, start, codes):
        check(
            not self.finished
            and start == self.cursor
            and codes.shape == (len(codes), self.n, 3)
            and codes.dtype == np.uint8
            and len(codes) > 0,
            "wrong contact block",
        )
        for frame in codes:
            self._row(frame)

    def finish(self, manifest, *, receipts_only=False):
        t = self.cursor
        key = f"L{self.level}-{self.seed}"
        check(
            not self.finished
            and self.stop
            and manifest["settled"] is True
            and (receipts_only or manifest["seals_checked"] is True)
            and manifest["sphere"] == key
            and manifest["seed"] == self.seed
            and manifest["level"] == self.level
            and manifest["homes"] == self.n
            and manifest["writes"] == t
            and manifest["strict_repairs"] == self.strict
            and manifest["stop_flags"] == [3] * t + [self._flag()]
            and manifest["flag"] == self._flag(),
            "unverified stop",
        )
        self.finished = True
        self._close((t - PREFIX) % self.h != 0)
        if self.train is not None:
            self.train.training_stop += sum(
                m.origin is not None for m in self.live.values()
            )
            self.repeated.add(self.train)
            if self.train is self.first_window:
                self.first.add(self.train)
        pairs = manifest["receipts"]
        for law in LAWS:
            pair = pairs[law]
            check(
                [r["receiver"] for r in pair] == [0, self.n - 1]
                and all(
                    r["first"] == 0
                    and r["last_repair"] == t
                    and r["seal"] == r["last_receipt"] + 1 > t
                    and r["active_sha256"] == pair[0]["active_sha256"]
                    and len(bytes.fromhex(r["active_sha256"]))
                    == len(bytes.fromhex(r["local_sha256"]))
                    == 32
                    for r in pair
                ),
                "different deliveries",
            )
        return dict(
            plan_sha256=PLAN,
            verification="released receipts"
            if receipts_only
            else "fresh receiver verification",
            sphere=key,
            level=self.level,
            seed=self.seed,
            homes=self.n,
            writes=t,
            prefix=PREFIX,
            block=self.h,
            dt=math.sqrt(1.5) / 3 / self.h,
            tilt=TILT,
            limit=LIMIT,
            receipts=pairs,
            first=self.first.result(),
            repeated=self.repeated.result(),
        )
