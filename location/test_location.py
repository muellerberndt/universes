"""Only generated meshes and synthetic meter arrays. No delivered archive enters."""

from itertools import product
import copy
import json
import unittest
from unittest.mock import patch
import numpy as np
from scipy.sparse.csgraph import shortest_path
from scipy.sparse import csr_matrix
from scipy.sparse.linalg import spsolve

from model.candidate_laws.chime import sphere
import location as loc


def fixture(seed=311):
    """A detector fixture with one returning double, a distant vacancy, and planted meters."""
    rng = np.random.default_rng(seed)
    faces = sphere.sphere(3).tolist()
    peers = [sorted(row) for row in sphere.adjacency(faces)]
    n = len(faces)
    edges = sorted(
        {
            tuple(sorted(set(faces[a]) & set(faces[b])))
            for a in range(n)
            for b in peers[a]
        }
    )
    address = {edge: j for j, edge in enumerate(edges)}
    pair = sorted((a, b) for a in range(n) for b in peers[a] if a < b)
    sl = np.array(
        [
            [address[tuple(sorted(set(faces[a]) & set(faces[b])))] for b in peers[a]]
            for a in range(n)
        ]
    )
    load = np.ones(n, dtype=int)
    u, v = pair[0]
    load[u] = 2
    load[
        next(a for a in range(n) if a not in (u, v) and a not in peers[u] + peers[v])
    ] = 0
    info = dict(
        faces=faces,
        partners=peers,
        neighbors=peers,
        level=3,
        seed=1804,
        passes=19,
        initial_loads=load.tolist(),
        stop_flags=[3] * 19 + [1],
    )
    codes = np.empty((18, n, 3), "u1")
    signs = rng.choice([-1, 1], size=(18, len(pair)))
    gains = np.zeros_like(signs)
    even = np.empty_like(gains, dtype=bool)
    for t in range(18):
        for a, b in pair:
            i, j = peers[a].index(b), peers[b].index(a)
            address = sl[a, i]
            before = 27 * load[a] + 9 * load[b]
            old_a, old_b = load[a], load[b]
            assert abs(old_a - old_b) <= 1
            if (a, b) == (u, v):
                load[a], load[b] = old_b, old_a
            gains[t, address] = load[a] - old_a
            even[t, address] = (old_a + old_b) % 2 == 0
            if not even[t, address]:
                signs[t, address] = np.sign(load[a] - load[b])
            codes[t, a, i] = before + 3 * load[a] + load[b]
            codes[t, b, j] = 27 * old_b + 9 * old_a + 3 * load[b] + load[a]
    nedge = len(edges)
    common = rng.normal(size=(18, nedge))
    rows = dict(
        codes=codes,
        lo=common + signs,
        hi=common - signs,
        close=rng.normal(size=(18, nedge)),
        flag=np.full(18, 3, "u1"),
    )
    return info, rows, gains, even, signs, sl


def chunk(rows, i, j):
    return {key: value[i:j] for key, value in rows.items()}


def observation(info, rows, C):
    x = loc.Localized(info, C)
    for i, j in ((0, 1), (1, 4), (4, 13), (13, 18)):
        x.observe(i, chunk(rows, i, j))
    x.observe(18, {})  # later meters must never be inspected
    return x


def profile():
    q = np.arange(15.0)
    return dict(
        near=dict(h=(np.sin(0.73 * q) + 0.25 * np.cos(1.7 * q)).tolist()),
        far=dict(h=(np.cos(1.1 * q) + 0.1 * q).tolist()),
    )


