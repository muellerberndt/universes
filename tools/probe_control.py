"""L0 Janus v1 prepared controls for signed winding and a second probe.

Run with Janus on PYTHONPATH from the site root:
    python tools/probe_control.py > data/probe-control.json

These are native follow-ups, separate from the archive. Each observer's local
seal is v4. Each angular command counts only the three authored pages per
origin, once. A delivered book also contains incoming prefixes. Inspect them
separately for provenance, without adding them to the physical sum.

The positive and negative inputs are those of charge.py. The matched zero
is a selected mixture of their last offers. Winding zero on this contour
does not imply an empty region. These interventions change question labels
and private poles. They do not set or measure electric charge.

The tested readout is a non-source home's own replies under fixed local
inputs. In Janus v1 the visitor returns the product of incoming signs, and
that author's later replies depend only on its own tape and earlier verdict.
After sealing, homes acquire immutable reports. Therefore a source-only
change predicts zero response of the other authors' own replies. The
positive control tests sensitivity to a changed input at a probe itself.
A collective detector in an effective field asks a different question.
"""

import json
from collections import Counter
from model.candidate_laws.janus import law, network
from model.candidate_laws.janus.fields import pair

SEED = 321
RING = (0, 1, 3, 4, 2)
PROBES = tuple(range(5, 20))
PROBE = 5
HOMES = tuple(range(20))
ORDERS = (0, 1, 2)
CLOCK = tuple(range(4, 10))
POSITIVE = ((1, 10), (1, 10), (2, 0), (2, 0), (7, 5))
NEGATIVE = ((2, 0), (2, 0), (1, 10), (1, 10), (4, 0))
ZERO = POSITIVE[:3] + NEGATIVE[3:4] + POSITIVE[4:]
INPUTS = {0: ZERO, 1: POSITIVE, -1: NEGATIVE}


def prepare(opening, thirds, flip):
    tape = list(opening)
    for h, u, last in zip(RING, (3, 0, 0, 3, 3), thirds, strict=True):
        tape[h] = (0, ((0, 0), (0, u), last))
    if flip:
        p, questions = tape[PROBE]
        tape[PROBE] = (network.opp[p], questions)
    return tuple(tape)


def signs(page):
    return page.x, page.y, page.w


def central(book):
    # Unnormalised constant-port coefficients of X and Y, plus the scalar U.
    return tuple(map(sum, zip(*(signs(p) for own, _ in book.values() for p in own))))


def run(tape, order, target):
    pages, books, schedule, versions = law.run(0, tape, order)
    assert all(tuple(v[3:]) == CLOCK for v in versions)
    own = [books[h][0][h][0] for h in HOMES]
    assert all(len(a) == 3 for a in own)
    assert all(
        set(b[0]) == {i} and set(b[-1]) == set(HOMES) for i, b in enumerate(books)
    )
    commands = [pair.commands(a) for a in own]
    winding = sum(pair.crossing(commands[i], commands[j]) for i, j in pair.edges(RING))
    assert winding == target
    return books, own, network.digest(pages, books), schedule


def indexed(book, near):
    # Addresses keep the physical origin of every occurrence, including
    # prefixes which a different seal carries along with its own pages.
    rows = {}
    for seal, (own, incoming) in book.items():
        for k, page in enumerate(own):
            rows[(seal, seal, k)] = page
        for author, prefix in zip(near[seal], incoming, strict=True):
            assert len(prefix) == near[author].index(seal) + 1
            for k, page in enumerate(prefix):
                rows[(seal, author, k)] = page
    return rows


def compare(before, after, near, allowed):
    left, a, _, schedule = before
    right, b, _, other = after
    assert schedule == other
    changes = {(h, k): b[h][k] for h in HOMES for k in range(3) if a[h][k] != b[h][k]}
    assert changes and all(h in allowed for h, _ in changes)
    own_changed = [(h, k) for h, k in changes if h in PROBES]
    sign_changed = sum(signs(a[h][k]) != signs(p) for (h, k), p in changes.items())
    # The prediction uses the baseline record of deliveries and only the
    # substituted authors' own v4 pages, never another author's new replies.
    n = Counter()
    first = []
    for h in PROBES:
        seen = set()
        for v, x, y in zip(CLOCK, left[h], right[h], strict=True):
            assert set(x) == set(y)
            base = indexed(x, near)
            observed = indexed(y, near)
            prediction = {
                address: changes.get(address[1:], page)
                for address, page in base.items()
            }
            assert prediction == observed
            n["snapshots"] += 1
            n["rowsCompared"] += len(observed)
            n["centralXYChanged"] += central(x)[:2] != central(y)[:2]
            n["scalarChanged"] += central(x)[2] != central(y)[2]
            changed = {addr for addr, page in observed.items() if base[addr] != page}
            n["booksChanged"] += bool(changed)
            if changed and not seen:
                first.append([h, v])
            assert seen <= changed
            for holder, author, _ in changed - seen:
                n["authoredCopies" if holder == author else "prefixCopies"] += 1
            seen = changed
    assert len(first) == len(PROBES)
    return dict(
        changedAuthorSlots=sorted(changes),
        changedSignTriples=sign_changed,
        probeOwnChanged=own_changed,
        firstChangedVersion=first,
        relayPredictionErrors=0,
        **n,
    )


def main():
    if not __debug__:
        raise RuntimeError("Run with assertions enabled")
    opening = law.opening(len(HOMES), SEED)
    near = network.levels()[0][0].across.tolist()
    tapes = {str(w): prepare(opening, thirds, False) for w, thirds in INPUTS.items()}
    tapes["probe"] = prepare(opening, ZERO, True)
    assert all(tapes[str(w)][h] == opening[h] for w in INPUTS for h in PROBES)
    digests = {}
    results = None
    for order in ORDERS:
        runs = {
            name: run(tape, order, 0 if name == "probe" else int(name))
            for name, tape in tapes.items()
        }
        current = {}
        for name, output in runs.items():
            assert digests.setdefault(name, output[2]) == output[2]
        for x, y in (("0", "1"), ("0", "-1"), ("1", "-1"), ("0", "probe")):
            is_control = y == "probe"
            comp = compare(runs[x], runs[y], near, {PROBE} if is_control else set(RING))
            assert comp["snapshots"] == len(PROBES) * len(CLOCK)
            if is_control:
                assert comp["probeOwnChanged"] == [(PROBE, k) for k in range(3)]
                assert comp["changedSignTriples"] == 3
                assert comp["centralXYChanged"] and comp["scalarChanged"]
            else:
                assert not comp["probeOwnChanged"] and not comp["changedSignTriples"]
                assert not comp["centralXYChanged"] and not comp["scalarChanged"]
            current[f"{x} to {y}"] = comp
        if results is not None:
            assert results == current
        results = current
    print(
        json.dumps(
            dict(
                level=0,
                seed=SEED,
                preparations="Controlled Janus v1 follow-ups",
                loop=RING,
                version=4,
                probeHomes=PROBES,
                localVersions=CLOCK,
                thirdOffers=INPUTS,
                probeControl=dict(
                    home=PROBE,
                    winding=0,
                    initialDirection=[opening[PROBE][0], tapes["probe"][PROBE][0]],
                ),
                orders=ORDERS,
                nativeRuns=len(ORDERS) * len(tapes),
                scheduleIndependentDigests=digests,
                authoredTriplesPerRun=60,
                probeRepliesPerRun=45,
                units="Per schedule. Counts agree in all three. Changed copies count each (receiver, seal holder, author, slot) once. Rows compared include successive books.",
                comparisons=results,
            ),
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
