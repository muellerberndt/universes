#!/usr/bin/env python3
"""Collect the excitation records into the site's data files.

    python tools/build_site.py [--release NAME] [--full 4]

Reads records/spindle/*.json and records/loom/*.json (written by excitations.py)
and writes, in the site root:

* excitations.json: one summary per sphere and per level, for the selector,
  the analysis lines and the comparison across spheres;
* lines/<sphere>.json: one row per multiplet of that sphere, loaded when the
  sphere is shown. Numbers are rounded to 5 significant digits; the records
  keep full precision.

A level with fewer than --full Spindle records is marked incomplete; line
families (one multiplet lasting on at least three seeds) are only counted on a
complete level.
"""
import argparse
from collections import Counter
from hashlib import sha256
import json
import math

from excitations import PLAN_SHA, PLANCK_TIME, SITE

LOW = 40          # multiplets per level in the size comparison
FAMILY = 3        # seeds of one level on which a multiplet must last
FLAGS = ('eligible', 'b1', 'b2', 'b3', 'lasting')


def sig(x, digits=5):
    if x is None or isinstance(x, (bool, int)):
        return x
    if not math.isfinite(x) or x == 0:
        return None if not math.isfinite(x) else 0
    return float(f'{x:.{digits}g}')


def flags(row):
    return sum(1 << i for i, name in enumerate(FLAGS) if row.get(name))


def control_a(row):
    """Check A passes among the shuffled and phase-randomized records; the plan requires none."""
    return sum(row['controls'][name]['a_passed'] for name in ('time_shuffle', 'phase_random')
               if name in row['controls'])


def sphere_summary(rec, loom):
    a, b, d = rec['A'], rec['B'], rec['D']
    out = dict(sphere=rec['sphere'], level=rec['level'], seed=rec['seed'], homes=rec['homes'],
               writes=rec['writes'], multiplets=len(b['lines']),
               degrees={str(k): v for k, v in rec.get('degrees', {}).items()},
               loom_field_identical=rec.get('loom_field_identical'))
    out['A'] = dict(eligible=a['eligible'], passed=a['passed'], reason=a.get('reason'),
                    s_mean=sig(a['s_mean']), speed=sig(a.get('speed')),
                    held_z=sig(a.get('held_z')), stability_z=sig(a.get('stability_z')),
                    b=sig((a.get('all') or {}).get('b')), b_se=sig((a.get('all') or {}).get('se')),
                    b_early=sig((a.get('early') or {}).get('b')),
                    b_held=sig((a.get('held') or {}).get('b')))
    out['B'] = dict(gain=sig(b.get('gain')), s_eff_mean=sig(b['s_eff_mean']),
                    eligible=b['eligible'], present=b['present'], long_lived=b['long_lived'],
                    memory=b['memory'], lasting=b['lasting'])
    out['controls'] = {}
    for name, rows in rec['controls'].items():
        out['controls'][name] = dict(
            runs=len(rows), a_passed=sum(bool(r['a_passed']) for r in rows),
            eligible=sum(r.get('eligible') or 0 for r in rows),
            present=sum(r.get('present') or 0 for r in rows),
            lasting=sum(r.get('lasting') or 0 for r in rows))
    c = rec['C']
    out['C'] = dict(spindle_clock=c.get('spindle_clock', False), signs=c.get('signs'),
                    angles=[sig(x) for x in c.get('angles') or []],
                    nominal=[sig(x) for x in c.get('nominal_angles') or []],
                    spindle_vs_loom=sig(c.get('spindle_vs_loom')),
                    loom_clock=None if loom is None else loom['C'].get('loom_clock', False),
                    loom_angles=None if loom is None else [sig(x) for x in loom['C'].get('angles') or []],
                    loom_vs_spindle=None if loom is None else sig(-(loom['C'].get('spindle_vs_loom') or 0)))
    out['D'] = dict(gauss_gain=sig(d['gauss_gain']), gauss_se=sig(d['gauss_se']),
                    gauss_passed=d['gauss_passed'], defects_initial=d['defects_initial'],
                    defects_final=d['defects_final'], strict_repairs=d['strict_repairs'],
                    last_count_change=d['last_count_change'])
    lines = [[x['dim'], sig(x['k']), sig(x['theta']), sig(x['lifetime']),
              sig(x['signal_over_noise']), flags(x)] for x in b['lines']]
    return out, dict(cols=['dim', 'k', 'theta', 'tau', 'signal_over_noise', 'flags'],
                     flags=list(FLAGS), rows=lines)


