"""Apply the identical projected null tests to every measured small-sphere event."""

from pathlib import Path
import json
import sys
import numpy as np
from hashlib import sha256
from curved import verified, read_journals, channels, totals, paths, exact_zeros
from survey import detector, R, oblique, identity, J, PIN


def scan(root):
    raw = (root / "manifest.json").read_bytes()
    assert sha256(raw).hexdigest() == PIN
    meta = json.loads(raw)
    cases = []
    for run in meta["runs"]:
        if not run["run"].endswith("-every-journal"):
            continue
        n = run["homes_in_this_run"]
        delays = read_journals(verified(root, run, "journals-all.u32"), n)
        present = np.arange(delays.max() + 1)[None, :] <= delays.max(axis=1)[:, None]
        nbr = np.where(delays == 1)[1].reshape(n, 3).tolist()
        for seed in meta["seeds"]:
            measured = totals(
                delays, channels(verified(root, run, f"pages-{seed}.bin"), n)
            )
            base, null = exact_zeros(measured)
            x, y = np.split(measured[present][:, 1:], 2, axis=1)
            a, b = detector(x, y, R, oblique)
            c, d = detector(x, y, 12 * identity - J - 3 * R, -3 * oblique)
            assert np.array_equal(a, (base & ~null)[present])
            summary = dict(level=run["level"], seed=seed, events=int(present.sum()))
            for key, flag, norm in (("rank3", a, b), ("rank8", c, d)):
                mask = np.zeros_like(present)
                mask[present] = flag
                hits = []
                for (i, j), mag in zip(zip(*np.where(mask)), norm[flag], strict=True):
                    bins = measured[i, j, 1:].reshape(2, 12)
                    hits.append(
                        dict(
                            home=int(i),
                            v=int(j) + 4,
                            scaledNorm=mag.tolist(),
                            central=bins.sum(axis=1).tolist(),
                        )
                    )
                summary[key] = dict(hits=hits, **paths(mask, nbr))
            cases.append(summary)
    return dict(manifestSha256=PIN, runs=cases)


if __name__ == "__main__":
    if not __debug__:
        raise ValueError("Use assertions")
    print(json.dumps(scan(Path(sys.argv[1])), separators=(",", ":")))
