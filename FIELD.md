# What turns the field?

**2a · On each of the four Level 6 spheres, only the full turn survives.**
The electric reading around a loop predicts how its phase turns on the
next write. Each sphere rules out the other six choices, including a
one-write delay and omission of the latest net transfer. This comparison
between meters gives neither a particle trajectory nor a speed.

[All results](field.json) · [Level 6 example](field/L6-2807.json) · [Turn plan](tools/phase/PLAN.md) · [Flux plan](tools/flux/PLAN.md)

**1 and 2b · Records.** Home 0 reads the sealed survey after delivery.
The last home verifies the same records. A write is a local report with
three appointments, with the [stated clock calibration](README.md#the-clock-on-the-surface).
Aligning report numbers across homes is a convention. Each level combines
four preparations. Spindle and Loom have identical field reports and
different hand protocols. Count the field once. The tests use no hidden
field values and no elapsed delivery time.

## Which turn is compatible?

The table gives signed disagreement scores, pooled within a level.
The bar chart shows magnitudes. Select a bar to see its sign.
An absolute score above 4.67613 rejects that turn. Smaller values leave
it possible. These scores are tests of symmetry, not likelihood ratios
or measurements of the size of a turn.

| Level | Loop pairs | Reverse | None | Half | Full | 1½ | Delayed | Omit |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 15 | −0.14 | 1.22 | 1.35 | 1.34 | 1.23 | 1.26 | 1.18 |
| 1 | 480 | −2.64 | −1.06 | −0.03 | 0.47 | 0.38 | −2.08 | −1.72 |
| 2 | 8,442 | −4.59 | −3.80 | −2.15 | −0.30 | 1.01 | −0.60 | −3.40 |
| 3 | 77,598 | −15.68 | −12.98 | −6.94 | −0.89 | 2.87 | −5.25 | −4.70 |
| 4 | 1,740,462 | −49.44 | −41.86 | −21.29 | −0.07 | 12.85 | −7.66 | −11.25 |
| 5 | 10,283,868 | −96.19 | −86.45 | −44.58 | −0.99 | 24.92 | −15.40 | −22.41 |
| 6 | 247,549,140 | −110.01 | −104.40 | −54.85 | −0.48 | 32.79 | −18.38 | −31.14 |

At L4-1805, dropping the latest net transfer fails while a one-write
delay remains compatible. At Level 3 only the pooled timing tests cross
the cutoff. The Omit score is close to it. The turn and flux families
each reserve their own 1% allowance.

Take nonoverlapping pairs of writes, starting with 1 and 2.
Use rings in address order, skipping those sharing a seam with
any retained ring. A complex doublet report combines two measured
quadratures. After undoing half the determinant phase, a two-dimensional
unitary has real trace. This allows arbitrary real amplitudes on
both writes. The [earlier Loom derivation](https://github.com/FloatingPragma/observer-patch-holography/blob/ad0be4a676dfa995d58907dda97a70cce3b62c97/model/candidate_laws/unison_loom/PHASE_STEP.md)
gives the meter comparison.

Let p be the second doublet reading times the complex conjugate of the
first. Measure the electric circulation twice, at closing c and at the
following opening o. The nominal score contribution is
sin(o/6) Im[p exp(i c/6)]. Test also a reversed, zero, halved and 1½
turn in the exponential. Delayed uses the previous closing circulation
for the turn and the change in opening circulation in the sine. Omit
subtracts the current net signed transfer j from the electric reading,
using j Im[p exp(i((c+o)/12−j/6))]. It holds the rest of the update fixed.
A failed delay concerns the phase update, without timing a traveling signal.

Under the tested relation the contributions are symmetric about zero.
Condition on the transfers, contrasts and noiseless signals. Conjugate
both circular trace errors in their real-mean frames and reverse the
independent centred electric error in the exponential. This changes the
sign while preserving the detector law and selector. For Omit, reverse
both electric errors. In the fixed-order laws the opening differences
decide transfers, leaving averages independent under the ideal Gaussian
calibration. Disjoint times and rings keep the relevant errors separate
within a test. This argument requires a fresh audit if earlier closing
errors affect later appointments.

Divide the sum by the square root of the sum of squares. The conditional
fair-sign exponential bound gives two-sided probability at most
2 exp(−x²/2) above magnitude x. Reserve 1% over 280 comparisons,
including the held levels. Direction requires the nominal test to
survive and both Reverse and None to fail. [Controls](tools/phase/verification.json)
include planted turns, noise and eight independent pilot histories.
The synthetic nominal turn survived while each of six alternatives
failed. Noise alone rejected none.

## Does the loop measure magnetic flux?

A [divergence-free magnetic field](https://www.usna.edu/Users/physics/helton/documents/SP212_Lecture_Slides/SP212_Lecture_Slides_AmperesLaw.pdf#page=11)
has zero net flux through a closed boundary. Remove static offsets and
ask a weaker question. Is there any fixed linear combination of the
two imaginary loop reports, common to every corner, whose oriented
sum stays constant within noise?

At Level 6 the best uniform mixtures give **1.155 times the expected
noise power** on individual writes, above the pooled limit of 1.027.
Each sphere also rules out a uniform mixture on its own. Allowing the
mixture to vary with angle through degree two still gives 1.084 in the
pool. Only [L6-2807](field/L6-2807.json) leaves that possibility open
individually. The fits allow different mixtures on different spheres.

At Level 5 the pooled test rejected uniform mixtures on individual
writes but left the angular response open. At Level 6 pooled eight-write
averages rule out uniform mixtures and leave angular mixtures open.
At 32 writes only the prescribed central mixture fails. Both weightings
give the same decisions. A nonlinear phase can pass its own test even
when the raw trace fails as additive flux. This comparison gives no
evidence of magnetic charge.

Use the coherent orientation of [every corner](tools/full_modes.py).
Sum both imaginary channels with equal weights for integrated reports,
then with weights degree/6 for a density. Divide by the square root of
three times the squared norm of the weights. For the angular test use
an orthonormal basis spanning the weighted harmonics through degree two.
For each complete nonoverlapping block divide its sum by the square
root of its length. Centre the columns in time. The central test uses
the direction (2,−3)/√13. The two- and eighteen-column tests use the
smallest eigenvalue of the Gram matrix. Each minimum is bounded above
by the power on any true unit direction. For a constant noiseless sum,
that direction gives a chi-square variable with one fewer degree of
freedom than blocks. Pool independent preparations by summing their
statistics and degrees of freedom. The conservative upper tail cutoff
is 0.01/720. A rank-deficient minimum has no resolving power alone.

The standards subtract the following mean opening from each closing,
using separate seams for the two channels. Their signal cancels.
On all 20 Level 2–6 spheres no blank fails, adding one oscillating
leak leaves one mixture, and adding two distinct leaks rejects every
uniform linear mixture. The short histories can miss a planted signal.
The [test suite](tools/flux/test_flux.py) also injects a zero-sum curl.
All limits concern the stated noise model and calibration. Independent
changes of sensitivity, missing channels and time alignment can change
the geometric interpretation.

## Reproduction

Use [Phase](tools/phase/__init__.py) and [Flux](tools/flux/__init__.py)
with the same oriented incidence, receiving contiguous active blocks
of up to 96 writes with codes, opening reports, closing readings and
loop reports. Run finish only after verifying the complete deliveries.
The [collector](tools/collect_field.py) binds [each result](field/)
to the published transfer receipts and archive hashes. Run
`python tools/collect_field.py` to check the summaries, or add
`--write` to rebuild. With tools and the pinned model on the import
path, use `python tools/phase/check.py` and
`python -m pytest tools/flux/test_flux.py` for the controls.
