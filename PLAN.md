# Excitation series of Unison Spindle · frozen analysis plan

Frozen on 19 December 2026, before any record of Level 0 or Levels 3 to 6 of the new settled release was read. The SHA-256 of this file is stored in every result file. A change after the freeze needs a new dated section below the original text, and results must say which version they follow.

Unison Spindle is the reference candidate for the repair law of Observer Patch Holography, and Unison Loom is its control; the two differ only in the free turn of each home's five-level clock hand. The final law, the one that unifies the theory and discharges all premises, has not been found.

## The question

Which features of what observers record last, and how do they change as the sphere grows? Every reading below is computed from the records that home 0 holds after delivery. The reader `unison_dwell.read.receive` also checks that the last home reconstructs the same active history. Only spheres that the law's own repair settled enter. Nothing reads a simulator state.

Each result carries one level label and is never carried across levels.

* **1 · Substrate.** Loads and defects on the screen. Cells and defects are not particles.
* **2a · Observer field description.** What the effective field on the two-dimensional screen predicts for the loop and electric reports, on the observers' own write count.
* **2b · Shared order and any 3+1D geometry.** Agreement of homes 0 and the last home on the active history. Any 3+1D statement is conditional, with every supplied piece named.

## Data

* **Development set, read before the freeze.** The Spindle archive (L1-6092, 7092, 8092, 9092 and L2-6093, 7093, 8093, 9093), the eight Spindle clock replicas (L2-106093 to L2-113093) and the matching Loom records.
* **Test set, not read before the freeze.** The settled release of 19 December 2026: Spindle and Loom, Levels 0 to 6 where available, seeds 1801+L, 2801+L, 3801+L and 41001+L.
* **Design note.** During development one diagnostic rerun of L2-6093 read the simulator's noiseless loop traces to choose which relation to test. That diagnostic is no observer reading. It enters no result.

## Readings

All projections use the law's own mesh. Take the oriented edge-by-corner incidence `C` from the recorded rings (`unison_loom.sweep.oriented`), the corner weights `M = deg/6`, and solve `CᵀC V = M V k²` with `VᵀMV = I`. Drop the constant mode. Edge columns are `P = CV/k`. A **multiplet** is a set of modes whose `k²` agree to a relative 10⁻⁷. Multiplets are numbered upward from the lowest `k`. The round chart is used only to label the two lowest multiplets as degrees ℓ = 1 and 2, as in `unison_loom/SURFACE.md`.

Per active write `t` and mode `n` the observer forms:

* `O` · the opening electric average `(lo+hi)/2` projected on `P` (variance 3).
* `G` · the oriented loop report `(2 Im tr₃ − 3 Im tr₂)/5` projected on `V` (variance `3α`, with `α = 13/25 · |V_n|²`).
* `C` · the closing electric report projected on `P` (variance 3).
* `J` · the signed load transfers projected on `P`, from the shared load records.
* `s_t` · the **measured stiffness**, the corner mean of `((2/3) Re tr₃ + (3/2) Re tr₂)/5` at write `t`, smoothed by a centred 9-write mean with replicated ends. At the identity loop it equals one.

The step is `h = 1/3`. Early writes are `t < ⌊T/2⌋`, held writes the rest. A likelihood ratio of 20 (log 3.00) is the decision unit, as in the Spindle law folder.

## Check A · Does the screen carry a wave, and at what speed? (2a)

**Relation.** The link step gives `X_t = X_{t−1} + h P_t`, and the loop report reads the links before the step. Linearizing the loop trace around its measured mean predicts `G_{t+1} − G_t = b · s_t · h k P_t` with gain `b = 1`.

**Estimate.** Pool all modes. Use `C_t` as the regressor and the independent `O_{t+1}` as its instrument: `b = Σ ΔG · (s h k O_{t+1}) / Σ (s h k C_t)(s h k O_{t+1})`. The standard error is a jackknife over eight contiguous blocks of writes. Compute `b` on early writes, held writes and all writes.

**Pass.** At least 16 writes. Held `b` exceeds 5 standard errors. Early and held `b` differ by at most 3 combined standard errors. The effective speed is `c = √(b s)` in units of the bare law's speed. The bare stiffness `b s = 1` is reported as a comparison, not a criterion.

