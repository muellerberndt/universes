# Does the colour detector pick out observer 411?

**At v5, the two commands recorded by observer 411 generate all eight directions of the colour detector. So do 5,083 other pairs.** What distinguishes this L3 reading (seed 20261224) is the [quadratic zero](CHARGE.md#what-the-twelve-ports-let-observers-compare). Its two projected commands have equal, nonzero length and are orthogonal. The zero disappears at v6 while their bracket remains nonzero.

[Measurements](data/colour-commands.json) · [Reader](tools/colour_commands.py) · [Janus v1 archive](https://floatingpragma.ai/experiments/)

## A control on the same sphere size

Every L0–L3 observer contributes once per seed at v5, the first local journal update after sealing. Form the two signed port sums X and Y from distinct delivered authors. Project both sums onto the eight-dimensional command space. Count the directions spanned by these two vectors and their repeated Lie brackets.

| Directions generated at v5 | Readings | Example |
|---|---:|---|
| 1 | 15 | Both commands lie on one line, allowing one zero vector |
| 2 | 1 | L3, seed 881, observer 383 has two independent commands that commute |
| 8 | 5,084 | L3, seed 20261224, observer 411 received seals from 408, 409, 410 and 411 |

Across all 193,320 local readings, 191,725 pairs are linearly independent. Among those, 56 commute and 191,669 have a nonzero bracket. The dimension test covers v5 only. Neighbouring observers and successive readings share records, so these counts describe the archive and cannot be treated as independent trials.

## What remains to measure

The bracket compares two commands in the installed detector. Reversing their order in the calculation changes its sign. No observer in this test sent a probe through two successive colour transports and then measured a different return after reversing the path. A useful control for that experiment would compare a commuting pair such as observer 383's with a noncommuting pair and a blank on the same preparation.

The [OPH three-loop prediction](https://github.com/FloatingPragma/observer-patch-holography/blob/56ea9d779d086f8036bd45c2577bfd116033699b/paper/deriving_standard_model_gauge_structure_from_observer_overlap_consistency.tex#L1235-L1275) asks for three readings of $9-|\mathrm{Tr}_3 U|^2$ from closed transports. The connected correlation ratio gives eight to leading order for small turns, at equal steps in the quiet state with Gaussian flux components and pairwise correlated fluxes. The command sums supply none of those loop returns. This measurement establishes neither gluon radiation nor a quark triplet.

## Exact checks

The reader verifies that the projector $P_8$ commutes with every generator of the [command algebra](https://github.com/FloatingPragma/observer-patch-holography/blob/56ea9d779d086f8036bd45c2577bfd116033699b/model/archived_laws/fold/instrument.py). Thus $[P_8 X,P_8 Y]=P_8[X,Y]$. The two arrays in `commutator120` are the coefficients of 1 and $\sqrt5$ in 120 times this bracket. For the saved examples, a second calculation multiplies the angular generator matrices in both orders.

For commuting commands the exact Gram determinant and norms give the span dimension. For a noncommuting pair the reader reduces the scaled generators modulo a small prime where 5 has a square root. Eight independent directions after reduction certify a nonzero minor before reduction. The projector bounds the dimension above by eight. A lower rank after reduction alone would leave the result unresolved, so the reader tries another prime and stops with an error if none supplies a witness.

## Reproduce

Use the [small release setup](README.md#reproduce) with the [OPH checkout](https://github.com/FloatingPragma/observer-patch-holography/tree/56ea9d779d086f8036bd45c2577bfd116033699b), NumPy and SciPy. From the Universes root, with assertions enabled, run

```sh
PYTHONPATH=../reverse-engineering-reality python tools/colour_commands.py "$RELEASE" > data/colour-commands.json
```

The reader checks the [pinned manifest](data/manifest.json) and the byte counts and SHA-256 digests of every page and journal file it reads. The signed sums use each author's three pages once. No copied prefix adds a second contribution.
