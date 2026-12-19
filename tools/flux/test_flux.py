"""Calibration and independent checks of the two flux weightings."""

import sys
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from flux import Flux, MIX, controls, energy, pool, tests as compare
from full_modes import oriented
from model.candidate_laws.chime import sphere
from model.candidate_laws.unison_loom.connection import Mesh


def example(level, nt):
    faces = sphere.sphere(level).tolist()
    n = len(faces)
    adj = sphere.adjacency(faces)
    info = dict(
        level=level,
        seed=1801 + level,
        passes=nt,
        faces=faces,
        neighbors=adj,
        ballots=list(range(n)),
        partners=[sorted(z, reverse=True) for z in adj],
    )
    C, s = oriented(info)
    return info, C, s


def test_order():
    for l in range(3):
        info, C, s = example(l, 150)
        m = Mesh(info)
        A = np.zeros(C.shape)
        for i, j, rev in m.rings:
            A[j, i[:, None]] = np.where(rev, -1, 1)
        np.testing.assert_array_equal(C.toarray(), A * s[None, :])
        f = Flux(info, C, s)
        assert f.n == 10 * 4**l + 2
        np.testing.assert_allclose(f.proj[:, 0], s / np.sqrt(3 * f.n))


def test_stream_and_standards():
    rng = np.random.default_rng(9024)
    n = 529
    info, C, s = example(1, n)
    e, k = C.shape
    rate = rng.normal(size=(n, k, 4)) * np.sqrt(3)
    # Add actual signed curls to the two noisy blank channels.
    for j in [1, 3]:
        fields = rng.normal(size=(n, e)) * 10
        rate[:, :, j] += (C.T @ fields.T).T * s
    meters = {
        a: rng.normal(size=(n, e)) * np.sqrt(v)
        for a, v in [("lo", 6), ("hi", 6), ("close", 3)]
    }
    f = Flux(info, C, s)
    for i in range(0, n, 17):
        f.observe(i, {a: z[i : i + 17] for a, z in dict(rate=rate, **meters).items()})
    result = f.finish()
    d = abs(C.toarray()).sum(0)
    for key, w in [("integrated", s), ("density", s * d / 6)]:
        z = rate[:, :, [1, 3]]
        y = np.einsum("tjc,j->tc", z, w) / np.sqrt(3 * (w @ w))
        for b in (1, 8, 32):
            a = y[: n // b * b].reshape(-1, b, 2).mean(1) * np.sqrt(b)
            a -= a.mean(0)
            r = result["readings"][key][str(b)]
            np.testing.assert_allclose(
                r["central"], np.sum((a @ MIX) ** 2), rtol=1.0e-11
            )
            np.testing.assert_allclose(
                r["linear"], np.linalg.svd(a, compute_uv=False)[-1] ** 2
            )
    blank, one, both = map(compare, result["controls"])
    assert not blank["central"]["over"] and not blank["linear"]["over"]
    assert one["central"]["over"] and not one["linear"]["over"]
    assert both["central"]["over"] and both["linear"]["over"]
    assert not pool([result])["integrated"]["1"]["central"]["over"]
    assert pool([result])["density"]["32"]["angular"] is None


def test_degenerate():
    for n in [0, 1, 2]:
        power = energy(np.ones((n, 18)), 1)
        assert compare(power)["linear"] is None
        assert compare(power)["angular"] is None
        assert len(controls(np.ones((n, 2)))) == 3
