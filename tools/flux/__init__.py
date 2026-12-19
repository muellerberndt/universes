"""Total signed loop readings on the closed screen, one sealed history at a time."""

from hashlib import sha256
from pathlib import Path
import numpy as np
from scipy.stats import chi2

PLAN = "8ed25b2f1d2129557f50cd37a997fcbcbbeda861a4c744afb30fb4c1b95056fd"
PROFILES = 40
ALPHA = 0.01 / (PROFILES * 2 * 3 * 3)
MIX = np.array([2.0, -3.0]) / np.sqrt(13.0)
BLOCKS = (1, 8, 32)
WEIGHTS = ("integrated", "density")
NAMES = ("central", "linear", "angular")


def check(cond, text):
    if not cond:
        raise ValueError(text)


def design(points, degree, signs):
    x, y, z = points.T
    n = len(x)
    # Same subspaces as real harmonics of degrees zero, one and two.
    h = np.column_stack(
        (np.ones(n), x, y, z, x * y, y * z, x * z, x * x - y * y, 3 * z * z - 1)
    )
    Q = []
    for w in (np.ones(n), degree / 6):
        vec = w * signs
        q, r = np.linalg.qr(h * vec[:, None])
        check(abs(np.diag(r)).min() > 1.0e-6, "rank deficient calibration")
        q *= np.sign(np.diag(r))
        np.testing.assert_allclose(q.T @ q, np.eye(9), atol=1.0e-10)
        np.testing.assert_allclose(q[:, 0], vec / np.linalg.norm(vec), atol=1.0e-12)
        Q.append(q / np.sqrt(3.0))
    return np.column_stack(Q)


def energy(columns, block, angular=True):
    m = len(columns) // block
    df = max(0, m - 1)
    if not df:
        return dict(df=0, central=0.0, linear=0.0, angular=0.0 if angular else None)
    y = columns[: m * block].reshape(m, block, columns.shape[1]).sum(1) / np.sqrt(block)
    y -= y.mean(0)
    Q = y.T @ y

    def minimum(q):
        if df < len(q):
            return 0.0
        value = np.linalg.eigvalsh(q)[0]
        check(value >= -1.0e-8, "negative power")
        return float(max(0, value))

    return dict(
        df=df,
        central=float(MIX @ Q[:2, :2] @ MIX),
        linear=minimum(Q[:2, :2]),
        angular=minimum(Q) if angular else None,
    )


def controls(blank):
    t = np.arange(len(blank))
    one = np.array(blank, copy=True)
    one[:, 0] += 3 * (1 - 2 * (t % 2))
    both = one.copy()
    both[:, 1] += 3 * (1 - 2 * ((t // 2) % 2))
    return [energy(y, 1, False) for y in (blank, one, both)]


class Flux:
    def __init__(self, info, C, signs):
        from model.candidate_laws.unison.round_screen.geometry import chart

        check(
            sha256(Path(__file__).with_name("PLAN.md").read_bytes()).hexdigest()
            == PLAN,
            "changed plan",
        )
        self.key = f"L{info['level']}-{info['seed']}"
        self.t = info["passes"]
        self.n = len(signs)
        self.signs = signs
        check(
            self.n == len(info["faces"]) // 2 + 2
            and C.shape == (3 * len(info["faces"]) // 2, self.n)
            and not np.any(C.sum(1))
            and np.all(np.abs(signs) == 1),
            "unoriented rings",
        )
        degree = np.asarray(abs(C).sum(axis=0)).ravel()
        check(
            (degree == 5).sum() == 12 and np.isin(degree, [5, 6]).all(),
            "wrong corner angles",
        )
        self.proj = design(chart(info["faces"]).xyz, degree, signs)
        self.blank = np.empty((self.t - 1, 2))
        self.columns = np.empty((self.t, 2, 18))
        self.at = 0
        self.last = None

    def observe(self, start, rows):
        rate = rows["rate"]
        count = len(rate)
        stop = start + count
        check(
            self.at == start
            and 0 < count <= 96
            and stop <= self.t
            and rate.shape == (count, self.n, 4),
            "broken stream",
        )
        # Matrix product only on time blocks. Column pairs are real signed readings.
        for j in range(2):
            r = np.ascontiguousarray(rate[:, :, 1 + 2 * j])
            self.columns[start:stop, :, j::2] = (r @ self.proj).reshape(count, 2, 9)

        # The signed sum counts the first and next disjoint sets of n seams.
        # Multiplication by independent corner signs preserves the noise law.
        def totals(value):
            return value[:, : 2 * self.n].reshape(len(value), 2, self.n) @ self.signs

        a = totals(rows["lo"])
        b = totals(rows["hi"])
        c = totals(rows["close"])
        if start:
            self.blank[start - 1] = self.last - (a[0] + b[0]) / 2
        self.blank[start : stop - 1] = c[:-1] - (a[1:] + b[1:]) / 2
        self.last = c[-1].copy()
        self.at = stop

    def finish(self):
        check(
            self.at == self.t
            and np.isfinite(self.columns).all()
            and np.isfinite(self.blank).all(),
            "incomplete readings",
        )
        results = {
            name: {str(b): energy(self.columns[:, i, :], b) for b in BLOCKS}
            for i, name in enumerate(WEIGHTS)
        }
        return dict(
            sphere=self.key,
            writes=self.t,
            plan=PLAN,
            readings=results,
            controls=controls(self.blank / np.sqrt(6 * self.n)),
        )


def tests(raw):
    df = raw["df"]
    out = {}
    for k, p in zip(NAMES, [1, 2, 18]):
        if raw[k] is None:
            continue
        if df < p:
            out[k] = None
            continue
        x = raw[k]
        u = float(chi2.sf(x, df))
        out[k] = dict(power=x / df, p=u, over=u < ALPHA)
    return dict(df=df, cut=float(chi2.isf(ALPHA, df) / df) if df else None, **out)


def pool(rows):
    check(
        1 <= len(rows) <= 4
        and len(set(z["sphere"] for z in rows)) == len(rows)
        and len(set(z["sphere"].split("-")[0] for z in rows)) == 1,
        "wrong pool",
    )
    for row in rows:
        check(row["plan"] == PLAN and row["writes"] > 0, "wrong ledger")
    out = {}
    for name in WEIGHTS:
        out[name] = {}
        for block in map(str, BLOCKS):
            entries = [z["readings"][name][block] for z in rows]
            for z, r in zip(rows, entries, strict=True):
                check(
                    r["df"] == max(0, z["writes"] // int(block) - 1)
                    and 0 <= r["angular"] <= r["linear"] + 1.0e-7
                    and 0 <= r["linear"] <= r["central"] + 1.0e-7
                    and np.isfinite(r["central"]),
                    "invalid power",
                )
            raw = {k: sum(r[k] for r in entries) for k in ("df", *NAMES)}
            table = tests(raw)
            for k, p in zip(NAMES, [1, 2, 18]):
                if all(r["df"] < p for r in entries):
                    table[k] = None
            out[name][block] = table
    return out
