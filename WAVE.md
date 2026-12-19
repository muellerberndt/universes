# Can one clock step explain these waves?

**No constant step works for this particular 3D model.** All sixteen
paired surveys on Levels 3–6 exclude it separately. At each level the
charge transfers [drive the surface field](SOURCE.md). The
[loop phase](FIELD.md) also follows a repeatable rule. A proposed
interpretation of those records as a wave inside a ball makes an extra
prediction about the next electric reading. That prediction fails.

| Paired surveys | Model excluded | Active writes per survey |
|---|---:|---:|
| [Level 3](wave/L3.json) | 4/4 | 112–316 |
| [Level 4](wave/L4.json) | 4/4 | 648–1,943 |
| [Level 5](wave/L5.json) | 4/4 | 814–3,922 |
| [Level 6](wave/L6.json) | 4/4 | 8,373–14,929 |

**2b · What the observers agree on.** Home 0 and the last home recover
the same active reports after delivery. Use one common electric history
per preparation, since Spindle and Loom share it. Align the origins’
write numbers by convention. Physical distances, travel times and gravity
remain unmeasured.

**2a · The proposed geometry.** Join each triangle of the unit round
survey to one centre. Use radial Whitney edges, internal Raviart–Thomas
fluxes of lowest order, zero exterior traces and the vacuum relation
between the fields. The geometry, synchronization and unit coupling to
the signed transfers are assumptions. The initial field and a static
meter offset may vary freely. A different filling, boundary, constitutive
law, coupling or varying step remains open.

## One prediction that can fail

Let f be the recorded gain at the lower endpoint of each contact. On
cut t use the next opening average Y, or the last closing at the
terminal cut. The model combines electric response and induction into

    E[t+1] − 2E[t] + E[t−1] − (f[t+1] − f[t]) + g K E[t] = 0.

Here K = C M⁻¹ Cᵀ N uses the radial curl C and the two finite element
mass matrices M and N. The unknown g ≥ 0 absorbs the constant time step
and radius. Test every interior cut from 2 through T−1. Earlier closing
readings stay out of this comparison.

Use up to 21 time weights h. Round a geometric progression from 1
to floor((T−1)/4) to integer frequencies k and remove duplicates.
For i from 1 to T−2 take x = i/(T−1) and h = sin²(πx) sin(2πkx),
rounded to multiples of 2⁻²⁴ with exact antisymmetry. Their zero sums
remove an arbitrary constant reference. Let F be the h-weighted sum
of changes in f. Use w = C Cᵀ F. This selects directions using transfers
alone. Let D take the centered second difference and R select middle
cuts. Evaluate the following against the measured rows of Y.

    A = wᵀ ((DY)ᵀ h − F)           B = (Kᵀ w)ᵀ (RY)ᵀ h
    P = (Dᵀ h) wᵀ                 Q = (Rᵀ h) (Kᵀ w)ᵀ

**1 · Detector check.** On the unpulsed fixed schedule, condition on
opening differences, initial loads and appointments. These fix transfers
and stopping. Opening means and the final closing still have independent
errors of variance 3 under the Gaussian meter calibration. A real step g
must give |A + gB| within 4.17529 √3 ‖P + gQ‖ for each contrast,
where the norm sums squared entries before taking the square root.
The two-sided 1% family allowance covers 16 histories and up to 21
directions per history. This follow-up uses earlier
surface findings. The [reader and geometry digests](wave/freeze.json)
were fixed after the first Level 3 check.

## How to check every step at once

In each survey at least one direction has A and B of the same sign.
Even after numerical allowances, |A| exceeds 4.17529 √3 ‖P‖ and |B|
exceeds 4.17529 √3 ‖Q‖. Adding these bounds with weights 1 and g
excludes every g ≥ 0 by the triangle inequality. At L4-1805, for
example, k = 1 gives separate lower bounds of 225.50 and 14.77
standard errors. The [verifier](tools/check_wave.py) checks these
inequalities using rational arithmetic on the stored measurements
and matches the receipts and file hashes to both laws.

A planted wave with squared step 0.037 retained the true step with and
without added meter noise. Reversing the forcing excluded every step.
Zero source gave no restriction. An independent calculation using the
opposite endpoint and dense integration agreed on all 67 Level 3
contrasts to within 5.15 × 10⁻¹³ in scaled differences.
[Calibration](wave/controls.json) · [Independent check](wave/audit.json)
