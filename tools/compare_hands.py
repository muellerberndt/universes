#!/usr/bin/env python3
"""Compare the active hand answers delivered on pairs of settled preparations.

The two original observer reads and their field identity test are prerequisites.
Read the active hand column of the verified versions journal, with the same
write and home indexing as unison.observer. Never include delivery signs.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path

import numpy as np


def digest(path):
    h = sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(4 << 20), b''):
            h.update(block)
    return h.hexdigest()


def read(records, root, manifest, law, key):
    record = json.loads((records/law/(key+'.json')).read_text())
    run = manifest['runs'][key]
    t, n = run['active_writes'], run['homes']
    receipts = run['receipts']
    if not (manifest['key'] == record['law'] == law and run['settled'] and
            record['sphere'] == key and record['writes'] == t and record['homes'] == n and
            record['receipts'] == receipts and [r['receiver'] for r in receipts] == [0, n-1] and
            all(r['active_sha256'] == run['active_sha256'] and r['seal'] > 0 for r in receipts)):
        raise ValueError(f'{law}/{key} delivery mismatch')
    if law == 'spindle' and record.get('loom_field_identical') is not True:
        raise ValueError(f'{key} has no matching field comparison')
    for name in ('home.json', 'pass.npz', 'versions.npz'):
        if record['files'][name] != run['files'][name]['sha256']:
            raise ValueError(f'{law}/{key}/{name} belongs to another preparation')
    path = root/law/key/'versions.npz'
    if digest(path) != record['files']['versions.npz']:
        raise ValueError(f'{path} digest mismatch')
    with np.load(path, allow_pickle=False) as versions:
        signs = versions['hand'][:t]
        if signs.shape != (t, n) or int(versions['passes'].item()) != t or not np.all(versions['seal'] > 0):
            raise ValueError(f'{path} shape or seal mismatch')
    if (np.count_nonzero(signs) != run['signs'] or
            np.count_nonzero(signs[:52]) != record['C']['signs'] or
            np.max(signs) > 1 or np.min(signs) < -1):
        raise ValueError(f'{path} sign count mismatch')
    return signs


def compare(a, b):
    if a.shape != b.shape:
        raise ValueError('different shapes')
    asked = changed = first = first_changed = 0
    for i in range(0, len(a), 52):
        x, y = a[i:i+52], b[i:i+52]
        if not np.array_equal(x != 0, y != 0):
            raise ValueError('different questions')
        asked += int(np.count_nonzero(x))
        changed += int(np.count_nonzero(x != y))
        if not i:
            first, first_changed = asked, changed
    return dict(signs=asked, different=changed, fit_signs=first, fit_different=first_changed)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('root', type=Path, help='release folders containing all four files per sphere')
    p.add_argument('--manifests', type=Path, help='defaults to the same release root')
    p.add_argument('--records', type=Path, default=Path(__file__).resolve().parents[1]/'records')
    p.add_argument('--out', type=Path, required=True)
    args = p.parse_args()
    files = {law: (args.manifests or args.root)/law/'manifest.json' for law in ('spindle','loom')}
    meta = {law: json.loads(path.read_text()) for law, path in files.items()}
    if set(meta['spindle']['runs']) != set(meta['loom']['runs']):
        raise ValueError('incomplete pairing')
    rows = {}
    for key in sorted(meta['spindle']['runs']):
        rows[key] = compare(*(read(args.records, args.root, meta[law], law, key) for law in files))
        print(key, rows[key], flush=True)
    result = dict(manifest_sha256={law: digest(path) for law, path in files.items()}, spheres=rows)
    args.out.write_text(json.dumps(result, indent=2)+'\n')


if __name__ == '__main__':
    main()
