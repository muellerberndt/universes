# Motion and outside response

These readers use the complete delivered comparisons on each unpulsed, settled pair. The [positions](../../ROUTES.md) come from the common transaction reports. The [other contacts](../../RESPONSE.md) give a different electrical test of each signed assignment. All clocks count active writes at the origin homes.

## Check the displayed results

From the root of Universes with Python 3.11 or later and NumPy, run

~~~sh
python tools/test_route_forecast.py
python tools/route_forecast.py
python tools/scale/heading/test_heading.py
python tools/scale/collect.py
~~~

The [collector](collect.py) matches the two laws' sets of receipts to the existing comparison, checks the recorded manifest digests and recomputes the scores and level pools from [per-booking sums](../../comparisons/L5-2806.json). Use `--write` to rebuild `comparisons.json`. The two PLAN.txt files are byte copies of the scoring plans including their original workspace references. The published Python modules look up these copies by their .txt extension. Both check the original plan SHA-256.

## Measure delivered records

Use the [launch reader](impulse/__init__.py) and [heading reader](heading/heading.py) with a verified receiver. Each consumes batches of up to 96 consecutive active writes in origin order. In Python with this directory on the import path

~~~python
from heading.heading import Heading
from impulse import Impulse

direction = Heading(info)
signal = Impulse(info)

def observe(start, rows):
    direction.add(start, rows["codes"])
    signal.observe(start, rows)

# Pass observe to the receiver. Only after it verifies all deliveries
# and returns the booking manifest can the readings be used.
result = dict(heading=direction.finish(manifest), impulse=signal.finish(manifest))
~~~

For N homes the metadata `info` gives the level, seed, ordered faces and partners, initial loads, neighbours and active write count (`passes`). Index `start` counts preceding active writes. After the leading batch dimension, each row has `codes` (N, 3) bytes in local order, `lo`, `hi` and `close` (3N/2,) doubles in seam order, `rate` (N/2+2, 4) doubles in corner order and one `flag` recorded by consent. Matched field columns occur once. The manifest binds the two receivers under each hand law. An incomplete history gives no score.
