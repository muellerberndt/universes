"""Full modes of a delivered subdivided icosahedron, with row-batched projections.

Call solve(C, M) after full_modes.oriented. Import from the same environment as
universes/tools/excitations.py, with model.candidate_laws on sys.path. No reader
or random stream is changed. No round-chart or low-band approximation is used.
"""

from dataclasses import dataclass
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile

import numpy as np
from scipy.linalg import eigh
from scipy.sparse import csr_matrix, diags

from model.candidate_laws.chime import sphere

_LABELS = ("1+", "1-", "3+", "3-", "3p+", "3p-", "4+", "4-", "5+", "5-")
_VERSION = b"spindle-block-eigensystem-v1"
_CHECK = 1.0e-9


def _require(ok, reason):
    if not ok:
        raise ValueError(reason)


def _max_error(value):
    if not np.all(np.isfinite(value)):
        raise ValueError("non-finite numerical check")
    return float(np.max(np.abs(value), initial=0))


def _digest(*arrays):
    h = sha256(_VERSION)
    for a in arrays:
        v = np.ascontiguousarray(a)
        h.update(v.dtype.str.encode())
        h.update(np.asarray((v.ndim, *v.shape), dtype="<i8").tobytes())
        h.update(memoryview(v).cast("B"))
    return h.hexdigest()


def _sizes(level):
    q = 1 << level
    n = 10 * q * q + 2
    for d, c2, c5 in [(1, 1, 2), (3, -1, 1), (3, -1, 1), (4, 0, -2), (5, 1, 0)]:
        for sign in (1, -1):
            count = d * n + (30 * c2 if level else 0) + 24 * c5 + sign * 60 * q * c2
            _require(count % 120 == 0, "nonintegral representation multiplicity")
            yield d, count // 120


def _actions():
    """120 permutations and ten real absolutely irreducible representations."""
    faces = sphere.sphere(0)
    sides = {
        (a, b): c for f in faces for a, b, c in (tuple(np.roll(f, i)) for i in range(3))
    }

    def lift(reverse):
        for f in faces:
            for i in range(3):
                p = dict(zip(faces[0], np.roll(f[::-1] if reverse else f, i)))
                for _ in range(12):
                    for (a, b), c in sides.items():
                        if a in p and b in p:
                            image = sides[(p[b], p[a]) if reverse else (p[a], p[b])]
                            _require(
                                p.setdefault(c, image) == image,
                                "inconsistent face image",
                            )
                    if len(p) == 12:
                        break
                _require(len(set(p.values())) == 12, "incomplete base permutation")
                yield [p[x] for x in range(12)]

    proper = np.array(list(lift(False)))
    (inverse,) = [
        p
        for p in lift(True)
        if all(np.array_equal(np.asarray(p)[g], g[p]) for g in proper)
    ]
    permutations = np.vstack((proper, np.asarray(inverse)[proper]))
    _require(len(np.unique(permutations, axis=0)) == 120, "wrong action order")
    adj = np.zeros((12, 12))
    for pair in sides:
        adj[pair] = 1
    # The base vertex action supplies irreducibles 1,3,3',5.
    w, v = eigh(adj)
    bases = [
        (v[:, abs(w - z) < 1.0e-10], proper) for z in (5, np.sqrt(5), -np.sqrt(5), -1)
    ]
    # The dual dodecahedral adjacency supplies the 4.
    fids = {tuple(sorted(f)): i for i, f in enumerate(faces)}
    fperm = np.asarray([[fids[tuple(sorted(p[f]))] for f in faces] for p in proper])
    dual = np.zeros((20, 20))
    dual[np.arange(20)[:, None], sphere.adjacency(faces)] = 1
    w, v = eigh(dual)
    bases.insert(3, (v[:, abs(w + 2) < 1.0e-10], fperm))
    reps = []
    for base, p in bases:
        rho = base[p].transpose(0, 2, 1) @ base
        _require(
            _max_error(rho.transpose(0, 2, 1) @ rho - np.eye(base.shape[1])) < 1.0e-12,
            "non-orthogonal action",
        )
        for parity in (+1, -1):
            reps.append(np.concatenate((rho, parity * rho)))
    chars = np.asarray([r.trace(axis1=1, axis2=2) for r in reps])
    _require(
        _max_error(chars @ chars.T / 120 - np.eye(10)) < 1.0e-12,
        "non-orthogonal characters",
    )
    return faces, permutations, reps


