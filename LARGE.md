# What the larger Janus archives resolve

[Interactive histories](https://universes.floatingpragma.ai/atlas.html#large) · [Charge and spin tests](CHARGE.md) · [Published release](https://floatingpragma.ai/experiments/) · [Manifest](data/manifest.json)

The [survey](data/survey.json) extends the [v4–35 pilot](data/named.json) to the last delivered record of **every released named receiver**. The 132 journals describe arrivals. Each of the three page sets (321, 881 and 20261224) supplies a different sequence of signs on those arrivals. The L9 settled sphere has 5,242,880 homes. Twelve have stored histories, giving 102,411 readings over the three seeds. The small spheres L0–L3 have complete journal coverage and [separate results](README.md).

| Larger archives | Named receivers per archive | Spatial loops evaluated |
|---|---:|---|
| Settled spheres L4–L9 | 12 | Three per primary through the first ending on each loop |
| L9–L12 at radius 1024 | 12 | Three per primary at v4–68 |
| Level 202 at radii 1024, 2048 and 3072 | 4 | Three around observer 0 at v4–68, extended through v3073 on radius 3072 |

A version is one receiver's journal reading. The first seal is v4. For Level 202 this is the origin of observer 0's local record. Comparing equal versions is a convention. No synchronisation, proper duration or conversion to modular time is assumed.

## Which evidence enters each comparison?

1. **Direct readings.** Read each delivered author once. Sum the verdicts and both signs in their twelve requested ports. The [reader](tools/reader.cpp) and [collector](tools/collect.py) validate the input and version bounds. The survey retains the digest of each full table. It records 422,901 readings and 19,662 fixed scalar peak tracks. Compare the L9 and Level 202 prefixes before pooling. Keeping the longer history in each case leaves 349,158 readings and 16,144 tracks. The [delivery control](OFFSET.md) tests equality of the actual author sets. The [two projected detectors](CHARGE.md) use every named reading.
2. **One contact across two readings.** In each group, the directly archived neighbours form a three-armed star. None of those groups closes a spatial loop. The [contact and version test](RECTANGLES.md) uses only the two ends of one contact at two successive versions. After removing repeated prefixes, 569 of 261,568 resolved rectangles have nonzero winding.
3. **Spatial loops.** Use the primary's delivered seals with the published contact chart and complete neighbour union rule. A loop member is at most three contacts away. By v71 the primary can therefore reconstruct each member's reports through v68. The [first window](data/rings.json) covers 19,305 loop readings including overlaps. The [full reconstruction](FULL_RINGS.md) covers 178,704 readings on the settled spheres and largest slice. The two audits share 11,115 readings. Their totals cannot be added. The full reconstruction matches 238,539 directly recorded readings in all 25 signed sums and the seal count.
4. **Persistence and identity.** The [boundary test](data/full-ring-cores.json) checks the convex hull of the measured commands on each contact through a version interval. Under the [continuation assumptions](CORE.md), the protected L8, L9 and Level 202 v92–93 examples each have a connected set of zeros meeting the selected readings. Splits remain possible. The [joint test](data/joint.json) asks a separate question about coincident zeros in two command sectors. The [curved reconstruction](curved.md) preserves the recorded comparisons. It supplies no independent particle trajectory.

## Reproduce from the release

For a quick check of the committed counts and all five linked examples, run `python tools/check_survey.py`. The full reconstruction below checks the source observations.

Use the [small-sphere setup](README.md#reproduce) first, through `tools/release.py`, and retain `RELEASE`. Run from this repository's root on a little-endian host with Python assertions enabled, NumPy, curl and a C++17 compiler. The larger page and journal files require about 6.6 GB plus space for derived tables and books. Keep the complete download separate from the pilot cache.

```sh
export RAW=../janus-large RESULTS=../janus-outputs
mkdir -p "$RAW" "$RESULTS"
python tools/download.py data/manifest.json "$RAW"
c++ -std=c++17 -O3 -Wall -Wextra tools/reader.cpp -o "$RESULTS/reader"
python tools/collect.py data/manifest.json "$RAW" "$RESULTS/records" "$RESULTS/reader"
python tools/survey.py data/manifest.json "$RAW" "$RESULTS/records" data/survey.json
python tools/offset.py data/manifest.json "$RAW" "$RESULTS/records" > data/offset.json
python tools/windows.py data/manifest.json "$RAW" "$RESULTS/windows"
python tools/rings.py data/manifest.json "$RAW" "$RESULTS/records" "$RESULTS/windows" data/rings.json
python tools/rectangles.py data/manifest.json --records "$RESULTS/records" --journals "$RAW" --small "$RELEASE" --out data/rectangles.json
python tools/small_sectors.py "$RELEASE" > data/small_sectors.json
c++ -std=c++17 -O3 -Wall -Wextra tools/full_rings.cpp -o "$RESULTS/full_rings"
python tools/full_rings.py data/manifest.json "$RAW" "$RESULTS/records" data/rings.json --reader "$RESULTS/full_rings" --save "$RESULTS/books" --out data/full-rings.json
```

Set `PYTHONPATH` to the root of [the OPH detector checkout](https://github.com/FloatingPragma/observer-patch-holography/tree/ce9af6416fa61418ca6238bc0e4b4abfb52d02f6) with its dependencies installed. The charge control executes six prepared Janus settlements. Its output is kept separate from the natural signal counts.

```sh
python tools/verify_rings.py data/manifest.json "$RAW" "$RESULTS/windows" data/rings.json --out data/ring-cores.json --check-pages
python tools/verify_full_rings.py data/full-rings.json "$RESULTS/books" --out data/full-ring-cores.json
python tools/verify_rectangles.py data/rectangles.json --records "$RESULTS/records" --out data/rectangle-examples.json
python tools/charge.py > data/charge.json
python tools/cubic.py data "$RESULTS/books" "$RELEASE" > data/cubic.json
python tools/joint.py data "$RESULTS/books" "$RELEASE" > data/joint.json
```

**Input checks.** The v1 manifest SHA-256 is `1fbbb43b4047ebe05820a0b051f195b08a27d1792c22b53c7c4394d038757a1b`. The full named survey checks each journal and complete page file against this manifest. For the subsequent short loop audit the L11 and L12 page files had been released from the local cache. The window reader fetched byte ranges and saved extract digests. Nine cases in [the short audit](data/ring-cores.json) consequently report `fullPagesVerified=false`. Keeping all inputs through the final check also verifies those extracts against the complete files. This distinction affects neither the seven full-depth archives nor the direct survey.