def level_summary(rows, lines, full):
    by = {}
    for r in rows:
        by.setdefault(r['level'], []).append(r)
    out = []
    for level, rs in sorted(by.items()):
        complete = len(rs) >= full
        clean = [r for r in rs if r['A']['passed'] and not control_a(r)]

        def mean(vals):
            vals = [v for v in vals if v is not None]
            return sig(sum(vals)/len(vals)) if vals else None
        low = []
        for m in range(LOW):
            vals = [lines[r['sphere']]['rows'][m][2] for r in rs if len(lines[r['sphere']]['rows']) > m]
            if vals:
                low.append(mean([v*2**level for v in vals]))
        lasting = Counter()
        for r in rs:
            for m, row in enumerate(lines[r['sphere']]['rows']):
                if row[5] & 16:
                    lasting[m, row[0]] += 1
        families = [dict(multiplet=m, dim=dim, seeds=n) for (m, dim), n in sorted(lasting.items()) if n >= FAMILY] \
            if complete else None

        def pooled(name, key):
            ctl = [r['controls'].get(name) for r in rs if r['controls'].get(name)]
            n = sum(c['eligible'] for c in ctl)
            return [sum(c[key] for c in ctl), n]
        out.append(dict(
            level=level, spheres=len(rs), full=full, complete=complete, homes=rs[0]['homes'],
            writes=[min(r['writes'] for r in rs), max(r['writes'] for r in rs)],
            a_eligible=sum(bool(r['A']['eligible']) for r in rs),
            a_passed=sum(bool(r['A']['passed']) for r in rs), a_clean=len(clean),
            a_controls=[sum(control_a(r) for r in rs),
                        sum(r['controls'][n]['runs'] for r in rs for n in ('time_shuffle', 'phase_random')
                            if n in r['controls'])],
            gain=mean([r['A']['b'] for r in clean]), speed=mean([r['A']['speed'] for r in clean]),
            eligible=sum(r['B']['eligible'] for r in rs), present=sum(r['B']['present'] for r in rs),
            long_lived=sum(r['B']['long_lived'] for r in rs), memory=sum(r['B']['memory'] for r in rs),
            lasting=sum(r['B']['lasting'] for r in rs), most_seeds=max(lasting.values(), default=0),
            families=families,
            positive=pooled('positive', 'lasting'), short_lived=pooled('short_lived', 'lasting'),
            shuffled=[pooled('time_shuffle', 'lasting')[0]+pooled('phase_random', 'lasting')[0],
                      pooled('time_shuffle', 'lasting')[1]+pooled('phase_random', 'lasting')[1]],
            spindle_clock=sum(bool(r['C']['spindle_clock']) for r in rs),
            loom_clock=sum(bool(r['C']['loom_clock']) for r in rs),
            loom_read=sum(r['C']['loom_clock'] is not None for r in rs),
            gauss_passed=sum(bool(r['D']['gauss_passed']) for r in rs),
            low_theta_scaled=low))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--release', default='')
    ap.add_argument('--full', type=int, default=4, help='spheres that complete a level')
    ap.add_argument('--pending', default='', help='plain sentence on runs still to come')
    args = ap.parse_args()
    spindle = {p.stem: json.loads(p.read_text())
               for p in sorted((SITE/'records'/'spindle').glob('L*.json'))}
    loom = {p.stem: json.loads(p.read_text())
            for p in sorted((SITE/'records'/'loom').glob('L*.json'))}
    for name, rec in loom.items():
        other = spindle.get(name)
        if other and other['receipts'][0]['active_sha256'] == rec['receipts'][0]['active_sha256']:
            raise ValueError('Spindle and Loom deliveries should differ in their hand signs')
    rows, lines = [], {}
    for name, rec in spindle.items():
        if 'A' not in rec:
            continue
        row, table = sphere_summary(rec, loom.get(name))
        if row['loom_field_identical'] is False:
            print('WARNING: Spindle and Loom field records differ on', name)
        rows.append(row)
        lines[name] = table
    rows.sort(key=lambda r: (r['level'], r['seed']))
    levels = level_summary(rows, lines, args.full)
    for lv in levels:
        if not lv['complete']:
            print(f"Level {lv['level']}: {lv['spheres']} of {args.full} spheres, marked incomplete")
    folder = SITE/'lines'
    folder.mkdir(exist_ok=True)
    for old in folder.glob('*.json'):
        old.unlink()
    for name, table in lines.items():
        (folder/f'{name}.json').write_text(json.dumps(table, separators=(',', ':'), allow_nan=False)+'\n')
    data = dict(plan_sha256=PLAN_SHA, record_plans=sorted({r['plan_sha256'] for r in spindle.values()}),
                release=args.release, planck_time_s=PLANCK_TIME,
                clock=dict(name='hand clock of the receiving home', unit='active write',
                           modular_units_per_write=math.pi/(6*math.log(3))),
                spheres=rows, levels=levels, pending=args.pending)
    (SITE/'excitations.json').write_text(json.dumps(data, separators=(',', ':'), allow_nan=False)+'\n')
    digest = sha256((SITE/'excitations.json').read_bytes()).hexdigest()
    print(len(rows), 'spheres', digest)


if __name__ == '__main__':
    main()
