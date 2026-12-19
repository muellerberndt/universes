"""Two-distance circulation. Read the first 18 rows, require both full deliveries."""

from hashlib import sha256
from pathlib import Path
import json
import math

import numpy as np
from scipy.sparse import csr_matrix
import reach
import full_modes

HERE = Path(__file__).resolve().parent
BOOKINGS = (1801, 2801, 3801, 41001)
DIST = ("near", "far")
SOURCES = ("first", "second")
METERS = {"mean": 1.5, "close": 3.0, "opening": 3.0}
RIVALS = ("signal", "late", "early", "other_distance")
CUT = math.sqrt(2 * math.log(2 * 512 / 0.01))
PREFIX = 18
SL = slice(2, 15)  # t=3…15, one-based
RELEASE = "20261219-settled-v1"


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def digest(path):
    return sha256(Path(path).read_bytes()).hexdigest()


def encode(data):
    return json.dumps(
        data, sort_keys=True, separators=(",", ":"), allow_nan=False
    ).encode()


def signed(data):
    return dict(value=data, sha256=sha256(encode(data)).hexdigest())


def checked(packet):
    require(signed(packet["value"]) == packet, "changed packet")
    return packet["value"]


def versions():
    return {
        p.name: digest(p)
        for p in (
            HERE / "DESIGN.md",
            Path(__file__),
            Path(reach.__file__),
            Path(full_modes.__file__),
        )
    }


def square(x):
    return float(np.sum(np.square(x, dtype=np.float64)))


class Layout:
    """H has only selected listener rows. Its columns are unique launch seams."""

    def __init__(self, C, level):
        self.C = C
        m = reach.sites(level, 2)
        require(m > 0, "no admissible targets")
        pairs = C.indices.reshape(-1, 2)
        require(
            np.all(np.diff(C.indptr) == 2) and np.all(np.abs(C.data) == 1),
            "invalid incidence",
        )
        edges, target, sign = reach.masks(C, m, 2)
        require(len(np.unique(edges)) == len(edges), "reused launch")
        self.edges = edges
        self.sign = sign
        # Adjacency of the corner graph, in the original corner addresses.
        adjacency = csr_matrix(
            (
                np.ones(2 * len(pairs), dtype=int),
                (pairs.ravel(), pairs[:, ::-1].ravel()),
            ),
            shape=(C.shape[1],) * 2,
        )
        require(np.all(adjacency.data == 1), "parallel seams")

        def neighbours(i):
            return set(adjacency.indices[adjacency.indptr[i] : adjacency.indptr[i + 1]])

        around = [neighbours(y) for y in range(m)]
        interior = set(range(m)).union(*around)
        require(interior.isdisjoint(pairs[edges].ravel()), "source too close")
        # The orientation and the near end must agree in every column.
        near, columns, weights = [], [], []
        for j, (e, y) in enumerate(zip(edges, target, strict=True)):
            a, b = pairs[e]
            x = a if sign[j] == C.data[2 * e] else b
            common = sorted(around[y].intersection(neighbours(x)))
            require(len(common) in (1, 2), "unexpected shortest paths")
            near.extend(common)
            columns.extend([j] * len(common))
            weights.extend([1 / len(common)] * len(common))
        listeners, row = np.unique(near, return_inverse=True)
        self.ids = dict(near=listeners, far=np.arange(m))
        self.H = dict(
            near=csr_matrix(
                (weights, (row, columns)), shape=(len(listeners), len(edges))
            ),
            far=csr_matrix(
                (np.ones(len(edges)), (target, np.arange(len(edges)))),
                shape=(m, len(edges)),
            ),
        )
        self.circle = {}
        for d in DIST:
            require(np.all(self.H[d].sum(axis=0) == 1), "lost launch weight")
            self.circle[d] = C[:, self.ids[d]].tocsr()

    def exposure(self, choice, even, d):
        take = even[self.edges]
        X = (self.sign * choice[self.edges])[take]
        H = self.H[d][:, take]
        A = H @ X
        return H, A, X


def factor(H, R):
    """Small square-root factor, so sign variances never subtract large powers."""
    # Rows of H.T @ R are independent signs, not independent listener readings.
    B = H.T @ R
    return np.linalg.qr(B, mode="r").tolist()


