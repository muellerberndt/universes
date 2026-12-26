# Can the observers follow a core across a contact?

**Yes, under the reconstruction below.** On [Level 3, seed 20261224](https://universes.floatingpragma.ai/atlas.html?level=3&seed=20261224&v=40&mode=wind), observers localize one negative core in ring 541 at v40 and in ring 208 at v41. A connected set of zeros joins those readings through the contact shared by homes 1057 and 1059. The same rings at the same versions on seeds 321 and 881 have no cores on either sampled slice.

[Transfer and triangulation checks](data/pair-check.json) · [All closed two-sign cycles](data/pair-cycles.json)

## The transfer test

Ring 541 uses homes 1057, 1059, 1058, 1070, 1071 and 1068. Ring 208 uses 672, 1056, 1059, 1057, 674 and 675. Each receiver sums its delivered signs by port, counting each seal once from its own v4. Equal journal versions align the records by convention. This gives no elapsed time, speed or distance.

Use two convex hexagons joined on their common edge. At each endpoint, choose any vertex triangulation of each hexagon and use affine commands on every triangle. Evaluate the [PAIR field](CORE.md) after interpolating. All 14 triangulations of each hexagon agree on the simple zero counts. The other ring is empty at each endpoint. Interpolate the commands bilinearly across each outer contact and version interval. Exact subdivision excludes a zero on all ten outer sides on each preparation. Inside the prism allow any continuous extension agreeing with these boundaries.

The initial degree on the two-ring disc is −1. [Continuation](CORE.md#why-the-four-samples-belong-together) gives a connected component of zeros meeting both endpoint slices. Each endpoint has a unique zero. Because they occupy opposite halves of the disc, the component intersects the shared contact. Branching between readings remains possible. This example was selected after a map search.

For the broader census, including paths outside the closed cycles, see [all 155 crossings and the clock controls](FOLLOW.md).

## How often does the transfer check pass?

The closed cycles below have 47 changes of ring, 41 between adjacent rings. Eleven of those 41 pass the endpoint counts. Twenty-one pass the outer boundary test. **Three pass both**, one on each Level 3 preparation. For these cases the initial degree in the same argument is +1. The negative example above was selected separately and lies outside this count.

| Seed | Versions | Positive ring | Shared homes |
| ---: | --- | --- | --- |
| 321 | 16 → 17 | 386 → 151 | 1066 and 1077 |
| 881 | 8 → 9 | 245 → 594 | 305 and 307 |
| 20261224 | 32 → 33 | 543 → 548 | 1069 and 1071 |

A useful control comes from the original two rings on seed 20261224. At v34–35 the positive winding shifts from 541 to 208. Ring 541 at v34 can hold one positive core or two positive and one negative. Two of the ten outer contacts also lack clearance. This leaves the earlier transfer undecided on exactly the patch where the negative transfer at v40–41 passes.

## Opposite windings in the complete journals

The 12 L0–3 preparations give 92,608 complete ring intervals and 398 more with unresolved edges. Stop at the earliest required receiver's last record. For each complete interval form a prism with ring windings on the ends and [contact windings](RECTANGLES.md) on the sides. The outward degrees sum to zero by edge cancellation. Connect adjacent prisms through shared faces of nonzero degree.

Of 515 connected components, 212 reach missing or unresolved data, 65 have a prism carrying more than two units of absolute degree, 59 use only side faces and two contain more than one pair at a reading. In the remaining **177 closed cycles**, each active prism has exactly two opposite unit indices. Each sampled cut through the cycle shows one positive and one negative ring. This balance follows from the construction. The measured result is how often the records exhibit it. In the data, `cycleTransfers` lists the 41 adjacent changes and `transfer` lists the separately selected comparison across three preparations.

* **25** cycles span at least two readings. In **20** a sign changes rings.
* **Three** of those 20 keep all face degrees under the strict [edge deformation test](RECTANGLES.md#the-reading-and-its-control). At Level 2, seed 20261224, the positive and negative rings are 72 and 6 at v10 and v11, then 74 and 73 at v12.
* Recounting all triangulations of all incident faces in those 20 moving cycles gives 170 ambiguous counts in 1,578 face checks. Every cycle has at least one ambiguity. For instance, ring 72 at v11 allows either one positive core or two positive and one negative. A uniquely routed net winding cannot identify an individual core throughout a cycle.

These are conditional surface reconstructions. No electric charge, spin, mass, binding or motion in a three-dimensional spatial interior follows from this test.

## Reproduce

Use the complete every-journal directories L0–3 of release `20261224-janus-v1`, Python with NumPy and the [OPH reference detector](https://github.com/FloatingPragma/observer-patch-holography/tree/56ea9d779d086f8036bd45c2577bfd116033699b/model/candidate_laws/janus/fields). From this site’s root, with `RELEASE` and `OPH` pointing to the archive and OPH checkout, run

```sh
python tools/pair_cycles.py "$RELEASE" --out data/pair-cycles.json
PYTHONPATH="$OPH" python tools/pair_check.py "$RELEASE" data/pair-cycles.json --out data/pair-check.json
```

The scripts pin the manifest SHA-256, check input files and read archived deliveries. In the catalogue, `rows` lists version, positive ring and negative ring. Each `cells` pair gives ring and starting version. The reference check labels ring faces by ring and version, contact faces by two home numbers and starting version. Counts are ordered positive then negative. A failed clearance check would leave a transfer undecided.
