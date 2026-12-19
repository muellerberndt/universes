"""Home 0 only. No archive, seed, law implementation or remote records."""

import numpy as np
from scipy.stats import chi2, norm

ALPHA = 1 / 24000
Z = float(norm.isf(ALPHA / 2))
GAIN = 1 / 64
PLANE = np.array([[1, 1], [-1, 1], [0, -2]]) / np.sqrt([2, 6])
KEYS = ("home", "face", "neighbors", "peers", "codes", "lo", "hi", "close", "rate")


def require(ok, why):
    if not ok:
        raise ValueError(why)


def forecast(closes, between):
    """Four closing vectors and only the three subsequent known gains."""
    require(
        closes.shape[-2:] == (4, 3) and between.shape == closes.shape[:-2] + (3, 3),
        "need exactly four closes and three gains",
    )
    return -(closes.sum(axis=-2) + np.array([1.0, 2.0, 3.0]) @ between) * (GAIN / 4)


def decode(packet):
    require(set(packet) == set(KEYS) and packet["home"] == 0, "home-only inputs")
    peers, neighbors, face = map(
        np.asarray, (packet["peers"], packet["neighbors"], packet["face"])
    )
    require(
        all(
            a.shape == (3,) and a.dtype.kind in "iu" and len(set(a)) == 3
            for a in [peers, neighbors, face]
        )
        and set(peers) == set(neighbors)
        and min(neighbors) > 0
        and min(face) >= 0,
        "bad owner addresses",
    )
    code = np.asarray(packet["codes"])
    require(
        code.dtype == np.uint8
        and code.ndim == 1
        and code.size % 3 == 0
        and np.all(code < 81),
        "bad contact words",
    )
    T = code.size // 3
    lo, hi, c, r = [np.asarray(packet[k]) for k in ["lo", "hi", "close", "rate"]]
    require(
        all(x.shape == (T, 3) for x in (lo, hi, c))
        and r.shape == (T, 3, 4)
        and all(x.dtype == np.float64 and np.isfinite(x).all() for x in (lo, hi, c, r)),
        "bad owner readings",
    )
    index = (neighbors[:, None] == peers).argmax(1)
    code = code.astype(np.int16).reshape(T, 3)
    require(
        np.array_equal(code.ravel()[1:] // 27, code.ravel()[:-1] // 3 % 3),
        "contact discontinuity",
    )
    words = code[:, index]
    a, b, x, y = (words // base % 3 for base in (27, 9, 3, 1))
    total = a + b
    require(
        np.all(lo != hi)
        and np.array_equal(x + y, total)
        and np.array_equal(x, total // 2 + (total % 2) * (lo > hi)),
        "contact split",
    )
    kick = np.zeros((3, 3))
    for j, corner in enumerate(face):
        first, second = sorted([j, (j - 1) % 3], key=neighbors.__getitem__)
        value = 2 / (5 if corner < 12 else 6)
        kick[first, j], kick[second, j] = -value, value
    impulse = ((2 * r[:, :, 1] - 3 * r[:, :, 3]) / 5) @ kick.T
    return c, x - a, (code == 40).all(axis=1), (lo + hi) / 2, kick, impulse


def axes(cross, left, right):
    for matrix in (left, right):
        low, high = np.linalg.eigvalsh(matrix)
        if low <= 1e-12 * high:
            return None
    white = np.linalg.solve(np.linalg.cholesky(left), cross)
    white = np.linalg.solve(np.linalg.cholesky(right), white.T).T
    powers = np.linalg.svd(white, compute_uv=False) ** 2
    p0, p1 = map(float, [chi2.sf(powers.sum(), 4), chi2.sf(powers[1], 2)])
    return dict(
        contrast=cross.tolist(),
        left=left.tolist(),
        right=right.tolist(),
        powers=powers.tolist(),
        tails=[p0, p1],
        reject_zero=p0 < ALPHA,
        reject_line=p1 < ALPHA,
    )


def meter(contrast, variance, weight, rank):
    gain = 2 * GAIN * contrast - GAIN**2 * weight
    se = float(np.sqrt(variance))
    width = 2 * GAIN * Z * se
    return dict(
        contrast=float(contrast),
        se=se,
        gain=float(gain),
        width=width,
        lower=float(gain - width),
        upper=float(gain + width),
        beats_zero=bool(gain > width) if weight > 0 else None,
        axes=rank,
    )


def panel(w, keep, quiet, f, y, kick, impulse):
    W = np.zeros_like(y)
    W[64:-4] = np.where(keep[:, None], w, 0)
    norm2 = float(np.sum(W * W))
    # Collect each elementary error exactly once before squaring.
    D = -W
    D[4:] += W[:-4]
    S = W.copy()
    for h in (1, 2, 3):
        S[h:] += W[:-h]
    E = M = None
    if np.count_nonzero(keep) >= 2:
        high, low = np.linalg.svd(w[keep] @ PLANE, compute_uv=False)
        if low > max(1e-6 * high, 1e-12 * np.sqrt(norm2)):
            d, s = D @ PLANE, S @ PLANE
            R = kick.T @ PLANE
            E = axes((d.T @ y - s.T @ f) @ PLANE, 3 * (d.T @ d), np.eye(2))
            M = axes(s.T @ impulse @ PLANE, s.T @ s, (39 / 25) * (R.T @ R))
    electric = meter(np.sum(D * y - S * f), 3 * np.sum(D * D), norm2, E)
    magnetic = meter(np.sum(S * impulse), (39 / 25) * np.sum((S @ kick) ** 2), norm2, M)
    return dict(
        quiet=quiet,
        count=int(keep.sum()),
        norm=norm2,
        electric=electric,
        magnetic=magnetic,
        both_gain=(electric["beats_zero"] and magnetic["beats_zero"])
        if norm2 > 0
        else None,
        both_axes=(E["reject_line"] and M["reject_line"]) if E and M else None,
    )


def score(packet):
    close, f, idle, y, kick, impulse = decode(packet)
    t = len(y)
    result = dict(
        writes=t,
        alpha=ALPHA,
        cutoff=Z,
        coefficient=GAIN,
        first=65 if t >= 69 else None,
        last=t - 4 if t >= 69 else None,
        rows=[],
        sample=None,
    )
    if t < 69:
        return result
    starts = np.arange(64, t - 4)
    history = starts[:, None] + np.arange(-4, 0)
    prediction = forecast(close[history], f[history[:, 1:]])
    target = starts[:, None] + np.arange(4)
    valid = idle[target].all(axis=1)
    # One fixed illustration. The later gains are used only to score the change.
    result["sample"] = dict(
        t=65,
        neighbors=np.asarray(packet["neighbors"]).tolist(),
        closes_61_64=close[60:64].tolist(),
        gains_62_64=f[61:64].tolist(),
        forecast_65_68=prediction[0].tolist(),
        quiet=bool(valid[0]),
        transfer_sum_65_68=f[64:68].sum(0).tolist(),
        electric_65_68=(y[68] - y[64] - f[64:68].sum(0)).tolist(),
        magnetic_65_68=impulse[64:68].sum(0).tolist(),
    )
    for quiet in [False, True]:
        keep = valid if quiet else np.ones(len(valid), dtype=bool)
        result["rows"].append(
            panel(prediction / GAIN, keep, quiet, f, y, kick, impulse)
        )
    return result
