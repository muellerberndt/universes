#!/usr/bin/env python3
"""Test (b) of the amendment of 19 Dec 2026: two runs of the same records on two machines.

    python tools/compare_records.py REFERENCE_DIR NEW_DIR

Compares every L*.json in NEW_DIR with the file of the same name in
REFERENCE_DIR. Counts, flags, strings and digests must agree exactly; floats are
reported with their largest relative difference. Run times are ignored. Exit
status 1 if any exact field differs.
"""
import json
import math
import sys
from pathlib import Path


def walk(a, b, path, out):
    if isinstance(a, dict) and isinstance(b, dict):
        if a.keys() - {'seconds'} != b.keys() - {'seconds'}:
            out['exact'].append((path, 'keys', sorted(a.keys() ^ b.keys())))
        for k in a.keys() & b.keys():
            if k != 'seconds':
                walk(a[k], b[k], f'{path}.{k}', out)
    elif isinstance(a, list) and isinstance(b, list):
        if len(a) != len(b):
            out['exact'].append((path, 'len', len(a), len(b)))
        for i, (x, y) in enumerate(zip(a, b)):
            walk(x, y, f'{path}[{i}]', out)
    elif isinstance(a, bool) or isinstance(b, bool) or isinstance(a, str) or a is None or b is None:
        if a != b:
            out['exact'].append((path, a, b))
    elif isinstance(a, int) and isinstance(b, int):
        if a != b:
            out['exact'].append((path, a, b))
    else:
        x, y = float(a), float(b)
        out['floats'] += 1
        if x != y:
            out['float_diff'] += 1
            rel = abs(x-y)/max(abs(x), abs(y), 1e-300)
            if rel > out['max_rel'][0]:
                out['max_rel'] = (rel, path, x, y)


def main(ref_dir, new_dir):
    total = dict(exact=[], floats=0, float_diff=0, max_rel=(0, '', 0, 0))
    names = sorted(p.name for p in Path(new_dir).glob('L*.json'))
    for name in names:
        a = json.loads((Path(ref_dir)/name).read_text())
        b = json.loads((Path(new_dir)/name).read_text())
        out = dict(exact=[], floats=0, float_diff=0, max_rel=(0, '', 0, 0))
        walk(a, b, name, out)
        print(name, 'exact differences', len(out['exact']), 'floats', out['floats'],
              'differing', out['float_diff'], 'max rel %.3g' % out['max_rel'][0], out['max_rel'][1])
        for row in out['exact'][:10]:
            print('   ', row)
        total['exact'] += out['exact']
        total['floats'] += out['floats']
        total['float_diff'] += out['float_diff']
        if out['max_rel'][0] > total['max_rel'][0]:
            total['max_rel'] = out['max_rel']
    print('TOTAL', len(names), 'files; exact differences', len(total['exact']), '; floats',
          total['floats'], 'differing', total['float_diff'], 'max rel', total['max_rel'])
    return len(total['exact'])


if __name__ == '__main__':
    sys.exit(1 if main(*sys.argv[1:3]) else 0)
