"""Janus v1. Curved order and sampled core audit on the complete public journals.

Usage: python curved.py /path/to/20261224-janus-v1 > curved.json
Needs NumPy. This reads released page bytes and actual journal receipts only.
"""

from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
import sys
import numpy as np

MANIFEST = "1fbbb43b4047ebe05820a0b051f195b08a27d1792c22b53c7c4394d038757a1b"

# Public command chart used by the two-report detector, in release port order.
OPP = [3, 2, 1, 0, 7, 6, 5, 4, 11, 10, 9, 8]
NEAR = [
    [1, 5, 7, 10, 11],
    [0, 5, 7, 8, 9],
    [3, 4, 6, 10, 11],
    [2, 4, 6, 8, 9],
    [2, 3, 5, 9, 11],
    [0, 1, 4, 9, 11],
    [2, 3, 7, 8, 10],
    [0, 1, 6, 8, 10],
    [1, 3, 6, 7, 9],
    [1, 3, 4, 5, 8],
    [0, 2, 6, 7, 11],
    [0, 2, 4, 5, 10],
]


def verified(root, run, name):
    raw = (root / run["run"] / name).read_bytes()
    (meta,) = [x for x in run["files"] if x["name"] == name]
    if len(raw) != meta["bytes"] or sha256(raw).hexdigest() != meta["sha256"]:
        raise ValueError(f"Release mismatch in {run['run']}/{name}")
    return raw


def read_journals(raw, n):
    """Extract measured arrival versions as offsets from each home’s own seal."""
    data = np.frombuffer(raw, dtype="<u4").astype(np.int64)
    starts = np.full((n, n), -1, dtype=np.int32)
    seen = set()
    i = 0
    while i < len(data):
        h, length = data[i : i + 2]
        assert 0 <= h < n and h not in seen
        seen.add(h)
        i += 2
        end = i + length
        r = 0
        while i < end:
            v, m = data[i : i + 2]
            assert v == 4 + r and m > 0
            i += 2
            runs = data[i : i + 2 * m].reshape(-1, 2)
            i += 2 * m
            for a, b in runs:
                assert 0 <= a < b <= n and (starts[h, a:b] == -1).all()
                starts[h, a:b] = r
            r += 1
        assert i == end and starts[h, h] == 0 and (starts[h] == 0).sum() == 1
    assert len(seen) == n and (starts >= 0).all()
    return starts


def predict_arrivals(starts):
    """Build a graph solely from first deliveries. Withhold the remaining journals."""
    n = len(starts)
    assert np.array_equal(starts == 1, starts.T == 1)
    assert ((starts == 1).sum(axis=1) == 3).all()
    contacts = np.nonzero(starts == 1)[1].reshape(n, 3).tolist()
    pred = np.full_like(starts, -1)
    for h in range(n):
        queue = [h]
        d = [-1] * n
        d[h] = 0
        for j in queue:
            for k in contacts[j]:
                if d[k] < 0:
                    d[k] = d[j] + 1
                    queue.append(k)
        assert len(queue) == n
        pred[h] = d
    assert np.array_equal(pred, starts)
    return pred, contacts


