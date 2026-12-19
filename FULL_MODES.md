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
