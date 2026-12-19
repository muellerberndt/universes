"""Summarize completed whole-group checks from the release fits.
Run with the same block_checks and reader on PYTHONPATH in the analysis folder.
No replacement scores or changes to the fit. Do not count synthetic starts as data.
"""
from collections import Counter
import json
from pathlib import Path

from block_checks import done_path, read_tile, read_json, tile_binding, require


def check(work, control):
    spec = read_json(work / 'identity.json')
    results = []
    for i, tile in enumerate(spec['tiles']):
        data, _ = read_tile(done_path(work, control, i), control, tile)
        row = data[0]
        lines = row['B']['lines']
        require([x['multiplet'] for x in lines] == list(range(*tile[:2])), 'tile order')
        require(all(x['eligible'] for x in lines), 'ineligible line')
        require(all(x['lasting'] == (x['b1'] and x['b2'] and x['b3'])
                    for x in lines), 'inconsistent classification')
        results.append(row)
    lines = [x for r in results for x in r['B']['lines']]
    require([x['multiplet'] for x in lines] == list(range(10493)), 'wrong pool')
    return dict(
        max_abs_signal_over_noise=max(abs(x['signal_over_noise']) for x in lines),
        checks={k: sum(x[k] for x in lines) for k in ('b1', 'b2', 'b3', 'lasting')},
        guards={k: sum(len(r['guard'][k]) for r in results) for k in ('grid', 'held')},
    ), {(x['multiplet'], x['dim']) for x in lines if x['lasting']}


def main():
    doc = {}
    both = {}
    for name, control in [('measured', 0), ('positive1', 9), ('positive2', 11)]:
        results = {}
        counted = Counter()
        for seed in (1807, 2807, 3807, 41007):
            key = f'L6-{seed}'
            folder = Path('analysis-out') / key / 'fits'
            row, passing = check(folder, control)
            results[key] = dict(row, binding=tile_binding(done_path(folder, control, 0)))
            counted.update(passing)
            if control:
                both.setdefault(key, set()).update(passing)
        doc[name] = dict(spheres=results, support=Counter(counted.values()))
    u = Counter(x for items in both.values() for x in items)
    doc['either_positive_support'] = Counter(u.values())
    print(json.dumps(doc, indent=2, sort_keys=True, allow_nan=False))


if __name__ == '__main__':
    main()
