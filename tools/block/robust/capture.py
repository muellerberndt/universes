"""Side output from verified block_checks.Spool.load, with no additional draws."""

from pathlib import Path
import json

import numpy as np

import block_checks as bc

require = bc.require


def path_for(root, i, name):
    return root / f"{name}.{i:05d}.npz"


def columns(meta):
    return np.arange(meta["start"], meta["stop"])


def member(meta):
    return f"g{meta['index']}"


def save(path, label, arrays):
    details = dict(
        label=label,
        fields={name: bc.digest_array(a) for name, a in arrays.items()},
    )
    if path.exists():
        with np.load(path, allow_pickle=False) as z:
            require(json.loads(z["metadata"].tobytes()) == details, "different capture")
            for name in arrays:
                require(
                    bc.digest_array(z[name]) == details["fields"][name],
                    "damaged previous capture",
                )
        return
    raw = np.frombuffer(bc.encoded(details).encode(), dtype=np.uint8)
    with bc.atomic(path) as f:
        np.savez(f, metadata=raw, **arrays)


def read(path, label, names):
    with np.load(path, allow_pickle=False) as z:
        details = json.loads(z["metadata"].tobytes())
        require(details["label"] == label, "capture identity mismatch")
        out = {}
        for name in names:
            a = z[name]
            require(
                bc.digest_array(a) == details["fields"][name] and np.isfinite(a).all(),
                "damaged capture",
            )
            out[name] = a
    return out


class Capture:
    """Set block_checks.capture to this callable for one booking, before run()."""

    def __init__(self, d, m, work, sensitivity_dir):
        self.root = Path(sensitivity_dir)
        self.work = Path(work)
        require(
            not self.root.resolve().is_relative_to(self.work.resolve()),
            "capture folder must be outside reader's work directory",
        )
        self.root.mkdir(parents=True, exist_ok=True)
        mixed = m.mixed_groups
        keys = [g["index"] for g in mixed]
        require(keys == sorted(set(keys)), "duplicate or unsorted mixed groups")
        for g in mixed:
            ix = columns(g)
            require(
                np.array_equal(ix, d["groups"][g["index"]])
                and np.array_equal(np.sqrt(g["k2"]), d["k"][ix])
                and np.allclose(
                    np.asarray(g["gram"]) * (13 / 25),
                    d["alpha"][ix],
                    rtol=1e-11,
                    atol=1e-13,
                ),
                "inconsistent mixed group",
            )
        self.mixed = mixed
        params = {k: d[k] for k in ("x0", "k", "alpha", "s_raw", "s", "group_of")}
        self.meta = dict(
            basis=m.fingerprint,
            mesh=m.mesh_key,
            T=int(d["T"]),
            level=int(d["level"]),
            mixed=mixed,
            parameters={name: bc.digest_array(a) for name, a in params.items()},
        )
        index = self.root / "capture.json"
        if index.exists():
            require(bc.read_json(index) == self.meta, "different extraction inputs")
        else:
            require(not any(self.root.iterdir()), "expected empty capture folder")
            bc.write_json(index, self.meta)
        save(self.root / "parameters.npz", self.meta, params)
        self.binding = None

    def __call__(self, spool, i, a, digest):
        require(Path(spool.work).resolve() == self.work.resolve(), "wrong work folder")
        if self.binding is None:
            spec = bc.read_json(self.work / "identity.json")
            for key in ("basis", "mesh", "T", "level", "parameters"):
                require(spec[key] == self.meta[key], "unexpected analysis identity")
            self.tiles = spec["tiles"]
            self.binding = bc.tile_binding(self.work / "inputs.json")
        start, stop, lo, hi = self.tiles[i]
        freq = spool.name.startswith("phase-")
        left, right = (start, stop) if freq else (lo, hi)
        require(spool.ranges[i] == (left, right), "bad spool range")
        groups = [g for g in self.mixed if start <= g["index"] < stop]
        if not groups:
            return
        path = path_for(self.root, i, spool.name)
        label = dict(binding=self.binding, name=spool.name, tile=i, digest=digest)
        if path.exists() and spool.name == "J":
            # The same J is read in each of the four synthetic trials.
            with np.load(path, allow_pickle=False) as z:
                require(
                    json.loads(z["metadata"].tobytes())["label"] == label,
                    "transfer source changed",
                )
            return
        wanted = {}
        for g in groups:
            ix = [g["index"]] if freq else columns(g)
            wanted[member(g)] = np.ascontiguousarray(a[:, np.asarray(ix) - left].T)
        save(path, label, wanted)