def _mesh(level):
    """Lift permutations by the native sorted midpoint numbering at every split."""
    faces, perm, reps = _actions()
    n = 12
    for _ in range(level):
        aa = faces.ravel()
        bb = np.roll(faces, -1, axis=1).ravel()
        codes, idx = np.unique(
            np.minimum(aa, bb) * n + np.maximum(aa, bb), return_inverse=True
        )
        a, b = divmod(codes, n)
        new = np.empty((len(perm), n + len(codes)), dtype=np.int64)
        new[:, :n] = perm
        for i, p in enumerate(perm):
            x, y = p[a], p[b]
            image = np.minimum(x, y) * n + np.maximum(x, y)
            pos = np.searchsorted(codes, image)
            _require(np.array_equal(codes[pos], image), "midpoint left the mesh")
            new[i, n:] = n + pos
        x, y, z = (idx.reshape(-1, 3) + n).T
        a, b, c = faces.T
        faces = np.column_stack((a, x, z, b, y, x, c, z, y, x, y, z)).reshape(-1, 3)
        n = new.shape[1]
        perm = new
    return faces, perm, reps


def _inputs(C, M):
    C = csr_matrix(C, copy=True)
    e, n = C.shape
    level = 0
    while 10 * 4**level + 2 < n:
        level += 1
    _require(n == 10 * 4**level + 2 and e == 3 * (n - 2), "wrong sphere dimensions")
    _require(
        C.dtype.kind in "iu"
        and C.has_canonical_format
        and C.nnz == 2 * e
        and np.all(np.diff(C.indptr) == 2)
        and np.all(np.isin(C.data, [-1, 1]))
        and np.array_equal(C.data[::2], -C.data[1::2]),
        "expected two opposite signed corners per seam",
    )
    C = C.astype(np.int64, copy=False)
    mass = np.asarray(M, dtype=np.float64).reshape(-1)
    _require(
        np.array_equal(mass, np.asarray(abs(C).sum(axis=0)).ravel() / 6),
        "wrong corner masses",
    )
    key = _digest(
        np.asarray(C.shape, dtype="<i8"),
        C.indptr.astype("<i8"),
        C.indices.astype("<i8"),
        C.data,
        mass,
    )
    return C, mass, level, key


def _operator(C, M, faces):
    i, j = faces.ravel(), np.roll(faces, -1, axis=1).ravel()
    adj = csr_matrix((np.ones(len(i), np.int64), (i, j)), shape=(len(M), len(M)))
    d = np.asarray(adj.sum(axis=0)).ravel()
    expected = diags(d, dtype=np.int64) - adj
    A = (C.T @ C).tocsr()
    _require(
        (A - expected).nnz == 0 and np.array_equal(d / 6, M),
        "delivered graph disagrees with canonical refinement",
    )
    _require(
        (d == 5).sum() == 12 and np.all((d == 5) | (d == 6)), "wrong corner degrees"
    )
    inv = diags(M**-0.5)
    return (inv @ A @ inv).tocsr()


@dataclass
class _Orbit:
    rows: np.ndarray  # (number of identical orbit types, orbit size)
    W: np.ndarray  # the local square orthogonal transform
    dest: np.ndarray  # global output indices for the columns of W
    local: dict  # (representation, copy) -> slice of W


def _orbits(perms, reps, sizes):
    """Construct one small transform per stabilizer type, including nonfree orbits."""
    n = perms.shape[1]
    taken = np.zeros(n, bool)
    types = {}
    for x in range(n):
        if taken[x]:
            continue
        p = perms[:, x]
        first = np.sort(np.unique(p, return_index=True)[1])
        rows = p[first]
        _require(not np.any(taken[rows]), "overlapping corner orbits")
        taken[rows] = True
        fixed = tuple(np.flatnonzero(p == x))
        types.setdefault((fixed, tuple(first)), []).append(rows)
    _require(taken.all(), "missing corner orbit")
    offsets = np.cumsum([0] + [d * m for d, m in sizes])
    counts = np.zeros(len(sizes), int)
    orbits = []
    orthogonality = max_row_norm = 0.0
    for (fixed, first), rows in types.items():
        rows = np.array(rows)
        r, s = rows.shape
        _require(s * len(fixed) == 120, "invalid orbit stabilizer")
        weights, targets, local = [], [], {}
        col = 0
        for i, ((d, m), rho) in enumerate(zip(sizes, reps)):
            _require(d == rho.shape[-1], "bad representation dimension")
            proj = rho[list(fixed)].mean(axis=0)
            w, h = np.linalg.eigh(proj)
            _require(
                _max_error(w - np.round(w)) < 1.0e-12
                and w.min() > -1.0e-12
                and w.max() < 1 + 1.0e-12,
                "invalid stabilizer projector",
            )
            H = h[:, w > 0.5]
            b = H.shape[1]
            if b == 0:
                continue
            raw = np.sqrt(d / s) * (rho[list(first)] @ H)
            j = counts[i] + np.arange(r * b).reshape(r, b)
            for a in range(d):
                weights.append(raw[:, a, :])
                targets.append(offsets[i] + a * m + j)
                local[i, a] = slice(col, col + b)
                col += b
            counts[i] += r * b
        W = np.column_stack(weights)
        _require(W.shape == (s, s), "local projection is incomplete")
        orthogonality = max(
            orthogonality, float(np.linalg.norm(W.T @ W - np.eye(s), np.inf))
        )
        max_row_norm = max(max_row_norm, float(np.linalg.norm(W, np.inf)))
        orbits.append(_Orbit(rows, W, np.column_stack(targets), local))
    _require(
        np.array_equal(counts, [m for d, m in sizes]),
        "wrong representation multiplicities",
    )
    _require(
        np.array_equal(
            np.sort(np.concatenate([o.dest.ravel() for o in orbits])), np.arange(n)
        ),
        "incomplete transform ordering",
    )
    _require(orthogonality < 1.0e-10, "orbit transform failed orthogonality")
    return orbits, offsets, orthogonality, max_row_norm


