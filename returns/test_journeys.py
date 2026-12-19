from reverse_test import words
import journeys

for sign in (-1, 1):
    a = [sign + 1, 1, 1, 1, 1, 1]
    x = ((0, 1),)
    y = journeys.journeys(*words(a, (), x, x, (), x, (), x))
    assert [i["path"] for i in y["trips"]] == [[0, 1, 0], [0, 1, 1, 0]]
    assert [i["lineage"] for i in y["trips"]] == [1, 1]
    target = y["repeated"][0]
    assert len(target["same_mark"]) == 1 and target["fixed_fastest"]
    y = journeys.journeys(
        *words(a, (), ((0, 1), (1, 2), (0, 2)), x, (), ((1, 2),), ((0, 2),), ())
    )
    assert y["trips"][0]["path"] == [0, 1, 1, 2, 0] and len(y["trips"][0]["moves"]) == 3
    assert not y["repeated"]
    y = journeys.journeys(*words(a, (), x, ((0, 1), (0, 2)), ((0, 2),)))
    assert y["trips"][0]["path"] == [0, 1, 2, 0] and len(y["trips"][0]["moves"]) == 4
    y = journeys.journeys(*words([1 + sign, 1, 1 + sign, 1, 1, 1], (), x, x))
    assert not y["trips"]
    y = journeys.journeys(*words([1 + sign, 1, 1, 1, 1 - sign, 1], (), x, ()))
    assert not y["trips"]
print(
    "Synthetic forward and reverse checks passed, including dwell and multiple jumps."
)

samples = [
    dict(departure=3, arrival=8, lineage=3, visits=[[4, 5, 6]]),
    dict(departure=6, arrival=12, lineage=6, visits=[[4, 8, 9]]),
]
assert not journeys.durations(samples)["repeated"]
samples.append(dict(departure=10, arrival=16, lineage=3, visits=[[4, 14, 15]]))
r = journeys.durations(samples)["repeated"][0]
assert len(r["legs"]) == 2 and not r["fixed_fastest"] and len(r["same_mark"]) == 1
