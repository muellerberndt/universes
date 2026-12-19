#!/usr/bin/env python3
"""Collect the excitation records into the site's data files.

    python tools/build_site.py --globe DIR

DIR holds the delivered triangles and settled loads of each sphere, written by
excitations.py --loads-out or tools/globe_export.py. The script reads
records/spindle/*.json and records/loom/*.json (written by excitations.py) and
writes excitations.json (summaries and the size series), lines/<sphere>.json
(every multiplet of one sphere) and globe/L<level>.json (delivered triangles and
settled loads of one level) in the site root. The page loads lines and globes
when a sphere is selected.
"""
import argparse
from collections import Counter
from hashlib import sha256
import json
import math
from pathlib import Path

from excitations import PLANCK_H, PLANCK_TIME, PLAN_SHA, SITE, same_field

LOW = math.pi/6
RHO = (3+5**.5)/2
LOG20 = math.log(20)


def level_of(name):
    return int(name.split('-')[0][1:])


def seed_of(name):
    return int(name.split('-')[1])


def conditional_speed(homes, theta1, theta2):
    """THERMAL.md: v = a sqrt((theta2^2 - theta1^2)/4), a = sqrt(6 sqrt3 F/(16 pi))."""
    a = math.sqrt(6*math.sqrt(3)*homes/(16*math.pi))
    d = theta2**2-theta1**2
    return a, (a*math.sqrt(d/4) if d > 0 else None)


def si(theta):
    f = theta/(2*math.pi*PLANCK_TIME)
    return dict(hz=f, joules=PLANCK_H*f)


def sphere_summary(rec, loom):
    out = dict(sphere=rec['sphere'], level=rec['level'], seed=rec['seed'], homes=rec['homes'],
               corners=rec['corners'], seams=rec['seams'], writes=rec['writes'],
               receipts=[dict(receiver=r['receiver'], active_sha256=r['active_sha256'],
                              last_repair=r['last_repair'], seal=r['seal'])
                         for r in rec['receipts']],
               files=rec['files'], degrees=rec.get('degrees', {}))
    a, b, d = rec['A'], rec['B'], rec['D']
    out['A'] = {k: a.get(k) for k in ('eligible', 'passed', 's_mean', 's_early', 's_late',
                                       'held_z', 'stability_z', 'native_z', 'speed', 'reason')}
    for part in ('early', 'held', 'all'):
        if a.get(part):
            out['A'][part] = a[part]
    lines = []
    for x in b['lines']:
        row = {k: x.get(k) for k in ('multiplet', 'dim', 'k', 'theta', 'theta_scaled', 'period',
                                     'lifetime', 'lifetime_periods', 'signal_over_noise',
                                     'eligible', 'b1', 'b2', 'b3', 'lasting', 'b1_vs_zero',
                                     'b1_vs_persistence', 'b3_memory', 'q', 'r')}
        row.update(si(x['theta']))
        lines.append(row)
    out['B'] = dict(gain=b.get('gain'), s_eff_mean=b['s_eff_mean'], eligible=b['eligible'],
                    present=b['present'], long_lived=b['long_lived'], memory=b['memory'],
                    lasting=b['lasting'], lines=lines,
                    lasting_near_mesh=sum(bool(x['lasting']) and x['k'] >= 2 for x in lines))
    ctl = rec['controls']
    def tally(rows, key):
        return dict(runs=len(rows), total=sum(r.get(key) or 0 for r in rows),
                    eligible=sum(r.get('eligible') or 0 for r in rows))
    out['controls'] = {name: dict(a_passed=sum(r['a_passed'] for r in rows),
                                  present=tally(rows, 'present'), memory=tally(rows, 'memory'),
                                  lasting=tally(rows, 'lasting'))
                       for name, rows in ctl.items()}
    out['C'] = dict(spindle=rec['C'], loom=loom['C'] if loom else None)
    out['D'] = {k: d[k] for k in ('gauss_gain', 'gauss_se', 'gauss_passed', 'defects_initial',
                                  'defects_final', 'strict_repairs', 'last_count_change',
                                  'defects_by_write', 'holes_by_write', 'heaps_by_write')}
    out['series'] = rec['series']
    # Conditional 3+1D speed of the screen wave (Check A), THERMAL.md formula.
    deg = {int(k): v for k, v in rec.get('degrees', {}).items()}
    if a.get('passed') and not control_a(out) and deg.get(0) == 1 and deg.get(1) == 2:
        th1, th2 = lines[0]['theta'], lines[1]['theta']
        radius, v = conditional_speed(rec['homes'], th1, th2)
        out['conditional_3d'] = dict(shell_radius_periods=radius, speed_light_units=v,
                                     theta1=th1, theta2=th2)
    return out


