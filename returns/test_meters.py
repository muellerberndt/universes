"""Synthetic, independent checks of both electric meters. No archive inputs."""

from hashlib import sha256
import json
from math import sqrt

import numpy as np
import pytest

from model.candidate_laws.chime import sphere
import meters


def fixture(sign=1):
    # Script one sign moving through otherwise unit loads. Appointments
    # use lexicographic home pairs, independent of the canonical side order.
    faces = sphere.sphere(1).tolist()
    n = len(faces)
    neighbors = sphere.adjacency(faces)
    peers = [sorted(row) for row in neighbors]
    b = peers[0][1]
    c = min(set(peers[b]) - {0})
    path = [0, b] + [c] * 62 + [b, b, 0]
    first = 3
    T = first + len(path)
    positions = [0] * (first - 1) + path + [0]
    initial = np.ones(n, int)
    initial[0] += sign
    info = dict(
        level=1,
        faces=faces,
        neighbors=neighbors,
        partners=peers,
        passes=T,
        initial_loads=initial.tolist(),
    )
    codes = np.empty((T, n, 3), dtype=np.uint8)
    loads = initial.copy()
    previous = 0
    for t, home in enumerate(positions):
        for i, row in enumerate(peers):
            for k, j in enumerate(row):
                if i < j:
                    a, b = loads[i], loads[j]
                    if {previous, home} == {i, j}:
                        loads[i], loads[j] = b, a
                    x, y = loads[i], loads[j]
                    codes[t, i, k] = 27 * a + 9 * b + 3 * x + y
                    codes[t, j, peers[j].index(i)] = 27 * b + 9 * a + 3 * y + x
        previous = home
        assert loads[home] == sign + 1
    rng = np.random.default_rng(273)
    tape = {
        key: rng.integers(-20, 21, (T, 3 * n // 2)).astype(float)
        for key in ("lo", "hi", "close")
    }
    tape["rate"] = rng.integers(-25, 26, (T, n // 2 + 2, 4)) / 128
    return info, codes, tape, first, path, sign


def dense(info, codes, tape, first, path, sign):
    # Assemble edge/ring signs by the orientation of the lower numbered
    # triangle. Flip each loop so its smallest home visits its lower peer.
    sides = {}
    for i, f in enumerate(info["faces"]):
        for a, b in zip(f, f[1:] + f[:1], strict=True):
            sides.setdefault(tuple(sorted((a, b))), []).append((i, a, b))
    edges = len(sides)
    n = len(info["faces"])
    pairs = []
    A = np.zeros((edges, n // 2 + 2), int)
    for e, key in enumerate(sorted(sides)):
        (i, a, b), (j, u, v) = sides[key]
        assert i < j and (u, v) == (b, a)
        pairs.append((i, j))
        A[e, a], A[e, b] = 1, -1
    for col in A.T:
        start = min(np.flatnonzero(col), key=pairs.__getitem__)
        col *= col[start]
    x, y = np.array(pairs).T
    m = len(path)
    q = np.empty((m, n), int)
    h = np.zeros_like(q)
    for j, home in enumerate(path):
        q[j] = [int(row[-1]) // 3 % 3 - 1 for row in codes[first + j - 1]]
        h[j, home] = sign
    rev = h - h[::-1]
    centered = m * h - h.sum(0)
    assert np.array_equal(
        (q * centered).sum(), ((q + 1 - info["initial_loads"]) * centered).sum()
    )
    weights = dict(
        path=centered[:, x] - centered[:, y],
        reverse=rev[:, x] - rev[:, y],
        near=np.zeros((m, edges), int),
    )
    expected = dict(path=(q * centered).sum(), reverse=(q * rev).sum())
    count = 0
    for t in range(1, m):
        k = first + t - 1
        busy = {
            i
            for i, row in enumerate(codes[k])
            if any(int(v) // 27 != int(v) // 3 % 3 for v in row)
        }
        for ring, orient in enumerate(A.T):
            ids = np.flatnonzero(orient)
            homes = {v for e in ids for v in pairs[e]}
            if not homes.intersection(path) or homes.intersection(busy):
                continue
            count += 1
            _, i, _, j = tape["rate"][k, ring]
            u = round(-2048 * ((2 * i - 3 * j) / 5) / len(ids))
            weights["near"][t] += orient * u
            weights["near"][t - 1] -= orient * u
    assert np.all(weights["near"].sum(0) == 0)
    for name in ("path", "reverse"):
        assert np.all((weights[name] * weights["near"]).sum(1) == 0)
    return weights, expected, count, x, y


@pytest.mark.parametrize("sign", [1, -1])
def test_dense_both_meters(sign, monkeypatch):
    inputs = fixture(sign)
    _, _, tape, first, path, _ = inputs
    w, prediction, count, _, _ = dense(*inputs)
    result = meters.score(*inputs)
    assert result == json.loads(json.dumps(result, allow_nan=False))
    assert count > 0
    for meter, rows in result.items():
        assert rows["near"]["rings"] == count
        for name, a in w.items():
            s = rows[name]
            assert s["digest"] == sha256(a.astype("<i8").tobytes()).hexdigest()
            assert s["squares"] == sum(int(v) ** 2 for v in a.flat) > 0
            assert s["se"] == sqrt(3 * s["squares"])
            total = 0
            for r, i in enumerate(range(first, first + len(path))):
                y = (
                    tape["close"][i - 1]
                    if meter == "close"
                    else (tape["lo"][i] + tape["hi"][i]) / 2
                )
                total += a[r] @ y
            assert s["contrast"] == total
            assert s["z"] == pytest.approx(total / s["se"])
            if name != "near":
                assert s["prediction"] == prediction[name]
    # A block seam at every write also exercises the empty last difference.
    monkeypatch.setattr(meters, "BLOCK", 1)
    assert meters.score(*inputs) == result


def test_nuisances_and_delays():
    args = fixture()
    info, _, tape, first, path, _ = args
    main = meters.score(*args)
    _, _, _, x, y = dense(*args)
    rng = np.random.default_rng(982)
    for k in ("lo", "hi", "close"):
        tape[k] += rng.integers(-200, 201, len(x))
    tape["close"][: first - 1] = np.nan
    tape["close"][first - 1 + len(path) :] = np.nan
    tape["lo"][:first] = np.nan
    tape["rate"][:first] = np.nan
    tape["rate"][first - 1 + len(path) :] = np.nan
    assert meters.score(*args) == main
    phi = rng.integers(-100, 101, (info["passes"], len(info["faces"])))
    for k in ("lo", "hi", "close"):
        tape[k] += phi[:, x] - phi[:, y]
    other = meters.score(*args)
    for key in main:
        assert other[key]["near"] == main[key]["near"]
        assert other[key]["path"]["contrast"] != main[key]["path"]["contrast"]


def test_nulls_and_missing_labels():
    info, codes, tape, first, path, sign = fixture()
    tape["rate"].fill(0)
    for homes in ([0], [path[2]] * 5):
        out = meters.score(
            info, codes, tape, first + (2 if len(homes) > 1 else 0), homes, sign
        )
        for values in out.values():
            for row in values.values():
                assert row["squares"] == row["se"] == row["contrast"] == 0
                assert row["z"] is None
    for start, p, s in ((0, path, sign), (first + 1, path, sign), (first, path, -sign)):
        with pytest.raises(ValueError):
            meters.score(info, codes, tape, start, p, s)
