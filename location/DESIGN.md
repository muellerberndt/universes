# Does the same charge-neutral launch predict circulation at two distances?

Proposed before scoring these new readings. Earlier Reach, phase, source
and transport results through L5 are known. This draft has no measured
result. Freeze the design and reader before revealing L6 scores.

## 1 · Exposure and records

Use the 12 L3–5 starts for development and the four original L6 starts for
the test. No replacement or new repair. Require completed, fully verified
Spindle and Loom deliveries to receiver 0 and the last home. Use the
common field once. Keep the original provenance, clocks and digest checks
of read_reach.py. Score each sphere separately. A level sum is an external
replication. Align active origin labels by convention, with reference
increment π/(6 log 3), independent of the seal times.

Read labels 1–18 of the actual contacts, openings and closes. Keep the
first two sign and incoming parity arrays. No hand, later loop trace or
simulator array enters the forecast. Use unpulsed fixed-order bookings.
The first even-total comparison has either result with the same two
outgoing loads. Its sign changes the entering link turn. Under the
ideal independent continuous detector and fixed schedule, reversing these
even signs leaves **all** transfers and the stop unchanged.
This invariance is specific to reversing the sign. An even 0+2
appointment really transfers a unit to make 1+1. We retain that
transfer with its actual sign in the current subtraction.

Use the oriented edge-by-corner incidence C from full_modes.oriented.
Reuse reach.sites(L,2) and reach.masks(C,count,2) exactly. For each
retained target y, select the even first comparisons e on the edges
crossing out of its radius-two ball. Let x be the nearer corner of e.
Orient the sign by X_e = sign(lo₁−hi₁) C[e,x]. Both listeners use
these very same comparisons. Give each e weight one at the far listener
y and divide its near weight equally over the common neighbours of x and
y on shortest paths. Sum weights at identical listeners. Reject a reused
source edge across balls, a missing middle, or any source endpoint at
distance less than two from any far listener or less than one from any
near listener. No selection on the unknown sign or subsequent motion.

## 2a · Forecast and controls

For each listener a and active label t form two measurements

    Rᵇ[a,t] = C[:,a]ᵀ (Yᵇ_t − Σ_{s=1}^t f_s)
    Y¹_t = closing_t,   Y²_t = (lo_{t+1}+hi_{t+1})/2.

Here f is every signed lower-home gain including strict repairs. The
subtraction removes the actual direct drive, with no route fitted.
Even a different gradient reproducing all charge changes is invisible
to Cᵀ because D C = 0. Subtracting the full current therefore also
removes its transverse direct part. Neighbouring field interactions
and memory from other sources remain. Each meter has independent
variance 3 per seam conditional on all comparison differences and the
initial preparation. Neither meter steers the schedule on these runs.

Let H[a,e] be the listener weights for one distance, A=H X. Train
exactly two profiles from L3–5. For t=1…17 take

    b(t) = Σ Aᵀ(R¹_t+R²_t)/2  /  Σ ||A||²

where the sums concatenate the development starts at that distance.
Use the three-label mean of b at t−1,t,t+1 to define h(t) on 2…16.
Save all sums, the raw profiles and the template digest before L6.
For sensitivity only, repeat the training with each L5 start omitted
in turn and score that omitted start. Those results are descriptive.

On t=3…15 centre each temporal profile within that window, including
each rival after shifting. The primary template u is centred h at the
correct distance. For each of three rivals v, predict with

    w = u − v (vᵀu)/(vᵀv).

Use h(t−1), h(t+1), then the other distance's h(t) as separate rivals.
Use w=u for the initial signal test. A missing rival norm or zero
residual is unresolved for that comparison. Report ||w||/||u|| for
each. A timing contrast rejects the specified shifted shape allowing
arbitrary time-independent offset and signed amplitude at each listener.
It cannot rule out mixtures of the competing shapes or inferred clocks.
For example a common sum of the near and far profiles at both distances
can yield a positive contrast against each component separately.

