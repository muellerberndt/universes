# Does the direction last?

[Forecast rule](tools/ROUTE_PLAN.md) · [Measurements](routes.json) · [Larger sphere predictions](tools/ROUTE_PREDICTION.md) · [Reader](tools/route_forecast.py) · [Checks](tools/test_route_forecast.py)

**2b · Shared observations.** Observer 0 and the last observer agree on the ordered contacts. They can follow a vacancy or a double through encounters with singles. Contact with another mark ends the identification. Each entry uses the [two replay routes](TRACKS.md) where available, counting the identical sequences under Loom and Spindle once. The electrical meters give a separate test of the proposed sign.

**2a · Prediction.** Observe a route for H = 2ᴸ active writes. Predict where it will be after another H by continuing straight at the same speed or by keeping the last position. Score both against the recorded destination. Each interval has the same supplied surface duration √(3/2)/3 at every level. The map uses the unit sphere. Results are root mean square angular errors in radians. Smaller is better.

| Level | H | Windows | Continue | Stay | Continue closer | Ties |
|---|---:|---:|---:|---:|---:|---:|
| 0 | 1 | 0 | — | — | — | — |
| 1 | 2 | 28 | 0.941 | 0.764 | 7 | 5 |
| 2 | 4 | 74 | 0.833 | 0.562 | 16 | 3 |
| 3 | 8 | 82 | 0.560 | 0.407 | 29 | 1 |
| 4 | 16 | 172 | 0.415 | 0.279 | 40 | 1 |
| 5 | 32 | 129 | 0.280 | 0.206 | 38 | 1 |

The straight forecast has the larger pooled error at each level with data. That result also holds with half and twice the interval. Individual routes can differ. On [L5-3806](https://universes.floatingpragma.ai/#L5-3806) the positive route gives 0.222 versus 0.235 over 16 windows. The two meters identify the positive sign separately in both halves of that track.

The stay error measures how far the route moves over H writes. At L5 it is 0.206 rad. From the start to the end of the same windows, twice as long, it is 0.291 rad. Their ratio of 1.41 is close to the square-root scaling of an unbiased random walk. The routes were selected using their eventual length. Repeated windows on the same routes can be dependent. These retrospective errors alone do not establish diffusion.

The [finite bound](TRANSPORT.md) explains why a single identifiable mark has difficulty covering a fixed distance as the mesh gets finer on this clock. Motion of a collective signal is a different question.

## Does this survive the choice of the longest paths?

[Heading rule](tools/scale/heading/PLAN.txt) · [Reader](tools/scale/heading/heading.py) · [Comparisons](comparisons.json)

Start fresh at close 5 and every H writes thereafter. Enrol all vacancies and doubles. Track each distinct mark for H writes. Where a heading exists, compare its next H writes against the fair transfer rule on that same schedule. Count holds. Stop at a like meeting, cancellation or end of repair. Use the expected remaining motion at that point in the score. No future survival requirement enters.

To calculate the fair prediction, start with each possible endpoint on the map and average backwards over every scheduled pair. Score the changes in the predicted endpoint along the incoming heading, in units of the fair endpoint standard deviation. Two alternatives favour continuing or reversing that heading. Each tilts the swap probability according to whether the offered move would help its prediction. The likelihood accounts for the actual order of appointments. The first and repeated windows overlap. Read their scores separately.

Every L3–5 sphere separately favours fair choices over both specified biases on repeated windows. At L5, 18,315 headings give 12,504 complete forecasts. The rest stop at 4,692 like meetings, 899 cancellations and 220 ends of record. A single early window is less informative. For instance, on L4-1805 the first 43 headings leave both alternatives unresolved. A log advantage beyond ±8.541 is the per-sphere descriptive threshold. Level totals show the pooled comparison. The test leaves weaker biases and collective signals open.

## Reproduction

Run `python3 tools/test_route_forecast.py` and `python3 tools/route_forecast.py` in a checkout of the site. Add `--write` to regenerate the table data. A window uses the closing positions A, B and C, including any holds and all contacts through each close, on the interval from the first moving write up to but excluding the last. From B, the continuation is 2(A·B)B − A on the supplied round chart. Distances within 10⁻¹² rad count as ties. The reader checks both named receipts in each law's sphere record and binds each result to the replay file. The [map exporter](tools/map_records.py) checks contact continuity.
