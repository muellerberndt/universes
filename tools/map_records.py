#!/usr/bin/env python3
"""Export the comparison events used in the retrospective map.

Each destination is taken from the same path tested by surface_tracks. Verify
all identifiers against the completed comparisons. Local answers are the two
homes' columns of the recorded words and hand journals.
"""
import argparse
import json
from pathlib import Path

import numpy as np

from surface_tracks import (PREFIX, charge_modes, charge_paths, digest, ending,
                            sphere)


def map_record(info, panel, signs):
    n, t = len(info['faces']), info['passes']
    np.testing.assert_array_equal(info['faces'], sphere.sphere(info['level']))
    words = sphere._codes(info).reshape(n, t, 3)
    local = []
    for j, home in enumerate((0, n-1)):
        begin = words[home] // 27
        after = words[home] // 3 % 3
        np.testing.assert_array_equal(begin[:, 1:], after[:, :-1])
        np.testing.assert_array_equal(begin[1:, 0], after[:-1, 2])
        ask = (begin != after).any(axis=1)
        for hand in signs:
            np.testing.assert_array_equal(ask, hand[:, j] != 0)
        local.append(np.column_stack((begin[:, 0], after, signs[0][:, j], signs[1][:, j])).tolist())
    result = dict(active_sha256=panel['active_sha256'], local=local, paths=[])
    if t <= PREFIX:
        if panel['tracks']:
            raise ValueError('no track window')
        return result
    contacts = charge_modes.contacts(info)
    a, b, i, j = contacts
    initial = words[:, PREFIX, 0]//27
    flux = np.empty((t-PREFIX, len(a)), np.int8)
    for first in range(PREFIX, t, 128):
        last = min(first+128, t)
        left = words[a, first:last, i].T.astype(np.int16)
        right = words[b, first:last, j].T.astype(np.int16)
        f = left//3 % 3 - left//27
        np.testing.assert_array_equal(f, right//27 - right//3 % 3)
        flux[first-PREFIX:last-PREFIX] = f
    paths, _, _, _ = charge_paths.tracks(contacts, initial, flux)
    order = np.argsort(charge_paths.order(contacts))
    for r in panel['tracks']:
        sign = r['sign']
        choices = [g for (q, _), g in paths.items() if q == sign and g]
        events = min(choices, key=lambda g: (-len(g), g[0][0], order[g[0][1]]))
        if not (len(events) == r['moves'] and events[0][3] == r['start'] and
                events[-1][4] == r['end'] and events[0][0]+PREFIX+1 == r['first'] and
                events[-1][0]+PREFIX+1 == r['last'] and
                ending(events, words, contacts, order, sign) == r['ending']):
            raise ValueError('selected route differs from tested segment')
        here = r['start']
        path = []
        for k, edge, _, origin, target in events:
            if origin != here or target not in info['partners'][origin]:
                raise ValueError('discontinuous transfer')
            path.append([int(k+PREFIX+1), int(target)])
            here = target
        result['paths'].append(path)
    return result


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('root', type=Path)
    p.add_argument('--manifests', type=Path)
    p.add_argument('--tracks', type=Path, required=True)
    p.add_argument('--out', type=Path, required=True)
    args = p.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    source = args.manifests or args.root
    if digest(source/'spindle'/'manifest.json') != json.loads(args.tracks.read_text())['manifest_sha256']:
        raise ValueError('wrong manifest')
    meta = {law: json.loads((source/law/'manifest.json').read_text()) for law in ('spindle','loom')}
    for key, panel in json.loads(args.tracks.read_text())['spheres'].items():
        sig = []
        for law, m in meta.items():
            run = m['runs'][key]
            if not run['settled'] or (law == 'spindle' and run['active_sha256'] != panel['active_sha256']):
                raise ValueError('wrong preparation')
            folder = args.root/law/key
            for name in ('home.json', 'versions.npz'):
                if digest(folder/name) != run['files'][name]['sha256']:
                    raise ValueError(f'{law}/{key}/{name} mismatch')
            with np.load(folder/'versions.npz', allow_pickle=False) as journal:
                sig.append(journal['hand'][:run['active_writes'], [0, -1]])
            record = json.loads((folder/'home.json').read_text())
            if law == 'spindle':
                info = record
            elif info['records_sha256'] != record['records_sha256']:
                raise ValueError('mismatched contact histories')
        mapped = map_record(info, panel, sig)
        mapped['loom_active_sha256'] = meta['loom']['runs'][key]['active_sha256']
        (args.out/(key+'.json')).write_text(json.dumps(mapped, separators=(',', ':'))+'\n')
        print(key, [len(path) for path in mapped['paths']], flush=True)


if __name__ == '__main__':
    main()
