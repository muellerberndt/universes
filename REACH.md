# A field signal away from the first comparison

[Plan](tools/REACH_PLAN.md) · [Scores](reach.json) · [Reader](tools/reach.py) · [Independent geometry checks](tools/test_reach.py) · [Larger sphere predictions](tools/REACH_FOLLOWUP.md)

**2a · The reading.** At Level 5 the loop detector one step away carries information about the initial comparison signs at active write 7. The pooled signed score is **−5.75**. Each preparation contributes with the same sign. The sign refers to the chosen orientation. No further ring clears the threshold in this sample.

**2b · Whose records?** Observer 0 can compute this from the common reports after delivery. The last home verifies the same history. Use the origin homes' active labels starting with 1, independently of when their reports arrive. Each level pools four preparations. Matching fields under the two hand laws count once. Each map tile combines many comparisons. A detection does not identify an individual source, a time of arrival or a speed.

| Level | Same ring at write 1 | Early control | Detected beyond the starting ring |
|---|---:|---|---|
| 2 | +3.33 | Quiet | Initial signal unresolved |
| 3 | +5.60 | Quiet | None |
| 4 | +13.64 | Quiet | None |
| 5 | +27.29 | Quiet | One step at write 7 |

**1 · How to separate the field from charge motion.** On the first write, conceal which opening report was larger at contacts with even entering total. Either choice gives the same outgoing loads. The first difference also sets a turn in the [field update](https://github.com/FloatingPragma/observer-patch-holography/blob/ad0be4a676dfa995d58907dda97a70cce3b62c97/model/candidate_laws/unison_loom/law.py#L80-L113). In unpulsed Spindle and Loom the same electric contribution enters both opening reports. It cancels in the comparison. With fresh symmetric errors and no ties, changing those first signs leaves all later load assignments and the stop unchanged. This reasoning requires a fixed contact schedule.

## Reading the chart

A ring is the circuit around a corner of the triangulation. One step connects neighbouring corners. Pick separated target rings and retain first comparisons on edges crossing out of the ball of radius d around each target. Each selected comparison is at least d steps from every target. Use the nearer endpoint of its edge to orient it. Different distances use different groups of sources.

Form A at each target by summing the oriented hidden signs and let n be their count. Y is the oriented loop report (2 Im tr₃ − 3 Im tr₂)/5 at that target on one write. Form S = Σ A Y and V = Σ n Y² across targets and preparations. The chart shows S/√V. A zero scale has no score. Under joint independence of the measured vector from the hidden fair signs, conditional on sign-invariant inputs, the two-sided tail above x is bounded by 2 exp(−x²/2). This follows by bounding each fair sign's exponential moment by the Gaussian one. Never condition on later measurements revealing the hidden signs. The bound assumes the ideal continuous error law.

The fixed absolute threshold **5.0331** allows for six levels, eight distances and up to 33 comparisons per distance at 1%. A dot marks a crossing. Cyan and amber show the sign and saturate at the threshold. The separate four-write sum is in the data. The first d writes must precede any influence at distance d under the local field update. A crossing there or a failed initial control withholds a reach claim.

At Level 5 the one-step measurement uses 29,212 first comparisons at 2,568 targets across four preparations. The one-step first write scores +0.79. No early control exceeds 2.38 in absolute value at this level. The planned four-write sum at distance one gives +2.33, below threshold. Only the individual write 7 clears the threshold away from the source ring. The three-step gap from the strong negative reading at the original ring on write 4 is a lead to test on larger spheres. It cannot by itself distinguish propagation from a local phase change.

## Reproduce

The reader takes the first two sets of opening words and electrical comparisons and the first 32 loop reports from already verified complete deliveries. At L2–5 the test needs only the first set of opening comparisons. The extra set is a control in the held L6 and L7 timing check. The clock calibration remains the same as in the [surface analysis](README.md#the-clock-on-the-surface). Archived sums for each booking include the original manifest hashes and both sets of receipts.

Run `python tools/test_reach.py` and `python tools/collect_reach.py` with the analysis environment. Add `--write` to the [collector](tools/collect_reach.py) to regenerate the chart data. A second implementation using separate shortest-path searches and independently oriented edges reproduced all 2,888 pairs of sums at L2–5 within 3.46 × 10⁻¹⁰ absolute.
