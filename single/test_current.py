"""Synthetic controls only. Run with the campaign RER root on PYTHONPATH."""

from collections import deque
from hashlib import sha256
import json
from math import erfc, sqrt

import numpy as np
import pytest

from model.candidate_laws.chime import sphere
import current

SOURCE = 964


@pytest.fixture(scope="module")
def fixture():
    faces = sphere.sphere(3).tolist()
    neighbors = sphere.adjacency(faces)
    info = dict(
        level=3,
        faces=faces,
        neighbors=neighbors,
        partners=[sorted(row) for row in neighbors],
        initial_loads=[1] * 1280,
    )
    rng = np.random.default_rng(79525)
    p = rng.integers(-4, 5, (64, 1920)).astype(float)
    forecasts = {
        key: gain * p
        for key, gain in zip(
            current.MODELS, (1, 0, 0.5, 1.5, -1, 0.25, -0.25), strict=True
        )
    }
    return info, p, forecasts


def reference(info):
    # Face traversal gives coherent orientations independent of reader.layout.
    sides = {}
    graph = [set() for _ in range(642)]
    for i, face in enumerate(info["faces"]):
        for a, b in zip(face, face[1:] + face[:1], strict=True):
            sides.setdefault(tuple(sorted((a, b))), []).append((i, a, b))
            graph[a].add(b)
            graph[b].add(a)
    ordered = sorted(sides)
    d = np.full(642, -1)
    q = deque(ordered[SOURCE])
    d[list(q)] = 0
    while q:
        a = q.popleft()
        for b in graph[a]:
            if d[b] < 0:
                d[b] = d[a] + 1
                q.append(b)
    incidence = np.zeros((1920, 642), int)
    pairs = []
    for e, key in enumerate(ordered):
        (i, a, b), (j, u, v) = sides[key]
        assert i < j and a == v and b == u
        incidence[e, a], incidence[e, b] = 1, -1
        pairs.append((i, j))
    keep = np.array([min(d[j] for j in row) >= 12 for row in graph])
    return incidence, np.asarray(pairs), keep


def test_independent_weights(fixture):
    info, p, _ = fixture
    A, B, keep = current.geometry(info, SOURCE)
    incidence, pairs, far = reference(info)
    np.testing.assert_array_equal(keep, far)
    assert 0 < far.sum() < len(far)
    # Include ties in rounding and use explicit loops as a dense reference.
    d = p[32:] / 2048
    expected = np.zeros_like(d, dtype="<i8")
    for j in np.flatnonzero(far):
        ids = np.flatnonzero(incidence[:, j])
        r = np.array(
            [round(sum(row[i] * 1024 * incidence[i, j] for i in ids)) for row in d]
        )
        expected[:, ids] += (32 * r - r.sum())[:, None] * incidence[ids, j]
    w = current.weights(A, B, keep, d)
    np.testing.assert_array_equal(w, expected)
    assert not w.sum(0).any() and w.any()
    div = np.zeros((1280, 32), int)
    np.add.at(div, pairs[:, 0], w.T)
    np.add.at(div, pairs[:, 1], -w.T)
    assert not div.any()
    with pytest.raises(ValueError, match="overflow"):
        current.weights(A, B, keep, d * 2**30)


def test_signal_and_nuisances(fixture):
    info, p, pred = fixture
    incidence, pairs, far = reference(info)
    result = current.compare(info, SOURCE, p, pred, pred)
    assert json.loads(json.dumps(result, allow_nan=False)) == result
    assert result["joint"] and len(result["detected"]) == 7
    assert result["tests"] == 112
    assert erfc(result["threshold"] / sqrt(2)) * 112 == pytest.approx(0.005, abs=1e-13)
    assert result["edges"] == np.count_nonzero(incidence[:, far].any(axis=1))
    assert result["corners"] == far.sum()
    assert result["mask"] == sha256(far.tobytes()).hexdigest()
    for row in result["native"].values():
        assert row["expected"] == row["contrast"]
        assert row["full_z"] == 0 and row["other_z"] > result["threshold"]
        assert row["se"] == sqrt(3 * row["squares"])
    rng = np.random.default_rng(326)
    potential = rng.integers(-60, 61, (64, 1280))
    x, y = pairs.T
    gradient = potential[:, x] - potential[:, y]
    offset = rng.integers(-100, 101, 1920)
    for nuisance in (gradient, offset):
        assert current.compare(info, SOURCE, p + nuisance, pred, pred) == result
    # Neither the numerical gate nor the measurements use delays 1 through 32.
    other = {name: v.copy() for name, v in pred.items()}
    for v in other.values():
        v[:32] += 1000
    assert current.compare(info, SOURCE, other["recorded"], pred, other) == result


@pytest.mark.parametrize("gap,permit", [(0.099, True), (0.101, False)])
def test_independent_gap(fixture, gap, permit):
    info, p, pred = fixture
    other = dict(pred, move_minus=pred["move_minus"].copy())
    # This perturbation is outside the detector but inside the numerical check.
    other["move_minus"][-1, SOURCE] += sqrt(3) * gap
    result = current.compare(info, SOURCE, p, pred, other)
    assert result["gap"]["move_minus"] == pytest.approx(gap)
    assert result["independent"] == result["native"]
    assert result["joint"] is result["gap_ok"] is permit
    assert bool(result["detected"]) is permit


def test_missing_response_and_null_contrasts(fixture):
    info, p, pred = fixture
    result = current.compare(info, SOURCE, np.zeros_like(p), pred, pred)
    assert not result["joint"] and not result["detected"]
    assert not result["native"]["zero"]["full_ok"]
    models = dict(pred, advance=p)
    result = current.compare(info, SOURCE, p, models, models)
    assert not result["joint"] and len(result["detected"]) == 6
    assert result["native"]["advance"]["squares"] == 0
    static = dict.fromkeys(current.MODELS, np.broadcast_to(p[0], p.shape))
    result = current.compare(info, SOURCE, p, static, static)
    assert not result["joint"] and not result["detected"]
    assert all(row["squares"] == 0 for row in result["native"].values())


def test_bad_inputs(fixture):
    info, p, pred = fixture
    for data, edge, y, models in (
        (dict(info, level=4), SOURCE, p, pred),
        (dict(info, seed=99999), SOURCE, p, pred),
        (info, -1, p, pred),
        (info, SOURCE, p[:-1], pred),
        (info, SOURCE, p, {"recorded": p}),
        (info, SOURCE, p, dict(pred, delay=np.full_like(p, np.nan))),
    ):
        with pytest.raises(ValueError):
            current.compare(data, edge, y, models, pred)
