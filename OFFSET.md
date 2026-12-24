# When a scalar peak compares two successive readings

**2a · Observation.** Use local journal versions on the four receivers. For each named primary receiver c, take the three neighbours from the seals that reach c at version 5. At each common version v compare each neighbour's cumulative set of authors to the primary's at v+1. A scalar peak at c is a strictly positive value U higher than the three neighbour values, or a strictly negative value lower than all three. A track joins consecutive peaks of one sign at that same receiver.

**Independent check.** Read the archived source intervals one growth event at a time. Each source gets a separate membership flag for each receiver. At each comparison check that every newly received neighbour source is already present at the primary at v+1. Since flags only accumulate, this proves containment of the entire neighbour set, including sources from earlier versions. Check for interval overlap and repeated IDs. With containment established, the count difference is the exact number of missing authors. Zero means exact set equality. The source test is independent of page signs and is performed once per journal. The script verifies SHA-256 for every journal against the pinned release.

**Separate channel check.** At each comparison test equality of all 25 signed sums, excluding the count. These are the decision sum U and both signs in each of twelve requested ports. For the four receivers of the L9 seed 321 example the script additionally re-reads the issued pages directly, verifies the verdict as the product of the signs, and independently adds every source in each raw journal. Elsewhere it uses the existing 28-column reader tables. Equal U alone can occur for different sets.

**Finite implication.** Given identical sets of source IDs, every sum of functions of those fixed issued pages must agree exactly. If all three neighbour sets at v equal the primary set at v+1, then their common U equals the next primary U. The strict peak contrast at v is then exactly the negative of the primary's next increment. Thus the observations admit a description entirely in terms of a one-record offset in delivery. Recurrence alone cannot distinguish that explanation from persistence of an independent localized excitation. A failed offset test leaves open other forms of overlapping memory. It supplies no positive identification of a particle.

**Reproduce** with Python 3.10+ and NumPy. Given the release manifest, raw run folders and receiver tables from reader.cpp, run `python3 offset.py latest.json raw records > offset.json`. Each histogram row gives the length and the numbers of tracks with every, some or no neighbour comparisons matching source IDs at offset one. Windows use inclusive neighbour versions. The centre versions are one higher. The three seeds reuse the same arrival pattern. Report the longest slice separately from its shorter prefixes, and the L9 named prefix separately from the settled sphere.

## Measured on the 24 December release

At L9 each of homes 262140, 262141 and 262142 at local versions **2565–2734** has the same source IDs as 262143 one version later. At v2564 each lacks one source compared with the primary at v2565. The final comparison uses the primary's final record. All 10,925 records at these four receivers on seed 321 agree on all 25 channels with the independent decoder. The negative centre peak at v2706–2715 follows from the successive positive increments 6, 20, 23, 3, 14, 14, 13, 19, 6, 18 at v2707–2716. The primary moves from −3833 to −3697.

Across the named primary receivers of the six settled spheres L4–9 and all three seeds, the following counts use cumulative readings on the primary’s own clock. Thresholds overlap.

| Minimum consecutive readings | All comparisons match | Some match | None match |
| ---: | ---: | ---: | ---: |
| 2 | 168 | 2 | 890 |
| 3 | 85 | 1 | 79 |
| 4 | 44 | 0 | 10 |
| 5 | 18 | 0 | 1 |
| 6 | 12 | 0 | 0 |

The longest track with no matching source set lasts five readings at home 5242879, L9, seed 321, positive at v1298–1302. On the largest L202 slice, none of 9,216 one-version neighbour comparisons matches. Its longest track is positive at observer 0, v598–601 on seed 20261224. The shorter slices carry the same prefix.

Across all 13 larger folders including overlapping prefixes, the archive audit tests 105,678 pairs before reading signs. Of these, 1,350 have identical sets. Across all three seeds there are 4,050 full 25-channel matches, all explained by these sets. Another 3,348 comparisons give equal U on different sets. These are counts of checks, without any assumption of statistical independence.
