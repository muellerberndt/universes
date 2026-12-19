"""Algebra and synthetic meter controls. No held surveys."""

from fractions import Fraction as F
from math import exp
from unittest import TestCase, main

from shape import certify, kernel, positive, plus, project, times


class Tests(TestCase):
    def test_error_budget(self):
        self.assertLess(20 * (2 * exp(-12.5) + 12.5 * exp(-11.5)), .0027)

    def test_common(self):
        # Different scales, arbitrary sign and shape direction.
        for a, b in [(1, 0), (0, 1), (1, 1), (-123, 31)]:
            for factor in [0, -10, F(2, 5)]:
                s = (F(100 * a), F(100 * b))
                one = kernel(s, (F(5), F(1), F(2)))
                two = kernel(times(factor, s), (F(8), F(4), F(3)))
                self.assertIsNone(certify(one, two))

    def test_interior_and_boundaries(self):
        x, y = (F(2), F(0), -F(1)), (-F(1), F(0), F(2))
        self.assertEqual(certify(x, y), F(1, 2))
        self.assertIsNone(certify(x, times(-1, x)))
        self.assertIsNone(certify((F(0), F(0), F(1)), (F(0), F(0), F(1))))
        self.assertIsNone(kernel((F(100), F(0)), (F(1), F(0), F(0))))
        self.assertEqual(certify((F(1), F(0), F(1)), y), F(1))
        self.assertEqual(certify(y, (F(1), F(0), F(1))), F(0))

    def test_folded_qr_and_covariance(self):
        # Full QR factor, distinctly timed signals and a large fixed offset.
        p = [F(1), F(-1)] + [F(0)] * 11
        q = p[-2:] + p[:-2]
        w = [[F(i == j) for j in range(13)] for i in range(13)]
        def row(d, shape, amp):
            s = [F(0)] * 2 + [amp * x + 847 for x in shape] + [F(0)] * 2
            data = dict(meters=dict(close=dict(W=w, S=s)), ca2=F(10))
            return dict(stats={d: dict(first=data)})
        def measure(d, shape):
            return project([row(d, shape, 120), row(d, shape, -20)], d, "close", (p, q))
        a = measure("near", p)
        b = measure("far", q)
        for kind in ("meter", "sign"):
            weight = certify(a[kind], b[kind])
            self.assertIsNotNone(weight)
            self.assertTrue(positive(plus(times(weight, a[kind]), times(1 - weight, b[kind]))))
            self.assertIsNone(certify(a[kind], measure("far", p)[kind]))
        self.assertEqual(a["sign"], kernel((F(200), F(0)), (F(4), F(0), F(4))))
        self.assertEqual(a["meter"], kernel((F(200), F(0)), (F(120), F(0), F(120))))


if __name__ == "__main__":
    main()
