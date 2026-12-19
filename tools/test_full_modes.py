#!/usr/bin/env python3
"""Compare both full eigensolvers on small, settled Spindle deliveries.

    python tools/test_full_modes.py PATH/spindle/L2-1803
    python tools/test_full_modes.py --mesh-only PATH/spindle/L4-1805

The dense reference uses the original RER orientation and generalized
eigensolver. Use small meshes to stay within its LAPACK workspace limit.
"""
import argparse
from pathlib import Path
from unittest.mock import patch

import numpy as np
from scipy.linalg import eigh
from scipy.sparse import csr_matrix

import excitations as ex
import full_modes
from compare_records import walk
from model.candidate_laws.unison_loom.sweep import oriented as dense_orientation


def generalized(C, M):
    S = csr_matrix(C)
    return eigh((S.T @ S).toarray(), np.diag(np.asarray(M).ravel()), driver='gvd')


def reject(fn, *args):
    try:
        fn(*args)
    except ValueError:
        return
    raise AssertionError(f'{fn.__name__} accepted a damaged input')


def check_mesh(info):
    dense, reference_signs = dense_orientation(info)
    C, signs = full_modes.oriented(info)
    D, _ = ex.design(info)
    np.testing.assert_array_equal(full_modes.divergence(*ex.endpoints(info)).toarray(), D)
    close = np.random.default_rng(42).normal(size=(257, len(C.indices)//2))
    np.testing.assert_allclose(full_modes.outward_sums(info, close), close @ D.T,
                               atol=1.e-14, rtol=1.e-14)
    np.testing.assert_array_equal(C.toarray(), dense)
    np.testing.assert_array_equal(signs, reference_signs)
    mass = np.asarray(abs(C).sum(axis=0)).ravel()/6
    np.testing.assert_array_equal(mass, abs(dense).sum(axis=0)/6)
    ref, _ = generalized(dense, mass)
    k2, V = full_modes.solve(C, mass)
    np.testing.assert_allclose(k2, ref, atol=1e-10, rtol=1e-10)
    np.testing.assert_array_equal([len(g) for g in ex.multiplets(k2[1:])],
                                  [len(g) for g in ex.multiplets(ref[1:])])
    metrics = full_modes.validate(C, mass, k2, V)

    bad = [list(row) for row in info['partners']]
    bad[0][0] = bad[0][1]
    reject(full_modes.oriented, dict(info, partners=bad))
    reject(full_modes.validate, C, mass, k2[:-1], V[:, :-1])
    reject(full_modes.validate, C, mass, k2+1, V)
    reject(full_modes.validate, C, mass+1, k2, V)
    # Mixing different frequencies preserves orthogonality but breaks the equation.
    broken = V.copy()
    broken[:, [1, -1]] = V[:, [-1, 1]]
    reject(full_modes.validate, C, mass, k2, broken)
    # Scaling one vector preserves its eigenvalue but breaks orthonormality.
    broken[:] = V
    broken[:, 1] *= 2
    reject(full_modes.validate, C, mass, k2, broken)
    print(f'{len(mass)} modes, identical incidence, signs and group sizes, '
          f'maximum eigenvalue difference {np.max(abs(k2-ref)):.3g}, '
          f'residual {metrics["residual"]:.3g}, orthogonality error '
          f'{metrics["orthogonality"]:.3g}. Six damaged inputs rejected.', flush=True)


def paired(folder):
    ex._MODES.clear()
    with patch.object(ex, 'large_mesh', return_value=False):
        baseline = ex.run_sphere(folder, 'spindle')
    ex._MODES.clear()
    with patch.object(ex, 'large_mesh', return_value=True), patch.object(
            full_modes, 'solve', wraps=full_modes.solve) as solve:
        trial = ex.run_sphere(folder, 'spindle')
        solve.assert_called_once()
    ex._MODES.clear()
    expected = dict(time_shuffle=4, phase_random=4, positive=2, short_lived=2)
    if {k: len(v) for k, v in trial['controls'].items()} != expected:
        raise AssertionError('missing controls')
    result = dict(exact=[], floats=0, float_diff=0, max_rel=(0, '', 0, 0))
    walk(baseline, trial, folder.name, result)
    if result['exact'] or result['max_rel'][0] > 1e-7:
        raise AssertionError((result['exact'][:4], result['max_rel']))
    print(f"{folder.name} A–D and 12 controls agree on all decisions, "
          f"{result['floats']} floating comparisons, maximum relative difference "
          f"{result['max_rel'][0]:.3g}.", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folders', type=Path, nargs='+')
    parser.add_argument('--mesh-only', action='store_true', help='compare the mesh and all eigenpairs')
    args = parser.parse_args()
    for folder in args.folders:
        info = ex.receive(folder)[0]
        if 0 in info['final_loads'] and 2 in info['final_loads']:
            raise ValueError('unsettled sphere')
        print(folder.name, flush=True)
        check_mesh(info)
        if not args.mesh_only:
            paired(folder)


if __name__ == '__main__':
    main()
