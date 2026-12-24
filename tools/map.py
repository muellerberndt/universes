"""Export angular charts for all complete Janus journals.

Run python tools/map.py RELEASE_DIR --out data with surface.py alongside this file.
Indices of homes, vertices and rings are zero-based. The first column of each
history is local version 4. There is no extrapolation after the last record.
Null means no reading, winding 127 means unresolved. Coordinates serve only
to display the supplied chart and are never used to infer a measurement.
"""

import argparse
import json
from pathlib import Path

import numpy as np

from surface import (
    ABSENT,
    BASE,
    chart,
    commands,
    deliveries,
    edges,
    load_file,
    windings,
)


def unit(rows):
    return rows / np.linalg.norm(rows, axis=1, keepdims=True)


def geometry(level, rings, pairs, contacts):
    """Match the released Screen construction and its directed contact order."""
    adjacency = np.zeros((12, 12))
    for tri in BASE:
        for i, j in edges(tri):
            adjacency[i, j] = adjacency[j, i] = 1
    # The three-dimensional eigenspace is defined up to an overall rotation.
    vals, vectors = np.linalg.eigh(adjacency)
    vertices = unit(vectors[:, np.isclose(vals, np.sqrt(5))])
    if np.linalg.det(vertices[list(BASE[0])]) < 0:
        vertices[:, 2] *= -1
    assert all(np.linalg.det(vertices[list(tri)]) > 0 for tri in BASE)

    # Each new corner is the unit midpoint of one previous corner pair.
    for depth in range(level):
        a, b = chart(depth)[1].T
        vertices = np.concatenate([vertices, unit(vertices[a] + vertices[b])])
    assert len(vertices) == len(rings)

    corners = [[] for _ in range(20 * 4**level)]
    directed = {}
    for k, ring in enumerate(rings):
        for i, j in edges(ring):
            corners[i].append(k)
            directed[i, j] = k
    assert all(len(c) == 3 for c in corners)
    assert all(
        directed[i, j] == a and directed[j, i] == b
        for (i, j), (a, b) in zip(contacts, pairs)
    )
    homes = unit(vertices[corners].sum(axis=1))
    return dict(
        homes=homes.round(9).tolist(),
        vertices=vertices.round(9).tolist(),
        rings=rings,
        contacts=contacts.tolist(),
        pairs=pairs.tolist(),
    )


def cumulative(raw, arrival, last):
    """Raw U from the signed w bit of each page, counted once on arrival."""
    n = len(arrival)
    pages = np.frombuffer(raw, dtype="u1").reshape(n, 3)
    local = np.where(pages & 4, 1, -1).sum(axis=1)
    values = np.zeros((n, int(last.max()) - 3), dtype="i8")
    for i, t in enumerate(arrival):
        np.add.at(values[i], t, local)
    values = values.cumsum(axis=1)
    assert np.array_equal(values[:, 0], local)
    assert np.all(values[np.arange(n), last - 4] == local.sum())
    return np.where(
        np.arange(values.shape[1]) + 4 <= last[:, None], values, None
    ).tolist()


def export(root, out):
    if not __debug__:
        raise RuntimeError("Assertions required")
    meta = json.loads((root / "manifest.json").read_text())
    assert meta["release"] == "20261224-janus-v1"
    out.mkdir(parents=True, exist_ok=True)
    for level in range(4):
        run = next(
            r for r in meta["runs"] if r["run"] == f"sphere-L{level}-every-journal"
        )
        rings, pairs, contacts, adjacent = chart(level)
        static = geometry(level, rings, pairs, contacts)
        n = len(static["homes"])
        assert n == run["homes_in_this_run"]
        arrival, last = deliveries(
            load_file(root, run, "journals-all.u32"), n, adjacent
        )
        assert [last.min(), last.max()] == run["last_version"]
        for seed in meta["seeds"]:
            raw = load_file(root, run, f"pages-{seed}.bin")
            degree = windings(commands(raw, arrival), last, pairs, contacts, rings)
            w = np.where(degree == ABSENT, None, degree).tolist()
            u = cumulative(raw, arrival, last)
            result = dict(**static, w=w, u=u)
            path = out / f"map-L{level}-{seed}.json"
            path.write_text(json.dumps(result, separators=(",", ":")) + "\n")
            print(path, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("release", type=Path)
    parser.add_argument("--out", type=Path, default=Path("data"))
    args = parser.parse_args()
    export(args.release, args.out)
