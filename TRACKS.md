# Can two observers detect a charge moving on the surface?

**2a · Electrical readings and 2b · Agreement.** Home 0 and the last home receive the same active reports. Each uses a different electrical reading to test a proposed path on the two-dimensional surface. We ask whether both can tell a moving unit charge from a stationary source and from a reversed charge. Agreement here concerns the **sign on that path**. It does not require equal amplitudes or establish how a free particle would move.

This is a retrospective follow-up to the [frozen wave analysis](PLAN.md). It uses the settled Spindle histories of release `20261219-settled-v1`, levels 0 through 4. [Results and input digests](tracks.json) · [Reader](tools/surface_tracks.py) · [Reproduction instructions](README.md#reproduce)

## What the observers found

Fourteen of the 20 histories have moving segments after the first five writes. The two readers agree on the sign over the whole interval for 12 of the 28 selected segments. Of the 26 with two measurable halves, one passes the whole test and both halves.

* **[L4-1805](https://universes.floatingpragma.ai/#L4-1805)** · Homes 0 and 5119 test the positive path from 672 to 487, with 523 moves. For closing writes 162 through 523, the estimates are +1.31 ± 0.36 and +1.23 ± 0.36. Both resolve the proposed sign on this interval. They cannot confirm it separately in both halves. The last move is at 524 and the charge cancels at 525. The negative path runs from 97 to 374 in 434 moves. The estimates are −1.22 ± 0.31 and −0.59 ± 0.31. The second reading does not clear the full-interval threshold. A like-charge meeting at 385 obscures which charge continues. [Sphere record](records/spindle/L4-1805.json)
* **[L4-41005](https://universes.floatingpragma.ai/#L4-41005)** · The same two home numbers test the negative path from 28 to 391, with 2,388 moves. The estimates are −0.885 ± 0.103 and −0.896 ± 0.103. Both readers resolve the negative sign for closing writes 324 through 1942 and separately on each side of write 1133. The last move and cancellation occur at 1943. [Sphere record](records/spindle/L4-41005.json)

The reported errors are one model standard error. These tests describe finite signals. A cancellation is an interaction. It cannot decide stability during free motion. The estimates alone give neither a mass nor an energy spectrum at different momenta. Other paths with indistinguishable projections, including alternative identities after a meeting, remain possible. A failed sign test leaves the alternatives unresolved on these bands.

## Preparation and times

Use the [Spindle release manifest](https://dovybzrnzxfo1.cloudfront.net/local-replays/unison-spindle/20261219-settled-v1/spindle/manifest.json). The copy used here has SHA-256 `92e95bed8ccff42a29c2eee054c04fc66aef67668d9d02801d6e5ce7fa78e9e9`. The reader checks every input against the manifest and sphere record, reconstructs both deliveries and checks both receipts. The active digest identifies the common history. The two readings are different channels on **one** preparation. Each home has access to both channels.

Use the local active write number n with the opening at zero. In the supplied surface calibration t = n √(3/2) 2⁻ᴸ / 3. The site's interval [a, b) includes the first moving write and excludes the last. This pairs a closing at n with the following opening at n+1, including when the last move coincides with settlement. Split at the floor of the midpoint in writes. Contact order distinguishes successive moves within a write without assigning them separate durations.

## Proposed paths

Use the shared contact words after five writes. Apply the [segment selection rule](https://github.com/FloatingPragma/observer-patch-holography/blob/43072edd049d2304172a01a640fa20a64c781974/model/candidate_laws/unison_spindle/CHARGE_IDENTITY.md) and [path reader](https://github.com/FloatingPragma/observer-patch-holography/blob/43072edd049d2304172a01a640fa20a64c781974/model/candidate_laws/unison/charge_paths.py). This follow-up uses delivered load changes directly. It does not infer a unique path from electrical readings alone.

Select the segment with the most moves for each sign. Break ties by earliest first move in write and contact order. A like-charge meeting ends individual identification, an opposite-charge cancellation ends the path and the stop ends observation. Neither electrical estimate selects the segment.

## Two measurements and their controls

1. On the faceted surface take the first eight nonconstant modes of the weighted corner Laplacian, the lowest triplet and quintet in Check B. Average each linearly interpolated mode over each triangular cell to get H. Form the seam differences W = H(lower home) − H(higher home) and change basis so WᵀW = I. These differences measure the longitudinal electrical response. Check B uses a different projection for waves.
2. Home 0 projects closing electric reports on W. The last home projects the next opening averages on W. The [electric instrument](https://github.com/FloatingPragma/observer-patch-holography/blob/43072edd049d2304172a01a640fa20a64c781974/model/candidate_laws/unison_loom/BALANCE.md) gives both readings Y independent Gaussian errors of covariance 3I conditional on the load preparation, votes and comparison differences. The two copies of the common reports supply no extra samples.
3. Add H(destination) − H(source) along the selected path to form its cumulative displacement X. The proposed sign is s = ±1. Subtract sX from all recorded transfers projected on W to get the background Z. Verify the total against the load changes. In each window centre X, Y and Z in time and project X off Z, allowing the other transfers a free gain. Call the residual x. The estimate is ⟨x,Y⟩ / ‖x‖² and its standard error is √3 / ‖x‖. The inner product sums over time and all eight components. A window with fewer than two readings or zero residual power has no estimate.
4. For each meter, compare proposed charge s with 0 and −s on the same route. The respective log likelihood advantages are (s q̂ − ½) / SE² and 2s q̂ / SE². Each must reach ln 20. **Both halves** requires both meters to pass on the full interval and separately in both halves, refitting the background each time. **Full interval only** means only the full comparison is established. These overlapping tests give descriptive thresholds. They supply no global discovery probability across the survey.
