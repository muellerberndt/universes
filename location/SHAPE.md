# Would one waveform fit both distances?

19 December 2026 at 15:44 UTC. A separate test fixed after studying
Levels 3–5 and before the Level 6 listener readings. Keep the original
[design](DESIGN.md) and decisions unchanged. No new repairs. No Level 7.

**Why ask?** A [counterexample](../tools/check_common_profile.py)
uses the same waveform at both distances. Add the centred near profile
to 5/4 of the centred far profile. Its projections have all eight
predicted signs, even against both one-write shifts and the other
distance. This algebraic example makes no claim about detectability.

**2b · Records.** Use the same four ordinary paired Level 6 histories.
Home 0 and 81,919 check one shared field after delivery. Read the
same first-write even comparisons at both distances. Align active
origin labels with the same supplied π/(6 log 3) reference per write.
Use the close and next opening separately, with the signed currents
subtracted. The comparison is retrospective.

**2a · What would be different?** At each distance, allow an arbitrary
constant per listener and a single common time profile g, multiplied
by any signed amplitude at each listener. g can be any mixture or
any shape. Test two distinct restrictions, separately for each meter.

* For the conditional detector mean, require this form for the mean
  of the signed sum at both distances, allowing different strengths.
* For the sign comparison, allow a further arbitrary time-dependent
  background B at every listener which stays fixed under all flips
  of the selected signs X. Require the remaining change to have
  this form at every flip. The amplitudes, offsets and even the
  common waveform can depend on X. This tests a restriction on the
  effect of the flips under the continuous fair-error assumptions.

Use active labels 3–15. P has two columns, the centred Level 3–5
training profiles on this interval. For any g a nonzero two-vector
u exists with gᵀ P u = 0. If a restriction holds, the same u works
at both distances for that meter. Both constants vanish by centring.
For each distance form

    s = Pᵀ Rᵀ H X
    Vmeter = 3 ‖C H X‖² Pᵀ P
    Vsign  = (W P)ᵀ (W P), where Wᵀ W = Rᵀ H Hᵀ R.

R contains the measured residuals. H, C and the QR factor W are
defined in the original reader. Pool by summing s and each V across
starts before testing. The two distances can share seam errors.

**Bounds.** For the true detector-mean direction, conditional on the
preparation and comparison differences, the projected error has
variance uᵀ Vmeter u. It has a Gaussian tail under the specified
meter law. For the sign comparison Hᵀ R P u equals Hᵀ B P u at the
true direction. It belongs to a fixed subspace of dimension at most
two conditional on the sign-invariant inputs. Even if u depends on
X the absolute standardized contrast is at most the norm of the
projection of X on that subspace. For an orthonormal basis U and a
standard Gaussian vector Z in its column dimension, integrate
exp(√(2t) Xᵀ U Z) over Z first. The result is exp(t ‖Uᵀ X‖²).
Integrating instead over independent fair X and using cosh(x) ≤
exp(x²/2) bounds the expectation by 1/(1−2t) for 0 < t < 1/2.
Taking t = 1/2 − 1/q bounds the tail at squared score q > 2
by (q/2) exp(1−q/2). This does not condition on the observed W.

Use q = 25 for both. Four starts plus the pool, two meters and two
distances give 20 bounds of each kind. The family error bound
20 × [2 exp(−25/2) + 12.5 exp(1−12.5)] is below 0.0027.
No independence across meters or distances is needed.

**Decision.** Under either restriction both inequalities

    uᵀ (s sᵀ − 25 V) u ≤ 0

must be feasible at the same nonzero u, up to the stated error.
Reject only with a strictly positive definite convex combination
of the two matrices. Use exact rational arithmetic on the archived
decimal summaries, allowing a diagonal margin of 10⁻¹⁰ times
the sum of squared signal norm and 25 times the covariance trace
in each matrix. This margin is a numerical precaution. The source
readings and QR factors are floating point. Missing receipts, a
singular variance in this plane, equality or no certificate give no
exclusion. Report the two separate meter and sign certificates for
each panel. Require the original blank checks and replicated primary
response before crediting this additional comparison. Require all
four certificates on a panel for its joint conclusion.

A pooled result challenges a common shape across all starts. Different
shapes per start could produce it. A within-history conclusion needs
that history's own four certificates. Failure to reject leaves other
directions outside the plane untested. Even success permits multiple
synchronous components, a driven surface field and memory. No
individual route, flight time, depth or particle identity follows.
