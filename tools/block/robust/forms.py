"""Response forms for every archived filter setting and all held tests."""

from contextlib import contextmanager
import ctypes
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import numpy as np

from block_checks import ex, ft, require

Q = np.repeat(ex.Q_GRID, len(ex.R_GRID))
R = np.tile(ex.R_GRID, len(ex.Q_GRID))
SOURCE = Path(__file__).with_suffix(".cpp")


@contextmanager
def kernel():
    require(
        len(Q) == 108 and len(R) == 108 and ex.H == 1.0 / 3.0, "wrong filter constants"
    )
    with TemporaryDirectory() as tmp:
        library = Path(tmp) / "forms.so"
        subprocess.run(["c++", *ft.FLAGS, str(SOURCE), "-o", str(library)], check=True)
        dll = ctypes.CDLL(str(library))
        f = ctypes.c_double
        j = ctypes.c_int64
        v = np.ctypeslib.ndpointer(dtype=np.float64, flags=("C_CONTIGUOUS", "ALIGNED"))
        for name, args in [
            ("search", [v, v, v]),
            ("spread_forms", [f, f, v]),
            ("held_forms", [f, f, j, v, v, v]),
            ("synth_forms", [f, f, v]),
        ]:
            fn = getattr(dll, name)
            fn.argtypes = [ctypes.c_int, j, f, f, v, v, v] + args
            fn.restype = None
        yield dll


def sectors(alpha):
    require(np.all(np.diff(alpha) >= -1e-11), "unsorted post-Gram noise")
    # This over-includes nearly equal noise directions. Each target keeps its
    # own alpha even when the difference is below this partition tolerance.
    cuts = np.r_[0, np.flatnonzero(np.diff(alpha) > 1e-10) + 1, len(alpha)]
    return [slice(i, j) for i, j in zip(cuts[:-1], cuts[1:])]


class Forms:
    """c_j + u_j^T H_j u_j for each output axis j of an orthogonal rotation."""

    def __init__(self, m, size):
        self.c = np.zeros((m, size))
        self.H = np.zeros((m, size, size, size))

    def put(self, indices, sector, c, H):
        self.c[:, indices] = c[:, None]
        self.H[:, indices, sector, sector] = ((H + H.transpose(0, 2, 1)) * 0.5)[:, None]

    def subtract(self, sub):
        out = Forms(*self.c.shape)
        out.c[:] = self.c - self.c[sub : sub + 1]
        out.H[:] = self.H - self.H[sub : sub + 1]
        return out

    def evaluate(self, U=None):
        if U is not None:
            return self.c + np.einsum("ajkl,kj,lj->aj", self.H, U, U)
        j = np.arange(self.c.shape[1])
        return self.c + self.H[:, j, j, j]

    def bounds(self, k, blocks):
        """Unpadded lower/upper with fixed post-Gram frequency assignments.

        The mean coefficient within each distinct k has a rank-m projector.
        The difference of each individual coefficient from that mean is
        bounded independently. A shared reference takes the trace exactly.
        """
        require(np.isfinite(self.c).all() and np.isfinite(self.H).all(), "invalid form")
        base = self.c.sum(axis=1)
        low = base.copy()
        high = base.copy()
        for s in blocks:
            A = self.H[:, s, s, s]
            n = s.stop - s.start
            # Use the first assigned k as common reference.
            ref = A[:, k[s] == k[s.start]].mean(axis=1)
            low += np.trace(ref, axis1=1, axis2=2)
            high += np.trace(ref, axis1=1, axis2=2)
            for kval in np.unique(k[s]):
                B = A[:, k[s] == kval]
                count = B.shape[1]
                mean = B.mean(axis=1)
                radius = np.abs(B - mean[:, None]).sum(axis=3).max(axis=2).sum(axis=1)
                low -= radius
                high += radius
                if count < n and kval != k[s.start]:
                    lam = np.linalg.eigvalsh(mean - ref)
                    low += lam[:, :count].sum(axis=1)
                    high += lam[:, -count:].sum(axis=1)
        # Roundoff in subtracting large common coefficients can move an
        # endpoint a few ulps. Include the independently evaluated identity.
        measured = self.evaluate().sum(axis=1)
        return np.minimum(low, measured), np.maximum(high, measured)


def a_windows(t):
    h = t // 2
    # These are the eight deleted sets in each half of Check A. The last
    # early pair crosses to the held data, as in gain_estimate.
    return [
        slice(b[0], b[-1] + 1)
        for times in [np.arange(h), np.arange(h, t - 1)]
        for b in np.array_split(times, 8)
    ]