def median_life(lines):
    """Median lifetime in periods over testable lines; None if none or infinite."""
    vals = sorted(math.inf if v['lifetime_periods'] is None else v['lifetime_periods']
                  for v in lines)
    if not vals:
        return None
    n = len(vals)
    m = vals[n//2] if n % 2 else (vals[n//2-1]+vals[n//2])/2
    return None if math.isinf(m) else m


def control_a(row):
    """Check A passes among the shuffled and phase-randomized records; the plan requires none."""
    return sum(row['controls'].get(name, {}).get('a_passed', 0) for name in ('time_shuffle', 'phase_random'))


def level_summary(rows):
    by = {}
    for r in rows:
        by.setdefault(r['level'], []).append(r)
    out = []
    for level, rs in sorted(by.items()):
        def mean(vals):
            vals = [v for v in vals if v is not None]
            return sum(vals)/len(vals) if vals else None
        low = []
        for m in range(8):
            vals = [r['B']['lines'][m] for r in rs if len(r['B']['lines']) > m]
            if vals:
                low.append(dict(multiplet=m, dim=vals[0]['dim'], k_scaled=vals[0]['k']*2**level,
                                theta_scaled=mean([v['theta_scaled'] for v in vals]),
                                lifetime_periods=median_life([v for v in vals if v['eligible']]),
                                signal_over_noise=mean([v['signal_over_noise'] for v in vals]),
                                eligible=sum(bool(v['eligible']) for v in vals),
                                lasting=sum(bool(v['lasting']) for v in vals)))
        counts = {}
        for r in rs:
            for x in r['B']['lines']:
                if x['lasting']:
                    key = (x['multiplet'], x['dim'])
                    counts[key] = counts.get(key, 0)+1
        families = [dict(multiplet=m, dim=dim, seeds=c) for (m, dim), c in sorted(counts.items())
                    if c >= 3]
        sl = [r['controls'].get('short_lived', {}).get('lasting', {}) for r in rs]
        sl_elig = sum(x.get('eligible', 0) for x in sl)
        out.append(dict(
            level=level, spheres=len(rs), homes=rs[0]['homes'],
            families=families, most_seeds=max(counts.values(), default=0),
            short_lived_rate=(sum(x.get('total', 0) for x in sl)/sl_elig) if sl_elig else None,
            lasting_resolved=bool(sl_elig and sum(x.get('total', 0) for x in sl)/sl_elig <= .05),
            writes=[r['writes'] for r in rs],
            a_passed=sum(bool(r['A']['passed']) for r in rs),
            a_controls_passed=sum(control_a(r) for r in rs),
            gain=mean([r['A']['all']['b'] for r in rs if r['A']['passed'] and not control_a(r)]),
            stiffness=mean([r['A']['s_mean'] for r in rs]),
            speed=mean([r['A'].get('speed') for r in rs if r['A']['passed'] and not control_a(r)]),
            eligible=sum(r['B']['eligible'] for r in rs),
            present=sum(r['B']['present'] for r in rs),
            memory=sum(r['B']['memory'] for r in rs),
            lasting=sum(r['B']['lasting'] for r in rs),
            spindle_clock=sum(bool(r['C']['spindle']['spindle_clock']) for r in rs),
            loom_clock=sum(bool(r['C']['loom'] and r['C']['loom']['loom_clock']) for r in rs),
            gauss_passed=sum(bool(r['D']['gauss_passed']) for r in rs),
            low_multiplets=low))
    return out


def globe(folder, names):
    """Delivered triangles of each level in the round chart (supplied), with settled loads.

    Reads the files written by excitations.py --loads-out or tools/globe_export.py."""
    from model.candidate_laws.unison.round_screen.geometry import chart
    meshes = {}
    for name in sorted(names, key=lambda n: (level_of(n), seed_of(n))):
        path = Path(folder)/f'{name}.json'
        if not path.exists():
            print('no globe record for', name)
            continue
        info = json.loads(path.read_text())
        level = str(info['level'])
        if level not in meshes:
            faces = info['faces']
            xyz = chart(faces).xyz
            meshes[level] = dict(xyz=[[round(float(v), 5) for v in p] for p in xyz],
                                 faces=faces, home=0, source=int(faces[0][0]), marker=False,
                                 loads={})
        elif meshes[level]['faces'] != info['faces']:
            raise ValueError('different layouts at one level')
        meshes[level]['loads'][str(seed_of(name))] = info['final_loads']
    return meshes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--globe', type=Path, required=True,
                    help='folder of <sphere>.json files with delivered triangles and loads')
    ap.add_argument('--release', default='')
    ap.add_argument('--spindle-root', type=Path, help='Spindle spheres, for the Loom identity check')
    ap.add_argument('--loom-root', type=Path, help='Loom spheres on the same bookings')
    ap.add_argument('--default', default='', help='sphere shown first')
    ap.add_argument('--pending', default='', help='plain sentence on runs still to come')
    ap.add_argument('--full', type=int, default=4,
                    help='spheres per level; a level with fewer Spindle records stays off the page')
    args = ap.parse_args()
    spindle = {p.stem: json.loads(p.read_text())
               for p in sorted((SITE/'records'/'spindle').glob('L*.json'))}
    loom = {p.stem: json.loads(p.read_text())
            for p in sorted((SITE/'records'/'loom').glob('L*.json'))}
    count = Counter(rec['level'] for rec in spindle.values() if 'A' in rec)
    partial = sorted(level for level, n in count.items() if n < args.full)
    if partial:
        print('left out until complete: Level', ', '.join(f'{level} ({count[level]} of {args.full})'
                                                         for level in partial))
        spindle = {k: v for k, v in spindle.items() if v['level'] not in partial}
        loom = {k: v for k, v in loom.items() if v['level'] not in partial}
    for name, rec in loom.items():
        other = spindle.get(name)
        if other and other['receipts'][0]['active_sha256'] == rec['receipts'][0]['active_sha256']:
            raise ValueError('Spindle and Loom deliveries should differ in their hand signs')
    rows = [sphere_summary(rec, loom.get(name)) for name, rec in spindle.items()
            if 'A' in rec]
    for row in rows:
        row['loom_field_identical'] = spindle[row['sphere']].get('loom_field_identical')
        if args.spindle_root and args.loom_root:
            a, b = args.spindle_root/row['sphere'], args.loom_root/row['sphere']
            if (a/'pass.npz').exists() and (b/'pass.npz').exists():
                row['loom_field_identical'] = same_field(a, b)
        if row['loom_field_identical'] is False:
            print('WARNING: Spindle and Loom field records differ on', row['sphere'])
    rows.sort(key=lambda r: (r['level'], r['seed']))
    plan_versions = sorted({rec['plan_sha256'] for rec in spindle.values()})
    levels = level_summary(rows)
    lines_dir, globe_dir = SITE/'lines', SITE/'globe'
    for folder in (lines_dir, globe_dir):
        folder.mkdir(exist_ok=True)
        for old in folder.glob('*.json'):
            old.unlink()
    for row in rows:
        (lines_dir/f"{row['sphere']}.json").write_text(
            json.dumps(row['B'].pop('lines'), separators=(',', ':'), allow_nan=False)+'\n')
    data = dict(plan_sha256=PLAN_SHA, record_plans=plan_versions, release=args.release,
                planck_time_s=PLANCK_TIME,
                clock=dict(name="hand clock of the receiving home",
                           modular_units_per_write=math.pi/(6*math.log(3)),
                           standing="write count recorded; uniform turn measured (Check C); "
                                    "modular unit calibrated on the supplied reference 3^-G; "
                                    "SI by the declared Planck time per active write"),
                spheres=rows, levels=levels,
                default=args.default, pending=args.pending)
    (SITE/'excitations.json').write_text(json.dumps(data, separators=(',', ':'),
                                                    allow_nan=False)+'\n')
    for level, mesh in globe(args.globe, set(spindle)).items():
        (globe_dir/f'L{level}.json').write_text(json.dumps(mesh, separators=(',', ':'))+'\n')
    digest = sha256((SITE/'excitations.json').read_bytes()).hexdigest()
    print(len(rows), 'spheres', digest)


if __name__ == '__main__':
    main()
