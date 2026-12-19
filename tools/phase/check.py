"""Detector fixtures and small native Loom regressions. No campaign measurements."""

from hashlib import sha256
import json

import numpy as np

from full_modes import oriented
from model.candidate_laws.chime import sphere
from model.candidate_laws.unison_loom import phase_records, phase_step
from model.candidate_laws.unison_dwell.read import receive
from phase import CUT, PLAN, TESTS, Phase, pool

PIN = "e3258697510fb6aa50601e39b25d72e198b694b72623e49ffa0cb7fb54b80902"
SCORE_PIN = "a6ceba2101251025cbcceab8c564c783612cca2edb913364e67fa70d26bbaac5"


def reject(f, text):
    try:
        f()
    except ValueError as err:
        assert text in str(err), err
        return
    raise AssertionError("accepted " + text)


def blocks(meter, data, sizes=(32,)):
    i = 0
    pos = 0
    while pos < meter.t:
        n = sizes[i % len(sizes)]
        meter.observe(pos, {k: v[pos : pos + n] for k, v in data.items()})
        i += 1
        pos += n
    return json.loads(json.dumps(meter.finish(), allow_nan=False))


def keep_indices(C):
    used, kept = set(), []
    for j, edges in enumerate(C.T != 0):
        ring = set(np.flatnonzero(edges))
        if used.isdisjoint(ring):
            used.update(ring)
            kept.append(j)
    return kept


def fixture(level, seed, writes, turn, *, noise=True):
    """Controlled synthetic meter means on actual incidence, not a law execution."""
    faces = sphere.sphere(level).tolist()
    peers = sphere.adjacency(faces)
    info = dict(level=level, seed=seed, passes=writes, faces=faces, partners=peers)
    csr, orient = oriented(info)
    C = csr.toarray()
    targets = keep_indices(C)
    rng = np.random.default_rng(seed)
    e, k = C.shape
    current = rng.choice([-1, 1], size=(writes, len(targets))) @ C[:, targets].T
    # Make omission and zero drift different alternatives.
    electric = current + 0.5 * rng.normal(size=(writes, e))
    delta = electric @ C / 6
    if turn == "lag":
        step = np.vstack([np.zeros(k), delta[:-1]])
    elif turn == "omit":
        step = (electric - current) @ C / 6
    else:
        step = (1 if turn is None else turn) * delta
    phase = np.vstack([np.zeros(k), step[:-1].cumsum(0)])
    amp = np.zeros_like(phase) if turn is None else 2
    b = amp * np.exp(-1j * phase)
    rate = np.zeros((writes, k, 4))
    rate[:, :, 2], rate[:, :, 3] = b.real, b.imag * orient
    center = np.vstack((np.zeros(e), electric[:-1]))
    lo, hi, close = center.copy(), center.copy(), electric.copy()
    if noise:
        lo += np.sqrt(6) * rng.normal(size=lo.shape)
        hi += np.sqrt(6) * rng.normal(size=hi.shape)
        close += np.sqrt(3) * rng.normal(size=close.shape)
        rate += np.sqrt(3) * rng.normal(size=rate.shape)
    # Only the circulation of the lower-home change is read by this fixture.
    # Build both endpoint words without relying on the reader's slot lookup.
    labels = {tuple(s): i for i, s in enumerate(csr.indices.reshape(-1, 2))}
    codes = np.zeros((writes, len(faces), 3), "u1")
    for home, row in enumerate(peers):
        for slot, peer in enumerate(row):
            edge = labels[tuple(sorted(set(faces[home]) & set(faces[peer])))]
            gain = current[:, edge] * (1 if home < peer else -1)
            codes[:, home, slot] = np.where(gain > 0, 12, np.where(gain < 0, 28, 40))
    return (info, csr, orient), dict(lo=lo, hi=hi, close=close, rate=rate, codes=codes)


def zscores(doc):
    return {k: v["z"] for k, v in doc["stats"].items()}


