# Can home 0 predict its next four impulses?

Freeze before applying the reader to any archived data. This is a
follow-up to Shuttle propagation/BEFORE_PLAN.md and AXES_PLAN.md on the
existing unpulsed, paired Spindle and Loom surveys. Sources, other field
tests and broad histories have been discussed previously. No fresh
simulation, pulse or selection. Include all completed bookings at
L3–L7 with seeds 1801+L, 2801+L, 3801+L and 41001+L. Keep incomplete
bookings out of the scores and retain their error allowance. One
history per common field. No pooling.

## 1 · Packet and time

Use home 0's own three contacts. Use the original active labels on
its clock with supplied reference increment π/(6 log 3). Start t=65
and retain every start through T−4 inclusive. The first prediction
uses labels 61–64. With T<69 report no complete window. The observer
could compute each prediction before the indicated target writes.
Replay it only after native.feed or campaign/verify.run confirms both
deliveries at 0 and the last home, both laws and all seals. No seal
or relayed data enter the prediction. Treat total duration only as
availability of a score.

Retain the owner face, three side neighbours, fixed peers in contact
order and home 0's codes, two opening readings, closes and corner
meters. Check that all three peer reports have mirrored words and
opposite gains. Keep those reports outside the scorer. Take the
lower endpoint's gain f in each of the three fixed side slots. The
appointment order is constant in Loom and Spindle. Shuttle's lab
changed it by write. No change to either law.

## 2a · Forecast and tests

For each t in range use the uncentred rule

    w_t = −(1/4) Σ_{j=0}^3 (close[t−4+j] + j f[t−4+j])
    forecast = w_t/64.

The zero coefficient at j=0 excludes that transfer. No future
transfer, packet length, global address, root, hand or seed enters
this rule. Compare with predicting zero. Score all starts and
separately those with all twelve contacts coded 11→11 over t to t+3.
The latter subset is identified retrospectively. Never add its score
to the full panel.

The electric outcome is Y[t+4]−Y[t]−Σ_{j=0}^3 f[t+j], where Y is
the opening mean. The magnetic outcome is the sum on t,…,t+3 of
K z, z=(2 Im A−3 Im B)/5. Each of the three corners contributes
−2/m on the edge to the smaller incident neighbour and +2/m on
the other edge, using ring length m and the native traversal. Use
the whole three-component forecast for the gain. With a=1/64 and
outcomes o_t, report 2a Σ w_t'o_t − a² Σ ||w_t||².

For each subset set all excluded weights to zero. For write j define
D_j=w_{j−4}−w_j and S_j=Σ_{t≤j<t+4} w_t. Treat opening differences,
fixed appointments and all closing errors as conditioned upon. These
fix the ideal signals, predicted weights, stop and subsets without
using opening sums or imaginary meter errors. Under the independent
Gaussian calibration, contrast variances are 3 ||D||²_F for electric
and (39/25) ||S K||²_F for magnetic. Multiply the standard deviations
by 2a for gains. Use two-sided Gaussian intervals. Require positive
lower limits on both instruments in the same subset for a forecast
advantage. Empty subsets and zero weights give no decision.

Separately use a fixed orthonormal frame P of the sum-zero plane.
The measured 2×2 contrast has forecasts on the rows, responses on
the columns, each projected through P. Whiten both sides. For
electric the covariance factors are 3 (DP)'(DP) and I. For magnetic
they are (SP)'(SP) and (39/25) P'KK'P. Test rank zero via the sum
of squared singular values against chi-square 4 and rank at most
one via the smaller square against chi-square 2. Use upper tails.
Return unresolved when fewer than two windows are eligible or the projected
forecast weights are rank deficient (smaller singular value ≤10⁻⁶ times
the larger, or ≤10⁻¹² times the unprojected forecast norm). Also
return unresolved for singular or ill-conditioned covariance factors
(smallest eigenvalue ≤10⁻¹² times largest). Resolve two directions
only for both instruments rejecting rank at most one in that subset.

Reserve 0.01 across 20 bookings × two subsets × two meters × three
statements (gain, rank zero, rank at most one). Each statement has
α=1/24000. All starts in a subset define one contrast with shared
readings handled above. No tests on individual starts or scans for
other windows. Keep all unresolved results. Do not classify a failed
test as evidence for its null.

For illustration include only the first prediction, t=65, in oriented
edge order. Show its four earlier closes and three intervening gains,
prediction and both matching measured impulses. No test of that start.

## 2b · Limits

This is a prefix forecast of local field impulses, conditional on
the recorded contacts. It does not predict future transfers. Rank
excludes a fixed response line only. It supplies no radial coordinate,
speed, polarization, free particle, stress calibration or gravity.
