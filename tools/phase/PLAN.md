# Does the next doublet phase use the measured electric turn?

Frozen 19 December 2026 before this reader scored the pilots. Positive
control replicating [the Loom test](../../../reverse-engineering-reality/model/candidate_laws/unison_loom/PHASE_STEP.md)
with a disjoint sample. Its previous aggregate findings are known.

**1 and 2b · Input.** On verified unpulsed Spindle and Loom at
`ad0be4a676dfa995d58907dda97a70cce3b62c97`, take all four bookings at
each L0–7, seeds 1801+L, 2801+L, 3801+L, 41001+L. Observer 0 reads
the active origin labels after complete delivery. Require the last
home to agree. Count the common field once. One active write on the
reference clock has modular increment π/(6 log 3). Delivery ticks
do not enter. The older L1 and L2 Loom books serve only to check
the implementation.

**2a · Detector.** Use pairs (1,2), (3,4), … through the last complete
pair, and greedily retain corners in increasing address order with
no common seam. Use coherent orientation for both the loop and the
circulations. At the first label t of each pair let c be the closing
circulation, o the following mean opening circulation, j the signed
circulation of lower-home gains, and p the next measured complex
doublet trace times the conjugate of the current one. Test

* sin(o/6) Im[p exp(iκc/6)] at κ = 0, −1, ½, 1, 3/2.
* A full delay using sin((o−o_previous)/6) Im[p exp(i c_previous/6)].
  Previous refers to the preceding active write. The opening baseline
  before write 1 is zero for both meters.
* A missed latest transfer using j Im[p exp(i((c+o)/12−j/6))].

Use each expression as a separate test of symmetry about zero. Sum
over individual corner pairs, S = Σu and V = Σu². Report z = S/√V,
unresolved if V = 0. Pool by adding S and V over four independent
starts within each level. Reserve 7 × (32 + 8) = 280 signed statistics
with two-sided family cutoff √(2 log(2 × 280 / 0.01)). Require no
rejection of κ = 1 and rejection of κ = 0 and −1 on the same panel
to credit a resolved direction. Report half and excess turn, delay
and omission separately. No result from another attribution of the
same fields counts again.

**Checks.** Compare to the original score expressions on all eight
native Loom histories. Exercise singleton, irregular and normal
blocks. Use synthetic known phases, changed turn and noise-only
reports to check sensitivity and null behaviour, and perturb stream
order and orientation to check rejection. These checks leave all
campaign readings unscored. No estimate of time of flight, pole
mass or geometry follows from this detector.
