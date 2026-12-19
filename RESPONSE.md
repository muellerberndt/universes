# What reaches a separate detector?

[Results](comparisons.json) · [Reader](tools/scale/impulse/__init__.py) · [Scoring plan](tools/scale/impulse/PLAN.txt) · [Collector](tools/scale/collect.py)

**2a · One write after a split.** At Level 6 the loop reports predict a signed response of +0.01710. Nearby electric contacts sharing neither launching home give **+0.02052 ± 0.00137** after removing their own transfers. The comparison resolves a local response in the two adjoining rings. Travel speed and the identity of any carrier remain open.

**2b · One history per preparation.** Home 0 and the last home reconstruct the same contacts. They read different instruments on these common records. Use each origin’s active writes. Delivery to the two homes may take different times. Spindle and Loom share the readings used here. Each level pools its own four settled preparations once.

| Level | Launches | Loop prediction | Outside reading | Log score |
|---|---:|---:|---:|---:|
| 0 | 3 | 0.16702 | −0.03521 ± 0.58997 | −0.04 |
| 1 | 80 | 0.09687 | −0.15236 ± 0.30950 | −0.81 |
| 2 | 1,086 | 0.07549 | 0.05861 ± 0.07947 | −0.67 |
| 3 | 8,098 | 0.06853 | 0.07647 ± 0.02950 | 1.95 |
| 4 | 77,005 | 0.04565 | 0.03627 ± 0.00951 | 5.27 |
| 5 | 358,579 | 0.04086 | 0.04297 ± 0.00440 | 40.08 |
| 6 | 3,717,180 | 0.01710 | 0.02052 ± 0.00137 | 97.13 |

Three Level 6 spheres individually clear the 14.06 threshold over the full interval. [L6-41007](comparisons/L6-41007.json) gives a positive estimate but scores 8.63. At Level 5 only [L5-2806](comparisons/L5-2806.json) cleared it. The Level 6 pooled reading exceeds the loop prediction by 0.00342. Neither direction of the planned residual test clears the threshold.

The pooled Level 6 response clears the threshold in all four windows. At response writes 65 onward it is +0.01642 ± 0.00141 against +0.01255 predicted. These are fresh launches late in repair. Their responses do not measure how long a single launch lasts. Neither the earlier loop nor the outside blank clears the threshold in either direction in any Level 6 panel.

## Which measurement?

**1 · Selection before revealing the answer.** Use unpulsed records of both laws. After the first write, take a contact last at both homes with odd incoming total. The fair sign s is +1 when the lower address receives the higher load and −1 otherwise. Either assignment gives the same census for the stop test at the end of this write. Require one more active write. Select launches in seam order with disjoint ring neighbourhoods. Count every eligible split, including holds. At L5 the total includes 179,570 holds and 179,009 swaps. Keep all subsequent routes.

**2a · Compare two instruments.** In each of the two rings around the launch contact, read the next complex loop reports A, B in their three- and two-dimensional blocks. The rotation in the [interaction](https://github.com/FloatingPragma/observer-patch-holography/blob/ad0be4a676dfa995d58907dda97a70cce3b62c97/model/candidate_laws/unison_loom/connection.py) gives a prediction from their real parts

    (2/5) tan(1/18) Re A + (3/5) tan(1/12) Re B.

This prediction uses another channel of the response write. It checks agreement across instruments at the same response write. Compare the signed imaginary combination s Cₑ (2 Im A − 3 Im B)/5, where Cₑ is the orientation of the launch edge in that ring. The pooled Level 6 value is +0.01692 ± 0.00050.

At a different edge f in the ring, let D be its closing electric report, O the average opening and J the load gained at its lower address. If the launch is at t, read

    U = 3 [(Dₜ + Oₜ₊₁)/2 + Jₜ₊₁ − Dₜ₊₁].

Multiply by s Cₑ C(f) times the ring size divided by six, using the orientation of the listening edge. Average over listeners sharing neither launch home and then over both rings. Local electric balance removes the transfer at f. The earlier control uses the imaginary loop reading at t. The blank substitutes Dₜ − Oₜ₊₁ on the outside edges.

## Score and checks

The ± values are descriptive scatter divided by the square root of the number of launches. To test for a signed response use each signed observation y and sum λy − log cosh(λy) at each of five fixed stakes 0.004, 0.012, 0.036, 0.108 and 0.324. Report the log of the mean of the five exponentiated sums. A conditionally symmetric residual under the null gives a mean factor of one. A mean of zero alone is insufficient. The threshold log(12,800/0.01) ≈ 14.062 covers up to 5,000 exploratory comparisons here. Pool by adding each stake’s scores before taking the mixture. The panels overlap.

This follow-up is retrospective. L0–3 matched the reference reader event by event. L2 uses four preparations distinct from an earlier 176-sphere study. L3 reuses the same four preparations as that study. Each [sphere file](comparisons/L6-2807.json) includes the two sets of receipts, window scores and sums for recomputing the pools. The archived plans retain the source workspace references. The executable readers are included here.
