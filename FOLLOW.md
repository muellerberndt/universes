# Following a core through four readings

[View all three paths](https://universes.floatingpragma.ai/standard-model.html#experiments) · [Transfers](data/core-transfers.json) · [Paths, controls and charge test](data/follow-core.json)

**A negative core crosses three contacts in three successive intervals.** Two positive cores each change rings once in four readings. These are the longest paths with a change of ring under the tests below. They replace fixed-ring examples as the leads for testing motion. The signs measure winding. We have no measurement assigning electric charge to either sign.

## What the observers can follow

| L3 seed | Local versions | Rings in order | Sign | One-home shifts retaining the path |
|---:|---|---|:---:|---:|
| 20261224 | 28–31 | [500](https://universes.floatingpragma.ai/atlas.html?level=3&seed=20261224&mode=wind&v=28&loop=500) → 74 → 493 → 194 | − | 22/32 |
| 881 | 14–17 | [411](https://universes.floatingpragma.ai/atlas.html?level=3&seed=881&mode=wind&v=14&loop=411) → 411 → 44 → 44 | + | 14/20 |
| 321 | 12–15 | [388](https://universes.floatingpragma.ai/atlas.html?level=3&seed=321&mode=wind&v=12&loop=388) → 388 → 549 → 549 | + | 9/20 |

The first path passes the contacts of homes 297/302, 290/302 and 290/291, respectively. The first and last hexagons share no home. The two positive examples use different seeds. None of these three records identifies a particle and antiparticle produced together.

The [path file](data/follow-core.json) names each observer in each ring. Use each receiver’s own journal from its v4 seal, counting every delivered author once. Compare equal local versions by convention. No global time, common duration or physical speed follows. This uses the 2+1D surface reconstruction. A corresponding path in an observer’s curved 3+1D reconstruction remains open.

## How a crossing is established

Scan every adjacent pair in the 12 complete L0–L3 journals. Require a unit winding to go from one ring to its neighbour, with the other ring at zero at each endpoint. Of 1,952 such changes, 1,301 lack a certificate that the outer boundary stays clear. Among the rest, 476 admit additional cores under at least one filling and 20 have an unresolved face. **155 pass both tests**, 88 positive and 67 negative. The native L0 and L1 sizes supply one positive transfer each. L2 supplies 21 transfers and L3 supplies 132 on the extended chart. These counts overlap the [two-sign cycle study](PAIR_CYCLES.md).

For each transfer we require exactly one simple zero of the given sign and no other zero on the two-ring patch at each end, for every triangulation of each convex face using its vertices. Interpolate the two commands affinely within triangles and bilinearly along the outer contacts through the interval. The [continuation argument](CORE.md#why-the-four-samples-belong-together) on this disc forces a connected zero set through the shared contact for any continuous filling with these boundaries. For stays we use the previously [protected intervals](data/recurrence.json) with a single core throughout the sampled readings.

Join consecutive intervals only on the same seed, level, ring, sign and shared reading, using one consistent reconstruction there. The connected sets meet at that reading's unique core. Their union is connected, even when the patch changes. This allows branching between readings. Enumerating maximal paths with at least one crossing gives 103 with two readings, 37 with three and three with four. Paths are selected retrospectively. Their counts do not estimate a lifetime distribution.

## What changes the conclusion

For each accepted crossing shift one observer by one record earlier or later at both ends, preserving all others. Of 3,078 such comparisons, 1,975 retain the certificate. No crossing passes every shift. Losing a certificate can mean an unresolved boundary or ambiguous filling, even when the observed degree survives.

Repeat the shift on every reading of each long path, with the counts shown above. Moving the entire sequence one entry earlier or later, substituting either other seed, or admitting only newly delivered seals loses the certificate in every case. The offsets test sensitivity to alignment. They have no assigned probability and do not establish a preferred clock. Fresh arrivals can omit relevant memory.

## Can the signs carry an exactly conserved charge?

Let each ring observer report the frequencies of its four possible sign pairs. Average within each observer over the three pages of every distinct delivered author, then equally across the six observers. Repeat with a reference subtracted, pairing each home with its one contact outside the ring. This second comparison tests a local background. The references are listed in the data.

Every fixed assignment of real weights to the four sign pairs has the form

    f(x,y) = a + b x + c y + d xy.

Consequently **every** such mean reading is affine in the three means of x, y and xy. Subtract the first reading's three means from each later reading and form a three-by-three matrix. A constant reading requires that matrix to annihilate (b,c,d). Each determinant below is nonzero by exact rational arithmetic.

| Seed | Ring | Ring minus neighbours |
|---:|---:|---:|
| 20261224 | +3.092 × 10⁻⁸ | −1.324 × 10⁻⁸ |
| 881 | −5.759 × 10⁻⁷ | +1.180 × 10⁻⁶ |
| 321 | −1.071 × 10⁻⁵ | −6.936 × 10⁻⁶ |

Only a constant weight survives, giving the same local answer for any preparation and zero contrast. A separate check counted the four sign bins directly and verified full affine rank by rational elimination. The result concerns **exact** conservation of a mean with no port, order or history dependence in the weights. It says nothing about approximate conservation within a calibrated uncertainty, currents across a boundary, or nonlinear functions of joint records. A next discriminating test would follow a calibrated field response of these same cores through a crossing with a matched blank.

## Reproduce

Use the [Janus release](https://floatingpragma.ai/experiments/) `20261224-janus-v1`, its manifest and all four complete every-journal directories. Set `OPH` to [the reference checkout](https://github.com/FloatingPragma/observer-patch-holography/tree/56ea9d779d086f8036bd45c2577bfd116033699b) with NumPy available. Run from the Universes root with assertions enabled.

```sh
PYTHONPATH="$OPH" python tools/core_transfers.py "$RELEASE" > data/core-transfers.json
PYTHONPATH="$OPH" python tools/follow_core.py "$RELEASE" > data/follow-core.json
```

The [scan](tools/core_transfers.py) checks the pinned manifest, journals and page files. It replays all six native preparations under three schedules, comparing every authored page and journal membership at every version. The [path reader](tools/follow_core.py) joins these results to the checked recurrence file and independently rebuilds the three longest examples from delivered page bytes. The six determinants and all frequency moments are stored as exact fractions.
