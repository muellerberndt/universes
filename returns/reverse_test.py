"""Synthetic contact words on a triangular prism. No settlement or archive."""

import unittest

import numpy as np

if __package__:
    from .reverse import previous
else:
    from reverse import previous


# Each home participates three times, often at different slots on the two
# reports. These are contact tests, with no sphere or stopping hypothesis.
ORDER = ((0, 1), (1, 4), (3, 5), (3, 4), (1, 2), (0, 2), (2, 5), (0, 3), (4, 5))


def words(initial, *swaps):
    partners = [[] for _ in initial]
    for i, j in ORDER:
        partners[i].append(j)
        partners[j].append(i)
    info = dict(
        partners=partners,
        neighbors=[sorted(ps) for ps in partners],
        passes=len(swaps),
        initial_loads=initial,
        level=0,
    )
    codes = np.empty((len(swaps), len(initial), 3), dtype=np.uint8)
    loads = initial.copy()
    for t, moves in enumerate(swaps):
        for i, j in ORDER:
            a, b = loads[i], loads[j]
            if (i, j) in moves:
                assert abs(a - b) == 1
                c, d = b, a
            elif abs(a - b) == 2:
                c, d = 1, 1
            else:
                c, d = a, b
            loads[i], loads[j] = c, d
            codes[t, i, partners[i].index(j)] = a * 27 + b * 9 + c * 3 + d
            codes[t, j, partners[j].index(i)] = b * 27 + a * 9 + d * 3 + c
    return info, codes


class BackwardTest(unittest.TestCase):
    def test_both_signs_dwell_and_final_close(self):
        for sign in (-1, 1):
            data = words(
                [1 + sign, 1, 1, 1, 1, 1],
                (),
                ((0, 1), (1, 2), (0, 2)),
                ((0, 1),),
                (),
                ((1, 2),),
                ((0, 2),),
                (),
            )
            self.assertEqual(
                previous(*data),
                {
                    2: (1, sign, [0, 0]),
                    6: (2, sign, [0, 1, 1, 2, 0]),
                    7: (6, sign, [0, 0]),
                },
            )

    def test_opening_does_not_count(self):
        data = words([2, 1, 1, 1, 1, 1], ((0, 1),), ((0, 1),), ())
        self.assertEqual(previous(*data), {3: (2, 1, [0, 0])})

    def test_mid_write_visit_does_not_split_path(self):
        data = words([2, 1, 1, 1, 1, 1], (), ((0, 1),), ((0, 1), (0, 2)), ((0, 2),))
        self.assertEqual(previous(*data), {4: (1, 1, [0, 1, 2, 0])})

    def test_like_meeting_breaks_a_round_trip_inside_one_write(self):
        # 0 -> 1 meets 4 at equal load, then 1 -> 2 -> 0.
        data = words([2, 1, 1, 1, 2, 1], (), ((0, 1), (1, 2), (0, 2)), ())
        self.assertEqual(previous(*data), {3: (2, 1, [0, 0])})

    def test_cancellation(self):
        data = words([2, 1, 1, 1, 0, 1], (), ((0, 1),), ())
        self.assertEqual(previous(*data), {})

    def test_different_visitor(self):
        for other in (0, 2):
            # The second visitor closes at 0 on label 3, while the first is
            # at 5. They never meet. Trace 4 past 3 to the original visit.
            data = words(
                [2, 1, 1, 1, other, 1],
                (),
                ((1, 4), (0, 3)),
                ((0, 1), (3, 5)),
                ((0, 1), (3, 5), (0, 3)),
            )
            self.assertEqual(previous(*data), {4: (1, 1, [0, 3, 5, 0])})

    def test_bad_partner_word(self):
        info, codes = words([2, 1, 1, 1, 1, 1], (), ())
        codes[1, 3, 2] = 0
        with self.assertRaisesRegex(ValueError, "contact"):
            previous(info, codes)


if __name__ == "__main__":
    unittest.main()
