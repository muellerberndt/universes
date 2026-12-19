"""Trace nonunit closes at home 0 backwards on an authenticated fixed schedule.

Only crossed contacts and their matching reports are read. Authentication
of the complete paired survey is the caller's responsibility.
"""

import numpy as np


def _appointments(info):
    partners = np.asarray(info["partners"])
    neighbors = np.asarray(info["neighbors"])
    n = len(info["initial_loads"])
    if (
        not n
        or partners.shape != (n, 3)
        or partners.dtype.kind not in "iu"
        or neighbors.shape != partners.shape
        or partners.min() < 0
        or partners.max() >= n
        or not np.array_equal(np.sort(partners), np.sort(neighbors))
    ):
        raise ValueError("bad contact schedule")
    homes = np.arange(n)
    back = partners[partners] == homes[:, None, None]
    if np.any(partners == homes[:, None]) or np.any(back.sum(axis=2) != 1):
        raise ValueError("missing or ambiguous peer appointment")
    return partners, back.argmax(axis=2)


def _before(row, home, load, partners, back):
    """Undo one active write, including every move between its two closes."""
    slot = 2
    left = 3 * len(row)
    while slot >= 0:
        if not left:
            raise ValueError("cyclic contact order")
        left -= 1
        peer = int(partners[home, slot])
        other = int(back[home, slot])
        word = int(row[home, slot])
        a, b = divmod(word // 9, 3)
        c, d = divmod(word % 9, 3)
        if (
            a > 2
            or c != load
            or a + b != c + d
            or abs(c - d) > 1
            or int(row[peer, other]) != 27 * b + 9 * a + 3 * d + c
        ):
            raise ValueError("inconsistent contact on return")
        # Opposite signs leave two singles, so neither can be traced out
        # of that contact. Equal signs can survive but lose their identity.
        if a != 1 and b != 1:
            return None
        if a == 1:
            home, slot = peer, other
        slot -= 1
    return home


def previous(info, codes):
    """Map each matched arrival to (departure, sign, homes at active closes).

    Labels begin at 1. A consecutive visit counts even if it never left 0.
    A passage through 0 between closes does not create another visit.
    """
    partners, back = _appointments(info)
    if codes.dtype != np.uint8 or codes.shape != (info["passes"], len(partners), 3):
        raise ValueError("need chronological uint8 contact words")
    matches = {}
    for arrival in range(2, len(codes) + 1):
        load = int(codes[arrival - 1, 0, 2]) // 3 % 3
        if load == 1:
            continue
        home = 0
        path = [0]
        for t in range(arrival - 1, 0, -1):
            # Row t advances close t to close t+1. Do not undo row zero.
            home = _before(codes[t], home, load, partners, back)
            if home is None:
                break
            if int(codes[t - 1, home, 2]) // 3 % 3 != load:
                raise ValueError("inconsistent sign across closes")
            path.append(home)
            if home == 0:
                matches[arrival] = (t, load - 1, path[::-1])
                break
    return matches
