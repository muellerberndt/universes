# Checking every mode on a large sphere

The [reader](tools/full_modes.py) implements the same corner eigenproblem as the [analysis plan](PLAN.md). Its input is the mesh reconstructed from the delivered reports. The settlement, delivery, detector and tests are unchanged.

At Level 6 the mesh has 40,962 corners. For this size the default generalized solver `DSYGVD` asks for 3,356,016,661 double workspace entries, exceeding a signed 32-bit LAPACK integer. The diagonal corner mass gives an equivalent full solve with smaller workspace.

1. Number the seams by their corner pairs. Follow each ring from its smallest home through the smaller of its two ring neighbours. Check both owners of every seam, the complete rings and the integer boundary identity `D C = 0`. Orient all rings consistently, fixing the first sign positive. Sparse storage retains both signed entries of every seam.
2. Set `A = Cᵀ C` and `M = diag(degree / 6)`. Diagonalize the entire symmetric matrix `M⁻¹ᐟ² A M⁻¹ᐟ²` using LAPACK `DSYEVR`. If its eigenvectors are U, then `V = M⁻¹ᐟ² U` solves `A V = M V diag(k²)`.
3. Check the mode count, ordering, constant mode, sum of eigenvalues and sum of squared eigenvalues. Compare both sums with the corresponding matrix traces at relative and absolute tolerances of 10⁻¹⁰. Check every residual and every entry of `Vᵀ M V − I` against an absolute tolerance of 10⁻⁹. Blocks of 1,024 columns cover the entire basis. The plan's Gram rotation within each multiplet follows these checks.

## Comparison on released Spindle deliveries

