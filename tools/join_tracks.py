#!/usr/bin/env python3
"""Bind individual --tracks-out results to release and observer digests.

Previously read spheres can be carried forward when the manifest grows if
their files and both observer receipts are unchanged.
"""
import argparse
import json
from pathlib import Path

from surface_tracks import PREFIX, digest


def read(path):
    return json.loads(path.read_text())


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('manifest', type=Path)
    p.add_argument('panels', type=Path)
    p.add_argument('--records', type=Path, required=True, help='Spindle result directory')
    p.add_argument('--previous', type=Path)
    p.add_argument('--previous-manifest', type=Path)
    p.add_argument('--out', required=True, type=Path)
    args = p.parse_args()
    manifest = read(args.manifest)
    if manifest['key'] != 'spindle':
        raise ValueError('Spindle manifest required')
    rows = {}
    if args.previous is not None:
        previous = read(args.previous)
        if (args.previous_manifest is None or previous['prefix'] != PREFIX or
                previous['manifest_sha256'] != digest(args.previous_manifest)):
            raise ValueError('previous analysis has different inputs')
        old = read(args.previous_manifest)
        for key, panel in previous['spheres'].items():
            for field in ('files', 'active_sha256', 'receipts', 'seed', 'homes', 'passes'):
                if old['runs'][key][field] != manifest['runs'][key][field]:
                    raise ValueError(f'{key} changed {field}')
            rows[key] = panel

    for key, run in manifest['runs'].items():
        rec = read(args.records/(key+'.json'))
        if not (rec['sphere'] == key and rec['law'] == 'spindle' and run['settled'] and
                rec['receipts'] == run['receipts'] and rec['writes'] == run['active_writes'] and
                rec['loom_field_identical'] is True and
                all(rec['files'][f] == run['files'][f]['sha256']
                    for f in ('home.json', 'pass.npz', 'versions.npz'))):
            raise ValueError('wrong preparation for '+key)
        if key not in rows:
            data = read(args.panels/(key+'.json'))
            if data['receipts'] != rec['receipts'] or data['files'] != rec['files']:
                raise ValueError('observer inputs differ for '+key)
            rows[key] = data['panel']
        if rows[key]['active_sha256'] != run['active_sha256']:
            raise ValueError('wrong report for '+key)
    output = dict(manifest_sha256=digest(args.manifest), prefix=PREFIX, spheres=rows)
    args.out.write_text(json.dumps(output, indent=2, allow_nan=False)+'\n')


if __name__ == '__main__':
    main()
