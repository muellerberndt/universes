# Does the field respond differently over time?

**Every survey on Levels 4–6 shows a weaker response at the end.**
Even the lowest first-quarter bound exceeds the highest last-quarter
bound for all mixtures of the 15 smoothest nonconstant patterns.
This is an estimate from real loop reports using a calibrated potential.
It tests a different property from [the direction of the phase turn](FIELD.md).

| Level | Positive quarters, 3 modes | Positive quarters, 15 modes | Weaker at end, 3 modes | Weaker at end, 15 modes | One gain fails, 3 modes, full history |
|---|---:|---:|---:|---:|---:|
| 3 | 16/16 | 16/16 | 3/4 | 0/4 | 4/4 |
| 4 | 16/16 | 16/16 | 4/4 | 4/4 | 4/4 |
| 5 | 16/16 | 15/16 | 4/4 | 4/4 | 4/4 |
| 6 | 8/16 | 5/16 | 4/4 | 4/4 | 4/4 |

At [L4-1805](angular/L4-1805.json), the 15-mode range falls from
0.0587–0.0853 to 0.0182–0.0585. Bounds include detector uncertainty
and are rounded outwards. The last range straddles zero at
[L5-1806](angular/L5-1806.json) and on all four Level 6 surveys,
leaving the sign unresolved. At [L6-1807](angular/L6-1807.json)
the range falls from 0.0192–0.0328 to −0.00042–0.00042.
The four bars show these ranges for the selected sphere. The level
view counts successes without averaging different histories.

**2b · Agreement.** Home 0 and the last home reconstruct the same
reports after seal. Count the common Spindle and Loom field once.
Quarter j ends at active origin label floor(j T/4), using the
[declared clock](README.md#the-clock-on-the-surface). The boundaries
depend on each preparation’s own length. No claim of a common epoch,
rate of expansion or signal speed follows.

**2a · What does the response measure?** Apply the same small central
turn x to a loop of degree m in the
[calibrated potential](https://github.com/FloatingPragma/observer-patch-holography/blob/ad0be4a676dfa995d58907dda97a70cce3b62c97/model/candidate_laws/unison_loom/ACTION.md#which-round-trip-comparison-gives-the-potential).
The two traces A and B acquire factors exp(ix/3) and exp(−ix/2).
Differentiating 6(1 − Re(A+B)/5)/m twice gives k/m at x=0, where

    k = (2/15) Re A + (3/10) Re B.

Observers already have these real readings. No extra turn was made.
The assumed potential matters. A positive response means positive
second variation in the selected directions on the time average.
The other modes stay fixed. It gives no stability theorem for particles.

## How the bounds work

Use the ordinary unweighted graph Laplacian on the reported corner
adjacency. Its normalization differs from the spectrum’s. Choose the
first 3 or 15 nonconstant orthonormal columns U with a gap at the cut.
The response matrix is Uᵀ diag(mean(k)/m) U. Its smallest and largest
eigenvalues bound the response in every unit direction. One common
gain on the triplet would make its matrix a multiple of the identity.
The five independent trace-free contrasts test that prediction.
Variation across the survey can break this equality even with the
same local rule everywhere.

**1 · Error model.** On the unpulsed schedule, conditioning on opening
differences and the preparation fixes stopping while leaving independent
Gaussian errors of variance 3 on both real trace channels. The resulting
k error has variance v = 97/300. For n labels let p be the squared row
norms of U, s = Σ(pᵢ/mᵢ)² and L = max(pᵢ)/25. Expand both ends by

    √(v/n) [√s + √(2L log(1/α))].

The Frobenius norm of the projected standard Gaussian error has mean at
most √s by its second moment. Its Lipschitz constant is at most √L
by dropping the left projection. Gaussian concentration therefore
bounds all directions together. The mean scalar test orthonormalizes
the three off-diagonal and two diagonal-difference weights and uses
five chi-square degrees of freedom. A separate test uses 5T degrees
of freedom and permits a different scalar on every write.

Use α = 0.01/320 for each bound or test. The allowance covers 20
preparations at Levels 3–7 and 16 comparisons per preparation including
the full-history and quarter panels. This follow-up was motivated by
other trace observations. Overlap between panels provides no additional
replications. Comparing the first and last quarters does not imply a
monotonic decline.

[Chart data](angular.json) · [Reader digests](angular/freeze.json) · [Calibration](angular/controls.json) · [Decision checks](tools/check_angular.py)
