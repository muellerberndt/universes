"""Small exact and fault-injection controls. No generated paths enter release scores."""

from itertools import product
import math
import unittest
import numpy as np

from heading import Heading, Score, chart, forecast, TILT


def tiny():
    faces, r = chart(0)
    edges = {
        (a, b): i for i, row in enumerate(faces) for a, b in zip(row, np.roll(row, -1))
    }
    nbr = [[edges[b, a] for a, b in zip(row, np.roll(row, -1))] for row in faces]
    loads = [1] * 20
    loads[0], loads[13] = 0, 2
    model = Heading(
        dict(
            level=0,
            seed=1,
            faces=faces,
            neighbors=nbr,
            partners=[sorted(row) for row in nbr],
            initial_loads=loads,
        )
    )

    def row(move=None):
        words = np.full(60, 40, dtype=np.uint8)
        for i, (a, b) in enumerate(model.endpoints):
            x, y = loads[a], loads[b]
            assert abs(x - y) <= 1
            z, w = (y, x) if (a, b) == move else (x, y)
            words[model.left[i]] = 27 * x + 9 * y + 3 * z + w
            words[model.right[i]] = 27 * y + 9 * x + 3 * w + z
            loads[a], loads[b] = z, w
        return words.reshape(20, 3)

    return model, row


class TestHeading(unittest.TestCase):
    def test_enumeration(self):
        r = np.array([[1.0, 0, 0], [0, 1.0, 0], [-1.0, 0, 0]])
        a, b = np.array([0, 1, 2]), np.array([1, 2, 0])
        diff, f, S = forecast(r, a, b, [slice(i, i + 1) for i in range(3)], 2)
        u = r[1]
        for early in (False, True):
            for start in range(3):
                sigma = math.sqrt(u @ S[start] @ u - (u @ f[start]) ** 2)
                history = []
                for bits in product((False, True), repeat=6):
                    i = start
                    score = Score()
                    weight = np.ones(2)
                    for j, flip in enumerate(bits):
                        if early and j == 2 and i == 1:
                            break
                        k, e = divmod(j, 3)
                        x, y = a[e], b[e]
                        if i not in (x, y):
                            continue
                        d = (1 if i == x else -1) * (u @ diff[k, e]) / sigma
                        v = score.event(d, flip)
                        weight *= 1 + np.array([1, -1]) * math.tanh(TILT * v)
                        if flip:
                            i = x + y - i
                    if not early:
                        self.assertAlmostEqual(
                            score.residual, (u @ (r[i] - f[start])) / sigma
                        )
                    result = score.result()
                    np.testing.assert_allclose(
                        np.exp([result["continuation"], result["reversal"]]),
                        weight,
                        rtol=1e-13,
                    )
                    history.append((score.residual, score.variance, *weight, *r[i]))
                z, v, forward, back, *coords = np.array(history).T
                self.assertAlmostEqual(z.mean(), 0)
                self.assertAlmostEqual((z * z).mean(), v.mean())
                self.assertAlmostEqual(forward.mean(), 1)
                self.assertAlmostEqual(back.mean(), 1)
                self.assertGreater((forward * z).mean(), 0)
                self.assertLess((back * z).mean(), 0)
                if not early:
                    self.assertAlmostEqual(v.mean(), 1)
                    np.testing.assert_allclose(
                        np.mean(coords, axis=1), f[start], atol=1e-14
                    )
                    np.testing.assert_allclose(
                        np.array(coords) @ np.array(coords).T / 64, S[start], atol=1e-14
                    )

    def test_origin_and_blocks(self):
        reader, frame = tiny()
        reader.add(0, np.stack([frame() for _ in range(5)]))
        self.assertIsNone(reader.train)
        reader.add(5, frame((0, 1))[None])
        self.assertIsNone(reader.test)
        reader.add(6, frame((1, 2))[None])
        self.assertEqual(reader.test.headings, 1)
        self.assertEqual(reader.test.undefined, 1)
        reader.add(7, frame()[None])
        self.assertEqual(reader.first.full, 1)
        self.assertGreater(reader.first.opportunities, 0)
        self.assertEqual(reader.first.result(), reader.repeated.result())

    def test_corrupt_contact(self):
        reader, frame = tiny()
        with self.assertRaisesRegex(ValueError, "wrong contact block"):
            reader.add(1, frame()[None])
        bad = frame()
        bad[0, 0] = 40
        with self.assertRaises(ValueError):
            reader.add(0, bad[None])


if __name__ == "__main__":
    unittest.main()
