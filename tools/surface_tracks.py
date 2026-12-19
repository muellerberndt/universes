#!/usr/bin/env python3
"""Retrospective 2a/2b electrical comparison. Separate from the frozen wave tests.

Use the theory environment. Supply the released spindle/manifest.json and
one or more sphere folders, with an explicit output path. See TRACKS.md.
"""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import sys

import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.linalg import eigsh

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(os.environ.get('OPH_THEORY', ROOT.parent / 'reverse-engineering-reality')))
from model.candidate_laws.chime import sphere
from model.candidate_laws import unison
# The release generator predates the two retrospective path readers.
if os.environ.get('OPH_TRACKS'):
    unison.__path__.append(str(Path(os.environ['OPH_TRACKS'])/'model/candidate_laws/unison'))
from model.candidate_laws.unison import charge_modes, charge_paths
from model.candidate_laws.unison_dwell.read import receive

PREFIX = 5


def digest(path):
    h = sha256()
    with path.open('rb') as source:
        for block in iter(lambda: source.read(2**20), b''):
            h.update(block)
    return h.hexdigest()


def probes(info, a, b, record):
    """Eight smooth cell probes. Orthonormalize their seam differences."""
    faces = np.array(info['faces'])
    pairs = np.sort(np.stack((faces, np.roll(faces, 1, axis=1)), axis=2).reshape(-1, 2), axis=1)
    i, j = np.unique(pairs, axis=0).T
    u = coo_matrix((np.ones(len(i)), (i, j)), shape=(faces.max()+1,)*2).tocsr()
    adj = u + u.T
    degree = np.asarray(adj.sum(axis=1)).ravel()
    inv = diags(np.sqrt(6/degree))
    lam, basis = eigsh(inv @ (diags(degree)-adj) @ inv, k=12, ncv=min(len(degree), 56),
                       sigma=-1.e-4, which='LM', v0=np.random.default_rng(0).normal(size=len(degree)))
    targets = np.repeat([line['k']**2 for line in record['B']['lines'][:2]], [3, 5])
    if not np.allclose(lam[1:9], targets, atol=1.e-10, rtol=1.e-8) or lam[9] <= lam[8]+1.e-8:
        raise ValueError(f'unexpected angular bands {lam}, expected {targets}')
    h = (inv @ basis[:, 1:9])[faces].mean(axis=1)
    edge = h[a] - h[b]
    r = np.linalg.cholesky(edge.T @ edge)
    h = np.linalg.solve(r, h.T).T
    w = h[a] - h[b]
    np.testing.assert_allclose(w.T @ w, np.eye(8), atol=1.e-10)
    return h, w


def estimate(x, background, meters):
    """Profile a constant per coordinate and one free gain for the other moves."""
    if len(x) < 2:
        return None
    x = x - x.mean(axis=0)
    z = background - background.mean(axis=0)
    if np.sum(z*z) > 1.e-16:
        x -= z * (np.sum(z*x) / np.sum(z*z))
    power = np.sum(x*x)
    if power < 1.e-16:
        return None
    gain = np.einsum('ti,rti->r', x, meters - meters.mean(axis=1, keepdims=True)) / power
    return dict(charge=gain.tolist(), se=float(np.sqrt(3/power)))


def compare(events, sign, h, meters, total):
    # Only full closes between the first and last move. Both receivers have a
    # meter on every included interval, even when the last move is at the stop.
    first, last = events[0][0], events[-1][0]
    move = np.zeros_like(total)
    for t, _, _, start, end in events:
        move[t] += h[end] - h[start]
    displacement = np.cumsum(move, axis=0)
    other = total - sign*displacement
    def read(i, j):
        return estimate(displacement[i:j], other[i:j], meters[:, i:j])
    mid = (first + last)//2
    return dict(sign=sign, moves=len(events), start=events[0][3], end=events[-1][4],
                first=first+PREFIX+1, last=last+PREFIX+1, split=mid+PREFIX+1,
                whole=read(first, last), early=read(first, mid), late=read(mid, last))


