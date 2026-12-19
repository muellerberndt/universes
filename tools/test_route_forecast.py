import math
import unittest

from route_forecast import angle, combined, direction, forecast, positions, score


class RouteTest(unittest.TestCase):
    def test_straight(self):
        for d in (0.1, 1.0, 2.0):
            a, b, c = [(math.cos(t), math.sin(t), 0.0) for t in (-d, 0, d)]
            f, s, span = forecast(a, b, c)
            self.assertAlmostEqual(f, 0.0)
            self.assertAlmostEqual(s, d)
            self.assertAlmostEqual(span, min(2 * d, 2 * math.pi - 2 * d))
            reverse, stay, span = forecast(a, b, a)
            self.assertAlmostEqual(reverse, angle(a, c))
            self.assertAlmostEqual(stay, d)
            self.assertAlmostEqual(span, 0.0)

    def test_ties_and_weights(self):
        self.assertAlmostEqual(angle(direction(0, 0), direction(13, 0)), math.pi)
        empty = score([0] * 4, 2, 2)
        self.assertIsNone(empty["stay"])
        holds = score([0] * 5, 2, 2)
        self.assertEqual(holds["ties"], 1)
        two = score([0, 0, 1, 1, 0, 0, 1, 1, 0], 2, 2)
        self.assertEqual(two["windows"], 2)
        self.assertEqual(two["closer"], 0)
        self.assertAlmostEqual(
            combined([empty, holds, two])["stay"], two["stay"] * math.sqrt(2 / 3)
        )

    def test_same_write_and_stop(self):
        t = dict(first=7, last=11, moves=4, start=0, end=4)
        path = [[7, 1], [7, 2], [10, 3], [11, 4]]
        self.assertEqual(positions(path, t, 11, 10), [2, 2, 2, 3])
        with self.assertRaises(ValueError):
            positions(path[:2] + [[6, 3], [11, 4]], t, 11, 10)


if __name__ == "__main__":
    unittest.main()
