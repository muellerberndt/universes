# What persists when observers compare their records?

[Surface](https://universes.floatingpragma.ai/atlas.html?level=2&seed=881&v=16&mode=wind&loop=86) · [Early readings](https://universes.floatingpragma.ai/3d.html#early) · [Level 202 regions](https://universes.floatingpragma.ai/atlas.html#regions)

**Three regions on Level 202 contain a connected set of detector zeros between two readings, conditional on bilinear boundary interpolation.** This is a statement about the surface reconstructed from reports. Whether the two selected hits in each region belong to the same component remains open. A curved description of delivery order adds no measurement of a particle's motion, mass or charge.

## Records and clocks

Use the released [Janus v1 manifest](data/manifest.json), seeds 321, 881 and 20261224. Each observer starts its local book at v4 with its own three reports. Compare equal local versions. No common time, seconds or calibrated ranges enter this analysis. The screen extension, contact chart, unmodified union delivery and interpolation choices are supplied. All counts below use the published runs. Removing reports, swapping inputs and changing interpolation are controls on the reader.

**Direct journals.** L0–L3 have every journal. The 13 larger archives give 422,901 readings at named receivers, including shared prefixes. Neither quadratic test has a hit in that larger saved sample. The [full survey](LARGE.md) gives its coverage.

**Inferred readings.** For each settled L4–L9 sphere use the final book of home 0. For the radius 3,072 slice use the last released book of observer 0 (address 67108863). For a receiver i, the predicted author set at v is the closed contact ball of radius v−4 about i. This follows by induction from simultaneous neighbour union starting with the receiver's own seal. We checked all 380 available named author sets at v4–8 on these seven archives. Other receivers' early books are inferences under this rule. They are neither additional recorded journals nor a sample of elapsed times.

On Level 202 use only centres within 3,068 steps of observer 0, so every required four-step neighbourhood lies in its book. The reader checks membership for every visited author. Boundary receivers beyond this cut do not count as link destinations. We separately verify all authors for the surrounding loop tests against the original journal.

## Exact sample hits

Accumulate the two signs into 12-port totals X and Y. For each of the rank-three and rank-eight projectors P in [the sector test](CHARGE.md), a hit means that PX and PY are nonzero, perpendicular and equal in length. Equivalently, for z = P(X + iY), the bilinear square Q(z) = z·z is zero and z is nonzero. The two coefficients in ℚ(√5) are tested exactly. Sector ranks describe the detector.

| Archive | Readings | Rank 3 | Rank 8 | Both | v5 → v6 links |
|---|---:|---:|---:|---:|---:|
| L4 | 76,800 | 23 | 1 | 0 | 0 |
| L5 | 307,200 | 84 | 8 | 5 | 0 |
| L6 | 1,228,800 | 406 | 26 | 20 | 0 |
| L7 | 4,915,200 | 1,458 | 76 | 48 | 1 |
| L8 | 19,660,800 | 5,919 | 301 | 201 | 3 |
| L9 | 78,643,200 | 23,604 | 1,167 | 755 | 14 |
| Level 202 | 211,853,085 | 63,837 | 3,160 | 2,065 | 35 |

The [scan](data/early.json) covers 21,112,339 receiver positions × three preparations × five versions. Of 316,685,085 readings, 96,976 pass one or both tests. The reference port sums independently reproduce every positive. A link is a rank-three hit followed by another at the same receiver or a direct contact one version later. All 53 links are v5 → v6. No rank-three hit reaches v7 in this window.

**Repeated inputs.** Same-seed sphere page files have common prefixes. For example the L7 link 174274 → 174097 recurs on L8 and L9 with the same authors and bytes. Merge identical ordered pairs of input books by seed, author IDs and report bytes. This leaves 49 distinct pairs, seven at home and 42 across a contact. Keeping locations fixed and cycling the second seed in either direction gives 22 pairs after merging in each control. These are correlated comparisons. We have no statistical model making them independent trials.

**What persists?** Eight pairs keep the projected squared length. Five admit a proper turn chosen after seeing the endpoints. None keeps both length and the two central sums. Each later book includes the four earlier authors and six more. Only two of the 49 later hits survive removal of the earlier authors. Using only the arrivals since each receiver's own preceding version gives zero hits at either endpoint. The v5 arrival control is weak by construction. It contains nine pages, so X ≡ Y modulo two and the rational coefficient of Xᵀ(I−opposite)Y is odd. The antipodal cross terms cancel modulo two. The v6 arrival control has 18 pages and escapes that obstruction. [Input comparisons](data/controls.json)

### Straight interpolation

For two rank-three hits a and b, Q((1−t)a + tb) = t(t−1)Q(b−a). Thus a straight command interpolation stays on the quadratic zero exactly when the difference has zero square. Two links pass, both on Level 202 at seed 321. [Exact projected vector comparisons](tools/continuation.py) also check the multipliers below, coefficient by coefficient.

| v5 → v6 | b relative to a | Surrounding winding |
|---|---|---|
| 58461559 → 58461556 | (1 + iφ)a | −1 → +1 |
| 63160280 → 63160148 | ia | 0 → 0 |

Here φ = (1 + √5)/2. Both projected paths stay nonzero. The first multiplier is a relation in the supplied icosahedral projection. Neither region keeps a nonzero surrounding degree. A quarter turn of the two command channels alone gives no particle spin.

## What the surrounding loops prove

For each of the 53 links take the union of elementary faces incident at either receiver. Cancel opposite directed edges, leaving a simple outer cycle. Check the winding of the rank-three quadratic on that boundary at both versions, using commands linear along each edge. Keep all 53 because identical central reports can have different surroundings.

Fifteen regions have the same nonzero winding at both ends. Eleven have a nonzero winding around at least one contact-by-version rectangle, which forces a zero on that side for the stated edge data. None of the fifteen passes the sufficient test for arbitrary convex interpolation. Under the narrower rule of bilinear interpolation of commands on each side, three pass and one remains undecided. [All cycles and certificates](data/continuation.json)

| Level 202 seed | v5 → v6 addresses | Sides | v4 | v5 | v6 | v7 |
|---|---|---:|---:|---:|---:|---:|
| 321 | 22617021 → 22617023 | 14 | 0 | +1 | +1 | 0 |
| 881 | 61297095 → 61297095 | 12 | unresolved | −1 | −1 | 0 |
| 20261224 | 61764010 → 61764011 | 14 | 0 | +1 | +1 | 0 |

**Proof.** Each bilinear subrectangle lies in the convex hull of its four corners. For the symmetric polarization B of Q, all Q values on this hull are convex combinations of the ten B values on pairs of corners. A strict common sign in one component excludes zero. Subdivide into quarters until every subrectangle passes, or return undecided at depth 12. All 40 sides pass. For any continuous filling of the fixed disc across this interval agreeing with those sides, boundary avoidance and nonzero initial degree give a connected zero component meeting both ends by the [same continuation theorem used for loop 420](CORE.md). This argument applies on the reconstructed two-dimensional patch. It gives no worldline in a three-dimensional spatial interior.

**Can we identify the sampled hits with this component?** At a sampled hit p, interpolate affinely on a fan of triangles about that vertex. Along a ray towards c, Q((1−ε)p+εc) = 2εB(p,c) + O(ε²). If the polygon through B(p,c) for consecutive fan neighbours avoids the origin, compactness gives the same winding on every sufficiently small circle. Count every possible fan by choosing the subset of diagonals incident at p in each adjacent polygon. Each choice extends to a triangulation. Count the fan once, irrespective of triangulations farther out. A leading polygon through zero is unresolved.

Each of the six selected endpoints admits a fan with local index zero. For seed 881, all 512 fans at the v5 address give zero local index even though the outer loop has winding −1. The regional theorem therefore cannot assign a unit index to that hit. At v7 the net winding vanishes in all three regions. Individual zeros can remain.

## Why the cubic vanishes

Of the 3,094 simultaneous quadratic hits, 2,823 have distinct inputs. All have zero central sums in these data. Four also have zero [rank-eight cubic](tools/cubic.py), one on L9 and three on Level 202, all at v5. Each has SX = −X and SY = −Y for the **antipodal permutation** S.

The reader checks C(Su,Sv,Sw) = C(u,v,w) on every entry of both coefficient tensors. With z = X + iY, trilinearity gives C(z,z,z) = C(−z,−z,−z) = −C(z,z,z). The cubic zero follows exactly. Replacing any one author's seal by its counterpart in one of the other two preparations breaks the triple in all 32 comparisons. The four coincidences concern receiver samples. The [earlier 1,100-triangle exclusion](CHARGE.md) concerns fillings of 57 different selected loop readings. Neither test identifies a colour charge.

## Repeated surface readings

[Small spheres](data/recurrence.json) · [Large loop controls](data/interpolation.json)

On L0–L3 the reference detector reproduced all 95,580 loop readings. Of these, 362 are unresolved and 7,048 nonzero. Of 1,429 repeated signed intervals, 389 pass the convex boundary test. Combining consecutive protected intervals on one loop gives 371 stretches. The endpoint core counts below range over every allowed triangulation.

| Consecutive readings | Protected stretches | Exactly one simple core at every reading |
|---|---:|---:|
| 2 | 354 | 184 |
| 3 | 16 | 4 |
| 4 | 1 | 1 |

[Loop 86 on L2](https://universes.floatingpragma.ai/atlas.html?level=2&seed=881&v=16&mode=wind&loop=86) joins homes 248, 288, 291, 289, 250, 251. At v15–18 seeds 881 and 20261224 both give 0, −1, −1, 0. At v16 and v17 all 14 triangulations agree on one negative core. Seed 321 gives four zeros of the index. This was the only cross-seed overlap with a protected interval and a unique core at both ends in both runs. No protected stretch of three or more readings repeats with all its certificates in another seed.

Across the search, five protected intervals coincide in location and version across two seeds, two with the same sign. Holding level, version and polygon size fixed and permuting one set of comparable addresses would give an average of 4.36 overlaps and 2.25 signed overlaps. This is the sum of n₁n₂/N within strata, also split by sign for the signed count. The selected example gives weak evidence for a preferred address.

On seven deeper archives, 28 of 131 repeated intervals pass the boundary test. None repeats its signed pair in either other seed. Of 720 nonzero windings, joining the quadratic field values directly gives 515 equal indices, 145 zeros, 20 other nonzero indices and 40 unresolved. Among the 53 distinct protected endpoints, 51 agree. The other two become zero at L9 home 0 loop 3 v6 and Level 202 observer 0 loop 2 v93, both seed 881. The L8 v41–44 and L9 v501–503 examples keep +1 under both spatial interpolations. This check on sampled signs alone does not give continuous persistence between readings.

## Reproduce

Start with the [small inputs and maps](README.md#reproduce) and [large inputs and saved books](LARGE.md). Retain `RELEASE`, `RAW` and `RESULTS`, and use the OPH checkout on `PYTHONPATH` with assertions enabled. Run from this repository's root.

```sh
python tools/recurrence.py "$RELEASE" --out data/recurrence.json
python tools/interpolation.py "$RESULTS/books" --out data/interpolation.json
c++ -std=c++17 -O3 -Wall -Wextra tools/early.cpp -o "$RESULTS/early"
python tools/early.py data/manifest.json "$RAW" "$RESULTS/early-records" --reader "$RESULTS/early" --out data/early.json
python tools/early_controls.py "$RAW" "$RESULTS/early-records"
python tools/continuation.py "$RAW"
python tools/check_survey.py
```

The hit lists are sparse. Each has a receipt in [early.json](data/early.json). The manifest SHA-256 is `1fbbb43b4047ebe05820a0b051f195b08a27d1792c22b53c7c4394d038757a1b`.
