"""Conservative numerical envelopes, with all rotation-dependent fits retained."""

import numpy as np
from block_checks import ex, require
from .forms import Forms, Q, R, a_windows

ABS = 1e-8
REL = 1e-9
SIGN = np.array([-1.0, 1.0])
B_KEYS = ("b1", "b2", "b3", "lasting")


def same(a, b):
    np.testing.assert_allclose(a, b, atol=ABS, rtol=REL)


def test(value, threshold=ex.LOG20):
    low, high = value
    return True if low >= threshold else False if high < threshold else None


def combine(flags):
    return False if False in flags else None if None in flags else True


def lifetime(r):
    return np.inf if r == 1.0 else -1.0 / np.log(r)


def possible(f, grid, reference=None):
    scores = grid.evaluate()
    baseline = scores.sum(axis=1)
    winner = int(np.argmax(baseline))
    error = None
    if reference is not None:
        same(scores, reference)
        error = float(np.max(abs(scores - reference)))
        reference_totals = reference.sum(axis=1)
        winner = int(np.argmax(reference_totals))
    delta = grid.subtract(winner)
    upper = f.bounds(delta)[1]
    upper += ABS + REL * (abs(baseline) + abs(baseline[winner]))
    require(upper[winner] >= 0, "identity excluded")
    return winner, np.flatnonzero(upper >= 0), np.max(np.delete(upper, winner)), error


def sym(entries):
    a, b, c = entries
    return np.array([[a, b], [b, c]])


def reset_envelope(f, win):
    spread = f.spread(win)
    measured = spread.evaluate().sum(axis=1)
    low, high = f.bounds(spread)
    margin = 1e-10 * (1 + np.max(abs(measured)))
    delta = np.maximum(abs(low - measured), abs(high - measured)) + margin
    radius = np.linalg.norm(sym(delta), np.inf)
    centre = sym(measured)
    require(np.linalg.eigvalsh(centre)[0] >= -margin, "reset spread lost positivity")
    lo = centre - radius * np.eye(2)
    if np.linalg.eigvalsh(lo)[0] <= margin:
        lo = np.zeros((2, 2))
    hi = centre + radius * np.eye(2)
    return np.stack([centre, lo, hi]), radius


def memory_envelope(f, held):
    # P_lo <= reset spread <= P_hi in positive-semidefinite order. For a
    # segment covariance Sigma(P)=Sigma(0)+H P H^T, the negative logdet
    # decreases and the negative residual quadratic increases with P.
    h = Forms(2, f.n)
    h.c[0] = held.c[1] - held.c[3]
    h.H[0] = held.H[1] - held.H[4]
    h.c[1] = held.c[1] - held.c[4]
    h.H[1] = held.H[1] - held.H[3]
    low, high = f.bounds(h)
    return np.array([low[0], high[1]])


def null_score(variance, power, n):
    return 0.5 * (n * np.log(2 * np.pi * variance) + power / variance)


def held_check(f, win, reference=None):
    resets, radius = reset_envelope(f, win)
    held = f.held(win, resets)
    h = f.T // 2
    n_h = (f.T - h) * f.n
    totals = held.evaluate().sum(axis=1)
    model = f.bounds(held)[:, 0]
    powers = f.power.evaluate().sum(axis=1)
    range_power = f.bounds(f.power)
    range_power += SIGN[:, None] * (1e-11 * (1 + abs(powers)))
    nulls = []
    measured = []
    for j, n in ((0, f.n * h), (2, f.n * (h - 1))):
        v = powers[j] / n
        require(v > 0 and np.isfinite(v), "null variance vanished")
        value = totals[0] + null_score(v, powers[j + 1], n_h)
        measured.append(value)
        vl, vh = range_power[:, j] / n
        pl, ph = range_power[:, j + 1]
        if vl <= 0:
            nulls.append(np.array([-np.inf, np.inf]))
        else:
            bound = model + 0.5 * (
                n_h * np.log(2 * np.pi * np.array([vl, vh]))
                + np.array([max(pl, 0) / vh, ph / vl])
            )
            nulls.append(
                bound + SIGN * (ABS + REL * (abs(totals[0]) + abs(value - totals[0])))
            )
    memory = memory_envelope(f, held)
    memory += SIGN * (ABS + REL * (abs(totals[1]) + abs(totals[2])))
    values = np.array([*measured, totals[1] - totals[2]])
    bands = np.stack([*nulls, memory])
    require(
        np.all(bands[:2, 0] <= values[:2]) and np.all(values[:2] <= bands[:2, 1]),
        "identity missing from held intervals",
    )
    life = lifetime(R[win])
    b1 = combine([test(r) for r in nulls])
    b2 = bool(life >= f.period)
    b3 = test(memory)
    flags = dict(b1=b1, b2=b2, b3=b3, lasting=combine([b1, b2, b3]))
    enclosed = bool(memory[0] <= values[2] <= memory[1])
    require(enclosed or reference is not None, "unverified memory interval")
    discrepancy = {}
    if reference is not None:
        same(values[:2], [reference["b1_vs_zero"], reference["b1_vs_persistence"]])
        original = reference["b3_memory"]
        if enclosed and np.isclose(values[2], original, atol=ABS, rtol=REL):
            same(values[2], original)
        else:
            # Only a synthetic trial may request an independent exact replay.
            # The caller must withhold B3 for all fits and branches of this trial.
            require(f.pooled is not None and np.isfinite([original, values[2]]).all(),
                    "memory baseline mismatch")
            discrepancy["failed_memory_check"] = dict(
                rotation_identity=float(values[2]), original=original,
                attempted_interval=memory.tolist(), enclosed=enclosed)
            flags.update(b3=None, lasting=combine([b1, b2, None]))
            bands[2] = [-np.inf, np.inf]
        baseline = dict(
            b1=bool(min(values[:2]) >= ex.LOG20), b2=b2, b3=bool(values[2] >= ex.LOG20)
        )
        baseline["lasting"] = all(baseline.values())
        require(
            all(baseline[k] == reference[k] for k in B_KEYS), "baseline B flags changed"
        )
        require(
            all(v is None or reference[k] == v for k, v in flags.items()),
            "B envelope contradicts identity",
        )
    return dict(
        fit=int(win), spread_radius=radius, intervals=bands.tolist(), flags=flags, **discrepancy
    )


