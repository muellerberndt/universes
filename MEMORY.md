# What does a lasting line tell us?

**A lasting line passes three retrospective checks.** The fit can
use information from later reports. These scores alone cannot show
that an observer could predict those reports in advance.

## A decision near the threshold

On [L2-41003](https://universes.floatingpragma.ai/#L2-41003) homes
0 and 319 verify the same 164 active reports. The nominal first half
ends at 82. The gain uses a difference from 82 to 83. For group 36
it matters whether this difference contributes.

| Gain calculation | Gain | Period in active ticks | Memory score | Pass at ln 20 |
|---|---:|---:|---:|---|
| Original | 1.12218 | 8.642 | 3.00442 | Yes |
| Omit the difference across the split | 1.12969 | 8.612 | 2.93374 | No |

The threshold is 2.99573. Both calculations keep the same reports,
centred smoothing and other fitting conventions. The example tests
one decision. It does not determine how many others would change.
The catalogue keeps the original scores so that all runs have the
same analysis. Spindle and Loom share these field readings.

## What would test prediction?

The centred smoother draws on neighbouring reports. The model period
uses a mean over the entire history. The score also conditions on
recorded transfers. Omitting one difference still leaves later
information in the fit. For a prospective test, fix the observation
window, gain, smoother, period, model and allowed inputs before
reading the targets. The [local four-tick test](HOME.md) asks
a different question with only observer 0’s earlier readings as inputs.

[Original record](records/spindle/L2-41003.json) · [Fitting code](tools/excitations.py) · [Independent calculation](https://github.com/FloatingPragma/observer-patch-holography/blob/603a3ff882f3543e926c605e88f6b5fb31988919/model/candidate_laws/unison_spindle/surface_memory/boundary.py) · [Numerical comparison](memory-boundary.json)