def _copy(orbits, rep, copy, start, n, m):
    rows, cols, values = [], [], []
    for o in orbits:
        if (rep, copy) not in o.local:
            continue
        sl = o.local[rep, copy]
        width = sl.stop - sl.start
        rows.append(np.repeat(o.rows.ravel(), width))
        dest = o.dest[:, sl] - start
        cols.append(np.repeat(dest, o.rows.shape[1], axis=0).ravel())
        values.append(np.tile(o.W[:, sl].ravel(), o.rows.shape[0]))
    return csr_matrix(
        (np.concatenate(values), (np.concatenate(rows), np.concatenate(cols))),
        shape=(n, m),
    )


def _reduction(B, orbits, rep, d, m, start):
    R = None
    err = 0.0
    for a in range(d):
        W = _copy(orbits, rep, a, start + a * m, B.shape[0], m)
        BW = B @ W
        if R is None:
            R = (W.T @ BW).tocsr()
            _require(
                _max_error((R - R.T).data) < 1.0e-11, "asymmetric reduced operator"
            )
            R = ((R + R.T) * 0.5).tocsr()
            R.eliminate_zeros()
            R.sort_indices()
        defect = BW - W @ R
        norms = np.sqrt(np.asarray(defect.multiply(defect).sum(axis=1)).ravel())
        err = max(err, _max_error(norms))
        del W, BW, defect
    _require(err < 1.0e-10, "block does not reproduce the full operator")
    return R, err


def _check_block(R, w, z):
    """All eigenvectors and all inner products, with bounded temporary storage."""
    m = R.shape[0]
    _require(
        w.shape == (m,)
        and z.shape == (m, m)
        and z.dtype == w.dtype == np.float64
        and np.isfinite(w).all()
        and np.all(np.diff(w) >= 0),
        "malformed spectrum",
    )
    residual = orthogonality = 0.0
    for first in range(0, m, 512):
        last = min(first + 512, m)
        block = z[:, first:last]
        residual = max(residual, _max_error(R @ block - block * w[first:last]))
        product = z[:, :last].T @ block
        k = np.arange(last - first)
        product[first + k, k] -= 1
        orthogonality = max(orthogonality, _max_error(product))
        del product
    _require(max(residual, orthogonality) < _CHECK, "bad reduced eigensystem")
    return residual, orthogonality


def _block(R, cache, key, label):
    # The transformation depends on its local coordinates. Include the reduced
    # matrix itself in the cache key and revalidate every hit.
    path = None
    if cache is not None:
        root = Path(cache) / key
        root.mkdir(parents=True, exist_ok=True)
        path = root / (label + "-" + _digest(R.indptr, R.indices, R.data) + ".npz")
    hit = path is not None and path.is_file()
    if hit:
        with np.load(path, allow_pickle=False) as file:
            w, z = file["w"], file["z"]
    else:
        # Each reduced block fits this driver at L7. EVD workspace is quadratic.
        m = R.shape[0]
        _require(1 + 6 * m + 2 * m * m < 2**31, "EVD exceeds 32-bit workspace")
        w, z = eigh(R.toarray(order="F"), driver="evd", overwrite_a=True)
    residual, orthogonality = _check_block(R, w, z)
    if path is not None and not hit:
        with NamedTemporaryFile(dir=path.parent, suffix=".npz", delete=False) as tmp:
            part = Path(tmp.name)
        try:
            np.savez(part, w=w, z=z)
            part.replace(path)
        finally:
            part.unlink(missing_ok=True)
    return w, z, residual, orthogonality, hit