def b_test(f, grid=None, line=None):
    winner, candidates, margin, err = possible(f, f.early(), grid)
    eligible = bool(f.T // 2 >= f.period and f.T - f.T // 2 >= f.period)
    if line is not None:
        require(
            eligible == line["eligible"]
            and line["dim"] == f.n
            and Q[winner] == line["q"]
            and R[winner] == line["r"],
            "identity fit changed",
        )
        same([f.k[0], f.period, f.theta[0]], [line["k"], line["period"], line["theta"]])
        noise = (3 * f.alpha).mean()
        power = f.power.evaluate().sum(axis=1)[:2].sum()
        same((power / (f.n * f.T) - noise) / noise, line["signal_over_noise"])
    held = (
        [held_check(f, int(i), line if i == winner else None) for i in candidates]
        if eligible
        else []
    )
    result = dict(
        winner=winner,
        possible=candidates.tolist(),
        max_rival_advantage=margin,
        max_baseline_error=err,
        eligible=eligible,
        held=held,
    )
    return result


def fixed_flags(branches):
    # A None result indicates a possible crossing or competing fits with
    # different decisions. Eligibility is independent of fitted q and r.
    if not branches[0]["eligible"]:
        return {}
    out = {}
    for key in B_KEYS:
        vals = {x["flags"][key] for b in branches for x in b["held"]}
        out[key] = vals.pop() if len(vals) == 1 else None
    return out


def a_changes(f):
    value = f.pooled.evaluate().sum(axis=1)
    interval = f.bounds(f.pooled)
    envelope = interval + SIGN[:, None] * ((1 + np.max(abs(interval), axis=0)) * 1e-10)
    return value.reshape(2, 16), envelope.reshape(2, 2, 16)


def totals_by_window(terms):
    return np.stack(
        [terms[:, sl].sum(axis=1) for sl in a_windows(terms.shape[1] + 1)], axis=1
    )


def quotient(x):
    if x[0, 1] <= 0 <= x[1, 1]:
        return None
    values = [u / v for u in x[:, 0] for v in x[:, 1]]
    return np.array([min(values), max(values)])


def jackknife(x):
    gain = quotient(x.sum(axis=2))
    ratios = [quotient(np.delete(x, i, axis=2).sum(axis=2)) for i in range(8)]
    if gain is None or any(r is None for r in ratios):
        return None
    r = np.asarray(ratios)
    midpoint = r.mean(axis=1)
    radius = np.linalg.norm(0.5 * (r[:, 1] - r[:, 0]))
    # The centering projector has spectral norm 1.
    norm = np.linalg.norm(midpoint - midpoint.mean())
    se = np.sqrt(7 / 8) * np.maximum(0, norm + SIGN * radius)
    return gain, se


def a_test(terms, shifts, expected):
    value = totals_by_window(terms)
    interval = value[None] + shifts
    interval += SIGN[:, None, None] * (1e-10 * (1 + abs(value)))
    require(
        np.all(interval[0] <= value) and np.all(value <= interval[1]), "A identity lost"
    )
    halves = [jackknife(interval[:, :, sl]) for sl in (slice(0, 8), slice(8, 16))]
    if None in halves:
        return dict(passed=None, reason="denominator interval contains zero")
    (early, se), (late, sl) = halves
    require(late[0] <= expected["a_held_b"] <= late[1], "A held gain lost")
    diff = late - early[::-1]
    max_abs = max(abs(diff))
    min_abs = 0.0 if diff[0] <= 0 <= diff[1] else min(abs(diff))
    strength = late - 5 * sl[::-1]
    stability = 3 * np.hypot(se, sl) - np.array([max_abs, min_abs])
    verdict = combine([test(strength, 0.0), test(stability, 0.0)])
    if sl[0] <= 0 and verdict is True:
        verdict = None
    require(
        verdict is None or verdict == expected["a_passed"],
        "A envelope contradicts identity",
    )
    return dict(
        passed=verdict,
        early=early.tolist(),
        early_se=se.tolist(),
        held=late.tolist(),
        held_se=sl.tolist(),
        strength_margin=strength.tolist(),
        stability_margin=stability.tolist(),
    )
