# What can a curved 3+1D description distinguish?

This page covers the complete L0–L3 journals. See [the early reconstruction](EARLY.md) for the wider detector scan and [the boundary test](EARLY.md#what-the-surrounding-loops-prove) for the surface interpretation of the Level 202 links.

[Counts by level and seed](data/curved.json) · [Reproduce the checks](tools/curved.py) · [Release](https://dovybzrnzxfo1.cloudfront.net/local-replays/janus/20261224-janus-v1/README.md)

**Eight exact hits at v5, none at v6.** There are 193,320 sampled events across four levels and three seeds. None of the eight hits has a consecutive continuation. A stable particle and a rest mass remain unidentified by this detector. This does not exclude a core between samples.

| Level | Homes | Versions counted across all homes per seed | Hits, seed 321 | Hits, seed 881 | Hits, seed 20261224 |
|---|---:|---:|---:|---:|---:|
| 0 | 20 | 120 | 0 | 0 | 0 |
| 1 | 80 | 960 | 0 | 0 | 0 |
| 2 | 320 | 7,220 | 0 | 1 | 0 |
| 3 | 1,280 | 56,140 | 3 | 3 | 1 |

[All eight locations and their measured commands](data/hits.json) · [Independent calculation](tools/hits.py). At seed 881, home 263 receives the same four source IDs and records the same commands on levels 2 and 3. This overlap is counted in the eight readings. The two cases cannot be treated as independent discoveries or the same observer over time.

## Observer test

Read the four published full-journal spheres, levels 0 through 3, for all three seeds. Levels 0 and 1 are the two specified sizes. Levels 2 and 3 extend the same repair to larger screens. The observer set at each level is all homes with completely recorded journals. At its own seal each home starts at version 4. Each further growth of its book advances that hand by one. No global synchronization or conversion to seconds is measured here.

At each delivery event count each complete seal once. Record the sum of verdicts U and the two sums X and Y of reported signs in each of the twelve requested ports. The 25 integers determine the two signed command vectors a and b by summing the corresponding unit port directions. Look for exact zeros of

    Z = (a·a − b·b, 2a·b)

with at least one nonzero command. These are equal-length, orthogonal commands at actual sample points. Check both integer coefficients of each component in the basis 1, √5. A sample with both projected commands zero is counted separately. This is a specific detector. A surface winding can enclose a zero between sampled points even where none of the sampled values vanish.

For each hit, allow every continuation to a hit at the next version that respects causal order, including one at the same home. This gives the longest *possible* sequence of successive hits. It assumes neither identity across hits nor that a real particle must visit a sampled point at every version. A gap in this test excludes that consecutive sampled track only.

## A causal explanation with one pulse per seal

The journal at version 5 identifies each home's three immediate contacts. From those contacts alone predict every subsequent arrival by shortest path distance d. Check the predictions against all archived journal batches. Combine the predicted arrivals with the signed pages of the initial seals to forecast U, X and Y. All 183,120 versions after v5 serve as checks, with zero discrepancies across the 25 channels. This uses the observers' pooled early information. A single home need not have all the inputs that early.

Here is a curved spacetime that gives these readings. In the delivery order event (i,v) precedes (j,w) exactly when w>v and d(i,j)≤w−v. Every step passes to the same home or a neighbour. A shortest path with waits attains the bound. Last versions may differ, but they differ by at most one across a contact since each is 4 plus the largest contact distance. Hence every required intermediate collection exists when tracing a path back from its destination. The count of ordered pairs follows by summing the possible earlier versions for each source and destination. It includes events from the seal onwards. Sizes are counted once because all seeds share the journals of arriving addresses.

Let T be the largest version and A=T+2. At each delivery event place a tiny curved three-dimensional chamber. Link every immediate dependency by a smooth tube of length (A−1)/A with round two-sphere section. Use matching round collars and keep each chamber diameter at most 1/(2TA). In the ultrastatic metric −dt²+g set the coordinate of each event to its version. A directed path across k versions has spatial length at most k(A−1)/A+1/(2A), strictly less than k. Every path between incomparable events runs backward at least one step, so its length is at least (k+2)(A−1)/A>k. A chamber can be made from a round three-sphere by removing a disjoint ball per tube, smoothing collars and scaling down. This is the [finite order construction](https://github.com/FloatingPragma/observer-patch-holography/tree/main/model/candidate_laws/janus) restricted to actual deliveries.

An explicit failure control shortens the tubes to one quarter. For each level the JSON gives a three-edge undirected path from home 0 at v4 to a home two contacts away at v5. Even with four chamber crossings, this would permit reception a version before the archive shows it. The correct scale keeps this pair outside the cone.

Place one smooth pulse of unit integral just inside the immediate past of each seal's marked event. Give it the 25 weights of that seal. The strict finite cone margin permits choosing each support so that every later measured cone includes all or none of the pulse according to the journal order, and its own seal includes it. Integrating this field over each event's past reproduces every measured channel. All pulses may have ended before the next version. Even the movement of a feature of the resulting integral field is compatible with this one-time source. This construction does not assume that all possible matter models are stationary.

## Why no unique mass or lifetime follows

As a separate control, even if the 25 readings are taken as point values, each event has a distinct spatial chamber in this realization. Choose smooth disjoint spatial bumps taking value one at their own marked point. Weighted by the readings, the time-independent sum fits every sample. Multiply each bump by a smooth time window equal to one at its own event and zero more than a third of a coordinate step away. The same samples now come from profiles that all vanish between versions. These are interpolation controls, with no dynamical equation imposed. The finite order can also use two-dimensional chambers with circle sections. A 3D worldline, a mass and a coupling to gravity would require additional evidence, such as independent ranges and an energy response to the same excitation. The absence of such identification leaves other excitations open.

To reproduce, give the script the release directory holding manifest.json and the four sphere-L*-every-journal folders with journals-all.u32 and the three pages-*.bin files in each. Run with NumPy and assertions enabled.

    python tools/curved.py RELEASE_DIRECTORY > data/curved.json
    python tools/hits.py RELEASE_DIRECTORY > data/hits.json
