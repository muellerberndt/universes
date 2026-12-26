# Universes

Visit a miniature universe with an imaginary young astronomer. Play Will it fit?, borrow an Earth second, ask about the sky and gravity on six sphere levels, and compare a two-slit experiment with physical measurements. Each comparison identifies the calibrated apparatus, the records delivered and the assumptions behind the inference. [Ask the cosmologist](https://universes.floatingpragma.ai/#cosmologist-interview) · [Try the double slit](https://universes.floatingpragma.ai/#quantum)

## Janus observer spectra

[2+1D surface](https://universes.floatingpragma.ai/atlas.html) · [Curved 3+1D](https://universes.floatingpragma.ai/3d.html) · [Standard Model Candidates](https://universes.floatingpragma.ai/standard-model.html) · [Published simulations](https://floatingpragma.ai/experiments/) · [Reference law](https://github.com/FloatingPragma/observer-patch-holography/tree/80ca094d3c003cfe24343ce0c02244e93c341a54/model/candidate_laws/janus)

**The released records show localized signals. No stable particle species or mass has been established.** The spectra measure consecutive observer readings. No duration in seconds, binding energy, physical speed or common clock has been calibrated here. The survey uses naturally occurring signals. The charge reversal, port rotation and middle-question controls also use prepared inputs.

## Standard Model Candidates

[Table](https://universes.floatingpragma.ai/standard-model.html) · [Five questions per entry](https://universes.floatingpragma.ai/standard-model.html#scoring) · [Experiments and reproduction](CANDIDATES.md) · [Table data](data/candidates.json)

Filter the 30 particle and conjugate channels by family. Each row gives the OPH hypothesis, the proposed measurement and the current evidence score. Open a row for its tests, observer records and sources. Links such as [the electron](https://universes.floatingpragma.ai/standard-model.html#electron) and [all entries](https://universes.floatingpragma.ai/standard-model.html#all) preserve the selected view. No Janus measurement yet earns an identification point. The indirect checks narrow specific detector proposals.

The [latest measurements](CANDIDATES.md#measurements-on-the-current-leads) include [three moving cores](FOLLOW.md) across four readings. Select any of the [12 rings in the path display](https://universes.floatingpragma.ai/standard-model.html#experiments) to inspect the measured winding on the sphere. The colour, polarization and mirror controls test which particle interpretations remain possible.

## Compare seeds and reconstructions

- [L2 loop 86](https://universes.floatingpragma.ai/atlas.html?level=2&seed=881&v=16&mode=wind&loop=86) has one negative core at v16 and v17 in two seeds under the stated interpolation. The address control gives little evidence of a preferred location.
- [L8 and L9](https://universes.floatingpragma.ai/atlas.html#tests) keep their signs under both spatial interpolations. On Level 202 the sign at v93 depends on that choice.
- [Early readings](https://universes.floatingpragma.ai/3d.html#early) give 49 distinct rank-three links from v5 to v6 after removing duplicate inputs. All reuse earlier reports. [Three Level 202 regions](https://universes.floatingpragma.ai/atlas.html#regions) have a connected zero under bilinear boundary interpolation. Which sampled hits connect remains open.

[Method, proof and reproduction](EARLY.md) · [Check the displayed results](tools/check_survey.py)

## Large spheres and the Standard Model search

[Full named histories](https://universes.floatingpragma.ai/atlas.html#large) · [Lepton and quark tests](CHARGE.md) · [Methods and reproduction](LARGE.md)

Across the 13 larger archives the full released journals give **422,901 receiver readings**, including repeated prefixes. On L4–L9 the [one-version offset](OFFSET.md) accounts for all 12 fixed scalar peaks lasting six or more readings at the named centres. The [three loops around each chosen observer](FULL_RINGS.md) give four connected samples on L8, three on L9 and two on Level 202 under the stated reconstruction. The [contact-by-time comparison](RECTANGLES.md) is also available directly on the named records.

The earlier curved detector found eight rank-three zeros. An additional rank-eight detector finds one hit on L3. The larger named journals supply no further hits. A separate [test on 57 spatial readings](data/joint.json) rules out a common weak-sector quadratic and colour-sector cubic zero for the tested fillings. The tests do not establish the representation of a matter excitation.

## What repeats on L0–L3?

| Detector | Measured occurrences | Longest observed sequence | What can change the conclusion? |
|---|---:|---:|---|
| [Same signed winding on one loop](data/surface.json) | 5,619 tracks | 5 readings | A zero can cross the loop between samples. |
| [Adjacent +1 and −1 windings](data/surface.json) | 3,587 tracks | 4 readings | Opposite indices can be produced by a shared edge. Binding needs a separate test. |
| [Same signed strict scalar extremum at one home](SCALAR.md) | 37,042 tracks | 5 readings | A home keeps evidence from earlier versions. |
| [Scalar peak, unique two-way match within one contact](MOTION.md) | 30,900 segments including singletons | 8 readings | Fresh arrivals alone reach 10. A unique match under this rule does not identify a body. |
| [Exact nontrivial zero at a receiver, with every causal successor allowed](curved.md) | 8 hits | 1 reading | A between-sample zero can evade the detector. |

The 12 complete cases give 193,320 observer events. Different detectors use different subsets. The lengths include segments cut off by a journal boundary. Counts overlap across nearby observers and across experiments. They are unsuitable as independent draws from a population of particles.

### 2+1D surface

Use the published contact chart. Match the observers' local version numbers starting at v4, with each receiver's own seal. A new batch advances that receiver's journal. Count each distinct delivered seal once. Sum the signed decisions into U. Project the two sets of reported signs along the requested port directions to form commands a and b. The comparison field is Z = (|a|² − |b|², 2a·b).

For the [Janus detector](https://github.com/FloatingPragma/observer-patch-holography/blob/ce9af6416fa61418ca6238bc0e4b4abfb52d02f6/model/candidate_laws/janus/PAIR.md), interpolate commands linearly along each contact and count signed crossings of a ray by Z on elementary five- and six-home loops. Integer operations retain the irrational coefficients exactly. An unresolved boundary or missing comparison breaks the track. The detector resolved 95,218 of 95,580 loop comparisons. The 4,211 winding tracks and 2,612 pair tracks with both flanks observed have known breaks on each side.

**[Inspect L3, seed 321, v7–10](https://universes.floatingpragma.ai/atlas.html?level=3&seed=321&v=7&mode=wind).** Homes 101, 103, 102, 108, 111 and 109 enclose net winding −1. To check the interval, take the four commands at each contact's two ends and two versions. A common strict sign of one component of the polarized quadratic form excludes a zero on their convex hull. The [interval reader](tools/hulls.py) subdivides where necessary. For any continuous interpolation within each tested hull connecting the endpoint fields, the boundary stays clear and the winding is constant by homotopy invariance. This protects the net index only. Individual cores may form or cancel in the interior.

**[One connected set of zeros through four readings](CORE.md).** All fourteen triangulations give one simple negative core at each of v7–10. With continuous fields and the stated boundary restriction, the continuation theorem connects these four samples. [Exact endpoint counts and all 18 interval checks](data/core420.json).

The [certificate counts](data/hulls.json) cover 389 of 1,429 repeating single intervals, with just one run of three certified intervals. Of 265 repeating pair intervals, 25 pass, all isolated. An inconclusive certificate says nothing about an actual crossing. At full collection all observers have the same seals and the same commands. A constant nonzero Z has zero winding. A constant zero Z makes winding undefined. This detector cannot give a permanent surface winding after full collection.

**[Follow the eight readings](https://universes.floatingpragma.ai/atlas.html?level=3&seed=321&v=4&mode=move).** The match uses a stay or one contact per matched version. Without uniqueness, an apparent path spans 41 readings. Its 21 forks and 19 merges leave several assignments consistent with the observations. A distinguishing test would predict another response carried with that same excitation, controlling for repeated reports.

### Curved 3+1D

The [order construction and controls](curved.md) reproduce the recorded delivery order in one curved 3+1D spacetime. The chart on the website locates receivers. It does not display positions recovered in a unique spatial interior. The order also admits two spatial dimensions.

All [eight sampled zeros](data/hits.json) occur at v5, with none at v6. A short source pulse per seal accounts for all 25 measured channels at all 183,120 records after v5 using pooled early seals and contacts. This alternative explains why a persistent body cannot be inferred from these measurements alone. The projected zeros test the sampled command field. Other detectors, including ones sensitive to interior structure or other fields, remain open.

## Release coverage

[Janus v1](https://dovybzrnzxfo1.cloudfront.net/local-replays/janus/20261224-janus-v1/README.md) · [Pinned manifest](data/manifest.json) · [File and range digests](data/inputs.json)

- Every home in the four complete journal spheres, at seeds 321, 881 and 20261224. The separate L0–L3 settled archives have identical pages. Levels 0 and 1 are the specified sizes. Larger levels use the released extension.
- [Thirteen larger runs](data/survey.json) with every version of all released named journals at all three seeds. See the [larger-run protocol](LARGE.md) for full file verification and the earlier [v4–35 pilot](data/named.json). The pilot is included in the new sample.

## Reproduce

Use Python 3.10 or later, NumPy and curl. Run in the repository root with assertions enabled. Keep the input cache outside the website. The downloader checks the pinned manifest, full files and range receipts. Readers use published pages and delivered journals. The later arrival prediction is tested against the actual arrivals.

```sh
export RELEASE=../janus-inputs
mkdir -p "$RELEASE"
cp data/manifest.json "$RELEASE/"
python tools/release.py "$RELEASE"
python tools/surface.py "$RELEASE" --out data/surface.json
python tools/hulls.py "$RELEASE" --out data/hulls.json
python tools/scalar.py "$RELEASE" > data/scalar.json
python tools/verify.py "$RELEASE" data/scalar.json
python tools/motion.py "$RELEASE" > data/motion.json
python tools/curved.py "$RELEASE" > data/curved.json
python tools/hits.py "$RELEASE" > data/hits.json
python tools/named.py "$RELEASE" > data/named.json
python tools/map.py "$RELEASE" --out data
python -m http.server 8000 --bind 127.0.0.1
```

The optional comparisons below require a checkout of [the OPH detector revision](https://github.com/FloatingPragma/observer-patch-holography/tree/ce9af6416fa61418ca6238bc0e4b4abfb52d02f6). Set `PYTHONPATH` to its root. The parity test compares selected loops to the reference crossing routine. The map check compares every displayed U and the reconstructed winding spectra. The final test checks loop 420 and three [pair examples](data/examples.json).

```sh
python tools/verify_parity.py "$RELEASE"
python tools/verify_map.py "$RELEASE"
python tools/verify_persistence.py "$RELEASE" --out data/examples.json
```

The twelve map files index receivers and loops from zero. Columns start at v4. A null means the journal ended. Winding code 127 means unresolved. Angular coordinates serve display only and can rotate with the numerical library.

[Previous site snapshot](https://github.com/muellerberndt/universes/tree/4d7f9cb3c7194d64eaf129aea01391a0e02d1438)
