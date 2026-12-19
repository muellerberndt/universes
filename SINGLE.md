# What did one transfer change?

**In all four Level 3 surveys, the distant electric and loop readings
distinguish the contribution of one move at write 2.** Both instruments
resolve the sign and timing at least 12 graph steps away, using the
readings 33–64 writes later. This requires a survey. At observer 0’s
own sites the loop readings pass twice and the electric readings never
pass. Other individual sites could give different results.

| Survey | Homes recording the move | Earliest common window at 2–3 steps | At 12+ steps | Home 0, loop only |
|---|---|---|---|---|
| [L3-1804](single/L3-1804.json) | 216 → 240 | 17–32 | 33–64 | 33–64 |
| [L3-2804](single/L3-2804.json) | 1168 → 544 | 17–32 | 33–64 | Unresolved |
| [L3-3804](single/L3-3804.json) | 704 → 640 | 17–32 | 33–64 | Unresolved |
| [L3-41004](single/L3-41004.json) | 184 → 136 | 33–64 | 33–64 | 33–64 |

Arrows show which way one load unit moved. Each window counts active
writes after the move. Groups have different numbers of detectors and
later windows are longer. Passing a test gives no arrival time.

## What the observers compared

**1 · One move.** Take the first move from write 2 onward at an odd
split last for both participants. Break ties by side index. In each selected
pair, a double load and a single load exchanged places. The contact
words on both sides agree. These are follow-ups on existing surveys.

**2a · Held readings.** From the first opening differences and all
signed transfers through each preceding write, predict the next electric
opening means and four loop readings. Keep all other transfers fixed.
Try dropping the selected contribution, reversing it, moving it one
write earlier or later, or placing it on a specified distant edge in
either orientation. These alternatives change the response model only.
This comparison uses the known transfer history. It does not predict
which home will receive the next unit.

Across the four surveys, delaying that contribution by one write misses
the distant detector comparison by at least 14.89 calibrated standard
errors on the electric readings and 29.86 on the loops. The cutoff is
5.034. The two calculations agree within 0.000001 error units for every
tested group and window. Moving the source to a distant edge also
changes the readings near that edge. This rejects two specific
alternatives without establishing a unique location.

**A separate check.** Add electric readings around distant rings and
subtract the time average. This cancels fixed detector offsets and any
field given by differences of a scalar assigned to each home, even if
it changes at every write. All four surveys still detect nonzero
circulation and distinguish the recorded model from all six alternatives. The smallest score exceeds 9.0 against a cutoff of 4.08204.

**2b · Shared record.** Home 0 and home 1279 verify the same reports
after delivery. Spindle and Loom agree on this field. Count each history
once. The prediction uses the survey even when scoring only home 0.
Aligning the different origins’ active labels is a supplied calibration.
These comparisons measure a field response. They leave the lifetime
of a freely moving particle, mass and physical travel speed open.

[Plan and error budget](single/PLAN.md) · [Predictions](single/predict.py)
· [Circulation](single/current.py) · [Checks](tools/check_single.py)
· [Chart](single.json)
