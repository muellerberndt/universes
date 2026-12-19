"""Recompute the control totals and the undamped model's homogeneous gain.

Reads the released reports only. The extra control counts in checks/positive6.json
come from the complete fits before the per-group synthetic rows were discarded.
"""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]


def read(name):
    return json.loads((ROOT / name).read_bytes())


def gain(stiffness, k):
    """Largest singular value in the model's (X,P) coordinates, J = eta = 0."""
    a = d = 1.
    b = c = 0.
    for s in stiffness:
        c -= (1 / 3) * s * k * k * a
        d -= (1 / 3) * s * k * k * b
        a += (1 / 3) * c
        b += (1 / 3) * d
    return float(np.linalg.norm([[a, b], [c, d]], ord=2))


def check_rotations():
    rows = read('checks/replay6.json')
    root = ROOT / 'tools/block/robust'
    ids = set()
    for key in ('L6-1807', 'L6-2807', 'L6-3807', 'L6-41007'):
        audit = read(f'audits/{key}.json')
        for name, expected in audit['code'].items():
            folder = root / 'original' if key != 'L6-41007' and name in ('audit.py', 'bounds.py') else root
            assert sha256((folder / name).read_bytes()).hexdigest() == expected
        assert len(audit['details']) == 10
        for group in audit['details']:
            assert len(group['trials']) == 13
            for t in group['trials']:
                if 'memory_replay' not in t:
                    assert t['decisions'] == t['original']
                    continue
                j, g = t['index'], group['group']
                assert key == 'L6-41007' and j in (9, 11)
                item = f'{j}-{g}'
                assert item not in ids
                ids.add(item)
                line = rows[item]
                encoded = json.dumps(line, sort_keys=True, separators=(',', ':'), allow_nan=False)
                proof = t['memory_replay']
                assert proof['grid_and_line_identical'] and proof['replay_guard']['held'] == [g]
                assert sha256(encoded.encode()).hexdigest() == proof['original_line_sha256']
                assert line['multiplet'] == g and all(line[k] == v for k, v in t['original'].items())
                assert t['decisions'] == dict(b1=True, b2=True, b3=None, lasting=None)
                held = [x for b in t['branches'] for x in b['held']]
                assert all(x['intervals'][2] == [None, None] for x in held)
                bad, = [x['failed_memory_check'] for x in held if 'failed_memory_check' in x]
                v, r = bad['rotation_identity'], bad['original']
                assert r == line['b3_memory']
                a, b = bad['attempted_interval']
                assert (a <= v <= b) == bad['enclosed']
                assert not bad['enclosed'] or abs(v-r) > 1e-8 + 1e-9*abs(r)
    assert ids == set(rows) and len(ids) == 18
    print('Verified the 18 withheld synthetic B3 rotation decisions and original line digests.')


def main():
    check_rotations()
    controls = read('checks/positive6.json')
    levels = {r['level']: r for r in read('excitations.json')['levels']}
    for level in (4, 5, 6):
        n = passed = starts = 0
        totals = Counter()
        for base in (1801, 2801, 3801, 41001):
            name = f'L{level}-{base + level}'
            r = read(f'records/spindle/{name}.json')
            assert r['sphere'] == name and r['loom_field_identical']
            pos = r['controls']['positive']
            assert len(pos) == 2
            n += sum(t['eligible'] for t in pos)
            passed += sum(t['lasting'] for t in pos)
            starts += any(t['lasting'] for t in pos)
            if level != 6:
                continue
            b = r['B']
            assert len(r['multiplets']) == b['eligible'] == len(b['lines']) == 10493
            binding = read(f'audits/{name}.json')['checkpoint_binding']
            for key, row in zip(('measured', 'positive1', 'positive2'), [b, *pos], strict=True):
                extra = controls[key]['spheres'][name]
                assert extra['binding'] == binding
                checks = extra['checks']
                assert row['eligible'] == 10493
                assert [row[x] for x in ('present', 'memory', 'lasting')] == [
                    checks[x] for x in ('b1', 'b3', 'lasting')]
                if key == 'measured':
                    assert checks['b2'] == b['long_lived']
                    assert all(sum(t[flag] for t in b['lines']) == count
                               for flag, count in checks.items())
                    assert max(abs(t['signal_over_noise']) for t in b['lines']) == extra['max_abs_signal_over_noise']
                else:
                    totals.update(checks)
            # The registered nine-write smoother, including padded endpoints.
            s = np.convolve(np.pad(r['series']['stiffness'], 4, mode='edge'),
                            np.ones(9) / 9, mode='valid') * b['gain']
            k = b['lines'][-1]['k']
            assert len(s) == r['writes'] and abs(s.mean() - b['s_eff_mean']) < 1e-12
            print(name, [t['lasting'] for t in pos], 'negative writes', int(sum(s < 0)),
                  'last group k', k, 'gain', gain(s, k), 'constant', gain(np.full_like(s, s.mean()), k))
        assert [passed, n] == levels[level]['positive']
        print('Level', level, passed, '/', n, 'starts with recoveries', starts)
        if level == 6:
            # A necessary condition for meeting the family rule in either trial.
            assert starts < 3 and totals['lasting'] == passed
            print('Positive group trials', dict(totals))


if __name__ == '__main__':
    main()
