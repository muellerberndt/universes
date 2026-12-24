# How long can observers distinguish a scalar peak?

**2a · The measurement.** Compare a home and its three neighbours at equal local version numbers. Each observer reads the sum of three signed decisions from each complete seal in their collection, once per author. A positive peak must lie above zero and strictly above all three neighbours. A negative peak lies below zero and strictly below all three. The three seals newly arriving at version 5 identify the neighbours. We start with v4, the home seal, and stop at the earliest final version among the four homes. Versions count observer commitments. Equal version numbers give the comparison rule, with no common time or unit of seconds inferred.

A track is a consecutive same-sign peak at one home. One record spans zero intervals. A closed track has an actual comparison immediately before and after that lacks the same signed peak. Tracks touching either observation limit have an unknown endpoint. The histogram counts all detected lengths and reports the closed subset separately.

## Full records and fresh arrivals

The measurement uses every home in the four complete journal datasets, on Levels 0 through 3, with seeds 321, 881 and 20261224. A given seed can repeat author records across sizes, and neighbouring detections overlap. All samples are recorded comparisons, with no assumption of statistical independence. Checksums of every input are verified against the release manifest. The two larger sizes use the published extension of the same movements to finer screens.

| Consecutive records | Full records | Closed | Fresh only | Full and fresh agree |
|---|---:|---:|---:|---:|
| 1 | 34,291 | 32,329 | 80,716 | 28,589 |
| 2 | 2,592 | 2,523 | 4,680 | 206 |
| 3 | 151 | 144 | 85 | 1 |
| 4 | 7 | 6 | 0 | 0 |
| 5 | 1 | 1 | 0 | 0 |

Among 190,200 home-version comparisons there were 37,042 tracks, including 35,003 with both endpoints observed. Holding only the latest arrivals at each version gives a second field reading. The last column requires both detectors to show the same signed peak throughout. These measurements test distinct features of the very same delivered records.

**The longest track.** Level 3, seed 881, home 1020 and its neighbours 1009, 1014 and 1023. At versions 32 through 36 the running totals 45, 64, 73, 76 and 80 were positive and strictly above all three neighbours. The smallest lead was one decision unit, at v34. The fresh-only detector gives a positive peak at v32, v33 and v36. Both flanking comparisons v31 and v37 fail the cumulative peak condition. A peak can endure without fresh local reinforcement at every step.

## Can a repeated peak come from new evidence?

Fresh seals at one receiver can already belong to a neighbour’s older collection. In each four-home comparison, the latest and earliest arrival of any given seal differ by at most two versions, verified directly from all journals. Every fresh seal in the comparison at v+3 is therefore absent from all four collections through v.

Among 37,188 full-record peaks with this follow-up available, fresh-only readings at v+3 showed 9,017 peaks with the same sign, 9,256 with the opposite sign and 18,915 without a peak. Two same-sign hits also had a cumulative peak of the original sign throughout v through v+3. A follow-up counts one eligible reading, so a track may contribute several. Disjoint origins do not guarantee independence among the tests.

The comparison establishes finite localization of signed extrema in a surface-field description. Motion, a persistent particle identity, a rest energy or a mass spectrum would require further measurements. A moving peak, a sign-changing signal or a plateau can evade this fixed-home test.

## Reproduce

Use the public [release](https://dovybzrnzxfo1.cloudfront.net/local-replays/janus/20261224-janus-v1/README.md) and its manifest. Supply the four sphere-L0-every-journal through sphere-L3-every-journal directories with their check.json, journals-all.u32 and pages files. The reader uses only the signed pages and the actual delivery lists, plus metadata for integrity checks. It never reads private openings or simulates arrivals.

```sh
python tools/scalar.py path/to/release > data/scalar.json
python tools/verify.py path/to/release data/scalar.json
```

The first command requires Python 3.10+ and its standard library. The independent check uses NumPy and recomputes decisions from the two reported signs. In the JSON the run-level positive and negative counts count peak readings. Inside histograms those keys count tracks. The length is the number of consecutive versions.