def blank(H, A, y):
    return dict(S=float(A @ y), V=square(H.T @ y))


def reduce_panel(layout, d, signals, first_opening, closures, openings):
    """Input shapes are [listeners, 17], in absolute active-label order."""
    meters = dict(close=closures, opening=openings, mean=(closures + openings) / 2)
    out = {}
    for src, (choice, even) in zip(SOURCES, signals, strict=True):
        H, A, X = layout.exposure(choice, even, d)
        out[src] = dict(
            sources=len(X),
            listeners=len(A),
            a2=square(A),
            ca2=square(layout.circle[d] @ A),
            meters={
                k: dict(S=(A @ v).tolist(), W=factor(H, v[:, SL]))
                for k, v in meters.items()
            },
        )
        if src == "first":
            out["blanks"] = dict(initial=blank(H, A, first_opening))
            if d == "far":
                for k in ("close", "opening"):
                    out["blanks"][k] = blank(H, A, meters[k][:, 0])
    return out


def valid_flags(flags, T):
    return (
        len(flags) == T + 1
        and all(f == 3 for f in flags[:-1])
        and flags[-1] in (0, 1, 2)
    )


def verify_receipt(info, manifest):
    n = len(info["faces"])
    key = f"L{info['level']}-{info['seed']}"
    require(
        manifest["sphere"] == key
        and manifest["release"] == RELEASE
        and manifest["settled"]
        and manifest["seals_checked"]
        and manifest["homes"] == n
        and manifest["writes"] == info["passes"]
        and all(
            manifest[k] == info[k]
            for k in ("level", "seed", "stop_flags", "strict_repairs", "records_sha256")
        )
        and manifest["flag"] == info["stop_flags"][-1],
        "wrong or unsealed round",
    )
    archive = manifest["archive"]
    for law in ("spindle", "loom"):
        a, b = manifest["receipts"][law]
        require(
            [a["receiver"], b["receiver"]] == [0, n - 1]
            and a["active_sha256"] == b["active_sha256"]
            and all(
                x["last_repair"] == info["passes"]
                and x["seal"] == x["last_receipt"] + 1
                for x in (a, b)
            ),
            "unverified receiver",
        )
        require(
            len(bytes.fromhex(archive[law]["manifest_sha256"])) == 32
            and all(
                archive[law]["files"][p]["sha256"] == manifest["files"][law][p]
                for p in ("home.json", "pass.npz", "versions.npz")
            ),
            "release binding",
        )
    require(
        all(
            archive["spindle"]["files"][k] == archive["loom"]["files"][k]
            for k in ("home.json", "pass.npz")
        ),
        "different common fields",
    )


