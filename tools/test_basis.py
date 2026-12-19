#!/usr/bin/env python3
"""Test (a) of the amendment of 19 Dec 2026: no reading depends on the basis inside a multiplet.

    python tools/test_basis.py SPHERE_FOLDER [...] [--rotations 2] [--workers N]

For each settled sphere the full record (Checks A to D with every control) is
computed three ways: from the eigensolver's modes, after a random orthogonal
rotation of every multiplet (M-orthonormality kept, sign changes included), and,
as a control that must fail, after mixing modes of two different multiplets.
Counts, flags and strings must agree exactly and floats to a relative 1e-7 for
the rotations; the mixed modes must change the record. Exit status 1 on failure.
"""
import argparse
from pathlib import Path
import sys

import numpy as np

import excitations as ex
from compare_records import walk

TOL = 1e-7
_eigh = ex.eigh


def rotated(seed):
    def solver(a, b):
        k2, V = _eigh(a, b)
        rng = np.random.default_rng(seed)
        for g in ex.multiplets(k2[1:]):
            if len(g) > 1:
                Q, R = np.linalg.qr(rng.normal(size=(len(g), len(g))))
                Q = Q*np.sign(np.diag(R))*rng.choice([-1, 1], size=len(g))
                V[:, g+1] = V[:, g+1]@Q
        return k2, V
    return solver


def mixed(a, b):
    """Control: rotate the first modes of two different multiplets into each other."""
    k2, V = _eigh(a, b)
    groups = ex.multiplets(k2[1:])
    i, j = groups[0][0]+1, groups[1][0]+1
    c = np.sqrt(.5)
    V[:, [i, j]] = V[:, [i, j]]@np.array([[c, -c], [c, c]])
    return k2, V


def record(folder, solver, workers):
    ex.eigh = solver
    ex._MODES.clear()
    ex.WORKERS = workers
    try:
        return ex.run_sphere(folder, 'spindle')
    finally:
        ex.eigh = _eigh
        ex._MODES.clear()


def differences(a, b):
    out = dict(exact=[], floats=0, float_diff=0, max_rel=(0, '', 0, 0))
    walk(a, b, '', out)
    return out['exact'], out['max_rel']


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('folders', nargs='+', type=Path)
    ap.add_argument('--rotations', type=int, default=2)
    ap.add_argument('--workers', type=int, default=1)
    args = ap.parse_args()
    failed = False
    for folder in args.folders:
        base = record(folder, _eigh, args.workers)
        for seed in range(args.rotations):
            exact, worst = differences(base, record(folder, rotated(seed), args.workers))
            ok = not exact and worst[0] <= TOL
            failed |= not ok
            print(f'{folder.name} rotation {seed}: exact differences {len(exact)}, '
                  f'largest relative float difference {worst[0]:.2e} {worst[1]}',
                  'PASS' if ok else 'FAIL', flush=True)
            for row in exact[:5]:
                print('   ', row)
        exact, worst = differences(base, record(folder, mixed, args.workers))
        detected = bool(exact) or worst[0] > TOL
        failed |= not detected
        print(f'{folder.name} mixed control: exact differences {len(exact)}, '
              f'largest relative float difference {worst[0]:.2e}',
              'DETECTED' if detected else 'NOT DETECTED (FAIL)', flush=True)
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
