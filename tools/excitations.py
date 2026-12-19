#!/usr/bin/env python3
"""What lasts in what observers record. Implements PLAN.md, frozen 19 Dec 2026.

Every reading comes from the records home 0 holds after delivery
(``unison_dwell.read.receive``), which also checks that the last home
reconstructs the same active history. No simulator state is read.

Usage, from this repository's root:

    python tools/excitations.py SPHERE_FOLDER [...] --law spindle --out records/spindle

Each SPHERE_FOLDER holds home.json, pass.npz and versions.npz of one settled
sphere. The theory repository is found next to this one or via OPH_THEORY.
"""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import sys
import time

import numpy as np
from scipy.linalg import eigh
from scipy.sparse import csr_matrix, issparse

SITE = Path(__file__).resolve().parent.parent
THEORY = Path(os.environ.get('OPH_THEORY', SITE.parent/'reverse-engineering-reality'))
sys.path.insert(0, str(THEORY))

from model.candidate_laws.chime import sphere  # noqa: E402
from model.candidate_laws.unison_dwell.read import receive  # noqa: E402
from model.candidate_laws.unison_loom.balance import design  # noqa: E402
from model.candidate_laws.unison_loom.sweep import oriented  # noqa: E402
from model.candidate_laws.unison_weave.continuity import endpoints  # noqa: E402

H = 1/3            # step per write
ALPHA = 13/25      # loop-report noise factor of the calibrated detector
LOG20 = float(np.log(20))
PLAN_SHA = sha256((SITE/'PLAN.md').read_bytes()).hexdigest()
Q_GRID = np.geomspace(1e-3, 3, 9)
R_GRID = np.array([1, .995, .99, .98, .97, .95, .93, .9, .85, .8, .7, .6])
SMOOTH = 9
RHO = (3+np.sqrt(5))/2
PLANCK_TIME = 5.391247e-44
PLANCK_H = 6.62607015e-34


# ---------------------------------------------------------------- readings