def _groups(k2):
    # Same anchored comparison as the frozen excitations.multiplets.
    i = 0
    while i < len(k2):
        j = i + 1
        while j < len(k2) and k2[j] - k2[i] <= 1.0e-7 * k2[i]:
            j += 1
        yield np.arange(i, j)
        i = j


class Projector:
    """Read-only numerical factors for the complete nonconstant spectrum.

    Caller supplies arbitrary real corner/seam rows, or standard normal corner
    draws. No mode selection, smoothing, RNG, sensor calibration or orientation
    sign correction is performed here. Apply the delivered ring signs to G first.
    """

    def _raw(self, x):
        """Apply normalized eigenvectors before the within-group Gram rotation."""
        y = np.empty_like(x, order="C")
        for o in self._orbits:
            size = o.rows.shape[1]
            rows = np.take(x, o.rows.ravel(), axis=1).reshape(-1, size)
            y[:, o.dest.ravel()] = (rows @ o.W).reshape(len(x), -1)
            del rows
        for start, d, Z in self._blocks:
            m = Z.shape[0]
            segment = y[:, start : start + d * m]
            segment[:] = (segment.reshape(-1, m) @ Z).reshape(segment.shape)
        return y[:, self._order[1:]]

    def _project(self, x, kind):
        x = np.asarray(x)
        width = self.C.shape[0 if kind == "seam" else 1]
        _require(
            x.ndim in (1, 2) and x.shape[-1] == width and x.dtype.kind in "iuf",
            "expected real rows on the complete mesh",
        )
        one = x.ndim == 1
        x = x.reshape(-1, width)
        out = np.empty((len(x), len(self.k)))
        for first in range(0, len(x), 128):
            sl = slice(first, first + 128)
            raw = np.asarray(x[sl], dtype=np.float64)
            _require(np.all(np.isfinite(raw)), "non-finite input row")
            if kind == "seam":
                raw = (self.C.T @ raw.T).T
            if kind == "normal":
                raw = raw * self._root
            y = self._raw(raw / self._root)
            out[sl] = (self._rotation @ y.T).T
            if kind == "seam":
                out[sl] /= self.k
            _require(np.isfinite(out[sl]).all(), "non-finite projection")
        return out[0] if one else out

    def corner(self, x):
        """x @ V. Supply raw signed loop rows, without mass weighting."""
        return self._project(x, "corner")

    def seam(self, x):
        """x @ C @ V / k in the supplied signed seam order."""
        return self._project(x, "seam")

    def normal(self, z):
        """(sqrt(M) * z) @ V for independent standard normals on all corners."""
        return self._project(z, "normal")

    def _gram(self, labels):
        self.k = np.sqrt(self.k2[1:])
        self.groups = list(_groups(self.k2[1:]))
        self.group_of = np.empty(len(self.k), dtype=np.int64)
        self.alpha = np.empty_like(self.k)
        self.mixed_groups = []
        # V^T V = I + V_exception^T V_exception / 6 because M is 1
        # except at the 12 original vertices. Only twelve rows are required.
        special = np.flatnonzero(self.M != 1.0)
        delta = np.zeros((len(special), len(self.M)))
        delta[np.arange(len(special)), special] = 1 / self._root[special]
        special_rows = self._raw(delta)
        rows, cols, entries = [], [], []
        diag_err = rotation_err = 0.0
        gap = np.inf
        for i, g in enumerate(self.groups):
            self.group_of[g] = i
            local = special_rows[:, g]
            gram = np.eye(len(g)) + local.T @ local / 6
            eigen, Q = np.linalg.eigh(gram)
            diag_err = max(diag_err, _max_error(Q.T @ gram @ Q - np.diag(eigen)))
            rotation_err = max(rotation_err, _max_error(Q.T @ Q - np.eye(len(g))))
            self.alpha[g] = (13 / 25) * eigen
            a, b = np.nonzero(Q)
            # Store Q^T for column multiplication on the transposed time rows.
            rows.append(g[b])
            cols.append(g[a])
            entries.append(Q[a, b])
            lo, hi = float(self.k2[g[0] + 1]), float(self.k2[g[-1] + 1])
            if hi - lo > 1.0e-11:
                self.mixed_groups.append(
                    dict(
                        index=i,
                        start=int(g[0]),
                        stop=int(g[-1] + 1),
                        k2=self.k2[g + 1].tolist(),
                        gram=eigen.tolist(),
                        irreps=labels[g].tolist(),
                    )
                )
            if len(g) > 1:
                gap = min(gap, 1.0e-7 * lo - (hi - lo))
            if g[-1] + 2 < len(self.k2):
                gap = min(gap, self.k2[g[-1] + 2] - lo - 1.0e-7 * lo)
        _require(max(diag_err, rotation_err) < _CHECK, "Gram rotation failed")
        _require(
            np.isfinite(self.alpha).all() and np.all(self.alpha > 0.0),
            "invalid detector noise",
        )
        self._rotation = csr_matrix(
            (np.concatenate(entries), (np.concatenate(rows), np.concatenate(cols))),
            shape=(len(self.k), len(self.k)),
        )
        self.checks.update(
            gram_diagonalization=diag_err,
            gram_rotation=rotation_err,
            closest_group_threshold=float(gap),
            groups=len(self.groups),
            mixed_groups=len(self.mixed_groups),
        )
        self.fingerprint = _digest(
            self.C.indptr,
            self.C.indices,
            self.C.data,
            self.M,
            self.k2,
            self.alpha,
            self._order,
            self._rotation.indptr,
            self._rotation.indices,
            self._rotation.data,
        )
        h = sha256(self.fingerprint.encode())
        for o in self._orbits:
            h.update(_digest(o.W, o.dest, o.rows).encode())
        for _, _, z in self._blocks:
            # Hash one contiguous physical view. A Fortran array does not need a copy.
            h.update(_digest(z.T if z.flags.f_contiguous else z).encode())
        self.fingerprint = h.hexdigest()


