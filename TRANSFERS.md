# Does the moving electric signal fade?

[Measurements](transfers.json) · [Analysis code](tools/contrast/__init__.py) · [Frozen test](tools/ASSESSMENT.md)

**2a · What the meters record.** On each unpulsed, settled sphere, observer 0 reads the closing electric report. Observer N−1 reads the next opening. Both receive the same history of contacts and agree on which side gained charge. They can test whether the electric contrast keeps its strength as the charge moves. A fading control halves the contrast every 2ᴸ active writes, with the same recorded moves and pair total. This is one specified alternative.

**1 · Which contacts qualify.** Follow every vacancy and double at the close of write 5, including those that never move. A cancellation, a meeting with a like charge or the end of repair ends each path. Use disjoint last contacts of a write, selected before revealing the winners. The two endpoint reports must each be their final contact that write. Skip contacts adjacent to an earlier selected pair in seam order. Keep a last closing without a next opening separately.

**2b · How to read the table.** The rows cover all paired contacts, those at least one half-life after write 5, moves alone and moves that late. They overlap. Each number is a natural log likelihood ratio of steady to fading contrast, given the recorded outcome. A value above ln 20 favors steady by at least twenty to one under this calibration. The two scores stay separate. Times refer to the origin writes reconstructed after delivery. The observers can receive those writes at different times. The same electric records under Spindle and Loom count once.

## What the observers found

Four preparations per level, pooled retrospectively. Each observer uses its own meter. The last two columns give scores for the same paired contacts.

| Level | Pairs | Observer 0 | Observer N−1 |
|---|---:|---:|---:|
| 0 | 0 | — | — |
| 1 | 15 | −0.515 | −0.004 |
| 2 | 198 | −0.62 | +3.78 |
| 3 | 1,179 | +6.81 | +11.58 |
| 4 | 3,504 | +14.17 | +15.22 |
| 5 | 14,828 | +30.78 | +26.83 |

At Level 5, 987 late moves on 193 paths gave +11.87 and +4.99. Conditional on these transfers and the calibrated Gaussian errors, each meter has about 94.1% probability to pass ln 20 at unit strength and 0.184% under the specified fading control. These probabilities refer to one comparison. The tests share the same histories.

In a separate direction test, 14,268 Level 5 contacts had a previous move. Compare a 60% chance to move away and 40% to retrace against fair swap decisions. The transaction log likelihood ratio was −292.85. With the side hidden, the meters gave −7.15 and −11.98. All favor even odds over this particular bias.

These comparisons resolve a finite electrical signal along observed routes. A replacement with identical readings or a transient longer than the observation would give the same result. The measurements leave free propagation, survival beyond settlement and particle identity open. They do not change the [spectrum criteria](PLAN.md).

## Reproduce

The [reader](tools/contrast/retrospective.py) checks each booking in the two native manifests and uses the verified deliveries. The [collector](tools/collect_transfers.py) matches both pairs of receipts and all published input digests before pooling. The original assessment is preserved byte for byte, including the source workspace's relative references. The [law](https://github.com/FloatingPragma/observer-patch-holography/tree/ad0be4a676dfa995d58907dda97a70cce3b62c97/model/candidate_laws/unison_spindle) supplies the hand and instrument calibration.

~~~sh
python tools/contrast/retrospective.py --source PATH --manifests MANIFESTS --out contact-tests
python tools/collect_transfers.py --check contact-tests
~~~

Both PATH and MANIFESTS contain spindle and loom directories. The detailed data include the unpaired terminal contacts, distinct path counts, direction strata, likelihood scores and conditional sensitivity for each preparation.
