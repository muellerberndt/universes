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


def observe(folder):
    """Project home 0's delivered reports on the law's own mesh modes."""
    info, tape, signs, receipts = receive(Path(folder))
    loads = info['final_loads']
    if 0 in loads and 2 in loads:
        raise ValueError('not settled')
    C, sgn = oriented(info)
    M = abs(C).sum(axis=0)/6
    k2, V = eigh(C.T@C, np.diag(M))
    if abs(k2[0]) > 1e-9 or k2[1] < 1e-6:
        raise ValueError('unexpected constant mode')
    k = np.sqrt(k2[1:])
    V = V[:, 1:]
    P = (C@V)/k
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
    return dict(
        key=Path(folder).name, info=info, tape=tape, signs=signs, receipts=receipts,
        level=info['level'], homes=n, corners=len(M), seams=C.shape[0], T=T,
        k=k, groups=multiplets(k2[1:]), alpha=ALPHA*np.einsum('ij,ij->j', V, V),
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


def kalman(d, seff, q, r, keep=False):
    """Loop-report log predictive density per write and mode, all detectors used."""
    k, a3 = d['k'], 3*d['alpha']
    n, T = len(k), d['T']
    q = np.broadcast_to(q, (n,)).astype(float)
    r = np.broadcast_to(r, (n,)).astype(float)
    m = np.zeros((n, 2))
    m[:, 0] = d['x0']
    S = np.zeros((n, 2, 2))
    S[:, 0, 0] = 1.
    out = np.empty((T, n))
    states = []
    for t in range(T):
        if keep:
            states.append((m.copy(), S.copy()))
        m, S = observe_p(m, S, d['O'][t], 3.)
        A = np.concatenate([m, np.zeros((n, 1))], axis=1)
        SA = np.zeros((n, 3, 3))
        SA[:, :2, :2] = S
        SA[:, 2, 2] = q
        st = seff[t]
        Hg = np.zeros((n, 3))
        Hg[:, 0], Hg[:, 2] = st*k, 1
        mu = (Hg*A).sum(1)
        SH = np.einsum('nij,nj->ni', SA, Hg)
        var = (SH*Hg).sum(1)+a3
        res = d['G'][t]-mu
        out[t] = -0.5*(np.log(2*np.pi*var)+res*res/var)
        A = A+SH*(res/var)[:, None]
        SA = SA-SH[:, :, None]*SH[:, None, :]/var[:, None, None]
        F = transition(r, st, k)
        m = np.einsum('nij,nj->ni', F, A)
        m[:, 0] += H*d['J'][t]
        m[:, 1] += d['J'][t]
        S = np.einsum('nij,njk,nlk->nil', F, SA, F)
        m, S = observe_p(m, S, d['C'][t], 3.)
    return (out, states) if keep else out


def forecast(d, sel, m, S, t0, length, st, q, r):
    """Joint log density of loop reports t0..t0+length-1, updating on them only."""
    k, a3 = d['k'][sel], 3*d['alpha'][sel]
    n = len(sel)
    total = 0.
    for t in range(t0, t0+length):
        A = np.concatenate([m, np.zeros((n, 1))], axis=1)
        SA = np.zeros((n, 3, 3))
        SA[:, :2, :2] = S
        SA[:, 2, 2] = q
        Hg = np.zeros((n, 3))
        Hg[:, 0], Hg[:, 2] = st*k, 1
        SH = np.einsum('nij,nj->ni', SA, Hg)
        var = (SH*Hg).sum(1)+a3
        res = d['G'][t, sel]-(Hg*A).sum(1)
        total += float((-0.5*(np.log(2*np.pi*var)+res*res/var)).sum())
        A = A+SH*(res/var)[:, None]
        SA = SA-SH[:, :, None]*SH[:, None, :]/var[:, None, None]
        F = transition(r, st, k)
        m = np.einsum('nij,nj->ni', F, A)
        m[:, 0] += H*d['J'][t, sel]
        m[:, 1] += d['J'][t, sel]
        S = np.einsum('nij,njk,nlk->nil', F, SA, F)
    return total


def check_b(d, gain):
    """Per multiplet: fit (q, r) early, then B1, B2 and B3 on held writes."""
    T, half, k = d['T'], d['T']//2, d['k']
    seff = gain*d['s']
    s_mean = float(seff.mean())
    groups = d['groups']
    early = np.zeros((len(Q_GRID), len(R_GRID), len(k)))
    for i, q in enumerate(Q_GRID):
        for j, r in enumerate(R_GRID):
            early[i, j] = kalman(d, seff, q, r)[:half].sum(axis=0)
    q_best, r_best = np.empty(len(k)), np.empty(len(k))
    fits = []
    for g in groups:
        score = early[:, :, g].sum(axis=2)
        i, j = np.unravel_index(np.argmax(score), score.shape)
        q_best[g], r_best[g] = Q_GRID[i], R_GRID[j]
        fits.append((Q_GRID[i], R_GRID[j]))
    full, states = kalman(d, seff, q_best, r_best, keep=True)
    G, a3 = d['G'], 3*d['alpha']
    lines = []
    for idx, (g, (q, r)) in enumerate(zip(groups, fits)):
        kk = float(k[g[0]])
        theta = float(2*np.arcsin(min(1., np.sqrt(max(s_mean, 0))*kk/6)))
        period = 2*np.pi/theta if theta > 0 else np.inf
        life = np.inf if r == 1 else float(-1/np.log(r))
        noise = float(a3[g].mean())
        row = dict(multiplet=idx, dim=len(g), k=kk, theta=theta, theta_scaled=theta*2**d['level'],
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
            # Reset state: early filtered spread.
            means = np.array([s[0][g] for s in states[:half]])
            covs = np.array([s[1][g] for s in states[:half]])
            spread = np.einsum('tni,tnj->nij', means-means.mean(0), means-means.mean(0))/half \
                + covs.mean(0)
            seg = int(np.ceil(period))
            carried = reset = 0.
            for t0 in range(half, T, seg):
                length = min(seg, T-t0)
                st = float(seff[max(0, t0-SMOOTH):t0].mean())
                m, S = states[t0]
                carried += forecast(d, g, m[g], S[g], t0, length, st, q, r)
                reset += forecast(d, g, np.zeros((len(g), 2)), spread, t0, length, st, q, r)
            row.update(b1_vs_zero=model-zero, b1_vs_persistence=model-pers,
                       b3_memory=carried-reset)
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
    e = dict(d)
    f = np.fft.rfft(d['G'], axis=0)
    phase = np.exp(2j*np.pi*rng.random(f.shape))
    phase[0] = 1
    if d['T'] % 2 == 0:
        phase[-1] = 1
    e['G'] = np.fft.irfft(f*phase, n=d['T'], axis=0)
    return e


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
    x, p = d['x0'].copy(), np.zeros(len(k))
    O, G, C = (np.empty((T, len(k))) for _ in range(3))
    for t in range(T):
        st = seff[t]
        eta = rng.normal(size=len(k))*np.sqrt(q)
        O[t] = p+rng.normal(size=len(k))*np.sqrt(3)
        force = st*k*x+eta
        G[t] = force+rng.normal(size=len(k))*np.sqrt(3*d['alpha'])
        p, x = (r*(p-H*st*k*k*x)+d['J'][t]-H*k*eta,
                r*((1-H*H*st*k*k)*x+H*p)+H*d['J'][t]-H*H*k*eta)
        C[t] = p+rng.normal(size=len(k))*np.sqrt(3)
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


def brief(a, b):
    out = dict(a_passed=a['passed'], a_held_b=(a.get('held') or {}).get('b'))
    if b is not None:
        out.update(eligible=b['eligible'], present=b['present'], memory=b['memory'],
                   lasting=b['lasting'])
    return out


# ---------------------------------------------------------------- checks C and D

def check_c(folder):
    from model.candidate_laws.unison_spindle import clock
    info, tape, signs, _ = receive(Path(folder))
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
    D, _ = design(info)
    code = d['code']
    start, end = code[:, :, 0]//27, code[:, :, -1]//3 % 3
    if not np.array_equal(start[0], info['initial_loads']) \
            or not np.array_equal(end[-1], info['final_loads']):
        raise ValueError('load records disagree')
    shift = np.cumsum(end-start, axis=0)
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
    return {name: sha256((Path(folder)/name).read_bytes()).hexdigest()
            for name in ('home.json', 'pass.npz', 'versions.npz')}


def run_sphere(folder, law, controls=4, positives=2, field=True):
    t0 = time.time()
    d = observe(folder)
    record = dict(plan_sha256=PLAN_SHA, law=law, sphere=d['key'], level=d['level'],
                  seed=json.loads((Path(folder)/'home.json').read_text())['seed'],
                  homes=d['homes'], corners=d['corners'], seams=d['seams'], writes=d['T'],
                  receipts=d['receipts'], files=receipt_digest(folder),
                  multiplets=[len(g) for g in d['groups']],
                  degrees={str(k): v for k, v in degree_labels(d).items()})
    record['C'] = check_c(folder)
    if field:
        a, b, fitted = run_checks(d)
        gain = model_gain(a)
        record['A'], record['B'] = a, b
        record['B']['gain'] = gain
        record['D'] = check_d(d)
        rng = np.random.default_rng([record['seed'], 783])
        ctl = dict(time_shuffle=[], phase_random=[], positive=[], short_lived=[])
        for _ in range(controls):
            ctl['time_shuffle'].append(brief(*run_checks(time_shuffle(d, rng), gain)[:2]))
            ctl['phase_random'].append(brief(*run_checks(phase_randomize(d, rng), gain)[:2]))
        for _ in range(positives):
            syn = synthetic(d, gain, fitted[0], rng)
            ctl['positive'].append(brief(*run_checks(syn, gain)[:2]))
            syn = synthetic(d, gain, fitted[0], rng, lifetime_periods=0.5)
            ctl['short_lived'].append(brief(*run_checks(syn, gain)[:2]))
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
    ap.add_argument('--clock-only', action='store_true',
                    help='Check C only, for records whose field channels match the other law')
    args = ap.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    for folder in args.folders:
        rec = run_sphere(folder, args.law, args.controls, args.positives,
                         field=not args.clock_only)
        path = args.out/f"{rec['sphere']}.json"
        path.write_text(json.dumps(rec, indent=1, allow_nan=False)+'\n')
        print(rec['sphere'], rec['writes'], rec['seconds'], 's', flush=True)


if __name__ == '__main__':
    main()