For the primary average R=(R¹+R²)/2 use S=AᵀR w and both denominators

    Zsign  = S / ||Hᵀ R w||
    Zmeter = S / (sqrt(3/2) ||C A|| ||w||).

In C A extend A by zeros on unselected corners. Pool by adding S and
squared denominators separately. For single meters use sqrt(3) in place
of sqrt(3/2). These formulas retain repeated sources, overlapping edge
meters and their signs. The fair-sign bound 2 exp(−z²/2) tests joint
independence of the selected signs and projected listener readings,
conditional on sign-invariant design. For a timing comparison the
corresponding **sharp rival** for each meter and distance is

    R(X) = B + a(X) vᵀ + c(X) 1ᵀ.

B can be any time-dependent background invariant under the selected
sign flips. Both amplitude and offset can vary arbitrarily by listener
and with all the signs. Under this rival R(X)w = Bw for every flip.
Condition on B and the design. The sign numerator is a sum of fair
signs against fixed coefficients HᵀBw, so the same tail bound holds.
This argument does not test a rival specified only in the mean with
sign-dependent errors. Mixtures of rival shapes can evade the premise.

Zmeter tests a separate restriction on the **whole conditional mean**
given the realized contrasts and preparation. For a timing rival it
allows an arbitrary amplitude times v plus an arbitrary offset at
each listener. A background projecting onto w can violate this
restriction even if independent of launch. Demand both comparisons.
The Gaussian calibration supplies no law for other physical sources.
For numerical stability withhold a sign score if its denominator is at
most 128 binary64 epsilons times ||Hᵀ R||_F ||w|| on this time window,
stacking the maps across starts. Apply the same relative tolerance
to centred shapes and their residuals against their input norms.

Before scoring L6, report the detector-only forecast under the assumed
mean A hᵀ. The forecast is descriptive only. It cannot change selection,
signs, thresholds or clocks. The expected Zmeter is ||A||² ||w|| / (σ ||C A||), with
σ²=3/2 or 3. For scale only, quadrupling the 12,171 L5 sources at
distance two gives about 48,684 signs. With six edges per far ring
and ||A||² near that count, the threshold requires ||w|| of about
0.065 for the average or 0.092 for one meter. Use the actual design
norms for forecasts. Corrections for intrinsic fluctuations, sign
power and model drift need held data. A weak timing template remains
unresolved even if charge-only fails.

## 2b · Reporting rule

Report all four held starts and their pool. Require positive Zsign and
Zmeter for the unshifted profile at both distances on the averaged
meter. Require positive above-cutoff **Zsign and Zmeter** against both
delays and the other distance profile at each distance on **each
meter** before claiming temporal discrimination. The two statistics
share a numerator. Each must pass its own bound. Report zero scales
and failures. Require
same-orientation signs for the averaged unshifted scores on at least
three of four starts for replication. A single-observer claim needs its
own thresholds. Never count the copies or the two meters as independent
realizations of the launch.

Repeat the sign tests with second-write even signs and their own masks
and H, which never initialize links. Check primary first-write signs
against both far meters at t=1, before the first possible influence,
and against the first opening average at both distances. A blank above
the absolute cutoff withholds the claim. Check the pipeline separately
with a nonzero synthetic gradient, a planted circulating profile and
both one-label shifts. These are algebra checks only.

Reserve 512 two-sided comparisons at 1% for the held family, cutoff
sqrt(2 log(2×512/0.01)). The five panels × two distances × three
meters × four templates × three statistics (two real and one second
sign test) use 360 slots, plus 20 first-read blanks. No choice of
timing after inspection. Limit conclusions to dependence and signed
profile discrimination. No individual pulse, asymptotic transport,
mass, physical speed, depth or beam area follows.

Implementation needs the first 18 active rows only, gathered in the
existing verified stream. Read signed gains in actual slot order,
coalesce counts by seam, and check incidence and shortest paths with
a second implementation. The required L6 columns occupy about 55 MiB
per booking before compression. Keep only the rolling cumulative gain and the
selected listeners. The native adapter may still need one full pass
to verify archives if the delivery has not already been checked.
