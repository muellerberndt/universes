# Does the moving electric signal fade?

[Measurements](transfers.json) · [Analysis code](tools/contrast/__init__.py) · [Frozen test](tools/ASSESSMENT.md)

**2a · What the meters record.** On each unpulsed, settled sphere, observer 0 reads the closing electric report. Observer N−1 reads the next opening. Both receive the same history of contacts and agree on which side gained charge. They can test whether the electric contrast keeps its strength as the charge moves. A fading control halves the contrast every 2ᴸ active writes, with the same recorded moves and pair total. This is one specified alternative.

**1 · Which contacts qualify.** Follow every vacancy and double at the close of write 5, including those that never move. A cancellation, a meeting with a like charge or the end of repair ends each path. Use disjoint last contacts of a write, selected before revealing the winners. The two endpoint reports must each be their final contact that write. Skip contacts adjacent to an earlier selected pair in seam order. Keep a last closing without a next opening separately.

**2b · How to read the table.** The table covers all paired contacts. The detailed results also cover those at least one half-life after write 5, moves alone and moves that late. These groups overlap. Each score is a natural log likelihood ratio of steady to fading contrast, given the recorded outcome. A value above ln 20 favors steady by at least twenty to one under this calibration. The two scores stay separate. Times refer to the origin writes reconstructed after delivery. The observers can receive those writes at different times. The same electric records under Spindle and Loom count once.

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
| 6 | 60,351 | +60.57 | +37.78 |

At Level 6, both meters favor steady contrast on all four surveys separately. Restricting the comparison to moves at least 64 writes after write 5 leaves 1,248 moves on 184 paths. The pooled scores are +12.49 and +15.63. Three surveys pass separately. [L6-2807](records/spindle/L6-2807.json) remains unresolved on late moves.

Given these late moves and the calibrated Gaussian errors, each meter has about 96.1% probability to pass ln 20 at unit strength and 0.128% under the specified fading control. These probabilities refer to one comparison. The tests share the same histories.

In a separate direction test, 58,176 Level 6 contacts had a previous move. The rival assigns a 40% swap chance if the other home is the one just left and 60% otherwise. Against fair swaps the transaction log likelihood ratio was −1,242.17. With the side hidden, the meters gave −52.65 and −41.09. All favor even odds over this particular bias.

These comparisons resolve a finite electrical signal along observed routes. A replacement with identical readings or a transient longer than the observation would give the same result. The measurements leave free propagation, survival beyond settlement and particle identity open. They do not change the [spectrum criteria](PLAN.md).

## Reproduce

The [reader](tools/contrast/retrospective.py) checks each booking in the two native manifests and uses the verified deliveries. The [collector](tools/collect_transfers.py) matches both pairs of receipts and all published input digests before pooling. The original assessment is preserved byte for byte, including the source workspace's relative references. The [law](https://github.com/FloatingPragma/observer-patch-holography/tree/ad0be4a676dfa995d58907dda97a70cce3b62c97/model/candidate_laws/unison_spindle) supplies the hand and instrument calibration.

~~~sh
python tools/contrast/retrospective.py --source PATH --manifests checks/through5 --out contact-tests
python tools/contrast/retrospective.py --source PATH --manifests THROUGH_6 --out contact-tests L6-1807 L6-2807 L6-3807 L6-41007
python tools/collect_transfers.py --check contact-tests
~~~

PATH and THROUGH_6 contain spindle and loom directories. The earlier manifests are archived here for [Spindle](checks/through5/spindle/manifest.json) and [Loom](checks/through5/loom/manifest.json). The exact check uses the original manifests through Level 5 for those surveys and the expanded manifests for Level 6. Using the expanded manifests throughout changes the earlier manifest digests. The detailed data include the unpaired terminal contacts, distinct path counts, direction strata, likelihood scores and conditional sensitivity for each preparation.
