"""Independent geometry and signed controls for the range test."""

import unittest

import numpy as np
from scipy.sparse.csgraph import shortest_path
from scipy.sparse import csr_matrix

from excitations import sphere
from full_modes import oriented
from reach import masks, sites, stats, exposure, CUT


class ReachTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        faces = sphere.sphere(4)
        info = dict(faces=faces.tolist(), partners=sphere.adjacency(faces))
        cls.C, _ = oriented(info)
        cls.pairs = cls.C.indices.reshape(-1, 2)
        cls.adj = csr_matrix(
            (np.ones(cls.C.nnz), (cls.pairs.ravel(), cls.pairs[:, ::-1].ravel()))
        )

    def test_geometry(self):
        C = self.C
        for d in range(8):
            j = sites(4, d)
            edges, dest, sign = masks(C, j, d)
            distances = shortest_path(
                self.adj, directed=False, unweighted=True, indices=np.arange(j)
            )
            distances[np.arange(j), np.arange(j)] = 0
            nearest = distances.min(0)
            x = nearest[self.pairs]
            expect = np.flatnonzero((x.min(1) == d) & (x.max(1) > d))
            np.testing.assert_array_equal(expect, edges)
            a = distances[dest[:, None], self.pairs[edges]]
            np.testing.assert_array_equal(a.min(1), d)
            inner = self.pairs[edges, a.argmin(1)]
            np.testing.assert_array_equal(np.asarray(C[edges, inner]).ravel(), sign)
            if d:
                self.assertTrue(((distances <= d).sum(0) <= 1).all())

    def test_calibration(self):
        edges, dest, polarity = masks(self.C, sites(4, 1), 1)
        n = sites(4, 1)
        choice = np.ones(self.C.shape[0], dtype=int)
        choice[edges] = polarity
        a, counts = exposure(edges, dest, polarity, n, choice, choice != 0)
        x = stats(a, counts, [a, -a, np.zeros(n)])
        z = x["S"][0] / np.sqrt(x["V"][0])
        self.assertGreater(z, CUT)
        self.assertEqual(x["S"][1], -x["S"][0])
        self.assertEqual(x["V"][1], x["V"][0])
        self.assertEqual(x["V"][2], 0.0)

    def test_not_separate(self):
        with self.assertRaises(ValueError):
            masks(self.C, sites(4, 0), 1)


if __name__ == "__main__":
    unittest.main()
