"""Check projected-source statistics independently in dense coordinates."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import numpy as np
from source import whiten, measure, summarize
from full_modes import oriented, divergence
from model.candidate_laws.chime import sphere
from model.candidate_laws.unison_weave.continuity import endpoints


def test_correlation():
    rng = np.random.default_rng(21)
    for n in (1, 2, 37, 258):
        e = np.eye(n + 1) * 1.5
        e[0, 0] = e[-1, -1] = 3.0
        delta = np.diff(np.eye(n + 1), axis=0)
        x = rng.normal(size=(n, 3))
        w = whiten(x, 0.021)
        V = delta @ e @ delta.T + 0.021 * np.eye(n)
        np.testing.assert_allclose(w.T @ w, x.T @ np.linalg.solve(V, x), rtol=1.0e-12)


def test_gradient():
    faces = sphere.sphere(1).tolist()
    adj = sphere.adjacency(faces)
    info = dict(
        faces=faces, neighbors=adj, partners=[sorted(z, reverse=True) for z in adj]
    )
    D = divergence(*endpoints(info))
    C, _ = oriented(info)
    source = D.T @ np.arange(len(faces))
    assert np.any(D @ source) and not np.any(C.T @ source)
    assert (D @ C).nnz == 0


def test_transverse():
    rng = np.random.default_rng(44499)
    k = np.linspace(0.01, 0.4, 8)
    alpha = np.full(8, 0.52)
    t = 4096
    j = rng.normal(size=(t, 8))
    force = rng.normal(size=j.shape)
    noise = [rng.normal(size=j.shape) for _ in range(3)]

    def standard(x):
        e = np.vstack([np.zeros(8), np.cumsum(x - force * k / 3, 0)])
        d = dict(
            O=e[:-1] + noise[0] * np.sqrt(3),
            C=e[1:] + noise[1] * np.sqrt(3),
            G=force + noise[2] * np.sqrt(3 * alpha),
            J=j,
        )
        return summarize([measure(d, k, alpha)])

    full = standard(j)
    absent = standard(j * 0)
    prev = standard(np.vstack([np.zeros(8), j[:-1]]))
    for group in full:
        a = full[group]["all"]
        assert a["resolved"] and abs(a["gain"] - 1) < 0.03 and a["delay"] > 10
        assert (
            not absent[group]["all"]["resolved"]
            and abs(absent[group]["all"]["zero"]) < 4
        )
        assert (
            not prev[group]["all"]["resolved"] and abs(prev[group]["all"]["delay"]) < 4
        )
