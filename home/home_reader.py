"""Extract home 0's columns only. Upstream verifier authenticates both inboxes."""

from hashlib import sha256
from pathlib import Path
import json
import numpy as np

from home_score import require, score

HERE = Path(__file__).resolve().parent
FILES = ("PLAN.md", "home_reader.py", "home_score.py")
PIN = "ad0be4a676dfa995d58907dda97a70cce3b62c97"


def digest():
    return {name: sha256((HERE / name).read_bytes()).hexdigest() for name in FILES}


def frozen():
    files = digest()
    require(
        files == json.loads((HERE / "freeze.json").read_bytes()), "changed forecast"
    )
    return files


def sides(faces, neighbors):
    # The native observer packet uses memory.chart's increasing corner-pair
    # ranks. Each side occurs exactly once with increasing orientation.
    i = faces.ravel()
    j = np.roll(faces, -1, axis=1).ravel()
    increasing = i < j
    require(increasing.sum() == 3 * len(faces) // 2, "bad side count")
    left, right = i[increasing], j[increasing]
    out = []
    for k, peer in enumerate(neighbors):
        a, b = sorted((faces[0, k], faces[0, (k + 1) % 3]))
        require(
            set(faces[peer]) & set(faces[0]) == {a, b}
            and np.count_nonzero((left == a) & (right == b)) == 1,
            "wrong shared side",
        )
        out.append(int(np.count_nonzero((left < a) | ((left == a) & (right < b)))))
    return np.asarray(out)


class Home:
    def __init__(self, info):
        self.pin = frozen()
        self.level = int(info["level"])
        self.seed = int(info["seed"])
        self.t = int(info["passes"])
        self.key = f"L{self.level}-{self.seed}"
        require(3 <= self.level <= 7 and self.t > 0, "invalid history")
        self.n = 20 * 4**self.level
        faces = np.asarray(info["faces"])
        require(faces.shape == (self.n, 3) and faces.dtype.kind in "iu", "bad survey")
        face = self.face = np.array(faces[0], dtype=np.int64)
        neighbors = self.neighbors = np.array(info["neighbors"][0], dtype=np.int64)
        peers = self.peers = np.array(info["partners"][0], dtype=np.int64)
        require(
            len(set(neighbors)) == 3
            and set(neighbors) == set(peers)
            and min(neighbors) > 0
            and max(neighbors) < self.n,
            "bad home neighborhood",
        )
        require(
            sorted((5 if i < 12 else 6) for i in face) == [5, 6, 6]
            and all(np.count_nonzero(faces == i) == (5 if i < 12 else 6) for i in face),
            "wrong ring degree",
        )
        self.slot = sides(faces, neighbors)
        self.order = np.array([peers.tolist().index(j) for j in neighbors])
        self.mirror = np.array([list(info["partners"][j]).index(0) for j in neighbors])
        self.opening = int(info["initial_loads"][0])
        self.closing = int(info["final_loads"][0]) if "final_loads" in info else None
        self.data = {k: np.empty((self.t, 3)) for k in ("lo", "hi", "close")}
        self.data.update(
            home=0,
            face=face,
            neighbors=neighbors,
            peers=peers,
            codes=np.empty(3 * self.t, dtype=np.uint8),
            rate=np.empty((self.t, 3, 4)),
        )
        self.at = 0

    def observe(self, start, rows):
        words = rows["codes"]
        count = len(words)
        stop = start + count
        require(self.at == start and 1 <= count <= 96 and stop <= self.t, "bad labels")
        require(
            words.shape == (count, self.n, 3)
            and words.dtype == np.uint8
            and "lab" not in rows,
            "unexpected appointments",
        )
        own = words[:, 0, :]
        # Independently read each opposite party's chronological slot.
        lower = own[:, self.order].astype(np.int16)
        upper = words[:, self.neighbors, self.mirror].astype(np.int16)
        a, b, x, y = (lower // base % 3 for base in (27, 9, 3, 1))
        require(
            np.all(lower < 81)
            and np.array_equal(upper, 27 * b + 9 * a + 3 * y + x)
            and np.array_equal(x - a, upper // 27 - upper // 3 % 3),
            "peer conservation",
        )
        self.data["codes"][start * 3 : stop * 3] = own.reshape(-1)
        for k in ("lo", "hi", "close", "rate"):
            v = rows[k]
            shape = (
                (count, self.n // 2 + 2, 4) if k == "rate" else (count, 3 * self.n // 2)
            )
            require(v.dtype == np.float64 and v.shape == shape, "wrong meter")
            self.data[k][start:stop] = v[:, self.face if k == "rate" else self.slot]
        self.at = stop

    def packet(self, manifest):
        require(self.at == self.t and self.pin == frozen(), "incomplete history")
        require(
            self.seed - self.level in (1801, 2801, 3801, 41001)
            and manifest["sphere"] == self.key
            and manifest["writes"] == self.t
            and manifest["level"] == self.level
            and manifest["seed"] == self.seed
            and manifest["homes"] == self.n
            and manifest["settled"]
            and manifest["seals_checked"]
            and manifest["release"]
            == ("20261219-paired-l7-v1" if self.level == 7 else "20261219-settled-v1"),
            "unverified booking",
        )
        receipts = manifest["receipts"]
        require(
            set(receipts) == {"loom", "spindle"}
            and all(
                [r["receiver"] for r in pair] == [0, self.n - 1]
                and pair[0]["active_sha256"] == pair[1]["active_sha256"]
                and all(
                    r["last_repair"] == self.t and r["seal"] == r["last_receipt"] + 1
                    for r in pair
                )
                for pair in receipts.values()
            ),
            "incomplete receipts",
        )
        codes = self.data["codes"]
        require(
            codes[0] // 27 == self.opening
            and (self.closing is None or codes[-1] // 3 % 3 == self.closing),
            "load endpoints",
        )
        packet = {
            k: (a.copy() if isinstance(a, np.ndarray) else a)
            for k, a in self.data.items()
        }
        for x in packet.values():
            if isinstance(x, np.ndarray):
                x.flags.writeable = False
        return packet

    def finish(self, manifest):
        packet = self.packet(manifest)
        record = score(packet)
        packed = (
            json.dumps(manifest, sort_keys=True, separators=(",", ":"), allow_nan=False)
            + "\n"
        )
        return dict(
            sphere=self.key,
            level=self.level,
            seed=self.seed,
            owner=0,
            release=manifest["release"],
            rer_commit=PIN,
            manifest_sha256=sha256(packed.encode()).hexdigest(),
            receipts=manifest["receipts"],
            inputs=self.pin,
            peer_contacts=3 * self.t,
            **record,
        )