def powers(G):
    half = len(G) // 2
    diff = np.diff(G, axis=0)
    rows = [G[:half], G[half:], diff[: half - 1], diff[half - 1 :]]
    return np.asarray([x.T @ x for x in rows])


def pooled(s, k, y):
    o, g, c, _ = y
    w = 0.5 * (s[:-1] + s[1:])[:, None] * ex.H * k
    z = w * o[1:]
    dg = np.diff(g, axis=0)
    x = w * c[:-1]
    return np.asarray([v[h].T @ z[h] for v in (dg, x) for h in a_windows(len(g))])


class Responses:
    def __init__(self, dll, d, gain, fit_q=None, short=False):
        self.dll = dll
        self.n = len(d["k"])
        self.T = t = int(d["T"])
        self.k = k = ft.checked(d["k"], (self.n,))
        self.alpha = a = ft.checked(d["alpha"], (self.n,))
        self.blocks = sectors(a)
        self.st = ft.checked(gain * d["s"], (t,))
        self.theta = 2 * np.arcsin(
            np.minimum(1.0, np.sqrt(max(0.0, self.st.mean())) * k / 6)
        )
        self.period = 2 * np.pi / self.theta[0] if self.theta[0] > 0 else np.inf
        self.segment = (
            min(t, int(np.ceil(self.period))) if np.isfinite(self.period) else t
        )
        self.causal = ft.causal_means(self.st)
        self.power = Forms(4, self.n)
        self.pooled = Forms(32, self.n) if fit_q is not None else None
        self.targets = []
        require(
            1 <= self.n <= 24 and t >= 18 and np.all(k > 0) and np.all(a > 0),
            "expected 1..24 mixed columns and at least 18 writes",
        )
        require(
            np.isfinite(self.st).all() and len(self.causal) == t, "invalid stiffness"
        )
        for label in ft.CHANNELS + (("process",) if fit_q is not None else ()):
            ft.checked(d[label], (self.n, t))
        ft.checked(d["x0"], (self.n,))
        if fit_q is not None:
            require(fit_q in Q, "bad synthetic q")
        for s in self.blocks:
            n = s.stop - s.start
            grouped = {}
            for j in range(s.start, s.stop):
                grouped.setdefault((k[j], a[j]), []).append(j)
            for (kval, alpha), indices in grouped.items():
                ratio = k[s] / kval
                y = np.empty((4, t, n))
                for ch, label in enumerate(ft.CHANNELS):
                    y[ch] = d[label][s].T
                    if label == "J" or (fit_q is None and label in ("O", "C")):
                        y[ch] *= ratio
                target = (n, t, kval, alpha, self.st, d["x0"][s] * ratio, y)
                if fit_q is not None:
                    damp = (
                        np.exp(-self.theta[indices[0]] / (2 * np.pi * 0.5))
                        if short
                        else 1.0
                    )
                    dll.synth_forms(
                        *target, fit_q, damp, np.ascontiguousarray(d["process"][s].T)
                    )
                    self.pooled.put(indices, s, np.zeros(32), pooled(d["s"], kval, y))
                self.power.put(indices, s, np.zeros(4), powers(y[1]))
                self.targets.append((s, indices, target))

    def gather(self, name, length, *args):
        result = Forms(length, self.n)
        for s, ids, target in self.targets:
            n = target[0]
            raw = np.zeros((length, 1 + n * n))
            getattr(self.dll, name)(*target, *args, raw)
            require(np.isfinite(raw).all(), "nonfinite " + name)
            result.put(ids, s, raw[:, 0], raw[:, 1:].reshape(length, n, n))
        return result

    def early(self):
        return self.gather("search", 108, Q, R)

    def spread(self, win):
        spread = self.gather("spread_forms", 3, Q[win], R[win])
        spread.c /= self.n
        spread.H /= self.n
        return spread

    def held(self, win, resets):
        ft.checked(resets, (3, 2, 2))
        return self.gather(
            "held_forms", 5, Q[win], R[win], self.segment, self.causal, resets
        )

    def bounds(self, f):
        return np.stack(f.bounds(self.k, self.blocks))

    def rotated(self, U):
        """Test only. Reconstruct actual rotated channels for the reference reader."""
        keys = (*ft.CHANNELS, "x0")
        d = dict(T=self.T, k=self.k, alpha=self.alpha, groups=[np.arange(self.n)])
        d.update({key: np.empty((self.T, self.n)) for key in ft.CHANNELS})
        d["x0"] = np.empty(self.n)
        for s, ids, target in self.targets:
            for key, source in zip(keys, (*target[-1], target[-2])):
                d[key][..., ids] = source @ U[s, ids]
        return d