def artificial():
    tests = {}
    planted = (0, -1, 0.5, 1, 1.5, "lag", "omit", None)
    for i, truth in enumerate(planted):
        args, data = fixture(1, 7721 + i, 960, truth)
        p = Phase(*args)
        doc = blocks(p, data, (7, 1, 96, 32))
        assert doc["pairs"] == 5760 and p.corners == 12
        z = zscores(doc)
        tests[str(truth)] = z
        if truth is None:
            assert all(abs(v) < CUT for v in z.values())
        else:
            assert abs(z[str(truth)]) < CUT
            if truth == 1:
                assert doc["direction_resolved"]
                assert all(abs(z[k]) > CUT for k in TESTS if k != "1")
            else:
                assert abs(z["1"]) > CUT
    # Verify every planted true phase with no measurement errors, including lag
    # at the opening and across block boundaries. Tiny sums divided by tiny
    # norms are not meaningful here. Check individual residual power directly.
    for truth in planted[:-1]:
        args, data = fixture(0, 66, 37, truth, noise=False)
        d = blocks(Phase(*args), data, (1, 4, 7))
        assert d["corners"] == 3 and d["pairs"] == 54
        assert d["stats"][str(truth)]["V"] < 1e-21
    args, data = fixture(0, 66, 1, 1)
    assert all(v is None for v in zscores(blocks(Phase(*args), data)).values())
    args, data = fixture(2, 55, 97, 1)
    p = Phase(*args)
    reject(lambda: p.observe(0, data), "out of sequence")
    reject(lambda: p.observe(1, {k: v[:1] for k, v in data.items()}), "out of sequence")
    p.observe(0, {k: v[:3] for k, v in data.items()})
    reject(lambda: p.observe(0, {k: v[:3] for k, v in data.items()}), "out of sequence")
    reject(p.finish, "incomplete active")
    log, C, s = args
    altered = s.copy()
    altered[0] *= -1
    reject(lambda: Phase(log, C, altered), "inconsistent detector signs")
    bad = C.copy()
    bad.data[0] *= -1
    reject(lambda: Phase(log, bad, s), "invalid ring orientation")
    cases = []
    for seed in (1801, 2801, 3801, 41001):
        args, data = fixture(0, seed, 37, 1)
        cases.append(blocks(Phase(*args), data))
    level = pool(cases[::-1])
    assert level["pairs"] == sum(x["pairs"] for x in cases)
    for k in TESTS:
        for field in ("S", "V"):
            np.testing.assert_allclose(
                level["stats"][k][field],
                sum(x["stats"][k][field] for x in cases),
                atol=1e-12,
                rtol=2e-15,
            )
    reject(lambda: pool(cases[:3]), "four bookings")
    reject(lambda: pool(cases[:3] + [cases[0]]), "wrong pool")
    return tests


class Trace(Phase):
    """Compare all individual corner contributions to direct complex rotations."""

    def __init__(self, expected, *args):
        self.expected = expected
        self.error = 0.0
        self.compared = 0
        super().__init__(*args)

    def _save(self, k, u):
        row = self.compared // len(TESTS)
        assert self.compared % len(TESTS) == k
        expect = self.expected[k][row]
        np.testing.assert_allclose(u, expect, atol=5e-12, rtol=5e-13)
        self.error = max(self.error, float(abs(u - expect).max()))
        self.compared += 1
        super()._save(k, u)


def native():
    root = phase_records.HERE
    raw = (root / "manifest.json").read_bytes()
    assert sha256(raw).hexdigest() == PIN
    assert sha256((root / "phase_step.py").read_bytes()).hexdigest() == SCORE_PIN
    reg = {}
    for key, pin in json.loads(raw).items():
        source = root / "records" / key
        for name, digest in pin["files"].items():
            assert sha256((source / name).read_bytes()).hexdigest() == digest
        info, tape, _, receipts = receive(source)
        assert receipts == pin["receipts"]
        info["seed"] = int(key.split("-")[1])
        codes = (
            sphere._codes(info).reshape(len(info["faces"]), -1, 3).transpose(1, 0, 2)
        )
        rows = dict(tape, codes=codes)
        d = phase_records.read(key)
        chosen = keep_indices(d.C)
        expected = []
        for k in TESTS:
            if k in ("lag", "omit"):
                mode, theta = ("lag" if k == "lag" else "gain"), 1
            else:
                mode, theta = "step", float(k) / 3
            z, x = phase_step.inputs(d, mode)[0]
            expected.append((z * np.exp(1j * theta * x)).imag[::2, chosen])
        C, s = oriented(info)
        meter = Trace(expected, info, C, s)
        main = blocks(meter, rows, (1, 7, 32, 96))
        assert meter.compared == len(TESTS) * (info["passes"] // 2)
        for block in (1, 32, 96):
            assert blocks(Phase(info, C, s), rows, (block,)) == main
        for k, u in zip(TESTS, expected, strict=True):
            stats = main["stats"][k]
            np.testing.assert_allclose(
                [stats["S"], stats["V"]],
                [u.sum(), np.square(u).sum()],
                rtol=1e-12,
                atol=1e-10,
            )
        reg[key] = dict(pairs=main["pairs"], max_abs_error=meter.error, z=zscores(main))
    return reg


if __name__ == "__main__":
    assert __debug__, "checks require assertions"
    print(
        json.dumps(
            dict(
                plan_sha256=PLAN,
                pilot_sha256=PIN,
                comparator_sha256=SCORE_PIN,
                cut=CUT,
                synthetic=artificial(),
                native=native(),
            ),
            allow_nan=False,
            indent=2,
        )
    )