def ending(events, words, contacts, rank, sign):
    """First subsequent meeting with a non-neutral neighbour, if any."""
    t0, e0, _, _, home = events[-1]
    a, b, i, j = contacts
    edges = sorted(np.flatnonzero((a == home) | (b == home)), key=rank.__getitem__)
    for t in range(t0, words.shape[1]-PREFIX):
        for edge in edges:
            if t == t0 and rank[edge] <= rank[e0]:
                continue
            slot = i[edge] if a[edge] == home else j[edge]
            code = words[home, t+PREFIX, slot]
            if code//27 != 1+sign:
                raise ValueError('missed move')
            peer = code//9 % 3
            if peer != 1:
                return dict(kind='meeting' if peer == 1+sign else 'cancellation',
                            write=int(t+PREFIX+1), contact=int(edge))
    return dict(kind='stop', write=words.shape[1])


def check(folder, manifest):
    key = folder.name
    run = manifest['runs'][key]
    record = json.loads((ROOT/'records'/'spindle'/f'{key}.json').read_text())
    if manifest['key'] != 'spindle' or not run['settled'] or run['active_writes'] != record['writes']:
        raise ValueError(f'wrong run {key}')
    for name, expected in record['files'].items():
        if digest(folder/name) != expected or run['files'][name]['sha256'] != expected:
            raise ValueError(f'input mismatch for {key}/{name}')
    info, tape, _, receipts = receive(folder)
    if receipts != run['receipts'] or receipts != record['receipts']:
        raise ValueError(f'receipt mismatch for {key}')
    return measure(info, tape, receipts, record)


def measure(info, tape, receipts, record):
    if info['passes'] != record['writes'] or receipts != record['receipts']:
        raise ValueError('different observer history')
    output = dict(active_sha256=receipts[0]['active_sha256'], tracks=[])
    if info['passes'] <= PREFIX:
        return output
    contacts = charge_modes.contacts(info)
    a, b, i, j = contacts
    words = sphere._codes(info).reshape(len(info['faces']), -1, 3).astype(int)
    first = words[:, PREFIX, 0]//27
    left, right = words[a, PREFIX:, i].T, words[b, PREFIX:, j].T
    f = left//3 % 3 - left//27
    np.testing.assert_array_equal(f, right//27 - right//3 % 3)
    paths, _, _, _ = charge_paths.tracks(contacts, first, f)
    h, w = probes(info, a, b, record)
    # Under the calibrated Gauss law both meters read the same displacement.
    # Only the independent measured closings and opening sums enter the fit.
    total = (words[:, PREFIX:, 2].T//3 % 3 - first) @ h
    np.testing.assert_allclose(total, np.cumsum(f @ w, axis=0), atol=1.e-9)
    closing = tape['close'][PREFIX:-1] @ w
    following = ((tape['lo'][PREFIX+1:]+tape['hi'][PREFIX+1:])/2) @ w
    meters = np.stack((closing, following))
    rank = np.argsort(charge_paths.order(contacts))
    for sign in (-1, 1):
        group = [g for (q, _), g in paths.items() if q == sign and g]
        if group:
            events = min(group, key=lambda g: (-len(g), g[0][0], rank[g[0][1]]))
            row = compare(events, sign, h, meters, total)
            row['ending'] = ending(events, words, contacts, rank, sign)
            output['tracks'].append(row)
    return output


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('manifest', type=Path)
    parser.add_argument('folders', type=Path, nargs='+')
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args()
    manifest = json.loads(args.manifest.read_text())
    result = dict(manifest_sha256=digest(args.manifest), prefix=PREFIX, spheres={})
    for folder in args.folders:
        panel = check(folder, manifest)
        print(folder.name, panel['tracks'], flush=True)
        result['spheres'][folder.name] = panel
    args.out.write_text(json.dumps(result, indent=2, allow_nan=False)+'\n')


if __name__ == '__main__':
    main()