def smooth(x, w=SMOOTH):
    w = min(w, len(x)) | 1
    pad = np.pad(x, (w//2, w//2), mode='edge')
    return np.convolve(pad, np.ones(w)/w, mode='valid')


def multiplets(k2):
    out, i = [], 0
    while i < len(k2):
        j = i
        while j+1 < len(k2) and k2[j+1]-k2[i] <= 1e-7*k2[i]:
            j += 1
        out.append(np.arange(i, j+1))
        i = j+1
    return out


_MODES = {}


def gram_basis(k2, V):
    """Amendment of 19 Dec 2026: inside each multiplet (constant mode excluded),
    rotate the M-orthonormal modes to the basis that diagonalises their Euclidean
    Gram. Works in place and keeps V M-orthonormal."""
    for g in multiplets(k2[1:]):
        if len(g) > 1:
            cols = g+1
            block = V[:, cols]
            V[:, cols] = block@np.linalg.eigh(block.T@block)[1]
    return k2, V


MODES_CACHE = None


def large_mesh(info):
    return len(info['faces'])//2 + 2 >= 32767


def mesh(info):
    # Keep the original implementation at the published small levels.
    if large_mesh(info):
        import full_modes
        return full_modes.oriented(info)
    return oriented(info)


def mode_key(C):
    if not issparse(C):
        return sha256(C.tobytes()).hexdigest()
    h = sha256(b'full-evr-v1')
    for array in (np.asarray(C.shape, dtype='<i8'), C.indptr, C.indices, C.data):
        h.update(array.astype('<i8', copy=False).tobytes())
    return h.hexdigest()


def modes(C, M):
    """Mesh modes, cached for the spheres of one level in a single process, and
    in MODES_CACHE if set, so that processes on one mesh share one solve.

    C has two entries of +-1 per seam, so the sparse product gives the same
    integer matrix C^T C as the dense one, without an integer triple loop."""
    key = mode_key(C)
    if key not in _MODES:
        _MODES.clear()
        path = None if MODES_CACHE is None else Path(MODES_CACHE)/f'{key}.npz'
        if path is not None and path.exists():
            with np.load(path) as z:
                _MODES[key] = z['k2'], z['V']
        else:
            if issparse(C):
                import full_modes
                _MODES[key] = gram_basis(*full_modes.solve(C, M))
            else:
                S = csr_matrix(C)
                _MODES[key] = gram_basis(*eigh((S.T@S).toarray(), np.diag(M)))
            if path is not None:
                path.parent.mkdir(parents=True, exist_ok=True)
                part = path.with_name(f'{key}.{os.getpid()}.npz')
                np.savez(part, k2=_MODES[key][0], V=_MODES[key][1])
                part.replace(path)
    return _MODES[key]


def seam_modes(C, V, k):
    # Bound CSR offsets on 32-bit sparse kernels. Apply both signed entries
    # to every column, in the same order as the single dense output.
    if not issparse(C):
        return (csr_matrix(C)@V)/k
    P = np.empty((C.shape[0], len(k)), dtype=V.dtype)
    for start in range(0, len(k), 1024):
        cols = slice(start, start+1024)
        P[:, cols] = (C @ V[:, cols])/k[cols]
    return P


def observe(folder):
    """Project home 0's delivered reports on the law's own mesh modes."""
    info, tape, signs, receipts = receive(Path(folder))
    loads = info['final_loads']
    if 0 in loads and 2 in loads:
        raise ValueError('not settled')
    C, sgn = mesh(info)
    M = np.asarray(abs(C).sum(axis=0)).ravel()/6
    k2, V = modes(C, M)
    if abs(k2[0]) > 1e-9 or k2[1] < 1e-6:
        raise ValueError('unexpected constant mode')
    k = np.sqrt(k2[1:])
    V = V[:, 1:]
    # Two entries of +-1 per row: each element is one sum of two values, as in the dense product.
    P = seam_modes(C, V, k)
    # Signed transfers on seams, from the shared load tuples.
    slots, side = endpoints(info)
    n, T = len(info['faces']), info['passes']
    code = sphere._codes(info).reshape(len(slots), T, 3).transpose(1, 0, 2).astype(int)
    gain = code//3 % 3 - code//27
    i, pos = np.where(side == 1)
    flux = np.zeros_like(tape['lo'])
    flux[:, slots[i, pos]] = gain[:, i, pos]
    if not np.array_equal(flux[:, slots]*side, gain):
        raise ValueError('unmatched transfers')
    rate = tape['rate']
    z = (2*rate[:, :, 1]-3*rate[:, :, 3])/5
    stiff = ((2/3)*rate[:, :, 0]+1.5*rate[:, :, 2]).mean(axis=1)/5
    groups = multiplets(k2[1:])
    group_of = np.empty(len(k), int)
    for i, g in enumerate(groups):
        group_of[g] = i
    return dict(
        key=Path(folder).name, info=info, tape=tape, signs=signs, receipts=receipts,
        level=info['level'], homes=n, corners=len(M), seams=C.shape[0], T=T,
        k=k, groups=groups, group_of=group_of, V=V, M=M,
        alpha=ALPHA*np.einsum('ij,ij->j', V, V),
        O=((tape['lo']+tape['hi'])/2)@P, G=(z*sgn)@V, C=tape['close']@P, J=flux@P,
        x0=np.sqrt(1/3)*(tape['lo'][0]-tape['hi'][0])/2@P,
        s_raw=stiff, s=smooth(stiff), flux=flux, code=code)


def degree_labels(d):
    """Label multiplets 0 and 1 as l = 1 and 2 (round chart, supplied)."""
    return {0: 1, 1: 2} if len(d['groups']) > 1 and len(d['groups'][0]) == 3 \
        and len(d['groups'][1]) == 5 else {}


# ---------------------------------------------------------------- check A

def gain_estimate(d, ts):
    ts = np.asarray([t for t in ts if t+1 < d['T']])
    if len(ts) < 8:
        return None
    k, G, O, C = d['k'], d['G'], d['O'], d['C']
    w = 0.5*(d['s'][ts]+d['s'][ts+1])[:, None]*H*k
    dG, x, z = G[ts+1]-G[ts], w*C[ts], w*O[ts+1]
    b = (dG*z).sum()/(x*z).sum()
    parts = []
    for block in np.array_split(np.arange(len(ts)), 8):
        keep = np.ones(len(ts), bool)
        keep[block] = False
        parts.append((dG[keep]*z[keep]).sum()/(x[keep]*z[keep]).sum())
    parts = np.array(parts)
    se = float(np.sqrt(7/8*((parts-parts.mean())**2).sum()))
    return dict(b=float(b), se=se, writes=int(len(ts)+1))


def check_a(d):
    T, half = d['T'], d['T']//2
    out = dict(writes=T, eligible=T >= 16, s_mean=float(d['s_raw'].mean()),
               s_early=float(d['s_raw'][:half].mean()), s_late=float(d['s_raw'][half:].mean()))
    if not out['eligible']:
        out.update(passed=False, reason='fewer than 16 writes')
        return out
    early, late, full = (gain_estimate(d, r) for r in (range(half), range(half, T), range(T)))
    out.update(early=early, held=late, all=full)
    if early is None or late is None:
        out.update(passed=False, reason='too few writes in a half')
        return out
    z_held = late['b']/late['se'] if late['se'] > 0 else 0.
    diff = abs(late['b']-early['b'])/np.hypot(late['se'], early['se'])
    native = abs(late['b']-1/out['s_late'])/late['se']
    out.update(held_z=float(z_held), stability_z=float(diff), native_z=float(native),
               passed=bool(z_held >= 5 and diff <= 3),
               speed=float(np.sqrt(max(full['b'], 0)*out['s_mean'])))
    return out


# ---------------------------------------------------------------- check B

def transition(r, st, k):
    n = len(k)
    F = np.zeros((n, 2, 3))
    F[:, 0, 0] = r*(1-H*H*st*k*k)
    F[:, 0, 1] = r*H
    F[:, 0, 2] = -H*H*k
    F[:, 1, 0] = -r*H*st*k*k
    F[:, 1, 1] = r
    F[:, 1, 2] = -H*k
    return F


def observe_p(m, S, y, var):
    """Condition on a reading of P with the given noise variance."""
    v = S[:, 1, 1]+var
    K = S[:, :, 1]/v[:, None]
    m = m+K*(y-m[:, 1])[:, None]
    S = S-K[:, :, None]*S[:, 1, None, :]
    return m, S


def kalman(d, seff, q, r, keep=None, stop=None, total=False):
    """Loop-report log predictive density per write and mode, all detectors used.

    With keep = h, also return the states at the start of every write t >= h
    and the spread of the states over writes t < h (mean outer product of the
    centred filtered means plus the mean filter covariance). With stop = s, only
    writes t < s are filtered; the filter is causal, so they are unchanged. With
    total, return the sum over writes, added row by row in write order as
    numpy's sum over the first axis does, without keeping every write.
    """
    k, a3 = d['k'], 3*d['alpha']
    n, T = len(k), d['T'] if stop is None else stop
    q = np.broadcast_to(q, (n,)).astype(float)
    r = np.broadcast_to(r, (n,)).astype(float)
    m = np.zeros((n, 2))
    m[:, 0] = d['x0']
    S = np.zeros((n, 2, 2))
    S[:, 0, 0] = 1.
    out = np.empty((1 if total else T, n))
    states = []
    sums = [np.zeros((n, 2)), np.zeros((n, 2, 2)), np.zeros((n, 2, 2))]
    for t in range(T):
        if keep is not None:
            if t >= keep:
                states.append((m.copy(), S.copy()))
            else:
                sums[0] += m
                sums[1] += m[:, :, None]*m[:, None, :]
                sums[2] += S
        m, S = observe_p(m, S, d['O'][t], 3.)
        A = np.concatenate([m, np.zeros((n, 1))], axis=1)
        SA = np.zeros((n, 3, 3))
        SA[:, :2, :2] = S
        SA[:, 2, 2] = q
        st = seff[t]
        Hg = np.zeros((n, 3))
        Hg[:, 0], Hg[:, 2] = st*k, 1
        mu = (Hg*A).sum(1)
        SH = (SA @ Hg[:, :, None])[:, :, 0]
        var = (SH*Hg).sum(1)+a3
        res = d['G'][t]-mu
        row = -0.5*(np.log(2*np.pi*var)+res*res/var)
        if not total:
            out[t] = row
        elif t == 0:
            out[0] = row
        else:
            out[0] += row
        A = A+SH*(res/var)[:, None]
        SA = SA-SH[:, :, None]*SH[:, None, :]/var[:, None, None]
        F = transition(r, st, k)
        m = (F @ A[:, :, None])[:, :, 0]
        m[:, 0] += H*d['J'][t]
        m[:, 1] += d['J'][t]
        S = F @ SA @ F.transpose(0, 2, 1)
        m, S = observe_p(m, S, d['C'][t], 3.)
    if keep is None:
        return out
    mean = sums[0]/keep
    spread = sums[1]/keep-mean[:, :, None]*mean[:, None, :]+sums[2]/keep
    return out, states, spread


def memory_scores(d, seff, q, r, seg, half, states, spread):
    """B3 for all modes at once. Each mode restarts every seg[mode] writes from half.

    At each restart the carried forecast takes the filtered state at that write,
    the reset forecast takes mean zero and the early spread. Both use the
    stiffness frozen at its causal mean and update on the mode's own loop
    reports only, which gives the joint density of the segment's reports.
    Returns the per-mode log densities (carried, reset) summed over held writes.
    """
    k, a3, T = d['k'], 3*d['alpha'], d['T']
    n = len(k)
    total = {'carried': np.zeros(n), 'reset': np.zeros(n)}
    state = {'carried': [np.zeros((n, 2)), np.zeros((n, 2, 2))],
             'reset': [np.zeros((n, 2)), np.zeros((n, 2, 2))]}
    st = np.zeros(n)
    for t in range(half, T):
        start = (t-half) % seg == 0
        if start.any():
            m_t, S_t = states[t-half]
            state['carried'][0][start], state['carried'][1][start] = m_t[start], S_t[start]
            state['reset'][0][start], state['reset'][1][start] = 0., spread[start]
            st[start] = seff[max(0, t-SMOOTH):t].mean()
        for name, (m, S) in state.items():
            A = np.concatenate([m, np.zeros((n, 1))], axis=1)
            SA = np.zeros((n, 3, 3))
            SA[:, :2, :2] = S
            SA[:, 2, 2] = q
            Hg = np.zeros((n, 3))
            Hg[:, 0], Hg[:, 2] = st*k, 1
            SH = (SA @ Hg[:, :, None])[:, :, 0]
            var = (SH*Hg).sum(1)+a3
            res = d['G'][t]-(Hg*A).sum(1)
            total[name] += -0.5*(np.log(2*np.pi*var)+res*res/var)
            A = A+SH*(res/var)[:, None]
            SA = SA-SH[:, :, None]*SH[:, None, :]/var[:, None, None]
            F = transition(r, st, k)
            m = (F @ A[:, :, None])[:, :, 0]
            m[:, 0] += H*d['J'][t]
            m[:, 1] += d['J'][t]
            state[name] = [m, F @ SA @ F.transpose(0, 2, 1)]
    return total['carried'], total['reset']


WORKERS = 1
HELD_WORKERS = None
_SHARED = {}


def _grid_task(task):
    j, q, r = task
    d, seff, half = _SHARED['jobs'][j]
    return kalman(d, seff, q, r, stop=half, total=True)[0]


def _pool_map(fn, items, workers):
    """Map in forked workers on Linux if asked, else in order in this process."""
    if workers > 1 and len(items) > 1:
        import multiprocessing
        with multiprocessing.get_context('fork').Pool(min(workers, len(items))) as pool:
            return pool.map(fn, items, chunksize=1)
    return [fn(x) for x in items]


def grid_many(jobs):
    """Early log likelihood per mode at every (q, r), for each (record, seff, half) job."""
    tasks = [(j, q, r) for j in range(len(jobs)) for q in Q_GRID for r in R_GRID]
    _SHARED['jobs'] = jobs
    try:
        rows = _pool_map(_grid_task, tasks, WORKERS)
    finally:
        _SHARED.clear()
    size = len(Q_GRID)*len(R_GRID)
    return [np.array(rows[j*size:(j+1)*size]).reshape(len(Q_GRID), len(R_GRID), -1)
            for j in range(len(jobs))]


def grid_scores(d, seff, half):
    return grid_many([(d, seff, half)])[0]


def check_b(d, gain, early=None):
    """Per multiplet: fit (q, r) early, then B1, B2 and B3 on held writes."""
    T, half, k = d['T'], d['T']//2, d['k']
    seff = gain*d['s']
    s_mean = float(seff.mean())
    groups = d['groups']
    if early is None:
        early = grid_scores(d, seff, half)
    q_best, r_best = np.empty(len(k)), np.empty(len(k))
    fits = []
    for g in groups:
        score = early[:, :, g].sum(axis=2)
        i, j = np.unravel_index(np.argmax(score), score.shape)
        q_best[g], r_best[g] = Q_GRID[i], R_GRID[j]
        fits.append((Q_GRID[i], R_GRID[j]))
    full, states, spread = kalman(d, seff, q_best, r_best, keep=half)
    for g in groups:
        # Amendment of 19 Dec 2026: the reset spread of a multiplet is its mean over modes.
        spread[g] = spread[g].mean(axis=0)
    G, a3 = d['G'], 3*d['alpha']
    theta = 2*np.arcsin(np.minimum(1., np.sqrt(max(s_mean, 0))*k/6))
    seg = np.full(len(k), T, dtype=int)
    for g in groups:
        if theta[g[0]] > 0:
            seg[g] = min(T, int(np.ceil(2*np.pi/theta[g[0]])))
    carried, reset = memory_scores(d, seff, q_best, r_best, seg, half, states, spread)
    lines = []
    for idx, (g, (q, r)) in enumerate(zip(groups, fits)):
        kk = float(k[g[0]])
        th = float(theta[g[0]])
        period = 2*np.pi/th if th > 0 else np.inf
        life = np.inf if r == 1 else float(-1/np.log(r))
        noise = float(a3[g].mean())
        row = dict(multiplet=idx, dim=len(g), k=kk, theta=th, theta_scaled=th*2**d['level'],
                   period=float(period), q=float(q), r=float(r), lifetime=life,
                   lifetime_periods=float(life/period),
                   signal_over_noise=float(((G[:, g]**2).mean()-noise)/noise),
                   eligible=bool(half >= period and T-half >= period))
        if row['eligible']:
            held = slice(half, None)
            model = float(full[held][:, g].sum())
            v0 = float((G[:half, g]**2).mean())
            zero = float((-0.5*(np.log(2*np.pi*v0)+G[held][:, g]**2/v0)).sum())
            dg = G[1:half, g]-G[:half-1, g]
            vp = float((dg**2).mean())
            pers = float((-0.5*(np.log(2*np.pi*vp)+(G[half:, g]-G[half-1:-1, g])**2/vp)).sum())
            row.update(b1_vs_zero=model-zero, b1_vs_persistence=model-pers,
                       b3_memory=float(carried[g].sum()-reset[g].sum()))
            row['b1'] = bool(row['b1_vs_zero'] >= LOG20 and row['b1_vs_persistence'] >= LOG20)
            row['b2'] = bool(life >= period)
            row['b3'] = bool(row['b3_memory'] >= LOG20)
            row['lasting'] = bool(row['b1'] and row['b2'] and row['b3'])
        lines.append(row)
    eligible = [x for x in lines if x['eligible']]
    return dict(s_eff_mean=s_mean, lines=lines, eligible=len(eligible),
                present=sum(x['b1'] for x in eligible),
                long_lived=sum(x['b2'] for x in eligible),
                memory=sum(x['b3'] for x in eligible),
                lasting=sum(x['lasting'] for x in eligible)), (q_best, r_best)


# ---------------------------------------------------------------- surrogates

def time_shuffle(d, rng):
    order = rng.permutation(d['T'])
    e = dict(d)
    for name in ('O', 'G', 'C', 'J'):
        e[name] = d[name][order]
    e['s_raw'] = d['s_raw'][order]
    e['s'] = smooth(e['s_raw'])
    return e


def phase_randomize(d, rng):
    """One random phase per frequency and multiplet, shared by its modes (amendment of 19 Dec 2026)."""
    e = dict(d)
    f = np.fft.rfft(d['G'], axis=0)
    phase = np.exp(2j*np.pi*rng.random((f.shape[0], len(d['groups']))))
    phase[0] = 1
    if d['T'] % 2 == 0:
        phase[-1] = 1
    e['G'] = np.fft.irfft(f*phase[:, d['group_of']], n=d['T'], axis=0)
    return e


DRAW_ROWS = 64


def unit_draws(d, rng):
    """Independent unit normals per mode and write, drawn on the corners and projected:
    u = (sqrt(M) zeta) V has identity covariance in any M-orthonormal basis, so a
    rotation of a multiplet rotates the draws with the data (amendment of 19 Dec 2026)."""
    T, V, root = d['T'], d['V'], np.sqrt(d['M'])
    out = np.empty((T, V.shape[1]))
    for start in range(0, T, DRAW_ROWS):
        rows = min(DRAW_ROWS, T-start)
        out[start:start+rows] = (rng.normal(size=(rows, len(root)))*root)@V
    return out


def synthetic(d, gain, q, rng, lifetime_periods=None):
    """Positive control (r = 1) or short-lived control (lifetime in periods)."""
    e = dict(d)
    k, T = d['k'], d['T']
    seff = gain*d['s']
    if lifetime_periods is None:
        r = np.ones(len(k))
    else:
        theta = 2*np.arcsin(np.minimum(1, np.sqrt(max(seff.mean(), 0))*k/6))
        r = np.exp(-theta/(2*np.pi*lifetime_periods))
    eta, n_open, n_loop, n_close = (unit_draws(d, rng) for _ in range(4))
    x, p = d['x0'].copy(), np.zeros(len(k))
    O, G, C = (np.empty((T, len(k))) for _ in range(3))
    for t in range(T):
        st = seff[t]
        et = eta[t]*np.sqrt(q)
        O[t] = p+n_open[t]*np.sqrt(3)
        force = st*k*x+et
        G[t] = force+n_loop[t]*np.sqrt(3*d['alpha'])
        p, x = (r*(p-H*st*k*k*x)+d['J'][t]-H*k*et,
                r*((1-H*H*st*k*k)*x+H*p)+H*d['J'][t]-H*H*k*et)
        C[t] = p+n_close[t]*np.sqrt(3)
    e.update(O=O, G=G, C=C)
    return e


def model_gain(a):
    """Check A's early gain if positive, else the bare law's stiffness factor."""
    early = a.get('early')
    return early['b'] if early and early['b'] > 0 else 1.0


def run_checks(d, gain=None):
    """Checks A and B. Controls pass the real record's gain so B keeps its model."""
    a = check_a(d)
    b, fitted = check_b(d, model_gain(a) if gain is None else gain)
    return a, b, fitted


def _control_task(j):
    datas, grids, gain = _SHARED['controls']
    return check_b(datas[j], gain, early=grids[j])[0]


def control_checks(datas, gain):
    """run_checks(e, gain) for each control record, with the grids of all records in one
    pool and the held-write tests of all records in a second one. Each record's
    arithmetic is the same as in run_checks."""
    a = [check_a(e) for e in datas]
    grids = grid_many([(e, gain*e['s'], e['T']//2) for e in datas])
    _SHARED['controls'] = (datas, grids, gain)
    try:
        b = _pool_map(_control_task, list(range(len(datas))), HELD_WORKERS or WORKERS)
    finally:
        _SHARED.clear()
    return list(zip(a, b))


def brief(a, b):
    out = dict(a_passed=a['passed'], a_held_b=(a.get('held') or {}).get('b'))
    if b is not None:
        out.update(eligible=b['eligible'], present=b['present'], memory=b['memory'],
                   lasting=b['lasting'])
    return out


# ---------------------------------------------------------------- checks C and D

def check_c(folder, received=None):
    """Check C on the delivered records, read here unless already read by observe()."""
    from model.candidate_laws.unison_spindle import clock
    info, tape, signs = received if received is not None else receive(Path(folder))[:3]
    stop = min(info['passes'], clock.STOP)
    data = clock.design(info, tape['lo'][:stop]-tape['hi'][:stop], signs[:stop])
    if len(data) == 0:
        return dict(signs=0, passed=False, reason='no signs')
    fitted = clock.fit(data)
    nominal = clock.score(data, clock.LOW, clock.RHO*clock.LOW)
    loom = clock.score(data, 0., clock.LOW)
    stopped = clock.score(data, 0., 0.)
    low, high = fitted['angles']
    def near(x, target):
        return abs((x-target+np.pi) % (2*np.pi)-np.pi) <= 0.1
    return dict(signs=int(len(data)), writes=stop, angles=[low, high],
                nominal_angles=[clock.LOW, clock.RHO*clock.LOW],
                spindle_vs_loom=nominal-loom, spindle_vs_stopped=nominal-stopped,
                loom_vs_stopped=loom-stopped,
                spindle_clock=bool(near(low, clock.LOW) and near(high, clock.RHO*clock.LOW)
                                   and nominal-loom >= LOG20 and nominal-stopped >= LOG20),
                loom_clock=bool(loom-nominal >= LOG20 and loom-stopped >= LOG20))


def check_d(d):
    info, T, n = d['info'], d['T'], d['homes']
    code = d['code']
    start, end = code[:, :, 0]//27, code[:, :, -1]//3 % 3
    if not np.array_equal(start[0], info['initial_loads']) \
            or not np.array_equal(end[-1], info['final_loads']):
        raise ValueError('load records disagree')
    shift = np.cumsum(end-start, axis=0)
    if large_mesh(info):
        import full_modes
        div = full_modes.outward_sums(info, d['tape']['close'])
    else:
        D, _ = design(info)
        div = d['tape']['close']@D.T
    x, y = shift.ravel(), div.ravel()
    g = float((x*y).sum()/(x*x).sum())
    se = float('nan')
    if T >= 8:
        parts = []
        for block in np.array_split(np.arange(T), 8):
            keep = np.ones(T, bool)
            keep[block] = False
            xs, ys = shift[keep].ravel(), div[keep].ravel()
            parts.append((xs*ys).sum()/(xs*xs).sum())
        parts = np.array(parts)
        se = float(np.sqrt(7/8*((parts-parts.mean())**2).sum()))
    loads = np.vstack([start[:1], end])
    count = (loads != 1).sum(axis=1)
    changes = np.flatnonzero(np.diff(count))
    holes, heaps = (loads == 0).sum(axis=1), (loads == 2).sum(axis=1)
    return dict(
        gauss_gain=g, gauss_se=se,
        gauss_passed=bool(np.isfinite(se) and abs(g-1) <= 3*se and g >= 5*se),
        defects_initial=int(count[0]), defects_final=int(count[-1]),
        strict_repairs=int(info['strict_repairs']),
        last_count_change=int(changes[-1]+1) if len(changes) else 0,
        defects_by_write=count.tolist(), holes_by_write=holes.tolist(),
        heaps_by_write=heaps.tolist(),
        homes_moving_last_write=int((end[-1] != start[-1]).sum()))


# ---------------------------------------------------------------- driver

def jsonable(x):
    if isinstance(x, dict):
        return {k: jsonable(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [jsonable(v) for v in x]
    if isinstance(x, (np.floating, float)):
        return None if not np.isfinite(x) else float(x)
    if isinstance(x, (np.integer,)):
        return int(x)
    if isinstance(x, np.bool_):
        return bool(x)
    return x


def receipt_digest(folder):
    out = {}
    for name in ('home.json', 'pass.npz', 'versions.npz'):
        h = sha256()
        with (Path(folder)/name).open('rb') as stream:
            for chunk in iter(lambda: stream.read(4 << 20), b''):
                h.update(chunk)
        out[name] = h.hexdigest()
    return out


def same_field(a, b):
    """Byte identity of load, loop and electric records on one booking."""
    ha, hb = (json.loads((Path(f)/'home.json').read_text()) for f in (a, b))
    with np.load(Path(a)/'pass.npz') as za, np.load(Path(b)/'pass.npz') as zb:
        tape = all(za[k].tobytes() == zb[k].tobytes() for k in ('lo', 'hi', 'rate', 'close'))
    return bool(tape and ha['records_sha256'] == hb['records_sha256']
                and ha['final_loads'] == hb['final_loads'])


def export_loads(info, name, out):
    """Delivered triangles and settled loads of one sphere, for the globe on the page."""
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    (out/f'{name}.json').write_text(json.dumps(dict(
        sphere=name, level=int(info['level']), faces=[list(map(int, f)) for f in info['faces']],
        final_loads=[int(x) for x in info['final_loads']]), separators=(',', ':'))+'\n')


def run_sphere(folder, law, controls=4, positives=2, field=True, loom_root=None, loads_out=None, tracks_out=None):
    t0 = time.time()
    def stage(name):
        print(f'  {Path(folder).name} {name} {time.time()-t0:.0f} s', file=sys.stderr, flush=True)
    d = observe(folder)
    stage('observed')
    if loads_out is not None:
        export_loads(d['info'], d['key'], loads_out)
    record = dict(plan_sha256=PLAN_SHA, law=law, sphere=d['key'], level=d['level'],
                  seed=json.loads((Path(folder)/'home.json').read_text())['seed'],
                  homes=d['homes'], corners=d['corners'], seams=d['seams'], writes=d['T'],
                  receipts=d['receipts'], files=receipt_digest(folder),
                  multiplets=[len(g) for g in d['groups']],
                  degrees={str(k): v for k, v in degree_labels(d).items()})
    record['C'] = check_c(folder, (d['info'], d['tape'], d['signs']))
    stage('check C')
    if loom_root is not None:
        other = Path(loom_root)/Path(folder).name
        record['loom_field_identical'] = same_field(folder, other) if other.exists() else None
    if field:
        a, b, fitted = run_checks(d)
        gain = model_gain(a)
        record['A'], record['B'] = a, b
        record['B']['gain'] = gain
        stage('checks A and B')
        record['D'] = check_d(d)
        stage('check D')
        if tracks_out is not None:
            # The independent signed-path comparison uses this exact delivered
            # history before its arrays are released. It never selects a mode.
            from surface_tracks import measure
            if law != 'spindle' or not record.get('loom_field_identical'):
                raise ValueError('paired Spindle and Loom inputs required for the track supplement')
            panel = measure(d['info'], d['tape'], d['receipts'], record)
            path = Path(tracks_out)/(d['key']+'.json')
            path.parent.mkdir(exist_ok=True, parents=True)
            tmp = path.with_suffix('.tmp')
            tmp.write_text(json.dumps(dict(files=record['files'], receipts=d['receipts'],
                                           panel=panel), allow_nan=False)+'\n')
            tmp.replace(path)
            stage('surface tracks')
        # The controls read the projected records only, so the delivered tape,
        # transfers and load codes are released before the control records are drawn.
        for name in ('tape', 'flux', 'code', 'signs'):
            d.pop(name)
        # The checks draw nothing from rng, so the control records are drawn first,
        # in the order time shuffle, phases (per control), then positive, short-lived.
        rng = np.random.default_rng([record['seed'], 783])
        made = []
        for _ in range(controls):
            made.append(('time_shuffle', time_shuffle(d, rng)))
            made.append(('phase_random', phase_randomize(d, rng)))
        for _ in range(positives):
            made.append(('positive', synthetic(d, gain, fitted[0], rng)))
            made.append(('short_lived', synthetic(d, gain, fitted[0], rng, lifetime_periods=0.5)))
        stage('controls drawn')
        ctl = dict(time_shuffle=[], phase_random=[], positive=[], short_lived=[])
        for (name, _), (a_c, b_c) in zip(made, control_checks([e for _, e in made], gain)):
            ctl[name].append(brief(a_c, b_c))
        stage('controls checked')
        del made
        record['controls'] = ctl
        record['series'] = dict(stiffness=d['s_raw'].tolist(),
                                transfer_power=(d['J']**2).sum(axis=1).tolist())
    record['seconds'] = round(time.time()-t0, 1)
    return jsonable(record)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('folders', nargs='+', type=Path)
    ap.add_argument('--law', required=True, choices=['spindle', 'loom'])
    ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--controls', type=int, default=4)
    ap.add_argument('--positives', type=int, default=2)
    ap.add_argument('--loom-root', type=Path,
                    help='folder of the Loom spheres on the same bookings, for the identity check')
    ap.add_argument('--workers', type=int, default=1,
                    help='parallel grid workers (fork, Linux only)')
    ap.add_argument('--held-workers', type=int, default=None,
                    help='cap on processes for the held-write tests of the controls '
                         '(default: --workers); each holds a record\'s filter states')
    ap.add_argument('--modes-cache', type=Path,
                    help='folder where processes on one mesh share its mode solve')
    ap.add_argument('--clock-only', action='store_true',
                    help='Check C only, for records whose field channels match the other law')
    ap.add_argument('--tracks-out', type=Path, help='also test paths on the same paired deliveries')
    ap.add_argument('--loads-out', type=Path,
                    help='also write the delivered triangles and settled loads for the globe')
    args = ap.parse_args()
    global WORKERS, HELD_WORKERS, MODES_CACHE
    WORKERS = args.workers
    HELD_WORKERS = args.held_workers
    MODES_CACHE = args.modes_cache
    args.out.mkdir(parents=True, exist_ok=True)
    for folder in args.folders:
        rec = run_sphere(folder, args.law, args.controls, args.positives,
                         field=not args.clock_only, loom_root=args.loom_root,
                         loads_out=args.loads_out, tracks_out=args.tracks_out)
        path = args.out/f"{rec['sphere']}.json"
        path.write_text(json.dumps(rec, separators=(',', ':'), allow_nan=False)+'\n')
        print(rec['sphere'], rec['writes'], rec['seconds'], 's', flush=True)


if __name__ == '__main__':
    main()
