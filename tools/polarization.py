"""Can a five-port Janus v1 scan distinguish a double-angle response?
Run with RER on PYTHONPATH. See POLARIZATION.md for the archive and protocol.
"""

import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
from model.candidate_laws.janus import law, network

here = Path(__file__).resolve().parents[1] / "data"
manifest = here / "manifest.json"


def digest(data):
    return hashlib.sha256(data).hexdigest()


assert (
    digest(manifest.read_bytes())
    == "1fbbb43b4047ebe05820a0b051f195b08a27d1792c22b53c7c4394d038757a1b"
)
run = json.loads(manifest.read_bytes())["runs"][9]
assert run["run"] == "sphere-L9"
ring = network.frames.R[0]
assert ring == (1, 7, 10, 11, 5)
opp = np.array(network.opp)
poles = [0, opp[0]]
theta = np.arange(5) * 2 * np.pi / 5
C = np.cos(theta)
# Prediction from the full-page identity in Janus MEASUREMENTS.md. No fitted normalization.
pred = 0.2 + 0.8 * C


def finite():
    """Condition the first opening on all legal inputs and poles, then settle."""
    base = law.opening(20, 321)
    n = network.levels()[0][0].across.tolist()
    assert n[0][0] == 1
    W = np.zeros((12, 12, 3, 2), dtype=np.int64)
    rows = []
    for p, q, u in np.ndindex(12, 12, 12):
        start = ((p, ((q, u),) + base[0][1][1:]),) + base[1:]
        pages, balls, _, versions = law.run(0, start)
        (row,) = balls[1][0][1][1][n[1].index(0)]
        assert (
            versions[1][3] == 4
            and row == balls[0][0][0][0][0] == pages[0, 1]
            and row.q == q
            and row.w == row.x * row.y
        )
        rows.append([p, q, u, row.x, row.y, row.w])
        W[p, q] += np.outer([row.x, row.y, row.w], law.weight(q, u))
    assert not W[:, :, :2].any()  # x and y marginal means zero
    for p, q in np.ndindex(12, 12):
        assert W[p, q, 2].tolist() == (
            [40, 0]
            if p == q
            else [-40, 0]
            if p == opp[q]
            else [0, 8 * network.side(p, q)]
        )
    # Every row in q obeys the exact zero of second harmonic.
    # 4 cos(4 pi i/5) in Q(sqrt(5)), i=0..4. Test all five phases.
    for p in range(12):
        a, b = W[p, ring, 2].T
        for phase in range(5):
            c, d = np.roll(
                [[4, 0], [-1, -1], [-1, 1], [-1, 1], [-1, -1]], phase, axis=0
            ).T
            assert a @ c + 5 * b @ d == 0 and a @ d + b @ c == 0
    (here / "polarization-l0.json").write_text(
        json.dumps(rows, separators=(",", ":")) + "\n"
    )
    return dict(
        level=0,
        source=0,
        receiver=1,
        receiver_version=4,
        opening_seed=321,
        order=0,
        columns=["p", "q", "u", "x", "y", "w"],
        runs=len(rows),
        data_sha256=digest((here / "polarization-l0.json").read_bytes()),
        ring_weighted_numerators_1_sqrt5_over40=W[ring[0], ring, 2].tolist(),
        axis_weighted_numerators_1_sqrt5_over40=W[poles, ring[0], 2].tolist(),
        all_full_replies_second_harmonic_zero=True,
    )


def read(release, name):
    data = (release / run["run"] / name).read_bytes()
    (m,) = [x for x in run["files"] if x["name"] == name]
    assert digest(data) == m["sha256"] and len(data) == m["bytes"]
    return data


