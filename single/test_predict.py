"""Synthetic custody, localization, response and failure checks without archive access."""

import numpy as np
from model.candidate_laws.chime import sphere
from model.candidate_laws.unison import candidate
from model.candidate_laws.unison_loom import reader
import predict as p


def fail(fn, *args):
    try:
        fn(*args)
    except ValueError:
        return
    raise AssertionError("expected rejection")


def test_read():
    faces = sphere.sphere(3).tolist()
    info = dict(
        faces=faces,
        level=3,
        neighbors=sphere.adjacency(faces),
        ballots=list(range(len(faces))),
    )
    info["partners"] = candidate.appointments(info)[0]
    g = reader.layout(info)
    edge = int(np.flatnonzero((g.slot == 2).all(axis=1))[0])
    words = np.full((70, g.n, 3), 40, np.uint8)
    assert p.read(info, words) is None
    i, j = g.pair[edge]
    words[1, i, 2] = 27 + 18 + 6 + 1
    fail(p.read, info, words)
    words[1, j, 2] = 54 + 9 + 3 + 2
    src, f, steps, alt = p.read(info, words)
    assert src["side"] == edge and src["label"] == 2 and src["gain"] == 1
    assert (
        src["distance"] >= 12
        and steps[0][src["shifted"]] >= 12
        and alt[0][src["side"]] >= 12
    )
    f = f[:65]
    f[1, src["shifted"]] = 1
    variants = dict(p.drives(f, src))
    assert variants["move_plus"][1, src["shifted"]] == 2
    assert variants["move_minus"][1, src["shifted"]] == 0
    assert variants["reverse"][1, edge] == -1 and variants["omit"][1, edge] == 0
    assert variants["advance"][0, edge] == variants["delay"][2, edge] == 1
    # Twelve scalar comparisons and one power test with known noise.
    rng = np.random.default_rng(331)
    m = {k: np.full(200, float(k != "recorded")) for k in p.MODELS}
    y = rng.normal(size=200) * np.sqrt(3)
    assert p.meter(y, m)["passes"]
    assert not p.meter(y + 1, m)["passes"]
    m["omit"] = m["recorded"]
    assert not p.meter(y, m)["passes"]
    # Run just one source and one explicit relocation on the synthetic fixture.
    a = rng.normal(size=len(g.pair))
    ref = p.predict(info, a, f, 2, False)
    cross = p.predict(info, a, f, 2, True)
    for one, two in zip(ref, cross):
        assert np.linalg.norm(one - two) / np.sqrt(3) < 0.1
    forecast = {k: ref for k in p.MODELS}
    forecast["move_plus"] = p.predict(info, a, variants["move_plus"], 2, False)
    p.support(forecast, src, steps, alt)
    fake = [v.copy() for v in ref]
    fake[1][0, np.argmax(steps[1]), 0] += 1
    forecast["reverse"] = fake
    fail(p.support, forecast, src, steps, alt)
    print(
        "Passed selection, early response, both field predictors, relocation, nulls and support controls."
    )


if __name__ == "__main__":
    test_read()
