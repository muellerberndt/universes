"""Measure the transverse impulse in two independently resolved bands."""

from pathlib import Path
from hashlib import sha256
import numpy as np
from scipy.linalg import cholesky_banded, solve_banded
from scipy.stats import norm, chi2

PLAN = "6f94653607cff9f172ad8091be3ef1f7eb02130a9aa483412776d6c9acfcf949"
TAIL = 0.01 / (40 * 3 * 2 * 5 * 2)
CUT = float(norm.isf(TAIL))


def require(value, why):
    if not value:
        raise ValueError(why)


def whiten(x, sigma_loop):
    n = len(x)
    if n == 1:
        return x / np.sqrt(6 + sigma_loop)
    a = np.full(n + 1, 1.5)
    a[0] = a[-1] = 3.0
    band = np.zeros((2, n))
    band[0] = a[1:] + a[:-1] + sigma_loop
    band[1, :-1] = -a[1:-1]
    lower = cholesky_banded(band, lower=True)
    return solve_banded((1, 0), lower, x)


def panel(data, k, alpha, group, i, j):
    l = slice(i, j)
    O, C, G, J = [data[f][l, group] for f in "OCGJ"]
    if not len(O):
        return dict(df=0, I=0.0, a=0.0, r=0.0, d=0.0, d2=0.0, b=0.0, b2=0.0)
    E = np.vstack([O[0], (O[1:] + C[:-1]) / 2, C[-1]])
    Y = np.diff(E, axis=0) + G * k[group] / 3
    previous = np.zeros_like(J)
    previous[1:] = J[:-1]
    if i:
        previous[0] = data["J"][i - 1, group]
    X = np.stack([Y, J, previous], axis=-1)
    for n, v in enumerate((k[group] ** 2) * alpha[group] / 3):
        X[:, n, :] = whiten(X[:, n, :], v)
    y, x, z = X.reshape(-1, 3).T
    I = x @ x
    diff = x - z
    perp = z - x * ((x @ z) / I) if I > 0 else z.copy()
    return dict(
        df=len(x),
        I=I,
        a=x @ y,
        r=(y - x) @ (y - x),
        d=diff @ (y - z),
        d2=diff @ diff,
        b=perp @ (y - x),
        b2=perp @ perp,
    )


def measure(data, k, alpha):
    require(
        sha256(Path(__file__).with_name("PLAN.md").read_bytes()).hexdigest() == PLAN,
        "changed plan",
    )
    t = len(data["J"])
    require(
        t > 0
        and all(data[f].shape == (t, 8) and np.isfinite(data[f]).all() for f in "OCGJ"),
        "input",
    )
    require(
        len(k) == len(alpha) == 8 and np.all(k > 0) and np.all(alpha > 0), "calibration"
    )
    return {
        band: {
            key: panel(data, k, alpha, group, a, b)
            for key, a, b in [("all", 0, t), ("early", 0, t // 2), ("late", t // 2, t)]
        }
        for band, group in [("dipole", slice(0, 3)), ("quadrupole", slice(3, 8))]
    }


def summarize(measures):
    require(len(measures) in (1, 4), "wrong panel count")

    def title(rows):
        r = {k: sum(a[k] for a in rows) for k in rows[0]}
        df = r["df"]
        require(
            df >= 0
            and min(r[k] for k in ("I", "d2", "b2", "r")) >= 0
            and all(np.isfinite(v) for v in r.values()),
            "invalid numbers",
        )
        if df == 0:
            return None
        p = 2 * min(chi2.cdf(r["r"], df), chi2.sf(r["r"], df))

        def score(k, a):
            return float(a / np.sqrt(r[k])) if r[k] > 1e-20 else None

        z = score("I", r["a"])
        unit = score("I", r["a"] - r["I"])
        check = score("b2", r["b"])
        lag = score("d2", r["d"])
        yes = (
            z is not None
            and z > CUT
            and abs(unit) <= CUT
            and check is not None
            and abs(check) <= CUT
            and p >= 2 * TAIL
        )
        return dict(
            df=df,
            information=r["I"],
            gain=r["a"] / r["I"] if z is not None else None,
            se=score("I", 1),
            zero=z,
            unit=unit,
            control=check,
            delay=lag,
            residual_p=p,
            resolved=bool(yes),
        )

    return {
        band: {
            p: title([m[band][p] for m in measures]) for p in ("all", "early", "late")
        }
        for band in ("dipole", "quadrupole")
    }