Run the [paired checks](tools/test_full_modes.py) in the [theory environment](README.md#reproduce) on the small spheres of release `20261219-settled-v1`.

~~~sh
python tools/test_full_modes.py PATH/spindle/L0-1801 PATH/spindle/L1-1802 PATH/spindle/L2-1803
python tools/test_full_modes.py --mesh-only PATH/spindle/L3-1804 PATH/spindle/L4-1805
~~~

With SciPy 1.18.1 on the local Mac, the signed incidence matrices and ring signs matched the original dense construction entry by entry on all five spheres. The two eigensolvers gave identical multiplet dimensions. The largest absolute eigenvalue difference was 2.08 × 10⁻¹⁴, the largest residual 9.33 × 10⁻¹⁵ and the largest weighted orthogonality error 8.01 × 10⁻¹⁴. The checks rejected six damaged inputs per sphere.

On the first three spheres the paired runs also compared Checks A–D and all twelve controls. All decisions, counts, strings and receipts agreed. Across 913 floating comparisons the largest relative difference was 5.15 × 10⁻¹². Execution times were excluded. These comparisons test the analysis implementation. Each larger run still has to supply its own deliveries and pass the numerical checks.

## Running on one set of deliveries

The manifest pins the inputs. A mode cache entry is keyed by the complete signed incidence matrix. A later observation reconstructs the incidence matrix from that delivery and looks up the corresponding entry. Each seam projection uses all columns, computed in blocks to keep sparse indexing in bounds. Check D sums all three signed electric reports at every home on every write using the same sparse contact matrix D. The paired test compares that matrix entry by entry with the dense version and compares outward sums across a block boundary.

The optional charge test uses the same delivered answers before releasing the input arrays. It selects no wave groups. The random draws and all twelve wave controls remain unchanged. The stand-alone reader and the joint run use the same measurement function. The two separate reads of L2-1803 on the generating machine agreed on the charge test and on the wave decisions. The paired solver test there agreed on all decisions, with maximum relative difference 1.15 × 10⁻¹¹ across 575 values.

Use the theory environment documented in the README. If reproducing with the original generator revision `ad0be4a67`, set `OPH_TRACKS` to the separate theory checkout `43072edd0` for the later path readers. The individual track results can also be joined to an earlier verified set with `--previous` and `--previous-manifest`. The reader checks unchanged file digests and receipts on every earlier sphere.

~~~sh
python tools/prepare_modes.py PATH/spindle/L6-2807 PATH/spindle/manifest.json cache
python tools/excitations.py PATH/spindle/L6-* --law spindle --loom-root PATH/loom --out records/spindle --modes-cache cache --tracks-out panels
python tools/excitations.py PATH/loom/L6-* --law loom --clock-only --out records/loom --modes-cache cache
python tools/join_tracks.py PATH/spindle/manifest.json panels --records records/spindle --previous earlier/tracks.json --previous-manifest earlier/spindle/manifest.json --out tracks.json
~~~

## Close frequencies at Level 5

The grouping tolerance puts two triplets with slightly different wavenumbers together in group 1637. This can make the forecast depend on the orientation chosen for the six columns, even after the Gram rotation. We tested whether any allowed rotation could give the group a fitted lifetime of at least a period on the four real histories. The [reader](tools/audit_rotations.py) reproduces the measured early fit and bounds every one of the 108 settings over rotations. It bounds how much the log likelihood of a long fit could exceed the fitted maximum, including numerical padding. The four upper bounds are all negative.

| Level 5 seed | Upper bound in nats |
|---|---:|
| [1806](checks/rotations/L5-1806.json) | −112.3075 |
| [2806](checks/rotations/L5-2806.json) | −26.2439 |
| [3806](checks/rotations/L5-3806.json) | −21.7004 |
| [41006](checks/rotations/L5-41006.json) | −3.7647 |

The lifetime test B2 therefore still fails on these four records within the numerical bounds. This is a floating-point check on one group. It does not assess the controls or larger meshes. The results cite the original generator's files and the analysis records as serialized on the generating machine. File formatting can differ in this repository. Compare the decoded fields as well as the archive hashes.

~~~sh
python tools/audit_rotations.py --tools tools --manifest PATH/spindle/manifest.json \
  --records records/spindle --cache L5_CACHE PATH/spindle/L5-*
~~~

Use the post-rotation cache of the original analysis or use `--rebuild-basis` with its BLAS build and thread count. A mismatch with the published early fit stops the test.

## Level 6

**Measured records.** Homes 0 and 81,919 reconstruct the same active reports on each start. The Spindle and Loom field reports also agree across each pair. This gives four field histories, each with two clock readings. We tested 40,961 nonconstant modes in 10,493 groups on each history. Six groups passed B1 across the four starts. None reached the one-period lifetime in B2.

**Calculation.** The [block solver](tools/block/block_modes.py) uses the mesh symmetries to diagonalize the same operator in smaller matrices. Every copy is restored. We project the full reports without averaging them across symmetries. The [filter](tools/block/block_checks.py) fits all 108 early settings and evaluates every held interval for the measured reports and twelve controls. Independent groups can run in parallel. The [kernel](tools/block/filters.cpp) and [numerical checks](tools/block/filter_tile.py) retain the order of writes in each group.

The streamed reader and the published results gave identical decisions for all twelve Level 0–2 starts. On L2-3803 the largest absolute difference from the reference over 226,044 early scores was below 6 × 10⁻¹³. The final random stream matched. Reproduce this comparison with a C++17 compiler and the [analysis environment](README.md#reproduce).

~~~sh
python tools/block/test_checks.py PATH/spindle --levels 0 1 2
~~~

### Close frequencies

Ten groups contain slightly different frequencies within the grouping tolerance. For each start the [audit](tools/block/robust/audit.py) bounds the effects of rotating axes within each group, splitting at gaps above 10⁻¹⁰ between sorted noise factors. It holds the assigned frequencies and detector factors fixed and regenerates the synthetic responses from the original projected draws. Its [bounds](tools/block/robust/bounds.py) include numerical allowances. They cover these groups and rotations only. A bound straddling a threshold leaves the decision open.

The [rotation summary](audit.json) covers 40 measured cases and 480 synthetic or scrambled cases. All 40 measured fits and decisions held. **18 synthetic memory decisions remain unresolved under rotation.** These are nine groups in both positive repeats on [41007](audits/L6-41007.json). The numerical audit failed to reproduce the memory score within tolerance or failed to enclose its own result in the proposed interval. The [original audit](tools/block/robust/original/audit.py) stopped. A [follow-up](tools/block/robust/audit.py) replayed each affected group from its captured inputs and original draws. The 108 settings per mode and the [original line](checks/replay6.json) matched exactly. We kept the tolerance, withheld the rotational claim for B3 and the combined decision, and left the recorded scores unchanged.

[1807](audits/L6-1807.json) · [2807](audits/L6-2807.json) · [3807](audits/L6-3807.json) · [41007](audits/L6-41007.json)

## Sensitivity

**At Level 6 the detector recovered no recurring family even with damping switched off.** A family needs one group of the same dimension to last on at least three of four starts. Only two starts produced any lasting synthetic groups across either repeat. The frozen tests tell us which lines passed. An empty catalogue cannot exclude persistent signals.

| Start | Groups per repeat | Passing in repeat 1 | Passing in repeat 2 | Negative stiffness, active writes |
|---|---:|---:|---:|---:|
| [1807](records/spindle/L6-1807.json) | 10,493 | 0 | 0 | 3,711 / 11,883 |
| [2807](records/spindle/L6-2807.json) | 10,493 | 4,368 | 4,357 | 979 / 8,373 |
| [3807](records/spindle/L6-3807.json) | 10,493 | 12 | 12 | 4,120 / 13,158 |
| [41007](records/spindle/L6-41007.json) | 10,493 | 0 | 0 | 5,711 / 14,929 |

The two synthetic records per start use the measured transfers, changing stiffness and noise model, with the explicit damping factor set to r = 1. Sensitivity fell from 20,845 of 20,846 eligible trials at Level 5 to **8,749 of 83,944** at Level 6. These counts pool related groups and repeats. They cannot be treated as independent draws. The family comparison is a follow-up. All registered scores are unchanged.

**The two failures differ.** No measured group at Level 6 had a fitted lifetime of one period (B2). In both synthetic repeats on 1807 and 41007, every group cleared B2 but none cleared the [memory comparison](MEMORY.md) against resetting the fit (B3). The control tests one particular driven model. It leaves the power to find other stable excitations unknown.

### Why check the controls?

Removing explicit damping does not guarantee a bounded oscillator. In the model take the difference between two solutions with identical forcing. At each active write apply

~~~
P′ = P − s′ k² X / 3
X′ = X + P′ / 3
~~~

Here s′ is the smoothed stiffness times the positive gain used in the fit. The matrix has determinant one. When s′ is negative and k is positive its trace exceeds two, so one direction expands. The full product matters because the directions can change.

As a diagnostic take the last group's representative wavenumber (k ≈ 3). In model coordinates (X, P), the largest singular value of the product over the measured schedule was about 1.9 × 10²¹, 2.2 × 10³, 5.9 × 10¹⁸ and 1.5 × 10²² in table order. Replacing the stiffness by its own mean for this calculation gives values below 3 on all four. The largest synthetic loop power above noise in noise units exceeded 10⁴⁷ on 41007. The corresponding measured statistic was below 0.22. This is a warning about the model and numerical scale. It neither identifies the cause of any individual failure nor implies growth in the observers' measured field.

[Control counts and numerical checks](checks/positive6.json) · [Reproduce totals and matrix products](tools/check_sensitivity.py) · [Model](PLAN.md)

Run `python tools/check_sensitivity.py` with NumPy. The sphere records suffice to count recoveries and starts and recompute the matrix products. The extra counts by test come from the full fits, indexed by the same input digests as the rotation checks. They use the published orientation.

The [summary reader](tools/block/response_controls.py) counts each passing group once per start for a recurrence check. In the published orientation only one group passes on two starts even if either repeat can qualify. The 18 unresolved rotation cases limit that statement to the chosen axes.
