# Does a Janus reply remember which way the questions turned?

[Weak channels](https://universes.floatingpragma.ai/standard-model.html#w-minus) · [Counts and native replies](data/turns.json) · [Reader](tools/turns.py)

**The middle question changes the final answer.** The change depends on the angles between the questions. Reflecting the path preserves those angles and gives no resolved difference here. A scalar product and the retained verdict predict this result. Inferring weak handedness would also need a physical direction of motion, a spin or polarization reference and a tagged reaction.

## The reading

Observer 0 takes the three replies of each distinct author in its last delivered book. The three questions A, B and C follow the author's recorded service order. Each verdict w is the product of the two received signs. Keep three distinct axes, excluding equal or opposite directions. Compare the first and last verdicts with their orientations matched,

    T = w₁ w₃ sign(A · C).

Fold B and C onto the five ports nearest A by choosing the nearer end of each axis. On this ring B is one or two steps in either direction from C. Compare one step with two, then compare each turn with its mirror. This is a test in the supplied port frame. It assigns no spatial trajectory to an author.

After the first verdict the author retains w₁A. The [Janus full-page identity](https://github.com/FloatingPragma/observer-patch-holography/blob/56ea9d779d086f8036bd45c2577bfd116033699b/model/candidate_laws/janus/MEASUREMENTS.md#the-full-page) gives E[w₂ | w₁,A,B] = w₁(A · B). The next mean is w₂(B · C). With independent pole draws this yields

    E[T | A,B,C] = sign(A · C) (A · B)(B · C) = ±1/5.

The positive sign applies to one step, the negative sign to two. This follows because every oblique inner product has magnitude 1/√5. The product of the three dot-product signs is invariant under flipping any of the three axes and under reflection. In particular a mirror difference is exactly zero in this model. The contrast of 0.4 requires no fitted coefficients.

## Published records

| Observer 0 | Eligible triples | One step | Two steps | Difference ± model SE |
|---|---:|---:|---:|---:|
| L9, v3075 | 8,736,813 | +0.19928 | −0.19856 | 0.39784 ± 0.00066 |
| L202 R3072, v3076 | 23,603,807 | +0.19975 | −0.20020 | 0.39995 ± 0.00040 |

All 120 ordered oblique endpoint pairs show both predicted signs separately in **each** seed on both charts. L9's contrast falls 3.26 model standard errors below 0.4. All three L9 seeds fall below it. The larger slice agrees within one standard error. These are descriptive checks on fixed pseudorandom runs. No claim of independence across charts or discovery significance is made.

| Mirror difference | One step | Two steps |
|---|---:|---:|
| L9 | +0.00141 ± 0.00094 | −0.00133 ± 0.00094 |
| L202 R3072 | −0.00054 ± 0.00057 | −0.00010 ± 0.00057 |

Each uncertainty is √[0.96(1/n₁ + 1/n₂)] for disjoint groups of independent authored triples conditional on their questions. The reader verifies every delivery interval. L9 includes 5,242,880 authors per seed. The L202 observer is local index 67,108,863 and holds 14,160,385 of the slice's 67,108,864 seals per seed. No unseen author contributes. Versions count local journal entries. They supply no common physical duration. The two charts use the released extension beyond the native small sizes.

## Changing only the middle question

In **720 complete L0 runs** home 0 starts along port 0. Home 1 asks A = 0 with first pole 0. Home 5 asks B and home 2 asks C = 1. At home 2's v4 seal, score only the new third verdict. Compare it with the author's matching page. The detector omits the first two forwarded pages.

For B = 7 or 5 the exact weighted mean is +1/5. For B = 10 or 11 it is −1/5. The aligned control B = 0 gives 1/√5. Each setting uses every pair of middle and final poles. Only after each run do we weight the recorded verdict by the two exact Janus pole weights. The other 19 openings come from seed 321.

- With middle pole 0, changing B from 7 to 10 keeps both earlier pairs of signs identical. The fresh verdict changes for final poles 1, 2, 8 and 11. This is a support comparison, not a frequency estimate.
- Reversing the middle pole alone flips both middle signs and preserves their verdict. Every final reply stays identical.

This local memory acts **before sealing** in the same author. The [other-home reversal test](CANDIDATES.md) concerns a different question, whether other authors change their own replies. Neither establishes transfer of a weak or electric charge.

## Reproduce

Use Python, NumPy, the [OPH checkout](https://github.com/FloatingPragma/observer-patch-holography/tree/56ea9d779d086f8036bd45c2577bfd116033699b) and the [pinned manifest](data/manifest.json). Under `RELEASE` place the primary observer journal and three complete page files for `sphere-L9` and `slice-L202-R3072` from `20261224-janus-v1`. From the Universes root run

```sh
PYTHONPATH="$OPH" python tools/turns.py "$RELEASE" > data/turns.json
```

The count order is +1, +2, −2, −1 steps. Each pair counts negative then positive T. The follow-up stores every measured middle and final reply. Each pair of weight numerators represents (a + b√5)/1600.
