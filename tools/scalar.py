"""Measure the Janus signed arrival field using only published pages and journals.

Python 3.10+. Run python scalar.py path/to/release > scalar.json.
The release directory contains manifest.json and sphere-L{0..3}-every-journal/.
"""

from array import array
from hashlib import sha256
from itertools import accumulate, groupby
from pathlib import Path
import json
import sys


def checked(root, record, name):
    meta = next(file for file in record["files"] if file["name"] == name)
    data = (root / record["run"] / name).read_bytes()
    if len(data) != meta["bytes"] or sha256(data).hexdigest() != meta["sha256"]:
        raise ValueError(f"release file mismatch in {record['run']}/{name}")
    return data


def journals(root, record):
    data = array("I")
    data.frombytes(checked(root, record, "journals-all.u32"))
    if sys.byteorder != "little":
        data.byteswap()
    assert data.itemsize == 4
    n = record["homes_in_this_run"]
    arrivals = [None] * n
    dates = [None] * n
    offset = 0
    while offset < len(data):
        home, size = data[offset : offset + 2]
        assert 0 <= home < n and arrivals[home] is None
        offset += 2
        stop = offset + size
        rows = []
        versions = bytearray(n)
        while offset < stop:
            version, count = data[offset : offset + 2]
            assert version == len(rows) + 4 and count > 0
            offset += 2
            new = array("H")
            for _ in range(count):
                low, high = data[offset : offset + 2]
                assert 0 <= low < high <= n
                offset += 2
                for author in range(low, high):
                    assert not versions[author]
                    versions[author] = version
                    new.append(author)
            rows.append(new)
        assert offset == stop and all(versions)
        assert list(rows[0]) == [home] and len(rows[1]) == 3
        arrivals[home] = rows
        dates[home] = versions
    assert all(arrivals) and offset == len(data)
    last = [len(rows) + 3 for rows in arrivals]
    assert [min(last), max(last)] == record["last_version"]
    neighbours = [list(rows[1]) for rows in arrivals]
    for h, peers in enumerate(neighbours):
        assert all(h in neighbours[p] for p in peers)
        # For each origin, the observed first and last deliveries in a
        # four-home comparison differ by at most two versions. At v+3 the
        # four fresh sets are therefore disjoint from all four pasts at v.
        assert all(
            max(col) - min(col) <= 2
            for col in zip(dates[h], *(dates[p] for p in peers))
        )
    return arrivals, neighbours


def decisions(data, n, expected):
    assert len(data) == 3 * n
    for page in data:
        assert page >> 3 < 12
        assert bool(page & 4) == ((page & 3) in (0, 3))
    sign = [1 if page & 4 else -1 for page in data]
    assert sign.count(-1) == expected
    return [sum(sign[i : i + 3]) for i in range(0, len(sign), 3)]


def peak(values):
    x, a, b, c = values
    if x > max(0, a, b, c):
        return 1
    if x < min(0, a, b, c):
        return -1
    return 0


def count(rows):
    histogram = {}
    closed = total = positive = negative = longest = 0
    for row in rows:
        for sign, group in groupby(enumerate(row), key=lambda item: item[1]):
            if not sign:
                continue
            indices = [i for i, _ in group]
            length = len(indices)
            complete = indices[0] > 0 and indices[-1] + 1 < len(row)
            bins = histogram.setdefault(
                length, dict(length=length, positive=0, negative=0, closed=0)
            )
            bins["positive" if sign > 0 else "negative"] += 1
            bins["closed"] += complete
            positive += length if sign > 0 else 0
            negative += length if sign < 0 else 0
            total += 1
            closed += complete
            longest = max(longest, length)
    return dict(
        positive=positive,
        negative=negative,
        tracks=total,
        closed=closed,
        longest=longest,
        histogram=[histogram[k] for k in sorted(histogram)],
    )