class Localized:
    """Use one instance for one native.opening. Call finish only after feed succeeds."""

    def __init__(self, info, C=None):
        from model.candidate_laws.unison_weave.continuity import endpoints

        self.info = info
        self.seen = 0
        L = info["level"]
        T = info["passes"]
        n = len(info["faces"])
        require(
            3 <= L <= 6 and n == 20 * 4**L and info["seed"] - L in BOOKINGS,
            "wrong panel",
        )
        self.issue = None
        self.load = np.asarray(info["initial_loads"], dtype=int)
        require(
            self.load.shape == (n,) and np.all((self.load >= 0) & (self.load <= 2)),
            "invalid opening loads",
        )
        if (
            T < PREFIX
            or not valid_flags(info["stop_flags"], T)
            or self.load.min() != 0
            or self.load.max() != 2
        ):
            self.issue = "short or inactive booking"
            return
        if C is None:
            C, _ = full_modes.oriented(info)
        slots, pol = endpoints(info)
        D = full_modes.divergence(slots, pol)
        require(
            C.shape == (3 * n // 2, n // 2 + 2) and (D @ C).nnz == 0, "boundary failure"
        )
        self.lower, self.upper = [
            np.flatnonzero(pol.ravel() == s)[np.argsort(slots[pol == s])]
            for s in (1, -1)
        ]
        self.layout = Layout(C, L)
        self.current = np.zeros(len(self.lower), dtype=np.int64)
        self.source = []
        self.data = {
            d: dict(
                first=np.empty(len(j)),
                C=np.empty((len(j), 17)),
                O=np.empty((len(j), 17)),
            )
            for d, j in self.layout.ids.items()
        }

    def observe(self, start, rows):
        """Native callback. Suffix rows need verification by feed but no scoring."""
        if self.issue or self.seen >= PREFIX:
            return
        require(start == self.seen, "missing, repeated or reordered prefix")
        count = min(len(rows["flag"]), PREFIX - start)
        require(count > 0, "empty batch")
        for j in range(count):
            i = start + j
            flag = rows["flag"][j]
            if flag != self.info["stop_flags"][i + 1] or (
                i + 1 < self.info["passes"] and flag != 3
            ):
                self.issue = "inactive or inconsistent label"
                return
            codes, lo, hi, close = (rows[k][j] for k in ("codes", "lo", "hi", "close"))
            require(
                codes.shape == (len(self.load), 3)
                and codes.dtype == np.uint8
                and codes.max() <= 80
                and all(
                    x.shape == self.current.shape
                    and x.dtype == np.float64
                    and np.isfinite(x).all()
                    for x in (lo, hi, close)
                )
                and not (lo == hi).any(),
                "bad active meters",
            )
            old, now = codes // 27, codes // 3 % 3
            require(
                np.array_equal(old[:, 0], self.load)
                and np.array_equal(old[:, 1:], now[:, :2]),
                "slot discontinuity",
            )
            self.load = now[:, 2].copy()
            observed_flag = int(np.any(self.load == 0)) + 2 * int(
                np.any(self.load == 2)
            )
            if observed_flag != flag:
                self.issue = "inactive contact census"
                return
            low = codes.ravel()[self.lower].astype(int)
            p, q, r, s = (low // k % 3 for k in (27, 9, 3, 1))
            require(
                np.array_equal(codes.ravel()[self.upper], 27 * q + 9 * p + 3 * s + r)
                and np.array_equal(p + q, r + s)
                and np.array_equal(r, (p + q + (lo > hi)) // 2),
                "unmatched endpoints or wrong assignment",
            )
            if i < 2:
                self.source.append((np.where(lo > hi, 1, -1), (p + q) % 2 == 0))
            prev = (lo + hi) / 2 - self.current
            self.current += r - p
            for d, F in self.layout.circle.items():
                sample = self.data[d]
                if i == 0:
                    sample["first"][:] = F.T @ prev
                else:
                    sample["O"][:, i - 1] = F.T @ prev
                if i < 17:
                    sample["C"][:, i] = F.T @ (close - self.current)
            self.seen += 1

    def _statistics(self):
        if self.issue or self.seen < PREFIX:
            return dict(status="unresolved", reason=self.issue or "incomplete prefix")
        stats = {}
        for d, v in self.data.items():
            stats[d] = reduce_panel(
                self.layout, d, self.source, v["first"], v["C"], v["O"]
            )
        if any(
            not stats[d][s]["sources"]
            or stats[d][s]["a2"] == 0
            or stats[d][s]["ca2"] == 0
            for d in DIST
            for s in SOURCES
        ):
            return dict(
                status="unresolved", reason="no exposure or zero design", stats=stats
            )
        return dict(status="ready", stats=stats)

    def finish(self, manifest):
        verify_receipt(self.info, manifest)
        return signed(
            dict(
                self._statistics(),
                reader=versions(),
                release=RELEASE,
                sphere=manifest["sphere"],
                level=manifest["level"],
                seed=manifest["seed"],
                writes=manifest["writes"],
                receipts=manifest["receipts"],
                archive=manifest["archive"],
                records_sha256=manifest["records_sha256"],
            )
        )


def template(rows):
    result = {}
    for d in DIST:
        x = [row["stats"][d]["first"] for row in rows]
        num = sum(np.asarray(item["meters"]["mean"]["S"]) for item in x)
        den = sum(item["a2"] for item in x)
        require(den > 0 and num.shape == (17,), "insufficient training rows")
        b = num / den
        result[d] = dict(
            numerator=num.tolist(),
            denominator=den,
            b=b.tolist(),
            h=((b[:-2] + b[1:-1] + b[2:]) / 3).tolist(),
        )
    return result


def centered(x):
    return x - x.mean()


def directions(profiles, d):
    h = np.asarray(profiles[d]["h"])
    other = np.asarray(profiles["far" if d == "near" else "near"]["h"])
    require(
        h.shape == other.shape == (15,) and np.isfinite([h, other]).all(),
        "bad forecast",
    )
    u = centered(h[1:-1])
    length = np.linalg.norm(u)
    tol = 128 * np.finfo(float).eps
    if length <= tol * np.linalg.norm(h):
        return dict.fromkeys(RIVALS)
    out = dict(signal=u)
    for key, raw in zip(RIVALS[1:], (h[:-2], h[2:], other[1:-1]), strict=True):
        v = centered(raw)
        norm = np.linalg.norm(v)
        if norm <= tol * np.linalg.norm(raw):
            out[key] = None
            continue
        w = centered(u - v * ((v @ u) / (v @ v)))
        out[key] = None if np.linalg.norm(w) <= tol * length else w
    return out


def forecast(rows, profiles):
    """No target meter, projected score or outcome used in detector power."""
    out = {}
    for d in DIST:
        a2 = sum(row["stats"][d]["first"]["a2"] for row in rows)
        ca2 = sum(row["stats"][d]["first"]["ca2"] for row in rows)
        w = directions(profiles, d)
        cell = out[d] = dict(a2=a2, ca2=ca2, contrasts={})
        for name, weight in w.items():
            if weight is None or not (a2 > 0 and ca2 > 0):
                cell["contrasts"][name] = None
                continue
            root = np.linalg.norm(weight)
            expected = {
                k: float(a2 * root / math.sqrt(v * ca2)) for k, v in METERS.items()
            }
            cell["contrasts"][name] = dict(
                w=weight.tolist(),
                fraction=float(root / np.linalg.norm(w["signal"])),
                expected_z=expected,
                probability_over_cut={
                    k: 0.5 * math.erfc((CUT - z) / math.sqrt(2))
                    for k, z in expected.items()
                },
            )
    return out


def zscore(num, var):
    return float(num / math.sqrt(var)) if var > 0 else None


def passed(z):
    return z is not None and z >= CUT


def clear(z):
    return z is not None and abs(z) < CUT


def test_stat(rows, d, meter, w, source):
    if w is None:
        return None
    S, V, U, scale = 0.0, 0.0, 0.0, 0.0
    for row in rows:
        item = row["stats"][d][source]
        value = item["meters"][meter]
        S += float(np.asarray(value["S"])[SL] @ w)
        W = np.asarray(value["W"])
        if W.size:
            V += square(W @ w)
            scale += square(W) * square(w)
        U += item["ca2"] * METERS[meter] * square(w)
    return dict(
        S=S,
        V=V,
        sign_z=zscore(S, V) if V > (128 * np.finfo(float).eps) ** 2 * scale else None,
        **(dict(meter_variance=U, meter_z=zscore(S, U)) if source == "first" else {}),
    )


def evaluate(rows, profiles):
    if not rows or any(row["status"] != "ready" for row in rows):
        return dict(status="unresolved", reason="incomplete selection")
    out = {}
    blanks = []
    signal = []
    timing = []
    for d in DIST:
        out[d] = dict(
            blank={},
            meters={},
            exposure={
                s: sum(r["stats"][d][s]["sources"] for r in rows) for s in SOURCES
            },
        )
        for name in rows[0]["stats"][d]["blanks"]:
            values = [r["stats"][d]["blanks"][name] for r in rows]
            z = zscore(sum(x["S"] for x in values), sum(x["V"] for x in values))
            out[d]["blank"][name] = z
            blanks.append(z)
        for meter in METERS:
            arm = out[d]["meters"][meter] = {}
            for key, w in directions(profiles, d).items():
                first = test_stat(rows, d, meter, w, "first")
                second = test_stat(rows, d, meter, w, "second")
                arm[key] = dict(first=first, second=second)
                blanks.append(second["sign_z"] if second else None)
                if meter == "mean" and key == "signal":
                    signal.extend(
                        [first["sign_z"], first["meter_z"]] if first else [None, None]
                    )
                if meter != "mean" and key != "signal":
                    timing.extend(
                        [first["sign_z"], first["meter_z"]] if first else [None, None]
                    )
    require(
        len(blanks) == 28 and len(signal) == 4 and len(timing) == 24,
        "missing comparison",
    )
    bad = any(z is not None and not clear(z) for z in blanks)
    missing = any(x is None for x in blanks + signal + timing)
    status = "failed blank" if bad else ("unresolved" if missing else "scored")
    return dict(
        status=status,
        panels=out,
        blanks_clear=all(map(clear, blanks)),
        signal=all(map(clear, blanks)) and all(map(passed, signal)),
        temporal=status == "scored" and all(map(passed, signal + timing)),
    )


def expected_keys(levels):
    return [f"L{n}-{n + i}" for n in levels for i in BOOKINGS]


def roster(packets, levels):
    keys = expected_keys(levels)
    require(set(packets) <= set(keys), "wrong roster")
    found = [key for key in keys if key in packets]
    rows = [checked(packets[k]) for k in found]
    for key, row in zip(found, rows, strict=True):
        require(
            row["sphere"] == key == f"L{row['level']}-{row['seed']}"
            and row["reader"] == versions()
            and row["release"] == RELEASE,
            "changed study",
        )
    return rows


def pins(packets):
    return {k: x["sha256"] for k, x in packets.items()}


def train(packets):
    rows = roster(packets, (3, 4, 5))
    out = dict(reader=versions(), development=pins(packets), cut=CUT)
    if len(rows) != 12 or any(r["status"] != "ready" for r in rows):
        return signed(
            dict(out, status="unresolved", reason="insufficient development starts")
        )
    profiles = template(rows)
    leave_out = {}
    for r in rows:
        if r["level"] == 5:
            subset = template([a for a in rows if a["sphere"] != r["sphere"]])
            leave_out[r["sphere"]] = dict(
                profile=subset, descriptive=evaluate([r], subset)
            )
    return signed(dict(out, status="ready", profile=profiles, leave_one_out=leave_out))


def power(packets, training):
    rows = roster(packets, (6,))
    model = checked(training)
    require(model["reader"] == versions() and model["cut"] == CUT, "changed template")
    out = dict(
        reader=versions(), training=training["sha256"], held=pins(packets), cut=CUT
    )
    if (
        model["status"] != "ready"
        or len(rows) != 4
        or any(r["status"] != "ready" for r in rows)
    ):
        return signed(dict(out, status="unresolved", reason="insufficient starts"))
    profiles = model["profile"]
    return signed(
        dict(
            out,
            status="ready",
            individual={r["sphere"]: forecast([r], profiles) for r in rows},
            pool=forecast(rows, profiles),
        )
    )


def score(packets, training, forecast_packet):
    require(power(packets, training) == forecast_packet, "changed forecast")
    base = dict(
        reader=versions(),
        training=training["sha256"],
        forecast=forecast_packet["sha256"],
        held=pins(packets),
        cut=CUT,
    )
    if checked(forecast_packet)["status"] != "ready":
        return signed(dict(base, status="unresolved", reason="insufficient starts"))
    rows = roster(packets, (6,))
    profiles = checked(training)["profile"]
    individual = {row["sphere"]: evaluate([row], profiles) for row in rows}
    pool = evaluate(rows, profiles)
    blanks = all(x["blanks_clear"] for x in (*individual.values(), pool))
    concordant = sum(
        all(
            (
                (x["panels"][d]["meters"]["mean"]["signal"]["first"] or {}).get("S", 0)
                > 0
            )
            for d in DIST
        )
        for x in individual.values()
    )
    replicated = blanks and concordant >= 3 and pool["signal"]
    return signed(
        dict(
            base,
            status="scored" if blanks else "withheld",
            individual=individual,
            pool=pool,
            all_blanks_clear=blanks,
            concordant=concordant,
            replicated=replicated,
            temporal=replicated and pool["temporal"],
        )
    )