**Controls.** (i) Time shuffle: one random permutation of the writes applied to every series. (ii) Phase randomization of each loop-report mode series, keeping its power spectrum and every other series. Each control must fail the pass rule. Four surrogates of each kind per sphere.

## Check B · Do the field's normal modes give lasting lines? (2a)

**Model, one per multiplet.** State `(X, P)` per mode with `P_t = r[P_{t−1} − h s' k² X_{t−1}] + J_t − h k η_t`, `X_t = r[(1 − h² s' k²) X_{t−1} + h P_{t−1}] + h J_t − h² k η_t`, loop report `G_t = s' k X_{t−1} + η_t + noise`, where `s' = b_early · s_t` uses Check A's early gain (the bare factor 1 if that gain is missing or not positive) and `η` is white with variance `q`. `O_t` and `C_t` read `P_{t−1}` and `P_t`. The line frequency is `θ = 2 arcsin(√s' k/6)` per write. `X` opens at the projected first opening difference `√(1/3)(lo−hi)/2`, `P` at zero. A Kalman filter gives the predictive density of every loop report.

**Fit on early writes.** Grid maximum likelihood for `(q, r)` per multiplet over `q ∈ {10⁻³, …, 3}` (9 geometric points) and `r ∈ {1, 0.995, 0.99, 0.98, 0.97, 0.95, 0.93, 0.9, 0.85, 0.8, 0.7, 0.6}`. Lifetime `τ = −1/ln r` writes (infinite at `r = 1`). Period `2π/θ` at the record mean of `s'`.

**Eligibility.** Each half must hold at least one period.

**B1 · Line present.** On held writes the filter's loop-report log likelihood exceeds by at least 3.00 both a zero-field model (white loop reports, variance fitted early) and persistence (`G_t ~ N(G_{t−1}, v)`, `v` fitted early).

**B2 · Long-lived.** `τ` is at least one period.

**B3 · Lasting.** Split the held writes into consecutive segments of one period, starting at `⌊T/2⌋`. In each segment forecast the loop reports from the filtered state at the segment start, using only the recorded transfers and the stiffness frozen at its causal 9-write mean. Compare with the same forecast from a reset state (mean zero, covariance equal to the early filtered spread). The carried state must win by at least 3.00 summed over held writes.

**A lasting line passes B1, B2 and B3.** Report for every multiplet `k`, `θ`, `θ·2^L`, `τ`, `τ/period`, the fitted signal variance over the noise floor, and each score.

**A line family** is the same multiplet, counted upward from the lowest `k` with the same dimension, lasting on at least three of the four seeds of one level. Only families enter the catalogue as lasting excitations. Single lasting lines are listed per sphere.

**Controls.** Every control keeps the real record's gain and early fitted `q`, so it tests B's criteria on altered data with the same model.

* The same two surrogates as Check A, four each, must give no lasting line.
* **Positive control.** Per sphere, two synthetic records generated from the model with `r = 1`, the recorded transfers, the measured stiffness, the early fitted `q` and the calibrated detector noise. The fraction of eligible multiplets passing there is the sensitivity on that sphere.
* **Short-lived control.** Two synthetic records as above with lifetime half a period in every multiplet. Pooled over a level, the fraction of eligible multiplets passing B there is the false lasting rate for driven lines that decay. If it exceeds 5%, lasting lines at that level are reported as unresolved.

## Check C · The hand clock at each size (2a, distinguishes Spindle from Loom)

Use `unison_spindle.clock.design` on the first 52 writes or the earlier stop, then `clock.fit` for the two angles and `clock.compare` for the nominal Spindle clock against Loom's free turn and a stopped hand.

**Pass (Spindle clock).** Both fitted angles within 0.1 rad of `π/6` and `ρπ/6` with `ρ = (3+√5)/2`, and the nominal clock ahead of Loom's and of the stopped hand by at least 3.00 each. **Control.** The same reader on the Loom records must prefer Loom's free turn by at least 3.00. The two laws share every load, loop and electric record on the same booking. This is checked byte for byte, and then Checks A, B and D run once on the Spindle records and count for both laws. Only Check C runs on the Loom records.

The hand's angles are declared by the law. A pass shows that observers can read them from signs at that size. It is no derived particle property.

## Check D · Charge displacement and defects (1 and 2a)

**1 · Defect census.** From the shared load records count homes with load 0 or 2 at every write, the strict repairs, the defects left at settlement and the last write at which the count changed.

