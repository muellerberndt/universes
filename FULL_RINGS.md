# Retrospective winding from a receiver's final book

[Cross-check against two other seeds and direct interpolation of the field](EARLY.md#repeated-surface-readings). Of the 53 protected endpoints, 51 keep the same index. The two exceptions are L9 v6 at home 0 on loop 3 and Level 202 v93 at observer 0 on loop 2, both at seed 881.

The download and journal reader must already have supplied the versioned release manifest, the original input files, the named receivers' text tables and `rings.json`. The seven archives used here are the six settled spheres L4 through L9 and the largest Level 202 slice (radius 3072). The reader verifies the manifest pin and all relevant journal and page file hashes. Run beside the surface, field, hull and release readers.

```sh
c++ -std=c++17 -O3 -Wall -Wextra full_rings.cpp -o full_rings
python full_rings.py MANIFEST RAW_DIR RECORDS rings.json --out full-rings.json --save books
python verify_full_rings.py full-rings.json books --out full-ring-cores.json
```

The last command uses the published Janus source checkout on `PYTHONPATH`. The output of the C++ reader uses little-endian 32-bit integers. Each book starts with the primary ID, delivered seal count and number of local receivers. Each receiver block starts with its ID and history length. For every version starting at v4, each of seeds 321, 881 and 20261224 has a row containing the seal count, the signed decision sum and the two twelve-bin command sums.

## What a receiver can infer

The primary's journal determines exactly which authors' seals are in its final book. The angular chart and the rule of one complete neighbour union per version are supplied. At its own v4 a home has only its own seal. By induction, one more complete union adds exactly the next contact shell. For a receiver at graph distance at most three from the primary, every path of length at most R − 3 from that receiver stays in the primary's radius R book. A breadth-first traversal of the book therefore gives the same author set on that domain. The Level 202 slice has R = 3072 and the last evaluated ring reading is v3073. On a settled sphere, use the whole final book and stop separately for each ring when the first member reaches its last observed or inferred version.

These are retrospective comparisons under the supplied chart. The only directly archived histories used for each group are the primary and its three neighbours. Every delivery ID and arrival version of those four is checked against the traversal. All 238,539 cumulative direct readings agree in the seal count, decision sum and 24 signed bins. The first 65 readings of each ring reproduce all 11,115 overlapping entries of the shorter audit, including the separation and boundary continuity results. The other ring members have inferred readings. Their chart positions and elapsed time are not independently measured.

## Results

Across 19 primary books, three rings and three seeds, 178,704 ring comparisons yield 32 unresolved boundaries, 177,952 zeros and 720 nonzero indices. Of the 167,589 comparisons added after v68, 163 have nonzero index. The three Level 202 seeds contribute 27,630 readings, including 63 nonzero and three unresolved. Their last nonzero index occurs at v704.

On 131 intervals the endpoint indices agree and are nonzero. The published PAIR reader confirms the contactwise convex hull test for 28 of them, six beyond the short audit. The longest protected stretch spans four readings on L8, seed 321, primary 0 at v41–44. The longest new stretch spans three readings on L9, seed 321, primary 0 at v501–503. Its ring is 0, 3, 1, 262146, 262147, 262144. Each of the 14 triangulations with affine commands and no additional vertices has one positive simple zero at each of those three readings.

Across the 53 distinct endpoints of protected intervals, 42 certify exactly one simple zero on every tested triangulation, ten lack that unique result and one count is unresolved. Protection bounds the net index under continuous boundary changes within the measured local command hulls. Extra cancelling zeros and changes of individual identity between readings remain possible.
