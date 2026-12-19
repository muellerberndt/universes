"""Retrospective one-lag impulse detector. Consume only fully verified paired books."""

from hashlib import sha256
import json
from pathlib import Path

import numpy as np

PLAN = "b06e846fbe790b4857b6d095841b9fba8ee8fd3009ebfb0f763cca502fb8fbfe"
BOOKINGS = (1801, 2801, 3801, 41001)
WINDOWS = ("3-8", "9-24", "25-64", "65+")
CHANNELS = ("loop", "triplet", "doublet", "earlier", "electric", "remote", "prior")
BASE = float(1.2 * (np.sin(1 / 18) + np.sin(1 / 12)))
LIMITS = {"triplet": 3 * np.sin(1 / 18), "doublet": 2 * np.sin(1 / 12)}
STAKE = np.array([0.004, 0.012, 0.036, 0.108, 0.324])
CUT = float(np.log(200 * 64 / 0.01))
TESTS = {
    channel: ["arrival", "reverse"]
    + ([] if channel in ("earlier", "prior") else ["unit"])
    + (["above", "below"] if channel in ("loop", "electric", "remote") else [])
    for channel in CHANNELS
}
NTESTS = sum(map(len, TESTS.values()))
CALIBRATION = dict(
    retrospective=True,
    contrasts=NTESTS,
    max_comparisons=40 * 5 * NTESTS,
    log_cut=CUT,
    conditional_union_bound=float(40 * 5 * NTESTS * np.exp(-CUT)),
    requires="conditionally symmetric residuals under each null",
)


def require(ok, message):
    if not ok:
        raise ValueError(message)


