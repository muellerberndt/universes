"""Every corner mode on the delivered triangular mesh, including the constant.

The contact and ring conventions follow unison_loom.balance and
unison_loom.sweep.oriented. All incidence and boundary checks use integers.
The solver returns the unrotated modes for excitations.gram_basis.
"""
import numpy as np
from scipy.linalg import eigh
from scipy.sparse import csr_matrix


def divergence(slots, polarities):
    """All three signed contacts of each home, ordered by seam."""
    n = len(slots)
    D = csr_matrix((polarities.ravel(), (np.repeat(np.arange(n), 3), slots.ravel())),
                   shape=(n, 3*n//2), dtype=np.int64)
    if D.nnz != 3*n or np.any(D.sum(axis=0)) or np.any(abs(D).sum(axis=0) != 2):
        raise ValueError('not a two-sided contact')
    return D


def outward_sums(info, close):
    """Every home's outward electric sum on every write, in bounded blocks."""
    from model.candidate_laws.unison_weave.continuity import endpoints
    D = divergence(*endpoints(info))
    out = np.empty((len(close), D.shape[0]), dtype=close.dtype)
    for start in range(0, len(close), 256):
        rows = slice(start, start+256)
        out[rows] = (D @ close[rows].T).T
    return out


def oriented(info):
    """Return the signed edge-by-corner CSR matrix and the ring signs."""
    from model.candidate_laws.unison_weave.continuity import endpoints

    faces = np.asarray(info['faces'])
    n = len(faces)
    corners, seams = n//2 + 2, 3*n//2
    if (not n or n % 2 or faces.shape != (n, 3) or faces.dtype.kind not in 'iu'
            or faces.min() < 0 or faces.max() != corners-1):
        raise ValueError('invalid triangular sphere')
    peers = [tuple(row) for row in info['partners']]
    if len(peers) != n or any(len(set(row)) != 3 or len(row) != 3 or
                              min(row) < 0 or max(row) >= n or i in row
                              for i, row in enumerate(peers)):
        raise ValueError('invalid contacts')
    slots, polarities = endpoints(info)
    D = divergence(slots, polarities)

    # The same complete ring as flatnonzero((faces == k).any(axis=1)),
    # built for all corners in one traversal of the delivered triangles.
    rings = [set() for _ in range(corners)]
    for home, face in enumerate(faces):
        for corner in face:
            rings[corner].add(home)
    edge = np.empty(3*n, dtype=np.int64)
    column = np.empty_like(edge)
    value = np.empty_like(edge)
    pos = 0
    for k, ring in enumerate(rings):
        if len(ring) not in (5, 6):
            raise ValueError('invalid corner degree')
        first = here = min(ring)
        prev = None
        visited = set()
        for _ in range(len(ring)):
            others = ring.intersection(peers[here])
            if here in visited or len(others) != 2:
                raise ValueError('broken ring')
            visited.add(here)
            nxt = min(others - {prev})
            slot = peers[here].index(nxt)
            edge[pos], column[pos], value[pos] = slots[here, slot], k, polarities[here, slot]
            pos += 1
            prev, here = here, nxt
        if here != first:
            raise ValueError('broken ring')
    if pos != 3*n:
        raise ValueError('incomplete corner incidence')
    C = csr_matrix((value, (edge, column)), shape=(seams, corners))
    C.sort_indices()
    if (np.any(np.diff(C.indptr) != 2) or np.any(abs(C.data) != 1)
            or np.any((D @ C).data)):
        raise ValueError('bad orientation')

    # Match sweep.oriented's traversal and its fixed positive sign at corner 0.
    # CSR exposes both endpoints of every seam and CSC its incident seams.
    pairs = C.indices.reshape(-1, 2)
    edge_sign = -C.data[::2] * C.data[1::2]
    columns = C.tocsc()
    signs = np.zeros(corners, dtype=np.int64)
    signs[0] = 1
    todo = [0]
    while todo:
        a = todo.pop()
        for e in columns.indices[columns.indptr[a]:columns.indptr[a+1]]:
            i, j = pairs[e]
            b = i if a == j else j
            if not signs[b]:
                signs[b] = signs[a] * edge_sign[e]
                todo.append(b)
    if not signs.all() or np.any(C @ signs):
        raise ValueError('inconsistent orientation')
    C.data *= signs[C.indices]
    return C, signs


def _operator(C, M):
    C = csr_matrix(C)
    mass = np.asarray(M, dtype=np.float64).ravel()
    if (mass.size != C.shape[1] or not np.all(np.isfinite(mass)) or np.any(mass <= 0)
            or not np.array_equal(mass, np.asarray(abs(C).sum(axis=0)).ravel()/6)):
        raise ValueError('corner masses disagree with the incidence matrix')
    A = (C.T @ C).tocsr().astype(np.float64)
    A.eliminate_zeros()
    return A, mass


def validate(C, M, k2, V):
    """Check every unrotated eigenpair and every pairwise M inner product."""
    A, mass = _operator(C, M)
    n = len(mass)
    if k2.shape != (n,) or V.shape != (n, n):
        raise ValueError('incomplete eigensystem')
    if (not np.all(np.isfinite(k2)) or np.any(np.diff(k2) < 0)
            or abs(k2[0]) > 1e-9 or k2[1] < 1e-6):
        raise ValueError('invalid spectrum or constant mode')
    # Independent first and second spectral moments of the symmetric reduction.
    rows, cols = A.nonzero()
    entries = A.data / np.sqrt(mass[rows] * mass[cols])
    if (not np.isclose(k2.sum(), (A.diagonal()/mass).sum(), rtol=1e-10, atol=1e-10)
            or not np.isclose(k2 @ k2, entries @ entries, rtol=1e-10, atol=1e-10)):
        raise ValueError('spectrum disagrees with the mesh')

    # Cover the whole upper triangle (and each diagonal block). Bounded
    # scratch space avoids another dense matrix the size of the basis.
    residual = orthogonality = 0.
    for start in range(0, n, 1024):
        stop = min(start+1024, n)
        x = V[:, start:stop]
        weighted = mass[:, None]*x
        delta = A @ x - weighted*k2[start:stop]
        err = np.max(np.abs(delta))
        del delta
        if not np.isfinite(err) or err > 1e-9:
            raise ValueError(f'eigenpair residual {err:g} in columns {start} to {stop-1}')
        residual = max(residual, float(err))
        block = V[:, :stop].T @ weighted
        j = np.arange(stop-start)
        block[start+j, j] -= 1
        err = np.max(np.abs(block))
        del block
        if not np.isfinite(err) or err > 1e-9:
            raise ValueError(f'orthogonality error {err:g} in columns {start} to {stop-1}')
        orthogonality = max(orthogonality, float(err))
    return dict(residual=residual, orthogonality=orthogonality)


def solve(C, M):
    """Solve Cᵀ C V = M V diag(k²) with a positive diagonal mass matrix."""
    A, mass = _operator(C, M)
    root = np.sqrt(mass)
    # DSYGVD's default double workspace exceeds a signed 32-bit LAPACK
    # integer at 40,962 corners. DSYEVR solves the entire equivalent standard
    # problem with linear workspace. Every eigenvector is retained.
    matrix = A.toarray(order='F')
    matrix /= root[:, None]
    matrix /= root[None, :]
    k2, V = eigh(matrix, driver='evr', overwrite_a=True)
    del matrix
    V /= root[:, None]
    validate(C, mass, k2, V)
    return k2, V
