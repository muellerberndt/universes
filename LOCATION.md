# Can one waveform explain both distances?

**The starting signs predicted electric circulation one step away.
Two steps away, the evidence was too weak to tell.** The same 48,812
comparisons supplied both predictions across four Level 6 surveys.
With the farther response unresolved, we cannot say whether the
waveform changes with distance.

| Distance | Forecast meter score | Measured meter score | Sign score |
|---|---:|---:|---:|
| One corner step | 14.82 | 15.43 | 8.28 |
| Two corner steps | 14.35 | 4.48 | 2.22 |

The table pools the four surveys and averages two electric meters.
The meter score compares the response with detector noise. The sign
score asks how readily fair starting signs could agree with the
readings by chance. Both measured scores must reach **4.80347** at
each distance. They use the same readings.

We learned the two [patterns over time](location/training.json) from
twelve Level 3–5 surveys. The [forecast](location/forecast.json)
assumes those patterns carry over at the same strength and accounts
only for detector noise. It predicted a much stronger match at two
steps than we measured. A weaker response or a different shape
could reduce the score.

## What the observers compare

**1 · The same starting signs.** On the first write, take contacts
with an even total load. Which opening reading is higher affects the
initial field turn. Reversing that sign leaves every load transfer
and the stopping time unchanged under the fixed Spindle and Loom
schedules. A vacancy meeting a double still takes one unit.

**2a · Two distances.** Use each selected sign to weight readings
on rings one and two corner steps away. Split its weight equally
if two shortest paths give different intermediate rings. At each ring
sum the electric readings around it after subtracting all direct
transfers so far. Compare the close with the following opening mean.
Other field interactions remain.

**2b · Shared readings.** At Level 6, homes 0 and 81,919 check the
same reports after delivery. Count the common field once per
Spindle and Loom pair. Align active labels 3–15 across reporting
homes by convention, with π/(6 ln 3) per local write.

## Which checks passed?

The [fixed test](location/DESIGN.md) also requires the predicted
direction at both distances in at least three surveys. All four
met that condition. The 140 control scores use earlier readings
or second-write signs, which never set the initial field turn.
The largest absolute control score was 2.165. The cutoff allows
1% across 512 comparisons.

**The two-distance test did not replicate.** The [timing checks](location/scores.json)
also compare each pattern with shifts of one write either way and
with the other distance's pattern. They require every comparison
to pass on each meter separately. Eleven of twelve pooled scores
cleared the cutoff at one step and none at two.

## How much of the prediction carries over?

**Exploratory follow-up.** A gain of 1 means the measured projection
matches its forecast. The averaged meters give **1.04 at one step**
and **0.31 at two**. Conditional detector intervals at the original
cutoff are [0.717, 1.366] and [−0.023, 0.647]. The near estimate is
larger on all four starts. The individual intervals overlap within
each start. The intervals also overlap for each meter taken separately.

Divide the unshifted meter score by its forecast. Its standard error
is the reciprocal of the forecast, holding the training patterns,
preparation and all comparison differences fixed. Pooling weights
starts differently at the two distances. Giving all four starts
equal weight gives a mean difference of 0.727. Even adding the two
standard errors within each start before combining independent starts
gives a standard error below 0.138. A common gain misses this contrast
at the same descriptive cutoff.

This comparison was chosen after scoring. It includes backgrounds
and differences in waveform. It does not establish attenuation,
a response at two steps or a speed. The fixed decisions above stand.

[All estimates](location/transfer.json) · [Calculation](tools/check_profile_transfer.py)

## Could the responses be simultaneous?

**One synchronous waveform gives all eight predicted signs.** Remove
the time means, add the near pattern to 5/4 of the far pattern and
use that sum at both distances. The smallest response is about 30% of
the intended pattern's response. This [counterexample](tools/check_common_profile.py)
checks signs alone. It says nothing about clearing the noise threshold.

The [second test](location/SHAPE.md) asks whether *any* common waveform
could fit, allowing different strengths, signs and fixed offsets.
It checks the mean reading and, separately, the part that changes
when the starting signs flip. The [decision was withheld](location/shape.json)
because the first test required a response at both distances.
No individual survey or pooled comparison excluded a common shape
in the two directions tested. Several simultaneous responses or
memory on the surface also remain possible. Neither test times an
individual journey or measures depth.

[L6-1807](location/L6-1807.json) · [L6-2807](location/L6-2807.json) ·
[L6-3807](location/L6-3807.json) · [L6-41007](location/L6-41007.json) ·
[Reader](location/location.py) · [Independent checks](tools/check_location.py) ·
[Common waveform test](tools/shape.py)