def order(starts, contacts):
    """Count ordered pairs by the exact delivery inequality on each archived journal."""
    n = len(starts)
    last = starts.max(axis=1).astype(np.int64)
    events = int((last + 1).sum())
    # For each (receiver,source), sum all earlier source versions visible by
    # each receiver version. Exclude reflexive pairs by subtracting events.
    width = last[:, None] + 1 - starts
    comparable = int((width * (width + 1) // 2).sum()) - events
    max_v = 4 + int(last.max())
    # For the contact-difference construction, compare every source arrival
    # against the earliest admissible receiving version.
    a = max_v + 2
    assert np.all(last[contacts] + 1 >= last[:, None])
    assert (a - 1) * (max_v + 2) > a * max_v
    # Control: seal(0), seal(k) two contacts apart. A three-edge path through a
    # shared neighbour reaches k at v5 if tubes are shortened to 1/4 per step.
    k = int(np.nonzero(starts[0] == 2)[0][0])
    j = next(x for x in contacts[0] if x in contacts[k])
    assert starts[k, 0] == 2 and 3 / 4 + 4 / (2 * max_v * a) < 1
    return dict(
        delivery_events=events,
        ordered_pairs=comparable,
        incomparable_pairs=events * (events - 1) // 2 - comparable,
        last_version_min=4 + int(last.min()),
        last_version_max=max_v,
        cone_margin_lower=f"1/{2 * a}",
        withheld_versions=events - 2 * n,
        wrong_source_arrivals=0,
        short_tube_control=dict(
            path=[[0, 4], [j, 5], [k, 4], [k, 5]],
            receiver=k,
            first_actual_version=6,
            false_link_to=5,
        ),
    )


def channels(raw, n):
    pg = np.frombuffer(raw, dtype=np.uint8).reshape(n, 3).astype(np.int64)
    x, y, w = [2 * ((pg >> b) & 1) - 1 for b in range(3)]
    q = pg >> 3
    assert np.array_equal(x * y, w) and (q < 12).all()
    bins = np.eye(12, dtype=np.int64)[q]
    return np.column_stack(
        (
            w.sum(axis=1),
            (x[:, :, None] * bins).sum(axis=1),
            (y[:, :, None] * bins).sum(axis=1),
        )
    )


def totals(batches, charges):
    n = len(batches)
    value = np.zeros((n, int(batches.max()) + 1, 25), dtype=np.int64)
    for i, batch in enumerate(batches):
        np.add.at(value[i], batch, charges)
    return value.cumsum(axis=1)


def exact_zeros(sample):
    """Both integer coefficients in each component of sqrt(5) Z must vanish."""
    x, y = sample[:, :, 1:13], sample[:, :, 13:]
    rational = np.eye(12, dtype=np.int64)
    rational -= rational[OPP]
    oblique = rational[NEAR].sum(axis=1)
    zero = np.ones(x.shape[:2], dtype=bool)
    for gram in (rational, oblique):
        ax, ay = x @ gram, y @ gram
        zero &= ((x * ax - y * ay).sum(axis=2) == 0) & (
            (x * ay + y * ax).sum(axis=2) == 0
        )
    # For integer bins, x^T rational x = sum of squares of antipodal
    # differences. Irrational terms cannot cancel a nonzero rational norm.
    null = ((x @ rational) == 0).all(axis=2) & ((y @ rational) == 0).all(axis=2)
    assert not (null & ~zero).any()
    return zero, null


def paths(candidate, contacts):
    """Give every sampled hit the best possible continuation by order alone."""
    longest = 0
    best = []
    before = {}
    for r, column in enumerate(candidate.T):
        after = {}
        for i in np.flatnonzero(column).tolist():
            past = max((before.get(j, []) for j in [i, *contacts[i]]), key=len)
            after[i] = past + [[i, r + 4]]
            if len(after[i]) > longest:
                longest = len(after[i])
                best = after[i]
        before = after
    return dict(longest_consecutive=longest, example=best)


def survey(root, run):
    n = run["homes_in_this_run"]
    receipts = read_journals(verified(root, run, "journals-all.u32"), n)
    inferred, contacts = predict_arrivals(receipts)
    certificate = order(receipts, contacts)
    last = receipts.max(axis=1)
    sampled = np.arange(last.max() + 1)[None, :] <= last[:, None]
    assert int(sampled.sum()) == certificate["delivery_events"]
    outputs = []
    for seed in run["seeds"]:
        s = seed["seed"]
        charge = channels(verified(root, run, f"pages-{s}.bin"), n)
        values = totals(receipts, charge)
        forecast = totals(inferred, charge)
        assert np.array_equal(values, forecast)
        assert (values[np.arange(n), last] == charge.sum(axis=0)).all()
        zero, null = exact_zeros(values)
        candidate = sampled & zero & ~null
        outputs.append(
            dict(
                seed=s,
                sampled_zeros=int((zero & sampled).sum()),
                null_commands=int((null & sampled).sum()),
                nontrivial_zeros=int(candidate.sum()),
                **paths(candidate, contacts),
                observer0_U=values[0, : last[0] + 1, 0].tolist(),
                wrong_forecasts=0,
                zero_versions=dict(
                    sorted(Counter((np.nonzero(candidate)[1] + 4).tolist()).items())
                ),
            )
        )
    return dict(
        run=run["run"], level=run["level"], homes=n, **certificate, seeds=outputs
    )


def audit(root):
    if not __debug__:
        raise RuntimeError("Leave assertions enabled")
    raw = (root / "manifest.json").read_bytes()
    if sha256(raw).hexdigest() != MANIFEST:
        raise ValueError("Expected the Janus v1 release manifest")
    m = json.loads(raw)
    index = {run["run"]: run for run in m["runs"]}
    runs = [survey(root, index[f"sphere-L{level}-every-journal"]) for level in range(4)]
    return dict(
        release=m["release"],
        manifest_sha256=MANIFEST,
        event_order="seal to final collection, counted once per size",
        measured_channels=["U", "12 X bins", "12 Y bins"],
        levels=runs,
    )


if __name__ == "__main__":
    print(json.dumps(audit(Path(sys.argv[1])), indent=2, sort_keys=True))
