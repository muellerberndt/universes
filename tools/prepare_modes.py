#!/usr/bin/env python3
"""Cache all modes after verifying the sphere's receipt and input hashes.

Each analysis constructs its incidence matrix again from the delivered reports
and requires the same matrix digest before reading this cache.
"""
import argparse
import json
from pathlib import Path
import numpy as np

import excitations as ex


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder', type=Path)
    p.add_argument('manifest', type=Path)
    p.add_argument('cache', type=Path)
    args = p.parse_args()
    run = json.loads(args.manifest.read_text())['runs'][args.folder.name]
    receipt = json.loads((args.folder/'receipts.json').read_text())
    if (not run['settled'] or receipt['receipts'] != run['receipts'] or
            any(run['files'][k]['sha256'] != h for k, h in ex.receipt_digest(args.folder).items())):
        raise ValueError('unverified preparation')
    info = json.loads((args.folder/'home.json').read_text())
    C, _ = ex.mesh(info)
    M = np.asarray(abs(C).sum(axis=0)).ravel()/6
    print('incidence', C.shape, ex.mode_key(C), flush=True)
    ex.MODES_CACHE = args.cache
    k2, V = ex.modes(C, M)
    if V.shape != (len(M), len(M)) or k2.shape != M.shape:
        raise ValueError('incomplete basis')
    print('full basis', V.shape, 'nonconstant groups', len(ex.multiplets(k2[1:])), flush=True)


if __name__ == '__main__':
    main()
