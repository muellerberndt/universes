# Small universes · Unison Spindle

[Explore the site](https://universes.floatingpragma.ai/) · [Download the settled records](https://floatingpragma.ai/experiments/lss202-data.html#data-spindle) · [Law folder](https://github.com/FloatingPragma/observer-patch-holography/tree/main/model/candidate_laws/unison_spindle) · [Frozen analysis plan](PLAN.md)

Unison Spindle is the reference candidate for the repair law of Observer Patch Holography, and Unison Loom is its control; the two differ only in the free turn of each home's five-level clock hand. The final law, the one that unifies the theory and discharges all premises, has not been found.

## What this site asks

What lasts in what observers record, and how does it change with the size of the universe? Every number is computed from the records home 0 holds after delivery. The same reader checks that the last home reconstructs the same active history. Only spheres that the law's own repair settled enter.

Four checks, each with a level label:

* **A · 2a.** Does the screen carry a wave, and how fast is it? The change of the loop reports follows the electric reports with a gain set by the measured average loop trace.
* **B · 2a.** Do the wave's normal modes last? A mode lasts if a forecast from what observers learned earlier still predicts its loop reports a full period later.
* **C · 2a.** Can observers read the hand clock from their signs? This is where Spindle and Loom differ.
* **D · 1 and 2a.** Defects on the screen and the electric field that records every load move.

Label 1 is the substrate: loads and defects on the screen, which are not particles. Label 2a is the observers' effective field on the two-dimensional screen. Label 2b is what homes agree on and any 3+1D geometry built from it. A 3+1D reading is given only as a conditional statement with its supplied pieces named.

## Reproduce

Clone the theory repository next to this one, or set `OPH_THEORY` to its path. Use its Python environment.

~~~sh
python tools/excitations.py PATH/L2-1803 [more sphere folders] --law spindle --out records/spindle --loom-root PATH_TO_LOOM
python tools/excitations.py PATH_TO_LOOM/L2-1803 [...] --law loom --clock-only --out records/loom
python tools/build_site.py --release 20261219-settled-v1
python -m http.server
~~~

The two tests of the plan's amendment:

~~~sh
python tools/test_basis.py PATH/L2-1803 [...]          # random rotations inside every multiplet change nothing
python tools/compare_records.py RECORDS_A RECORDS_B     # two runs of the same spheres give the same counts
~~~

`records/spindle/` and `records/loom/` hold one result file per sphere of the settled release `20261219-settled-v1`, with the receipts of both receiving homes and the SHA-256 of every input file. `records/development/` holds the development set used before the plan was frozen (the archived Level 1 and 2 spheres and eight Level 2 clock replicas); it stays out of the series. `tools/release.sh` runs a release level by level; on large spheres `--workers`, `--held-workers` and `--modes-cache` share the work without changing any reading. `excitations.json` holds one summary per sphere and per level for the page, and `lines/<sphere>.json` one row per multiplet of that sphere (dimension, k, θ, τ, signal over noise and the B flags, rounded to 5 significant digits; the records keep full precision). A level with fewer than four settled spheres is marked incomplete on the page and no line family is counted on it. The plan's dated amendment of 19 December makes every reading independent of the basis inside a multiplet of equal frequencies; every record of the release follows the amended plan. The round chart used for naming the two lowest mode multiplets as degrees ℓ = 1 and 2 is a supplied piece.

Frequencies are quoted on the hand clock of the receiving home: its count of active writes, in units of the modular flow of the hand's supplied reference, π/(6 ln 3) per write. SI values assume one Planck time per active write (a declared convention). Delivery and seal versions carry no elapsed time. The page has one catalogue per sphere (every multiplet on the receiver's hand clock, its table and the readings of Checks A to D), a comparison of the seeds of one level and of the levels, and a 3+1D catalogue that stays empty until observers read depth from signal returns and a withheld distance is predicted from another home's frame.

The previous Unison Arc atlas is in the git history.
