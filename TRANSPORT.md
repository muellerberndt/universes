# How far can a single charge travel?

**2a · Observer prediction.** On the unpulsed fair comparison law, take the surface step Δt = √(3/2) 2⁻ᴸ / 3 per active write. Fix a positive angular distance and any finite duration on that clock. As L increases, the probability that even one individually traceable charge segment spans that distance within that duration before natural settlement tends to zero. The observer can choose the segment after seeing the entire history.

This is a bound for an ideal probability law. It does not give the measured size of a displacement at L5 or L7. It leaves longer observation scales, collective currents, field signals, identities across encounters and reconstructed depth open. Large numbers of moves can accumulate with little net travel.

**2b · Which reports?** The two receivers compare delivered opening and closing loads in contact order. They identify a vacancy or double until its first like meeting, cancellation or stop. They use the origins' active write counts with a common supplied conversion. Neither delivery time nor the order between disjoint contacts gives an extra clock.

**1 · Premises.** The connected trivalent sphere has N = 20·4ᴸ homes and m = 3N/2 contacts per write, one per edge in fixed order. The [Spindle](https://github.com/FloatingPragma/observer-patch-holography/blob/ad0be4a676dfa995d58907dda97a70cce3b62c97/model/candidate_laws/unison_spindle/law.py) hand and the [Loom](https://github.com/FloatingPragma/observer-patch-holography/blob/ad0be4a676dfa995d58907dda97a70cce3b62c97/model/candidate_laws/unison_loom/law.py#L48-L113) hand use the same comparison rule. With no intervention the common electric contribution cancels in the comparison. Assume fresh independent symmetric continuous errors of equal law at the two ends, so each winner is fair conditional on earlier comparisons. [Order and consent](https://github.com/FloatingPragma/observer-patch-holography/blob/ad0be4a676dfa995d58907dda97a70cce3b62c97/model/candidate_laws/chime/sphere.py#L60-L134) · [One-contact implications](https://github.com/FloatingPragma/observer-patch-holography/blob/948b6431786ea44440c48cedd56be35832d502db/model/candidate_laws/unison/ChargePaths.lean) · [Projection method](https://github.com/FloatingPragma/observer-patch-holography/blob/948b6431786ea44440c48cedd56be35832d502db/model/candidate_laws/unison/CHARGE_MODES.md)

The bound is a mathematical derivation under those premises. The Lean file proves the local contact facts. The derivation below has not been formalized. The ideal distribution assumption is separate from the finite seeded arithmetic of each released run.

## A finite bound from one starting contact

When an identifiable mark faces a single, one fair answer exchanges them and the other keeps them where they are. Opposite marks cancel. Equal marks lose separate identity. Couple the recorded segment to an isolated walker that takes the same fair choices up to that endpoint. Continue the walker by fresh fair choices if needed in the proof. No later position of that walker is an observation.

Let ρ be graph distance from a fixed starting home. Weight a probability column at home v by wᵥ = exp(ηρᵥ), where 0 < η ≤ 1/10. An appointment on a,b averages the two unweighted probabilities. On the weighted pair, the range of this projection is spanned by (wₐ,wᵦ) and its kernel by (wₐ,−wᵦ). The absolute cosine between them is |tanh(η(ρₐ−ρᵦ))| ≤ η.

If y is the weighted output and b the weighted input minus y, then b is supported on the pair and belongs to the kernel. Hence

    ‖y‖² − ‖y+b‖² ≤ −½‖b‖² + 2η²‖y_pair‖².

In one full or partial sweep put Q = Σ‖b‖². Each coordinate is visited at most three times. Each post-contact coordinate equals its starting value minus the sum of at most three changes. Squaring and summing the visited coordinates gives Σ‖y_pair‖² ≤ 6‖g_start‖² + 18Q. Thus

    ‖g_end‖² − ‖g_start‖² ≤ 12η²‖g_start‖² + (36η² − ½)Q.

The last term is nonpositive. The norm grows by a factor at most exp(6η²) per sweep. Starting at a single home, a fixed end contact in at most J sweeps therefore satisfies

    Pr(ρ ≥ r) ≤ √N exp(6Jη² − ηr)
              ≤ √N exp(−min(r²/(24J), r/20))

by Cauchy–Schwarz on the tail, choosing η = min(1/10, r/(12J)) for r > 0. The same bound covers an identified segment reaching that end contact. There is no conditioning on survival.

## Why selecting a long route afterwards is allowed

We need a bound on the number of places to start. Here is a loose polynomial bound on the expected number τ of full active writes to natural settlement.

First run the isolated averaging sweep on a zero-sum column. Write g and g′ for input and final output. For each edge e let Pₑ be its unweighted averaging projection and Qₑ = I − Pₑ. The sum D of squared changes is ‖g‖² − ‖g′‖² by orthogonality. Just after e its residual vanishes. Only subsequent incident edges contribute to Qₑg′. Each of at most four such changes contributes half its norm after Qₑ, because it is an equal and opposite pair with one shared coordinate. Each change contributes to at most four edges. Cauchy–Schwarz gives Σ‖Qₑg′‖² ≤ 4D. Summing squared differences along connected paths of length at most N−1 gives ‖g′‖² ≤ N² Σ‖Qₑg′‖². Consequently

    ‖g′‖² ≤ ‖g‖² / (1 + 1/(4N²)).

After B = ⌈log(2N)/log(1 + 1/(4N²))⌉ writes each isolated walker's distribution has squared distance from uniform at most 1/(2N). Two independent walkers therefore coincide at the end with probability at least 1/N − 1/(2N) = 1/(2N), by taking their inner product.

At any still active opening choose one vacancy and one double. For this counting argument only, assign invisible fair label swaps when equal marks meet. Until any cancellation, couple these two labelled paths to two independent walkers. At each appointment of just one label, use its walker's independent fair choice for the exchange, including invisible swaps when needed. Other contacts use fresh choices. An appointment of both labels cancels them. Thus if no cancellation occurs the two walkers stay distinct. Their coincidence at B implies at least one cancellation by B. This argument never assumes independence conditional on no cancellation.

The chance of at least one loss in B writes is at least 1/(2N) from every active opening. The conditional geometric bound gives at most 2NB expected writes per loss. There are at most N/2 losses, so E[τ] ≤ N²B.

## Surface refinement

An interval of H active ticks fits into J = H+1 sweeps including partial ends. Conditional on reaching each active opening, union over at most 2N(m+1) possible starts of either sign in that write and at most mJ+1 end contacts per start. Sum over openings, using Σ Pr(τ ≥ w) = E[τ] for w ≥ 1. A bound for the entire history is

    min(1, 2N(m+1)(mJ+1)N²B √N exp(−min(r²/(24J), r/20))).

On the planar triangulation the distance between adjacent centroids through their common edge is at most 2⁻ᴸ/√3. Radial projection onto the unit sphere has bounded derivative on every face since all points have radius at least the fixed inradius. A fixed positive angular displacement therefore needs at least a constant times 2ᴸ edges. A fixed duration in the stated calibration has H = O(2ᴸ). The exponential term tends to zero faster than the polynomial in front can grow.

The same argument covers a shorter prefix of an identified route. It gives no lower bound on wandering and no diffusion coefficient. Its conclusion concerns this specific charge detector and time scaling. [Measured positions and prediction errors](ROUTES.md)
