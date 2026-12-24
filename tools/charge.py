"""Two prepared controls, separate from the published survey. Requires Janus v1."""

import json
from model.candidate_laws.janus import law
from model.candidate_laws.janus.fields import pair

ring = (0, 1, 3, 4, 2)
opening = law.opening(20, 321)


def settle(thirds, order):
    tape = list(opening)
    for h, u, last in zip(ring, (3, 0, 0, 3, 3), thirds, strict=True):
        tape[h] = (0, ((0, 0), (0, u), last))
    _, books, _, versions = law.run(0, tuple(tape), order)
    authored = [books[h][0][h][0] for h in range(20)]
    assert all(list(hand[3:]) == list(range(4, 10)) for hand in versions)
    assert all(
        all(books[i][-1][h][0] == authored[h] for h in range(20)) for i in range(20)
    )
    commands = [pair.commands(rows) for rows in authored]
    w = sum(pair.crossing(commands[i], commands[j]) for i, j in pair.edges(ring))
    signs = [
        (p.x, p.y, p.w) if hasattr(p, "x") else (p[0], p[2], p[3])
        for a in authored
        for p in a
    ]
    return w, signs


if __name__ == "__main__":
    if not __debug__:
        raise ValueError("Use assertions")
    results = []
    reference = None
    for thirds in (
        ((1, 10), (1, 10), (2, 0), (2, 0), (7, 5)),
        ((2, 0), (2, 0), (1, 10), (1, 10), (4, 0)),
    ):
        for order in range(3):
            w, signs = settle(thirds, order)
            if results:
                assert signs == reference
            else:
                reference = signs
            results.append(dict(thirds=thirds, order=order, winding=w))
    assert len(reference) == 60 and [r["winding"] for r in results] == [
        1,
        1,
        1,
        -1,
        -1,
        -1,
    ]
    print(
        json.dumps(
            dict(
                level=0,
                seed=321,
                version=4,
                loop=ring,
                controls=results,
                commonSigns=reference,
            ),
            indent=2,
        )
    )
