"""Test response models for one move on the same two authenticated field records."""

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import shortest_path
from scipy.stats import chi2, norm
from model.candidate_laws.chime import ports
from model.candidate_laws.unison_loom import connection, reader
from model.candidate_laws.unison_weave import law as weave

import current

ALPHA = 0.005 / (4 * 10 * 5 * 2 * 2 * 13)
CUT = float(norm.isf(ALPHA / 2))
SPAN = [(1, 4), (5, 8), (9, 16), (17, 32), (33, 64)]
RINGS = [(0, 0), (1, 1), (2, 3), (4, 7), (8, 11), (12, 10**8)]
MODELS = ("recorded", "omit", "advance", "delay", "reverse", "move_plus", "move_minus")


def require(value, why):
    if not value:
        raise ValueError(why)


def read(info, codes):
    # The right-hand reader checks signs, contact order and both words.
    graph = reader.layout(info)
    require((graph.n, graph.corners) == (1280, 642), "L3 only")
    i, j = graph.pair.T
    u, v = graph.slot.T
    left = codes[:, i, u].astype(int)
    right = codes[:, j, v].astype(int)
    a, b, c, d = [left // p % 3 for p in (27, 9, 3, 1)]
    require(
        np.array_equal(right, 27 * b + 9 * a + 3 * d + c)
        and np.array_equal(a + b, c + d),
        "contact copies",
    )
    gain = c - a
    require(np.array_equal(right // 27 - right // 3 % 3, gain), "opposite gains")
    chosen = (gain != 0) & ((a + b) % 2 == 1) & (u == 2) & (v == 2)
    selected = np.argwhere(chosen[1:])
    if not selected.size:
        return None
    t, e = map(int, selected[0])
    label = t + 2
    ends = np.asarray(
        [sorted(set(info["faces"][x]) & set(info["faces"][y])) for x, y in graph.pair]
    )
    require(
        ends.shape == (len(i), 2) and ends.tolist() == sorted(ends.tolist()),
        "canonical side order",
    )
    links = csr_matrix((np.ones(len(i)), ends.T), shape=(graph.corners, graph.corners))

    def distance(side):
        corner = shortest_path(
            links, directed=False, unweighted=True, indices=ends[side]
        ).min(0)
        return (corner[ends].min(1).astype(int), corner.astype(int))

    steps = distance(e)
    alt = int(np.flatnonzero(steps[0] >= 12)[0])
    details = dict(
        label=label,
        side=e,
        homes=graph.pair[e].tolist(),
        loads=[int(x[label - 1, e]) for x in (a, b, c, d)],
        gain=int(gain[label - 1, e]),
        shifted=alt,
        shifted_homes=graph.pair[alt].tolist(),
        distance=int(steps[0][alt]),
        local_edge=np.flatnonzero(i == 0).tolist(),
        local_corner=sorted(info["faces"][0]),
    )
    return details, gain, steps, distance(alt)


def drives(gains, source):
    t = source["label"] - 1
    e = source["side"]
    x = source["gain"]
    require(abs(x) == 1 and gains[t, e] == x, "wrong transfer")
    for name in MODELS:
        f = gains.copy()
        if name != "recorded":
            f[t, e] -= x
        if name == "advance":
            f[t - 1, e] += x
        if name == "delay":
            f[t + 1, e] += x
        if name == "reverse":
            f[t, e] -= x
        if name.startswith("move_"):
            f[t, source["shifted"]] += x if name == "move_plus" else -x
        yield name, f


def predict(geometry, first, transfer, t, second):
    # Both recursions receive only the first contrast and earlier signed gains.
    if second:
        graph = reader.layout(geometry)
        u = reader.pulses(ports.H[graph.port], np.sqrt(reader.S) * first / 2)
    else:
        graph = connection.Mesh(geometry)
        port = weave.setup(geometry)[-1]
        z = np.expm1(0.5j * np.sqrt(connection.S) * first)[:, None, None]
        u = np.eye(5) + z * ports.P[port] + z.conj() * ports.Q[port]
    m = np.zeros_like(u)
    opening = []
    loops = []
    require(transfer.shape == (t + 63, len(first)), "forecast drive length")
    for k in range(t + 64):
        if second:
            signal, grad = reader.loops_and_gradient(graph, u)
        else:
            rings, grad = graph.evaluate(u)
            signal = connection.channels(rings)
        if k >= t:
            opening.append(
                m[:, :3, :3].diagonal(axis1=1, axis2=2).imag.sum(1)
                if second
                else connection.central(m)
            )
            loops.append(signal)
        if k == t + 63:
            break
        f = transfer[k]
        if second:
            m = m + reader.Y * f[:, None, None] - reader.H * grad
            u = u @ reader.drift(m)
        else:
            u, m = graph.step(u, m, f, grad)
    return np.stack(opening), np.stack(loops)


def support(data, source, steps, alternate):
    def first(side, d, k):
        ans = d[k] + (1 if k else 2)
        if not k:
            ans[side] = 1
        return ans

    counts = {}
    for k, kind in enumerate(("electric", "loop")):
        ref = first(source["side"], steps, k)
        changed = first(source["shifted"], alternate, k)
        for name in MODELS[1:]:
            bound = (
                np.minimum(ref, changed)
                if name.startswith("move_")
                else ref - (name == "advance")
            )
            mask = np.arange(1, 65)[:, None] < bound
            require(
                np.array_equal(data[name][k][mask], data["recorded"][k][mask]),
                "early change: " + name,
            )
            counts[kind + "_" + name] = int(mask.sum())
    return counts


def meter(y, p):
    err = (y - p["recorded"]) / np.sqrt(3)
    power = float(np.sum(err * err))
    tail = float(2 * min(chi2.sf(power, y.size), chi2.cdf(power, y.size)))
    tests = {}
    for name in MODELS[1:]:
        v = (p["recorded"] - p[name]) / np.sqrt(3)
        strength = float(np.linalg.norm(v.ravel()))
        score = float(np.sum(v * err) / strength) if strength else None
        tests[name] = [strength, score, score + strength if strength else None]
    ok = tail >= ALPHA and all(
        w and abs(z) <= CUT and rival > CUT for w, z, rival in tests.values()
    )
    return dict(power=power, tail=tail, tests=tests, passes=bool(ok))


def compare(samples, y, source, distances):
    rows = []
    for k, kind in enumerate(("electric", "loop")):
        r = distances[k]
        home = source["local_" + ("corner" if k else "edge")]
        require(len(home) == 3, "local membership")
        masks = [(str(a), (a <= r) & (r <= b)) for a, b in RINGS]
        masks.append(("home", np.isin(np.arange(len(r)), home)))
        masks.extend(
            ("local" + str(j), np.arange(len(r)) == i) for j, i in enumerate(home)
        )
        for tag, mask in masks:
            if not mask.any():
                continue
            for a, b in SPAN:
                sl = (slice(a - 1, b), mask)
                target = y[k][sl]
                p, q = [
                    {name: m[k][sl] for name, m in model.items()} for model in samples
                ]
                gap = {
                    name: float(
                        np.linalg.norm((p[name] - q[name]).ravel()) / np.sqrt(3)
                    )
                    for name in MODELS
                }
                first = meter(target, p)
                second = meter(target, q)
                rows.append(
                    dict(
                        instrument=kind,
                        group=tag,
                        window=[a, b],
                        count=target.size,
                        native=first,
                        independent=second,
                        gap=gap,
                        resolved=max(gap.values()) < 0.1
                        and first["passes"]
                        and second["passes"],
                    )
                )
    return rows


def score(info, tape):
    selection = read(info, tape["codes"])
    if selection is None:
        return dict(status="no source")
    source, gain, steps, alternate = selection
    t = source["label"]
    if t + 64 > len(gain):
        return dict(status="truncated", source=source)
    geometry = {
        k: info[k] for k in ("level", "faces", "neighbors", "partners", "ballots")
    }
    initial = tape["lo"][0] - tape["hi"][0]
    models = list(drives(gain[: t + 63], source))
    predictions = [
        {key: predict(geometry, initial, f, t, second) for key, f in models}
        for second in [False, True]
    ]
    checks = [support(run, source, steps, alternate) for run in predictions]
    require(checks[0] == checks[1], "support mismatch")
    observed = (
        (tape["lo"][t : t + 64] + tape["hi"][t : t + 64]) / 2,
        tape["rate"][t : t + 64],
    )
    rows = compare(predictions, observed, source, steps)
    curl = current.compare(
        info,
        source["side"],
        observed[0],
        *[{key: m[0] for key, m in run.items()} for run in predictions],
    )
    return dict(
        status="measured",
        source=source,
        checks=checks[0],
        alpha=ALPHA,
        cutoff=CUT,
        panels=rows,
        circulation=curl,
    )