def solve(C, M, cache=None):
    """Validate the delivered C and mass vector, solve all modes and return a Projector.

    cache is optional and names a directory. Each reduced eigensystem is written
    atomically after validation. Every cached eigensystem is validated again.
    """
    C, M, level, key = _inputs(C, M)
    n = len(M)
    faces, perms, reps = _mesh(level)
    B = _operator(C, M, faces)
    sizes = list(_sizes(level))
    orbits, offsets, orbit_error, orbit_rows = _orbits(perms, reps, sizes)
    del faces, perms, reps
    out = Projector()
    out.C = C
    out.M = M.copy()
    out._root = np.sqrt(out.M)
    out._orbits = orbits
    out._blocks = []
    eig = []
    names = []
    errors = []
    max_orth = max_residual = 0.0
    for i, (d, m) in enumerate(sizes):
        if not m:
            continue
        start = int(offsets[i])
        R, err = _reduction(B, orbits, i, d, m, start)
        w, z, residual, orth, hit = _block(R, cache, key, _LABELS[i])
        # Column norm of Z <= sqrt(1+orth). Each full column lives in one
        # copy. Every component and every pair are covered by these bounds.
        max_residual = max(
            max_residual, err * np.sqrt(1 + orth) + orbit_rows * residual
        )
        max_orth = max(max_orth, orth + (1 + orth) * orbit_error)
        errors.append(
            dict(
                label=_LABELS[i],
                dimension=d,
                size=m,
                cache_hit=hit,
                intertwining=err,
                residual=residual,
                orthogonality=orth,
            )
        )
        out._blocks.append((start, d, z))
        eig.extend([w] * d)
        names.extend([_LABELS[i]] * (d * m))
        del R
    _require(
        max(max_orth, max_residual) < _CHECK, "full unrotated eigenpair bound failed"
    )
    raw = np.concatenate(eig)
    out._order = np.argsort(raw, kind="stable")
    out.k2 = raw[out._order]
    _require(
        len(raw) == n and abs(out.k2[0]) < 1.0e-9 and out.k2[1] > 1.0e-6,
        "missing mode or wrong kernel",
    )
    moments = np.asarray([out.k2.sum(), out.k2 @ out.k2])
    expected = np.asarray([B.diagonal().sum(), B.data @ B.data])
    _require(
        np.allclose(moments, expected, rtol=1.0e-10, atol=1.0e-10),
        "wrong spectral moments",
    )
    out.level = level
    out.mesh_key = key
    out.checks = dict(
        level=level,
        corners=n,
        blocks=errors,
        orbit_orthogonality=orbit_error,
        residual_bound=float(max_residual),
        orthogonality_bound=max_orth,
        moments=moments.tolist(),
        mesh_moments=expected.tolist(),
    )
    out._gram(np.asarray(names)[out._order[1:]])
    return out