def _rings(faces, peers, count):
    """Canonical incidence, edge order, and signed loops from paired home addresses."""
    a, b = faces.ravel(), np.roll(faces, 1, axis=1).ravel()
    key = np.minimum(a, b) * count + np.maximum(a, b)
    incidence = np.argsort(key).reshape(-1, 2)
    sides, other = key[incidence].T
    require(np.array_equal(sides, other) and (np.diff(sides) > 0).all(), "bad seam")
    corners = np.column_stack(divmod(sides, count))
    pair = np.sort(incidence // 3, axis=1)
    slots = peers[pair] == pair[:, ::-1, None]
    require((slots.sum(2) == 1).all(), "missing appointment")
    slot = slots.argmax(2)
    by_corner = np.argsort(corners.ravel(), kind="stable") // 2
    size = np.bincount(corners.ravel(), minlength=count)
    require(np.isin(size, [5, 6]).all() and (size == 5).sum() == 12, "bad rings")
    offset = np.cumsum(size) - size
    ring = np.zeros((count, 6), np.int32)
    direction = np.zeros_like(ring, np.int8)
    for w in (5, 6):
        nodes = np.flatnonzero(size == w)
        if not len(nodes):
            continue
        ix = np.arange(len(nodes))
        edges = by_corner[offset[nodes, None] + np.arange(w)]
        left, right = pair[edges].transpose(2, 0, 1)
        first = cur = left.min(1)
        prev = np.full(len(nodes), -1)
        # From the lowest address first take the smaller neighbour.
        for j in range(w):
            joins = (left == cur[:, None]) | (right == cur[:, None])
            choices = np.where(
                joins & (edges != prev[:, None]),
                left + right - cur[:, None],
                len(faces),
            )
            col = choices.argmin(1)
            nxt = choices[ix, col]
            require(
                (nxt < len(faces)).all() and ((nxt == first) == (j == w - 1)).all(),
                "open circuit",
            )
            prev = edges[ix, col]
            ring[nodes, j] = prev
            direction[nodes, j] = np.where(cur < nxt, 1, -1)
            cur = nxt
    return corners, pair, slot, ring, direction


def _geometry(info, n, c):
    faces = np.asarray(info["faces"], dtype=np.int64)
    peers = np.asarray(info["partners"], dtype=np.int64)
    require(faces.shape == peers.shape == (n, 3), "wrong dimensions")
    require(faces.min() == 0 and faces.max() == c - 1, "wrong corner range")
    corners, pair, slot, ring, direction = _rings(faces, peers, c)
    doors = np.flatnonzero((slot == 2).all(1))
    nodes = corners[doors]
    edges, signs = ring[nodes], direction[nodes]
    keep = (edges != doors[:, None, None]) | (signs == 0)
    require((keep.sum(2) == 5).all(), "misplaced launch")
    orientation = signs[~keep].reshape(-1, 2)
    listeners = edges[keep].reshape(-1, 2, 5)
    directed = signs[keep].reshape(-1, 2, 5)
    lo, hi = pair[doors].T
    left, right = pair[listeners].transpose(3, 0, 1, 2)
    remote = directed.copy()
    for home in (lo, hi):
        remote[(left == home[:, None, None]) | (right == home[:, None, None])] = 0
    degree = (directed != 0).sum(2)
    require(((remote != 0).sum(2) == degree - 2).all(), "wrong outside listeners")
    weight = 6 / (1 + degree)
    # Two ring sets conflict iff they share a corner or a seam. At high
    # refinement store each local exclusion list, never one huge bitset per door.
    other = np.where(
        directed != 0, corners[listeners].sum(-1) - nodes[:, :, None], nodes[:, :, None]
    )
    near = np.concatenate((nodes, other.reshape(len(doors), 10)), axis=1)
    lower = (3 * pair[:, 0] + slot[:, 0]).astype(np.int32)
    return (
        doors,
        lower[doors],
        nodes,
        near,
        orientation,
        listeners,
        lower[listeners],
        directed,
        remote,
        weight * degree,
        weight * (degree - 2),
    )


# Sufficient statistics stored separately for each disjoint response window.
# A row contains n, plus, sum(real), then for each channel sum, sum of
# squares, and the five log factors for each test in TESTS[channel] order.
WIDTH = 3 + 2 * len(CHANNELS) + NTESTS * len(STAKE)


def _score(out, fields):
    sign, real, *channels = fields.T
    out[:3] += (len(sign), (sign > 0).sum(), real.sum())
    i = 3
    for name, data in zip(CHANNELS, channels, strict=True):
        y = sign * data
        out[i : i + 2] += (y.sum(), np.square(y).sum())
        i += 2
        residuals = [y, -y]
        if "unit" in TESTS[name]:
            residuals.append(LIMITS.get(name, BASE) - y)
        if "above" in TESTS[name]:
            residuals.extend((y - real, real - y))
        for r in residuals:
            x = r[:, None] * STAKE
            out[i : i + 5] += (x - np.logaddexp(x, -x) + np.log(2)).sum(0)
            i += 5
    require(i == WIDTH, "wrong score width")


def _display(stats):
    n = int(stats[0])
    if not n:
        return dict(n=0)
    result = dict(n=n, plus=int(stats[1]), real=float(stats[2] / n))
    i = 3
    for name, tests in TESTS.items():
        avg, square = stats[i : i + 2] / n
        row = dict(mean=float(avg), scatter=float(np.sqrt(max(0, square - avg**2) / n)))
        i += 2
        for test in tests:
            logf = stats[i : i + 5]
            row[test] = float(np.logaddexp.reduce(logf) - np.log(len(STAKE)))
            i += 5
        result[name] = row
    return result


def _panels(stats):
    require(
        stats.shape == (4, WIDTH) and np.isfinite(stats).all(), "invalid statistics"
    )
    return {
        "all": _display(stats.sum(0)),
        **{w: _display(row) for w, row in zip(WINDOWS, stats, strict=True)},
    }


def _digest(record):
    raw = (
        json.dumps(record, sort_keys=True, separators=(",", ":"), allow_nan=False)
        + "\n"
    )
    return sha256(raw.encode()).hexdigest()


class Impulse:
    """Feed consecutive active blocks, retaining one pending set of launches."""

    def __init__(self, info):
        require(
            sha256(Path(__file__).with_name("PLAN.txt").read_bytes()).hexdigest()
            == PLAN,
            "changed plan",
        )
        self.level, self.seed, self.t = (
            int(info[k]) for k in ("level", "seed", "passes")
        )
        require(0 <= self.level <= 7 and self.t > 0, "bad preparation")
        self.key = f"L{self.level}-{self.seed}"
        self.n = 20 * 4**self.level
        self.e, self.c = 3 * self.n // 2, self.n // 2 + 2
        (
            self.doors,
            self.source,
            self.nodes,
            self.near,
            self.orient,
            self.listen,
            self.target,
            self.directed,
            self.outer,
            self.norm,
            self.far_norm,
        ) = _geometry(info, self.n, self.c)
        self.cursor, self.pending, self.flag = 0, None, 3
        self.stats = np.zeros((4, WIDTH))
        self.buf = np.empty((8192, 2 + len(CHANNELS)))
        self.window = self.used = 0

    def _launch(self, codes, lo, hi, rate, close):
        words = codes[self.source]
        # Parity of 3u+v equals parity of incoming u+v. Do not inspect
        # outgoing sign, listener readings or any subsequent trajectory here.
        candidates = np.flatnonzero((words // 9) & 1)
        if not len(candidates):
            return None
        blocked, accepted = set(), []
        for i in candidates.tolist():
            a, b = self.nodes[i]
            if a not in blocked and b not in blocked:
                accepted.append(i)
                blocked.update(self.near[i])
        pos = np.asarray(accepted)
        w = words[pos]
        s = (w // 3 % 3).astype(np.int16) - w % 3
        e = self.doors[pos]
        require(
            (abs(s) == 1).all() and np.array_equal(s, np.sign(lo[e] - hi[e])),
            "wrong assignment",
        )
        _, b, _, d = rate[self.nodes[pos]].transpose(2, 0, 1)
        return pos, s, 0.4 * b - 0.6 * d, close[self.listen[pos]]

    def _answer(self, label, codes, lo, hi, rate, close):
        pos, sign, earlier, last = self.pending
        o, f = self.orient[pos], self.listen[pos]
        a, b, c, d = rate[self.nodes[pos]].transpose(2, 0, 1)
        price = 0.4 * np.tan(1 / 18) * a + 0.6 * np.tan(1 / 12) * c
        mean = (lo[f] + hi[f]) / 2
        w = codes[self.target[pos]]
        change = (w // 3 % 3).astype(np.int16) - w // 27
        force = 3 * ((mean + last) / 2 + change - close[f])

        def pair(v):
            return (v * o).mean(1)

        def project(v, angles, norm):
            return pair((v * angles[pos]).sum(2) / norm[pos])

        self._record(
            label,
            pos,
            np.column_stack(
                (
                    sign,
                    price.mean(1),
                    pair(0.4 * b - 0.6 * d),
                    pair(b),
                    pair(-d),
                    pair(earlier),
                    project(force, self.directed, self.norm),
                    project(force, self.outer, self.far_norm),
                    project(last - mean, self.outer, self.far_norm),
                )
            ),
        )

    def _flush(self):
        if self.used:
            _score(self.stats[self.window], self.buf[: self.used])
            self.used = 0

    def _record(self, label, pos, data):
        window = int(label > 8) + int(label > 24) + int(label > 64)
        if window != self.window:
            self._flush()
            self.window = window
        while len(data):
            take = min(len(data), len(self.buf) - self.used)
            self.buf[self.used : self.used + take] = data[:take]
            self.used += take
            data = data[take:]
            if self.used == len(self.buf):
                self._flush()

    def observe(self, start, rows):
        """Callback for native.feed and campaign.verify.run. Zero-based start."""
        flags = rows["flag"]
        count = len(flags)
        require(
            start == self.cursor and 1 <= count <= 96 and start + count <= self.t,
            "out of sequence",
        )
        require(
            flags.shape == (count,)
            and np.all(flags[:-1] == 3)
            and (flags[-1] in (0, 1, 2) if start + count == self.t else flags[-1] == 3),
            "bad consent",
        )
        for k, dims, dtype in (
            ("codes", (self.n, 3), "u1"),
            ("rate", (self.c, 4), "f8"),
            *((k, (self.e,), "f8") for k in ("lo", "hi", "close")),
        ):
            require(
                rows[k].shape == (count, *dims) and rows[k].dtype == dtype,
                "bad column " + k,
            )
        for i in range(count):
            label = start + i + 1
            args = (
                rows["codes"][i].ravel(),
                rows["lo"][i],
                rows["hi"][i],
                rows["rate"][i],
                rows["close"][i],
            )
            if self.pending is not None:
                self._answer(label, *args)
                self.pending = None
            if 2 <= label < self.t:
                self.pending = self._launch(*args)
        self._flush()
        self.cursor += count
        self.flag = int(flags[-1])

    def finish(self, manifest):
        """Bind provisional reading to the completed verifier's return value."""
        require(
            self.cursor == self.t and self.pending is None and self.flag != 3,
            "missing writes",
        )
        require(self.seed - self.level in BOOKINGS, "outside replication plan")
        release = "20261219-paired-l7-v1" if self.level == 7 else "20261219-settled-v1"
        require(
            manifest["release"] == release
            and manifest["sphere"] == self.key
            and manifest["level"] == self.level
            and manifest["seed"] == self.seed
            and manifest["writes"] == self.t
            and manifest["homes"] == self.n
            and manifest["settled"]
            and manifest["seals_checked"]
            and manifest["flag"] == self.flag
            and manifest["stop_flags"] == [3] * self.t + [self.flag],
            "unverified or wrong settlement",
        )
        receipts = manifest["receipts"]
        require(set(receipts) == {"spindle", "loom"}, "missing pair")
        for reports in receipts.values():
            require(
                [r["receiver"] for r in reports] == [0, self.n - 1]
                and reports[0]["active_sha256"] == reports[1]["active_sha256"],
                "unmatched observers",
            )
            for r in reports:
                require(
                    r["first"] == 0
                    and r["last_repair"] == self.t <= r["last_receipt"] == r["seal"] - 1
                    and all(
                        len(bytes.fromhex(r[k])) == 32
                        for k in ("active_sha256", "local_sha256")
                    ),
                    "bad receipt",
                )
        result = dict(
            sphere=self.key,
            level=self.level,
            seed=self.seed,
            writes=self.t,
            release=release,
            receipts=receipts,
            verifier_sha256=_digest(manifest),
            plan_sha256=PLAN,
            cut=CUT,
            unit=BASE,
            panels=_panels(self.stats),
            terms=self.stats.tolist(),
        )
        if self.level < 7:
            result["archive_sha256"] = {
                k: manifest["archive"][k]["manifest_sha256"] for k in receipts
            }
        return result


def pool(rows):
    """Add all four bookings at one level before making the stake mixture."""
    rows = sorted(rows, key=lambda x: x["seed"])
    require(len(rows) == 4, "four bookings required")
    level = rows[0]["level"]
    require(
        0 <= level <= 7
        and all(
            r["level"] == level
            and r["seed"] == level + base
            and r["sphere"] == f"L{level}-{level + base}"
            and r["plan_sha256"] == PLAN
            for r, base in zip(rows, BOOKINGS, strict=True)
        ),
        "wrong pool",
    )
    stats = np.asarray([r["terms"] for r in rows])
    require(stats.shape == (4, 4, WIDTH), "bad terms")
    return dict(
        level=level,
        bookings=[r["sphere"] for r in rows],
        plan_sha256=PLAN,
        unit=BASE,
        cut=CUT,
        calibration=CALIBRATION,
        panels=_panels(stats.sum(0)),
    )
