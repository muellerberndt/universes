# Loop 420 connects four surface readings

[Inspect the records](https://universes.floatingpragma.ai/atlas.html?level=3&seed=321&v=7&mode=wind) · [Endpoint counts and contacts](data/core420.json) · [Independent check using the OPH readers](tools/verify_persistence.py)

**Result.** For every reconstruction in the class below, a connected component of the zeros of the comparison field meets the unique core at each of four consecutive sampled versions. The component need not be a single trajectory. Location within the hexagon can vary across reconstructions.

## The six observers

Use the Level 3 complete journals, seed 321. Take homes 101, 103, 102, 108, 111 and 109 in that order. Each receiver counts each author’s full seal once on its own journal, with v4 the receiver’s seal. Compare equal local version numbers. The release uses an extension of the reference movements beyond the two native sizes.

Sum the signed port directions separately for the two reported signs to obtain commands a and b. Evaluate Z = (|a|² − |b|², 2a·b) after interpolating the commands. A zero of Z is the detector signal. The reported sign of a core is its local degree. A simple zero cannot have both commands zero because the derivative of this quadratic map there vanishes.

| Local record | v6 | v7 | v8 | v9 | v10 | v11 |
|---|---:|---:|---:|---:|---:|---:|
| Winding | +1 | −1 | −1 | −1 | −1 | +1 |
| Simple negative cores for every triangulation | Unchecked | 1 | 1 | 1 | 1 | Unchecked |
| Simple positive cores for every triangulation | Unchecked | 0 | 0 | 0 | 0 | Unchecked |

## What the reconstruction supplies

1. Use a fixed oriented convex hexagon as the comparison region. At each of v7–10 choose any triangulation using its vertices alone. Interpolate commands affinely on each triangle.
2. Use a continuous field on the closed hexagon times the interval [7,10], agreeing with those four sampled fields. On each boundary edge during each interval, require the command pair to remain in the convex hull of the four measured command pairs at the two ends and the two versions. Linear interpolation between the sampled command fields is one such choice.

The interpolation parameter orders the samples. These hypotheses give neither a proper time nor an observed motion between samples.

## Why the four samples belong together

**At a sample.** The [reference core reader](https://github.com/FloatingPragma/observer-patch-holography/blob/ce9af6416fa61418ca6238bc0e4b4abfb52d02f6/model/candidate_laws/janus/fields/cores.py) splits a polygon on each possible triangle incident to one edge, recursively counting all triangulations. A hexagon has 14. A strict sign of a component excludes zero on a triangle. Where the Jacobian determinant has constant strict sign, the oriented boundary degree counts simple zeros with that sign and no cancellation. The reader subdivides undecided triangles and fails if it cannot certify the result. All four calls return the singleton set {(0 positive, 1 negative)}.

**Between samples.** On each of six contacts for each of three intervals the [convex hull test](tools/hulls.py) excludes zero. The [reference implementation](https://github.com/FloatingPragma/observer-patch-holography/blob/ce9af6416fa61418ca6238bc0e4b4abfb52d02f6/model/candidate_laws/janus/fields/pair.py) independently gives the same 18 successful checks. Therefore Z avoids zero on the entire lateral boundary. The initial Brouwer degree on the hexagon interior is −1.

**Continuation.** Apply the [Leray–Schauder continuation theorem, Theorem 7.2.1](https://www.ljll.fr/~smets/ULM/Brouwer_Degree_and_applications.pdf#page=55) to Z, with target zero, on the product of the open hexagon and [7,10]. Continuity, bounded domain, boundary avoidance and nonzero degree give a connected component of the zero set meeting both endpoint slices. Its projection onto the interval is connected and contains both endpoints. It therefore meets v8 and v9 as well. Each sampled slice has exactly one zero, so the component contains all four sampled cores.

## A comparison that could have failed

The [adjacent pair at Level 2, seed 321, v5–8](data/examples.json) shows why repeat readings alone are insufficient. At v5 its positive loop admits counts (1,0), (2,1) and (3,2) over triangulations, all with the same winding +1. The boundary certificate also leaves some contacts undecided. The four-reading argument above would fail on that example.

Loop 420 was selected after scanning the journals. The result is a finite conditional reconstruction. Zeros may branch, merge or change multiplicity between samples. The observed flanks reverse the winding. The argument establishes neither a conserved particle identity nor a mass, a bound pair, or a trajectory in a curved spatial interior.