def compare(continuous, fresh):
    values = dict(eligible=0, same=0, opposite=0, none=0, continuous=0)
    for before, new in zip(continuous, fresh, strict=True):
        for i in range(len(before) - 3):
            if not before[i]:
                continue
            sign = before[i]
            values["eligible"] += 1
            if new[i + 3] == sign:
                values["same"] += 1
                values["continuous"] += int(
                    all(t == sign for t in before[i + 1 : i + 4])
                )
            elif new[i + 3] == -sign:
                values["opposite"] += 1
            else:
                values["none"] += 1
    assert values["eligible"] == values["same"] + values["opposite"] + values["none"]
    return values


def witness(traces, sums, increments, neighbours):
    best = None
    result = None
    for h, row in enumerate(traces):
        peers = neighbours[h]
        for sign, group in groupby(enumerate(row), key=lambda item: item[1]):
            if not sign:
                continue
            times = [i for i, _ in group]
            start, end = times[0], times[-1]
            if not start or end == len(row) - 1:
                continue
            margin = min(
                sign * sums[h][t] - max([0] + [sign * sums[p][t] for p in peers])
                for t in times
            )
            key = len(times), margin, -h, -start
            if best is not None and key <= best:
                continue
            best = key
            series = [
                dict(
                    v=t + 4,
                    total=sums[h][t],
                    neighbours=[sums[p][t] for p in peers],
                    fresh=increments[h][t],
                    freshNeighbours=[increments[p][t] for p in peers],
                )
                for t in range(start - 1, end + 2)
            ]
            result = dict(
                home=h,
                neighbours=peers,
                sign=sign,
                start=start + 4,
                end=end + 4,
                before=row[start - 1],
                after=row[end + 1],
                margin=margin,
                series=series,
            )
    return result


def measure(root, record, arrivals, neighbours, seed):
    level, n = record["level"], len(arrivals)
    name = f"pages-{seed['seed']}.bin"
    marks = decisions(checked(root, record, name), n, seed["disagreements"])
    increments = [[sum(marks[j] for j in new) for new in rows] for rows in arrivals]
    if level == 0 and seed["seed"] == 321:
        assert increments[0] == [-1, 3, -2, 4, 1, 1]
    sums = [list(accumulate(row)) for row in increments]
    final = sum(marks)
    assert all(row[-1] == final for row in sums)

    def detect(all_values):
        # zip stops at the first unavailable local version of this quartet.
        return [
            [peak(col) for col in zip(all_values[h], *(all_values[p] for p in peers))]
            for h, peers in enumerate(neighbours)
        ]

    traces = detect(sums)
    fresh = detect(increments)
    supported = [
        [x if x == y else 0 for x, y in zip(a, b, strict=True)]
        for a, b in zip(traces, fresh, strict=True)
    ]
    return dict(
        run=record["run"],
        level=level,
        seed=seed["seed"],
        homes=n,
        first=4,
        last=3 + max(map(len, traces)),
        samples=sum(map(len, traces)),
        **count(traces),
        fresh=count(fresh),
        supported=count(supported),
        disjoint=compare(traces, fresh),
        example=witness(traces, sums, increments, neighbours),
    )


def assess(root):
    if not __debug__:
        raise RuntimeError("Enable Python assertions")
    raw = (root / "manifest.json").read_bytes()
    manifest = json.loads(raw)
    assert manifest["release"] == "20261224-janus-v1"
    runs = []
    for level in range(4):
        label = f"sphere-L{level}-every-journal"
        record = next(r for r in manifest["runs"] if r["run"] == label)
        check = json.loads(checked(root, record, "check.json"))
        assert (
            record["settled"]
            and check["ok"]
            and check["journals_equal"] == 20 * 4**level
        )
        arrivals, neighbours = journals(root, record)
        assert [s["seed"] for s in record["seeds"]] == [321, 881, 20261224]
        for seed in record["seeds"]:
            runs.append(measure(root, record, arrivals, neighbours, seed))
    return dict(
        release=manifest["release"], manifest_sha256=sha256(raw).hexdigest(), runs=runs
    )


if __name__ == "__main__":
    print(json.dumps(assess(Path(sys.argv[1])), separators=(",", ":")))
