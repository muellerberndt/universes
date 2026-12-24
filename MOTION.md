# How identifiable is the movement of a scalar peak?

**2a · The comparison.** Start from the signed scalar peaks of the four every-journal spheres at their three published seeds. Follow the same sign from version v on a receiver's clock to version v+1 on that clock or a neighbour's clock. The one-contact allowance is an explicit association rule. No travel speed is inferred. The three neighbours come directly from the seals received at v5.

**All paths.** At each peak retain the longest allowed path that ends there. If there are no eligible predecessors the path begins at this peak. Otherwise extend the longest among those predecessors. Maximizing over all endpoints gives the exact longest possible sequence. A tie favours more changes of receiver and then the lexicographically larger sequence of home numbers. It need not be the history of any one excitation.

**Isolated links.** Accept a link only if every possible target is observed, every possible predecessor of the target is observed, and the peak has just one same-sign successor whose only same-sign predecessor is the original peak. A missing record can never create uniqueness. Repeat the longest-path calculation with these links, then with only links that change home. The segment-length histogram partitions every peak, including those with zero accepted links.

Repeat the whole procedure on fresh-only readings. The same arbitrary choice of allowing one contact per subsequent record applies to this control. Uniqueness under this rule does not settle persistence of particle identity. Different alignments of local clocks, displacements spanning multiple contacts or missing detections can change which identifications are possible. The records do not assign a mass, energy or a physical velocity to the resulting sequences.

## Results on the December 24 Janus release

Each row pools four complete levels and three seeds per level. The last three columns give the longest paths in matched record readings, including both endpoints.

| Reading | Peaks | Fully observed links | Ambiguous links among them | Any path | Isolated | Isolated and changes home every step |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cumulative | 39,961 | 40,828 | 31,767 | 41 | 8 | 7 |
| Newly received only | 90,331 | 128,926 | 114,938 | 47 | 10 | 6 |

The 41-reading path at level 3, seed 20261224, visits 21 peaks with multiple successors and 19 with multiple predecessors. Across all measured cumulative links with complete coverage, 77.8% have competing matches. Of 9,061 isolated links, 6,176 change receiver. Another 770 candidate links lack coverage for the uniqueness test.

The longest isolated cumulative path is negative throughout. At level 3, seed 321, receivers 403 → 402 → 81 → 83 → 83 → 81 → 81 → 83 register −3, −4, −6, −11, −10, −17, −24, −27 at local versions 4 through 11. New arrivals alone can also produce long unique sequences. The same author can reach different receivers at different versions, so fresh arrivals across homes need not be independent. These observations quantify ambiguity in matching successive peaks. Establishing that the same excitation travelled between receivers would require another identifying measurement.

## Reproduction

Place scalar.py beside motion.py. Run "python motion.py path/to/release > motion.json" with Python 3.10+ and the released files identified by the scalar detector.
