# A winding comparison across one contact and one local interval

What can two neighbours compare if the archive does not store an entire ring of journal histories?

## The records

Run [rectangles.py](tools/rectangles.py) beside [surface.py](tools/surface.py) on the 39 text files from the Janus archive reader. Each line contains the home number, local version, number of seals, decision sum, then twelve X and twelve Y bin totals. The sums include the three authored pages of every delivered seal once. Only the version at which a seal was delivered determines its inclusion.

```sh
python rectangles.py MANIFEST.json --records RECORDS --journals LARGE_RELEASE_DIR --small SMALL_RELEASE_DIR --out rectangles.json
```

The release directories may coincide. Use the unmodified manifest of release `20261224-janus-v1`. The large directory must contain the original individual journals. The small directory must contain the four every-journal archives. Both options are optional when reproducing just the large winding counts from extracted readings. Omitting them skips the corresponding cross-checks. A partial analysis requires `--available` and is marked incomplete.

At v4 each observer holds its own seal. At v5 the **three newly delivered seal authors** identify its actual neighbours. We read these IDs from each original journal, check all three against the oriented screen subdivision, and check the opposite end of every available contact. The central observer's v5 seal count, decision sum and 24 bins must equal the sums of its own v4 row and its three neighbours' v4 rows. This last check uses only the text extracts.

On the Level 202 slice the central receiver is observer 0. The archive labels it by the last local home of its triangle.

The 13 larger archives list 132 receiver histories per seed. Their contact graphs have 33 disjoint groups of four and 99 contacts. No spatial cycle uses only those named receivers. A triangle drawn between the three outer receivers would join homes that lack those direct contacts. A reconstruction using further delivered seals would use different evidence. This restriction concerns the named histories alone.

## The reading and its control

For a central receiver i and neighbour j, walk around the four records

```text
i(v) → j(v) → j(v+1) → i(v+1) → i(v).
```

Compare equal version numbers since each receiver's own v4 seal. Stop at the earlier last version. On a radius-limited run the neighbour stops one version before the centre. For delivery to radius R this gives R − 1 complete comparisons per spoke. On a settled sphere use the actual two end versions. No reading is carried past the end of its journal. These counts give neither a universal time nor a common duration in seconds.

Use the [Janus PAIR detector](https://github.com/FloatingPragma/observer-patch-holography/blob/ce9af6416fa61418ca6238bc0e4b4abfb52d02f6/model/candidate_laws/janus/PAIR.md) on each side. Project the recorded X and Y bins onto the icosahedral directions to form a and b. The two numbers in Z are a·a − b·b and 2a·b. Interpolate commands linearly along each edge, including between successive versions, before evaluating Z. The temporal interpolation is an explicit assumption. Count turns about zero with exact arithmetic in the basis 1, √5. Boundary zeros and unresolved subdivisions at depth 18 are left ungraded. Positive orientation follows the displayed walk. Reversing the walk reverses the sign.

A second detector joins the measured *values* of Z by straight segments. For each command edge from p to q the quadratic arc stays in the triangle with corners Z(p), B(p,q), Z(q), where B is the symmetric polarization of Z. A strict separation of that triangle from zero protects the degree against replacing the edge with **any continuous path in that triangle** with the same endpoints. The `robust` count requires this for all four edges and a nonzero degree. The straight control uses its own missing flag for segments through zero. Agreement alone is weaker than the strict separation test.

## What the index implies

On any full oriented ring, sum these rectangles in the direction of that ring. Each temporal side occurs twice with opposite signs. What remains is the winding at v minus the winding at v+1. The identity holds whenever the boundaries are defined. On the 12 smaller every-journal datasets the check covers 92,608 ring intervals, including 9,011 changes. Another 398 observed intervals have unresolved edges. The check excludes 10,260 array positions beyond a required receiver's last reading.

On an individual contact this measures one oriented term in that balance. Any continuous filling of a nonzero boundary has at least one zero inside. The rectangle spans one contact and one local interval. The records do not determine an individual object's identity, propagation, mass, electric charge or spin.

## Nested archives

Preserve the distinction between screens. Within a level and seed, match receivers on their full screen numbers, including the Level 202 index offset. Compare every shared version, seal count, decision sum and all 24 signed bins. The shorter Level 9 observer series matches its settled sphere. The two shorter Level 202 series match radius 3072. The `archive` counts include all 39 extracts, and `unique` keeps the longest series in each matched group. These observations can share authors or edges. No independence follows from deduplication.

## Replication of selected examples

With the Janus source checkout on `PYTHONPATH`, run the optional reference comparison.

```sh
python verify_rectangles.py rectangles.json --records RECORDS --out rectangle-examples.json
```

The check uses the published 12-bin PAIR detector directly. It reverses the walk, exchanges X and Y, and counts simple zeros for each of the two affine triangulations of the rectangle. Each listed count is a pair (positive, negative). The selection takes the first example in each category per run and seed. These examples illustrate the tests and do not estimate population frequencies.

## Measurements in release 20261224-janus-v1

Every named journal passed the v5 contact check. The 39 extracts give 316,827 rectangles, 10 unresolved, 709 nonzero and 488 with robust nonzero index. After removing nine repeated prefixes, 261,576 remain. Eight are unresolved. Of the 261,568 defined readings, 292 have index +1, 276 have −1, one has −2 and 260,999 have zero. **390 of the 569 nonzero readings** pass strict edge separation. Of the 556 nonzero readings for which the straight Z control is defined, 128 give a different index on that control.

* On the Level 202 radius 3072 slice, seed 321, observer 0 (local home 67108863) and neighbour 67108861 at versions 13 and 14 give index −1. All four edges pass strict separation. Either diagonal yields exactly one negative simple zero with affine command triangles.
* On the settled Level 6 sphere, seed 321, homes 81919 and 81918 at versions 4 and 5 give index −2. Either diagonal gives two negative simple zeros in the affine command filling. Straight interpolation of Z gives zero winding. This is a direct example of sensitivity to the reconstruction.

The reference reader verifies the index of all 108 selected examples. Of 39 selected robust examples, 37 yield exactly one simple zero for both diagonals. A second zero of the opposite sign can cancel part of the index, so the index alone cannot count individual zeros.