**2a · Gauss reading.** Regress the home sums of the closing electric reports (`D·C_t`, outward signs from the contacts) on the cumulative load change of each home. Jackknife over eight blocks of writes. **Pass:** gain within 3 standard errors of one and above 5 standard errors.

## Size series

For each level and seed list the checks that pass and the parameters above. For the lowest eight multiplets report `θ·2^L`, `τ/period` and signal over noise against the level. Report Check A's `b`, `s` and `c` against the level. A frequency that stays constant per write as `L` grows would mark a gap; `θ·2^L` constant marks a gapless screen wave.

## SI convention

One Planck time, 5.391247 × 10⁻⁴⁴ s, per active write of the named observer. Delivery and seal versions carry no elapsed time. A line at `θ` radians per write then has `f = θ/(2π t_P)` and energy `hf`. This convention is supplied.

## 3+1D

A lasting 2a line may be mapped to a 3+1D mode only as a conditional statement. The conditions are the round chart and the area calibration `a = √(6√3 F/(16π))` for `F` homes (`SHELL.md`), the local Klein–Gordon interpolation of `THERMAL.md`, one write per proper period of that shell, and the identification of multiplets with degrees ℓ. Under those pieces the speed is `v = a √((θ₂² − θ₁²)/4)` in light units. If no line lasts, the 3+1D catalogue awaits a holographic decoding, which Spindle has not achieved. Check A's field speed may still be mapped by the same formula, labelled conditional.

## Wording of results

A null excludes one reader on one domain, for example "no line passed B on Levels 0 to 3 under these checks". It never states that Spindle has no particles.

## Amendment of 19 December 2026 · the basis inside a multiplet

This amendment comes from a cross-platform comparison and not from any result. Levels 0 to 3 were first analysed on a Mac (Apple Accelerate). Level 2 was then rerun on the Linux machine that settled the release (OpenBLAS). Both machines returned the same subspace for every multiplet and the same `k`, but different bases inside every multiplet of dimension above one. Checks A, C and D and every singlet agreed to rounding. B3 counts on two spheres and several control tallies did not. Three parts of Check B read the basis inside a multiplet: the per-mode loop-report noise `α_n`, the per-mode reset spread of B3, and the per-mode surrogate draws. On the round mesh the mesh symmetry makes the Euclidean Gram of an irreducible multiplet a multiple of the identity, so no rule that only orders or signs modes can fix its basis. The readings are therefore made independent of it. No record of Levels 4 to 6 had been read when this section was written.

From this amendment on:

* **Basis.** Inside each multiplet the modes are the `M`-orthonormal basis that diagonalises the multiplet's Euclidean Gram `V_gᵀV_g`. The plan's loop-report noise, independent on corners with one variance, then projects to noise that is uncorrelated inside the multiplet, with variance `3α_n`, `α_n = 13/25 · |V_n|²` as before. Every mode of a multiplet shares `k`, `q`, `r`, the stiffness and the detector noise of the electric reports, so the per-mode filter equals the joint filter of the multiplet. Singlets are unchanged.
* **B3 reset.** The reset state has mean zero and, for every mode of a multiplet, the early filtered spread averaged over the multiplet's modes.
* **Phase surrogate.** One random phase per frequency and multiplet, shared by all its modes, so the surrogate keeps the cross-spectra inside a multiplet.
* **Synthetic records.** Every unit normal draw is made on the corners and projected, `u = (√M ⊙ ζ) V` with `ζ` independent standard normals, which gives independent unit normals per mode in any `M`-orthonormal basis. Process noise, the detector noise of the opening and closing reports and the loop-report noise are `u` times `√q`, `√3` and `√(3α_n)`. Draws are taken in blocks of 64 writes, in the order process, opening, loop, closing.

With these four rules a rotation of a multiplet's basis that keeps its Gram diagonal, sign changes included, leaves every reading of Checks A to D unchanged, and it rotates the surrogate draws together with the data. No tie-break is needed, and the controls are the same on every platform up to rounding. The checks, controls, thresholds and decision rules are unchanged. Two tests guard the amendment: random orthogonal rotations of every multiplet leave each record unchanged, and Level 2 gives the same counts on both machines. All levels are rerun under this version, and each record carries its SHA-256.
