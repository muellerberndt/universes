"""Can the frozen L3–5 directions all respond positively to one time profile?"""

from fractions import Fraction
from hashlib import sha256
import json
from pathlib import Path


TRAINING = Path(__file__).resolve().parents[1] / "location" / "training.json"


def center(xs):
    mean = sum(xs) / len(xs)
    return [x - mean for x in xs]


def dot(xs, ys):
    return sum(x * y for x, y in zip(xs, ys, strict=True))


def subtract(u, v, scale):
    return [x - scale * y for x, y in zip(u, v, strict=True)]


def check():
    raw = TRAINING.read_bytes()
    h = json.loads(raw, parse_float=Fraction)["value"]["profile"]
    print("Training", sha256(raw).hexdigest())
    near, far = (h[k]["h"] for k in ("near", "far"))
    # One waveform sampled at the same times at both distances.
    common = center(subtract(near[1:-1], far[1:-1], Fraction(-5, 4)))
    print("Ratios of responses to the common and intended profiles")
    for name, own, other in (("near", near, far), ("far", far, near)):
        u = center(own[1:-1])
        weights = [u]
        for v in map(center, (own[:-2], own[2:], other[1:-1])):
            w = subtract(u, v, dot(u, v) / dot(v, v))
            if dot(w, v) != 0 or dot(w, w) != dot(w, u):
                raise ValueError("projection")
            weights.append(w)
        ratios = [dot(common, w) / dot(u, w) for w in weights]
        if min(ratios) <= 0:
            raise ValueError("a direction rejects this waveform")
        print(name, *(f"{float(r):.6f}" for r in ratios))


if __name__ == "__main__":
    check()