class TestLocalized(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.info, cls.rows, cls.gains, cls.even, cls.signs, cls.sl = fixture()
        cls.C, _ = loc.full_modes.oriented(cls.info)
        cls.fresh = observation(cls.info, cls.rows, cls.C)
        cls.sums = cls.fresh._statistics()
        cls.profiles = profile()

    def test_graph_and_full_variance(self):
        C = self.C
        x = self.fresh
        # Independent dense graph built from face triangles.
        graph = np.zeros((C.shape[1],) * 2, dtype=int)
        for a, b, c in self.info["faces"]:
            for i, j in ((a, b), (b, c), (a, c)):
                graph[i, j] = graph[j, i] = 1
        pairs = np.argwhere(np.triu(graph))
        dist = shortest_path(graph, directed=False, unweighted=True)
        count = 12
        orig = []
        for y in range(count):
            for e, (a, b) in enumerate(pairs):
                if {dist[y, a], dist[y, b]} != {2, 3}:
                    continue
                x0 = a if dist[y, a] == 2 else b
                mid = np.flatnonzero((dist[y] == 1) & (dist[x0] == 1))
                orig.append((e, y, mid, C[e, x0]))
        orig.sort(key=lambda r: r[0])
        self.assertEqual(len(orig), 300)
        np.testing.assert_array_equal(x.layout.edges, [s[0] for s in orig])
        # Recompute masked currents directly in the two temporal conventions.
        R1 = (self.rows["close"][:-1] - self.gains.cumsum(0)[:-1]) @ C
        R2 = (
            (self.rows["lo"][1:] + self.rows["hi"][1:]) * 0.5
            - self.gains.cumsum(0)[:-1]
        ) @ C
        for d in loc.DIST:
            for j, source in enumerate(loc.SOURCES):
                use = [r for r in orig if self.even[j, r[0]]]
                H = np.zeros((C.shape[1], len(use)))
                X = []
                for p, (e, y, mid, orientation) in enumerate(use):
                    X.append(orientation * self.signs[j, e])
                    if d == "far":
                        H[y, p] = 1
                    else:
                        H[mid, p] = 1 / len(mid)
                a = H @ X
                h, active, choice = x.layout.exposure(self.signs[j], self.even[j], d)
                np.testing.assert_array_equal(h.toarray(), H[x.layout.ids[d]])
                np.testing.assert_array_equal(choice, X)
                np.testing.assert_array_equal(active, a[x.layout.ids[d]])
                cal = self.sums["stats"][d][source]
                self.assertEqual(cal["sources"], len(X))
                np.testing.assert_allclose(cal["ca2"], np.sum((C @ a) ** 2))
                for key, Y in (("mean", (R1 + R2) / 2), ("close", R1), ("opening", R2)):
                    np.testing.assert_allclose(
                        cal["meters"][key]["S"], Y @ a, atol=1e-11
                    )
                    for w in loc.directions(self.profiles, d).values():
                        value = loc.test_stat([self.sums], d, key, w, source)
                        raw = H.T @ (Y[2:15].T @ w)
                        self.assertAlmostEqual(value["S"], raw @ X, places=9)
                        np.testing.assert_allclose(value["V"], raw @ raw)
                        if j == 0:
                            sigma = 1.5 if key == "mean" else 3
                            cov = (
                                C[:, x.layout.ids[d]].T @ C[:, x.layout.ids[d]]
                            ).toarray()
                            model = sigma * (active @ cov @ active) * (w @ w)
                            np.testing.assert_allclose(value["meter_variance"], model)
                            if d == "near":
                                self.assertNotEqual(
                                    model,
                                    sigma
                                    * ((np.diag(cov) * active) @ active)
                                    * (w @ w),
                                )
                        else:
                            self.assertNotIn("meter_z", value)
                # Enumerate eight hidden coin choices for variance of one aggregate.
                r = H[:, :8].T @ R1[3]
                draws = np.array(list(product((-1, 1), repeat=len(r)))) @ r
                np.testing.assert_allclose(draws.var(), r @ r)
        self.assertEqual(self.sums["status"], "ready")
        single = loc.Localized(self.info, self.C)
        single.observe(0, self.rows)
        self.assertEqual(self.sums, single._statistics())

    def test_gradient_and_alternative_shapes(self):
        rng = np.random.default_rng(781)
        # D derived from the local triangle list only.
        D = np.zeros((len(self.sl), self.C.shape[0]), dtype=np.int64)
        for i, peers in enumerate(self.info["partners"]):
            for j, k in enumerate(peers):
                D[i, self.sl[i, j]] = 1 if i < k else -1
        self.assertEqual(np.count_nonzero(D @ self.C), 0)
        phi = rng.integers(-5, 6, len(D))
        field = phi @ D
        self.assertGreater(field @ field, 0)
        np.testing.assert_array_equal(field @ self.C, np.zeros(self.C.shape[1]))
        # Match the actual nonzero changes of charge by a different pure gradient.
        f = self.gains[0]
        d = csr_matrix(D[:-1])
        z = d.T @ spsolve(d @ d.T, d @ f)
        self.assertGreater(np.linalg.norm(z), 0)
        np.testing.assert_allclose(D @ z, D @ f, atol=1e-10)
        np.testing.assert_allclose(self.C.T @ z, 0, atol=1e-12)
        # Plant a current-subtracted signal and inject both delayed rivals.
        for name in ("signal", "early", "late", "other_distance"):
            E = self.gains.cumsum(0).astype(float)
            for distance in loc.DIST:
                _, A, _ = self.fresh.layout.exposure(
                    self.signs[0], self.even[0], distance
                )
                selected = self.profiles[distance]["h"]
                alt = self.profiles["far" if distance == "near" else "near"]["h"]
                shape = {
                    "signal": selected[1:-1],
                    "early": selected[2:],
                    "late": selected[:-2],
                    "other_distance": alt[1:-1],
                }[name]
                # Plant both distance profiles jointly, including overlapping seams.
                if distance == "near":
                    ids = self.fresh.layout.ids[distance]
                    target = A[:, None] * shape
                else:
                    ids = np.r_[ids, self.fresh.layout.ids[distance]]
                    target = np.vstack([target, A[:, None] * shape])
            R = self.C[:, ids]
            E[2:15] += (R @ spsolve((R.T @ R).tocsc(), target)).T
            rows = {k: x.copy() for k, x in self.rows.items()}
            rows["close"][:] = E
            rows["lo"][1:] = E[:-1] + self.signs[1:]
            rows["hi"][1:] = E[:-1] - self.signs[1:]
            result = observation(self.info, rows, self.C)._statistics()
            pred = loc.forecast([result], self.profiles)
            for distance in loc.DIST:
                for key, w in loc.directions(self.profiles, distance).items():
                    model = pred[distance]["contrasts"][key]
                    for meter in loc.METERS:
                        obs = loc.test_stat([result], distance, meter, w, "first")
                        if name == "signal":
                            self.assertAlmostEqual(
                                obs["meter_z"], model["expected_z"][meter], places=9
                            )
                        elif name == key:
                            self.assertAlmostEqual(obs["meter_z"], 0.0, places=9)
                            self.assertIsNone(obs["sign_z"])

    def test_sharp_rival_invariance(self):
        rng = np.random.default_rng(214)
        X = np.array(list(product((-1, 1), repeat=8)))
        for d, other in (("near", "far"), ("far", "near")):
            H = self.fresh.layout.H[d][:, :8].toarray()
            h = np.asarray(self.profiles[d]["h"])
            shifted = (h[:-2], h[2:], np.asarray(self.profiles[other]["h"])[1:-1])
            b = rng.normal(size=(len(H), 13))
            # Arbitrary sign-dependent offsets and amplitudes per listener.
            a = np.sin(X @ rng.normal(size=(8, len(H))))
            c = (X @ rng.normal(size=(8, len(H)))) ** 2
            for name, v in zip(loc.RIVALS[1:], shifted, strict=True):
                w = loc.directions(self.profiles, d)[name]
                R = b + a[:, :, None] * v + c[:, :, None]
                fixed = H.T @ (b @ w)
                actual = (R @ w) @ H
                np.testing.assert_allclose(
                    actual, np.broadcast_to(fixed, actual.shape), atol=1e-12
                )
                z = np.sum(actual * X, axis=1) / np.linalg.norm(fixed)
                self.assertAlmostEqual(z.mean(), 0.0, places=11)
                self.assertAlmostEqual(z.var(), 1.0, places=11)
                # A mean-zero extra term can break the sharp rival.
                disturbed = R + X[:, 0, None, None] * w
                self.assertGreater(np.ptp(((disturbed @ w) @ H)[:, 0]), 1e-3)

    def test_each_timing_gate(self):
        # Decision logic only. Veto each of 24 inputs while every other one passes.
        mock_rows = copy.deepcopy(self.sums)
        for d in loc.DIST:
            for blank in mock_rows["stats"][d]["blanks"].values():
                blank.update(S=0.0, V=1.0)
        veto = None

        def statistic(rows, d, meter, w, source):
            if source == "second":
                return dict(sign_z=0.0)
            name = next(
                k
                for k, u in loc.directions(self.profiles, d).items()
                if np.array_equal(w, u)
            )
            return {
                z: (loc.CUT - 0.1 if veto == (d, meter, name, z) else loc.CUT + 0.1)
                for z in ("sign_z", "meter_z")
            }

        with patch.object(loc, "test_stat", new=statistic):
            self.assertTrue(loc.evaluate([mock_rows], self.profiles)["temporal"])
            for veto in product(
                loc.DIST, ("close", "opening"), loc.RIVALS[1:], ("sign_z", "meter_z")
            ):
                panel = loc.evaluate([mock_rows], self.profiles)
                self.assertTrue(panel["signal"])
                self.assertFalse(panel["temporal"])

    def test_controls_and_pooled_scales(self):
        single = loc.evaluate([self.sums], self.profiles)
        pooled = loc.evaluate([self.sums] * 4, self.profiles)
        for d in loc.DIST:
            for j in ("first", "second"):
                a = single["panels"][d]["meters"]["mean"]["signal"][j]
                p = pooled["panels"][d]["meters"]["mean"]["signal"][j]
                self.assertAlmostEqual(2 * a["sign_z"], p["sign_z"])
        # Coinciding profiles leave the cross-distance comparison unresolved.
        dup = dict.fromkeys(loc.DIST, self.profiles["near"])
        self.assertIsNone(loc.directions(dup, "near")["other_distance"])
        self.assertFalse(loc.evaluate([self.sums], dup)["temporal"])
        # Aligned null readings must trip the blank veto.
        planted = copy.deepcopy(self.sums)
        planted["stats"]["far"]["blanks"]["initial"] = dict(S=9.0, V=1.0)
        self.assertEqual(
            loc.evaluate([planted], self.profiles)["status"], "failed blank"
        )
        planted["stats"]["far"]["blanks"]["initial"] = dict(S=0.0, V=0.0)
        self.assertFalse(loc.evaluate([planted], self.profiles)["blanks_clear"])
        planted = copy.deepcopy(self.sums)
        arm = planted["stats"]["near"]["second"]["meters"]["mean"]
        w = loc.directions(self.profiles, "near")["signal"]
        arm["S"][loc.SL] = (-10000 * w).tolist()
        self.assertEqual(
            loc.evaluate([planted], self.profiles)["status"], "failed blank"
        )
        self.assertIsNone(loc.zscore(0.0, 0.0))
        self.assertAlmostEqual(loc.CUT, 4.803465830332833)

    def test_synthetic_reductions(self):
        # Reuse the fixture only as summation algebra. No delivery is asserted.
        dev = [
            dict(self.sums, level=i // 4 + 3, sphere=f"synthetic-{i}")
            for i in range(12)
        ]
        held = [dict(self.sums, level=6, sphere=f"test-{i}") for i in range(4)]
        design = [copy.deepcopy(row) for row in held]
        for row in design:
            for d in loc.DIST:
                del row["stats"][d]["first"]["meters"]
                del row["stats"][d]["second"], row["stats"][d]["blanks"]
        # Replace only roster verification. Retain every aggregate and digest check.
        with patch.object(loc, "roster", return_value=dev):
            training = json.loads(loc.encode(loc.train({})))
        model = loc.checked(training)
        self.assertEqual(len(model["leave_one_out"]), 4)
        for d in loc.DIST:
            v = self.sums["stats"][d]["first"]
            h = np.convolve(
                v["meters"]["mean"]["S"], np.ones(3) / (3 * v["a2"]), mode="valid"
            )
            np.testing.assert_allclose(model["profile"][d]["h"], h)
        with patch.object(loc, "roster", return_value=design):
            forecast = json.loads(loc.encode(loc.power({}, training)))
        with patch.object(loc, "roster", return_value=held):
            self.assertEqual(forecast, loc.power({}, training))
            result = loc.checked(
                json.loads(loc.encode(loc.score({}, training, forecast)))
            )
            self.assertEqual(len(result["individual"]), 4)
            self.assertFalse(result["replicated"])
            forecast["value"]["cut"] += 0.1
            with self.assertRaises(ValueError):
                loc.score({}, training, forecast)
        with patch.object(loc, "roster", return_value=held[:3]):
            self.assertEqual(
                loc.checked(loc.power({}, training))["status"], "unresolved"
            )

    def test_bad_or_incomplete_stream(self):
        x = loc.Localized(self.info, self.C)
        x.observe(0, chunk(self.rows, 0, 17))
        self.assertEqual(x._statistics()["status"], "unresolved")
        with self.assertRaises(ValueError):
            x.observe(16, chunk(self.rows, 16, 18))
        broken = chunk(self.rows, 0, 18)
        broken["flag"] = broken["flag"].copy()
        broken["flag"][4] = 2
        x = observation(self.info, broken, self.C)
        self.assertEqual(x._statistics()["status"], "unresolved")
        x = loc.Localized(dict(self.info, passes=17, stop_flags=[3] * 17 + [0]), self.C)
        self.assertEqual(x._statistics()["status"], "unresolved")
        x = loc.Localized(
            dict(self.info, initial_loads=[1] * len(self.info["faces"])), self.C
        )
        self.assertEqual(x._statistics()["status"], "unresolved")
        broken = chunk(self.rows, 0, 18)
        broken["codes"] = broken["codes"].copy()
        broken["codes"][1, 1, 0] = 81
        with self.assertRaises(ValueError):
            observation(self.info, broken, self.C)
        bad = loc.signed(dict(value=1))
        bad["value"]["value"] = 2
        with self.assertRaises(ValueError):
            loc.checked(bad)
        train = loc.train({})
        f = loc.power({}, train)
        self.assertEqual(loc.checked(loc.score({}, train, f))["status"], "unresolved")


if __name__ == "__main__":
    unittest.main()
