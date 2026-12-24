# Does a Janus reply act like a linear polarizer?

[Photon](https://universes.floatingpragma.ai/standard-model.html#photon) · [Analysis](tools/polarization.py) · [L9 estimates and L0 checks](data/polarization.json) · [L0 replies](data/polarization-l0.json)

**Observer 0 sees a directional response.** On 2,732,485 L9 comparisons the reply varies as the cosine of the port angle. A scalar product predicts the readings. With the port azimuth taken as the physical analyzer angle, the reply lacks the double-angle signal of a linear polarizer. This is an indirect detector check. The photon identity remains open.

## Which angles can the receiver distinguish?

Take port 0 as a test axis. Its five neighbors in cyclic order are 1, 7, 10, 11 and 5. Call the retained input p, the question q and their azimuthal separation θ = 2πk/5. The reply contains signs x and y and the verdict w = xy. For p and q on this ring the [Janus full-page identity](https://github.com/FloatingPragma/observer-patch-holography/blob/56ea9d779d086f8036bd45c2577bfd116033699b/model/candidate_laws/janus/MEASUREMENTS.md#the-full-page) predicts

    E[w | p, q] = p · q = 1/5 + (4/5) cos θ.

The five values are 1, +1/√5, −1/√5, −1/√5 and +1/√5. In contrast, a detector of squared linear projection would have a term proportional to cos²(θ − φ) for a polarized input at angle φ. This contributes a second harmonic because 2 cos²(θ − φ) = 1 + cos(2θ − 2φ). The five settings separate that term from the constant and first harmonic.

## Archive · L9

At local version 3075 observer 0 holds all 5,242,880 seals in each run. For each author use only the second reply. Its input follows from the first recorded verdict. Take the first question if that verdict is positive and the opposite port otherwise. No hidden initial direction enters the comparison. Pool the counts and signed sums separately at each separation across seeds 321, 881 and 20261224. The last two rows use another 1,091,990 replies with q on the ring and p on the axis.

| Comparison | Observed ± one standard error | Scalar product |
|---|---:|---:|
| cos θ | 0.799691 ± 0.000593 | 0.8 |
| sin θ | −0.000777 ± 0.000765 | 0 |
| cos 2θ | 0.000244 ± 0.000593 | 0 |
| sin 2θ | −0.000467 ± 0.000765 | 0 |
| Mean for p = 0 | 0.448880 ± 0.001211 | +0.447214 |
| Mean for p = 3 | −0.448154 ± 0.001210 | −0.447214 |

The harmonic estimates weight the five conditional means by cₖ equal to 2/5 times the indicated sine or cosine. The model variance is the sum of cₖ²(1−μₖ²)/nₖ with μₖ fixed by the scalar product and nₖ the observed count. This conditions on the settings and assumes independent openings across authors and seeds. The axial means use variance 4/(5n).

## Prepared control · L0

Run the [Janus law](https://github.com/FloatingPragma/observer-patch-holography/blob/56ea9d779d086f8036bd45c2577bfd116033699b/model/candidate_laws/janus/law.py) to settlement 1,728 times. Hold the seed-321 opening and schedule 0 fixed except for home 0’s first input, question and pole. Enumerate all 12³ choices. Home 1 at its version 4 has the same reply as home 0. Each stored row gives p, q, pole u, x, y and w. The input and pole are preparation labels.

Sum over u with the law’s exact weights in ℚ(√5). Both sign means vanish. For each of the twelve inputs, the five shifts of the second cosine harmonic have exactly zero inner product with the expected verdict across the five questions. These shifts span both second-harmonic components. Since

    Pr(x=a, y=b | p, q) = (1 + ab E[w | p,q])/4,

the same zero holds for every fixed event of the two signs and mixtures of inputs independent of q. On the ring, the five-by-five mean matrix has eigenvalues 1, 2, 2, 0 and 0. Removing the constant component leaves two quadratures. Reversing the axial input also changes the reply, from +1/√5 to −1/√5.

**Calibration control.** Reindexing k to 2k modulo five on the same archive means moves the 0.799691 signal to the second harmonic. This checks the analysis and shows how choosing an angular map could manufacture a match. The port axis has no independent calibration as a propagation direction. The axial response therefore cannot establish a longitudinal wave. A field amplitude could also have a single-angle response. Testing transverse polarization requires a separately measured path and analyzer angles, with the receiver’s response distinguished from copied reports.

## Reproduce

From the site root, use NumPy and the dependencies of the [OPH checkout](https://github.com/FloatingPragma/observer-patch-holography/tree/56ea9d779d086f8036bd45c2577bfd116033699b). Set RER to that checkout and RELEASE to the extracted 20261224-janus-v1 directory containing sphere-L9. Keep Python assertions enabled.

```sh
PYTHONPATH="$RER" python tools/polarization.py "$RELEASE"
```

The script checks the [manifest](data/manifest.json) and the hashes of journal-0.u32 and the three pages files. It verifies that the journal records exactly one first delivery per origin, reruns L0 and writes both JSON files above. Local journal versions identify the observed records. They supply no conversion to elapsed physical time.
