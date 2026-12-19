# Do charge transfers drive the lowest bands?

**2a · Both bands register signed transfers on all twelve spheres at
Levels 4–6.** Each half also passes separately. The electric balance
predicts a gain of one. At Level 6 the pooled gains are **1.002 ± 0.007**
for the dipole and **0.999 ± 0.007** for the quadrupole. Errors are one
standard error.

The line below the bands uses the selected sphere’s full record.
The table combines four preparations per level.

| Level | Dipole gain | Quadrupole gain | Individual spheres resolving both |
|---|---:|---:|---:|
| 0 | 1.062 ± 0.593 | 1.040 ± 0.471 | 0/4 |
| 1 | 0.965 ± 0.209 | 0.539 ± 0.218 | 0/4 |
| 2 | 1.005 ± 0.093 | 0.963 ± 0.097 | 3/4 |
| 3 | 0.947 ± 0.047 | 1.015 ± 0.052 | 4/4 |
| 4 | 1.007 ± 0.023 | 1.006 ± 0.022 | 4/4 |
| 5 | 0.988 ± 0.016 | 0.987 ± 0.016 | 4/4 |
| 6 | 1.002 ± 0.007 | 0.999 ± 0.007 | 4/4 |

Both bands rule out a one-write delay at unit gain on every full
Level 6 record. In the separate halves only the late dipole on
[L6-41007](source/L6-41007.json) leaves that delay open. Its score
is 4.03, below the 4.4564 cutoff.

**2b · Records.** Observer 0 and the last home agree on the delivered
reports. Align the origins’ active write numbers and count the common
Spindle and Loom field once. Delivery time stays separate.

**1 · Direction of response.** In the [unpulsed law](https://github.com/FloatingPragma/observer-patch-holography/blob/ad0be4a676dfa995d58907dda97a70cce3b62c97/model/candidate_laws/unison_loom/law.py#L82-L118)
the same electric term enters both opening reports. Changing that term
preserves their order whenever both comparisons are tie-free. With the
same initial loads, appointments and noise draws, the next assignment
therefore agrees. Repeating the argument fixes the entire sequence of
loads and its stopping time. This rules out steering by that field alone
for any trajectory inferred only from loads, at every size. A collective
signal read from the field or hands remains possible. The source test
alone establishes no lasting particle.

## Measurement

Project signed transfers J, electric readings E and the oriented loop
reading G onto the same transverse band. A pure gradient with the same
charge changes projects to zero. Compare J with **ΔE + kG/3** at each
write, where k is the mesh wavenumber. Average each closing with the
next opening inside the interval. Keep the first opening and final
closing separately.

The fit accounts for shared errors between consecutive differences.
Under the independent Gaussian meter calibration, conditioning on the
opening contrasts fixes transfers and stopping while leaving the averages,
closings and loop errors independent. Require a positive gain above
4.4564 standard errors, compatibility with unit gain and passing residual
and orthogonal controls. The [plan](tools/source/PLAN.md) reserves 1%
across 1,200 tests. A separate test replaces J with the previous write’s
transfers. It measures timing in the balance equation, without giving
a travel speed.

[All scores](source.json) · [Reader](tools/source/__init__.py) · [Controls](tools/source/test_source.py)