def receipt(release):
    """Check one and only one first receipt of each seal."""
    raw = np.frombuffer(read(release, "journal-0.u32"), "<u4")
    n = run["homes_in_this_run"]
    hits = np.zeros(n + 1, dtype=int)
    idx = 0
    v = 3
    while idx < len(raw):
        v += 1
        t, m = map(int, raw[idx : idx + 2])
        idx += 2
        assert t == v and m > 0
        a, b = raw[idx : idx + 2 * m].reshape(-1, 2).T
        idx += 2 * m
        assert np.all((a < b) & (b <= n))
        if v == 4:
            assert m == 1 and a[0] == 0 and b[0] == 1
        np.add.at(hits, a, 1)
        np.add.at(hits, b, -1)
    assert idx == len(raw) and (np.cumsum(hits)[:-1] == 1).all()
    assert v == next(x["last_version"] for x in run["observers"] if x["home"] == 0)
    return dict(observer=0, version=v, seals=n)


def archived(release, seed):
    """Read one second response per origin using only the public seals."""
    raw = np.frombuffer(read(release, "pages-%d.bin" % seed), "u1").reshape(-1, 3)
    assert len(raw) == run["homes_in_this_run"]
    x, y, w = [2 * ((raw >> i) & 1).astype("i1") - 1 for i in range(3)]
    Q = raw >> 3
    assert np.all(x * y == w) and Q.max() < 12
    p = np.where(w[:, 0] == 1, Q[:, 0], opp[Q[:, 0]])
    q = Q[:, 1]
    n, s = [
        np.bincount(p * 12 + q, weights=z, minlength=144).reshape(12, 12).astype(int)
        for z in [None, w[:, 1]]
    ]

    def group(s):
        return np.array(
            [sum(s[ring[i], ring[(i + k) % 5]] for i in range(5)) for k in range(5)]
        )

    ns, ss = group(n), group(s)
    na = n[poles][:, ring].sum(axis=1)
    sa = s[poles][:, ring].sum(axis=1)
    return summarize(seed, ns, ss, na, sa)


def summarize(seed, ns, ss, na, sa):
    mu = ss / ns
    # Model standard errors conditional on p,q and independent local openings.
    var = (1 - pred**2) / ns

    def coef(mode):
        c = 2 * mode / 5
        return [float(c @ mu), float(np.sqrt(c**2 @ var))]

    # Algebraic sensitivity control only. Relabelling angles on the same data
    # moves the first harmonic to the second without creating new evidence.
    doubled = mu[(2 * np.arange(5)) % 5]
    relabelled = float(2 / 5 * np.cos(2 * theta) @ doubled)
    assert abs(relabelled - coef(np.cos(theta))[0]) < 1e-12
    return dict(
        seed=seed,
        ring_n=int(ns.sum()),
        axis_n=int(na.sum()),
        counts=ns.tolist(),
        signed_sums=ss.tolist(),
        means=mu.tolist(),
        cos1_se=coef(np.cos(theta)),
        sin1_se=coef(np.sin(theta)),
        cos2_se=coef(np.cos(2 * theta)),
        sin2_se=coef(np.sin(2 * theta)),
        relabelled_cos2=relabelled,
        axis_counts=na.tolist(),
        axis_sums=sa.tolist(),
        axis_mean=(sa / na).tolist(),
        axis_se=np.sqrt(0.8 / na).tolist(),
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("release", type=Path, help="Directory containing sphere-L9/")
    release = parser.parse_args().release
    if not __debug__:
        parser.error("Run with Python assertions enabled.")
    out = dict(
        release="20261224-janus-v1",
        manifest_sha256=digest(manifest.read_bytes()),
        janus_source_sha256={
            Path(m.__file__).name: digest(Path(m.__file__).read_bytes())
            for m in (law, network)
        },
        axis=0,
        ring=ring,
        expected=pred.tolist(),
        l9=receipt(release),
        seeds=[archived(release, s) for s in (321, 881, 20261224)],
        l0=finite(),
    )
    out["pooled"] = summarize(
        "pooled",
        *(
            np.sum([r[k] for r in out["seeds"]], axis=0)
            for k in ["counts", "signed_sums", "axis_counts", "axis_sums"]
        ),
    )
    (here / "polarization.json").write_text(json.dumps(out, indent=2) + "\n")
    print(json.dumps(out["pooled"]))


if __name__ == "__main__":
    main()
