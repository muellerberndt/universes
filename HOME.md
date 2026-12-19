# Can observer 0 predict the next four ticks?

**Yes, on five of the sixteen spheres tested.** Earlier answers
improved the prediction of a local field change on two different meters.
Three of the five also passed when all twelve contacts during those
four ticks were quiet at home 0. Other homes could still exchange loads.

| Level | Better than zero | Better during quiet windows | Two directions | Two during quiet windows |
|---|---:|---:|---:|---:|
| 3 | 0/4 | 0/4 | 0/4 | 0/4 |
| 4 | 3/4 | 1/4 | 0/4 | 0/4 |
| 5 | 2/4 | 2/4 | 0/4 | 0/4 |
| 6 | 0/4 | 0/4 | 0/4 | 0/4 |

Each cell counts spheres passing on **both** meters. The quiet windows
are a subset selected after the forecast.
The three quiet successes are [L4-3805](home/L4-3805.json),
[L5-1806](home/L5-1806.json) and [L5-2806](home/L5-2806.json).

At Level 6, predicting zero beat the fixed forecast on the electric
meter in all four surveys, both overall and during quiet windows.
On the loop meter, zero also won both comparisons at
[L6-1807](home/L6-1807.json). The other three loop results were unresolved.

At [L4-1805](home/L4-1805.json) the electric and loop gains were
4.612 and 4.09866 standard errors above zero across 580 windows.
The cutoff was 4.09804. In the 542 quiet windows the loop result fell
to 3.820. Each file includes the first forecast and the readings that
followed. The comparison scores all eligible windows together.

## What the observer knows

**2a · Measurement.** At the end of tick 64, observer 0 has four local
closing readings per side and the three intervening transfers. From
these it predicts the field impulse during ticks 65–68. The first
meter takes the difference between the opening means at 65 and 69
and subtracts the actual transfers. The other sums the local loop
impulses. The prediction uses neither future transfers nor reports
delivered from elsewhere. We repeat this test one tick later and so
on until the last complete window. One tick is one local active write.

The [fixed rule](home/PLAN.md) tests for less total squared error than
predicting zero residual change. It uses the same forecast for both
meters. Each meter has its own noise calibration. Errors shared across
overlapping windows enter the variance once with their combined weight.
The intervals cover detector uncertainty conditional on that history.
We reserved 1% across 240 comparisons, including later levels. These
are follow-ups on existing surveys.

**2b · Agreement.** After delivery, home 0 and the last home can verify
the same reports. Each law has its own hand. The two laws share the
field, so they contribute one test per preparation. The separate
direction test asks whether a single fixed line suffices for the local
response. Even two resolved directions would allow a changing response
on a surface. The test measures neither a particle trajectory nor depth.

[All results](home.json) · [Reader](home/home_reader.py) ·
[Scoring](home/home_score.py) · [Checks](tools/check_home.py)
