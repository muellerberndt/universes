"""Publish the static candidate table from data/candidates.json.

Run python tools/candidate_table.py after editing the evidence.
Use --check to detect stale output or mismatched counts.
"""

from hashlib import sha256
from html import escape
from pathlib import Path
import argparse
import json
import re
from download import PIN
import measurement_checks

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
START = "<!-- BEGIN candidate_table.py -->"
END = "<!-- END candidate_table.py -->"


def load(name):
    return json.loads((DATA / (name + ".json")).read_bytes())


def receipts():
    assert sha256((DATA / "manifest.json").read_bytes()).hexdigest() == PIN
    screen = load("candidate-tests")
    assert screen["manifestSha256"] == PIN
    tracks = screen["tracks"]
    expected = [t for t in load("recurrence")["tracks"] if t["one"]]
    assert len(tracks) == len(expected) == 189
    for a, b in zip(tracks, expected, strict=True):
        assert all(
            a[k] == b[k] for k in ("level", "seed", "loop", "first", "last", "w")
        )
        assert [x["v"] for x in a["readings"]] == list(range(a["first"], a["last"] + 1))
        for k in ["fresh", "newToLoop"]:
            assert (k in a["checks"]) == all(x[k] == a["w"] for x in a["readings"])
    readings = [x for t in tracks for x in t["readings"]]
    assert len(readings) == 384
    assert sum(x["triangles"] for x in readings) == 7500 and not any(
        x["undecided"] for x in readings
    )
    assert [sum(k in t["checks"] for t in tracks) for k in ["fresh", "newToLoop"]] == [
        16,
        24,
    ]
    both = [t for t in tracks if len(t["checks"]) == 2]
    assert [(x["level"], x["loop"]) for x in both] == [(2, 86), (3, 55), (3, 87)]
    assert all(any(c["sideDegrees"][0]) for t in both for c in t["checks"].values())
    assert screen["central"]["determinant"] == -8192
    probe = load("probe-control")
    reversal = probe["comparisons"]["1 to -1"]
    assert probe["nativeRuns"] == 12 and probe["probeRepliesPerRun"] == 45
    assert reversal["booksChanged"] == 60 and reversal["snapshots"] == 90
    assert reversal["relayPredictionErrors"] == 0 and not reversal["probeOwnChanged"]
    assert len(probe["comparisons"]["0 to probe"]["probeOwnChanged"]) == 3


def link(label, url):
    external = url.startswith("https://")
    assert external or url.startswith(("./", "#", "3d.html", "atlas.html", "data/"))
    attrs = (
        ' target="_blank" rel="noopener noreferrer" title="Opens in a new tab" aria-describedby="new-tab"'
        if external
        else ""
    )
    suffix = ' <span aria-hidden="true">↗</span>' if external else ""
    return f'<a href="{escape(url)}"{attrs}>{escape(label)}{suffix}</a>'


def scorecard(item, questions, observations):
    tests = item["tests"]
    assert len(tests) == len(questions) == 5 and all(tests)
    passes = item["passes"]
    controls = item["controls"]
    assert set(passes).isdisjoint(controls)
    assert (set(passes) | set(controls)) <= set("01234")
    # Each credited question must cite a distinct design on the same carrier.
    assert len({m["design"] for m in passes.values()}) == len(passes)
    assert len({m["carrier"] for m in passes.values()}) <= 1
    rows = []
    cells = []
    for i, (label, test) in enumerate(zip(questions, tests, strict=True)):
        k = str(i)
        note = ""
        if k in passes:
            evidence = passes[k]
            assert all(
                evidence[f]
                for f in ("design", "carrier", "result", "receipt", "alternative")
            )
            state = "pass"
            title = "Passed"
            note = link(evidence["result"], evidence["receipt"])
        elif k in controls:
            state = "control"
            title = "Indirect"
            name, result, url = observations[controls[k]]
            note = link(name, url) + " · " + escape(result)
        else:
            state = "pending"
            title = "Open"
        cells.append(f'<i class="{state}" title="{label} · {title}"></i>')
        caption = f"<small>{note}</small>" if note else ""
        rows.append(
            f'<li><div>{escape(label)}<span class="{state}">{title}</span></div><div>{escape(test)}{caption}</div></li>'
        )
    score = f'<span class="marks" aria-hidden="true">{"".join(cells)}</span><b>{len(passes)}<span>/5</span></b>'
    return score, "\n".join(rows)


def render(data):
    items = [p for f in data["families"] for p in f["entries"]]
    lookup = {p["id"]: p for p in items}
    assert len(items) == len(lookup) == 30
    assert sum("partner" in p for p in items) == 26
    rows = []
    for f in data["families"]:
        title = escape(f["name"])
        rows.append(
            f'<tbody class="{f["tone"]}" data-family="{title}"><tr class="family"><th scope="rowgroup" colspan="5">{title}</th></tr>'
        )
        for p in f["entries"]:
            key = p["id"]
            symbol = p["symbol"]
            assert re.fullmatch("[a-z-]+", key) and re.fullmatch(
                r"[^<>]+(?:<sub>[eμτ]</sub>)?", symbol
            )
            name = escape(p["name"])
            if "partner" in p:
                other = lookup[p["partner"]]
                assert other["partner"] == key
                assert {
                    "0": "0",
                    "+1": "−1",
                    "−1": "+1",
                    "+⅔": "−⅔",
                    "−⅔": "+⅔",
                    "+⅓": "−⅓",
                    "−⅓": "+⅓",
                }[p["charge"]] == other["charge"]
                partner = link(other["name"], "#" + other["id"])
                conjugate = f"Conjugate · {partner}"
            else:
                conjugate = escape(p["conjugation"])
            score, checks = scorecard(p, data["questions"], data["observations"])
            sources = " ".join(link(*item) for item in p["links"])
            rows.append(f"""<tr class="particle" id="{key}">
<th scope="row"><a class="inspect" href="#{key}" aria-controls="tests-{key}"><span class="glyph" aria-hidden="true">{symbol}</span><span>{name}</span></a></th>
<td class="charge">{escape(p["charge"])}</td>
<td class="proposal">{escape(p["proposal"])}</td>
<td class="next">{escape(p["next"])}</td>
<td><span class="score">{score}<i class="chevron" aria-hidden="true"></i></span></td>
</tr>
<tr class="sheet" id="tests-{key}"><td colspan="5">
<div class="inside">
<div class="origin">
<div class="tag">{escape(p["branch"])}</div>
<p class="quantum">Q/e = {escape(p["charge"])} · Spin {escape(p["spin"])} · Colour {escape(p["colour"])}</p>
<h3>OPH hypothesis</h3><p>{escape(p["hypothesis"])}</p>
<h3>Janus records</h3><p>{escape(p["record"])}</p>
<p class="partner">{conjugate}</p>
<nav aria-label="{name} sources">{sources}</nav>
</div>
<ol aria-label="{name} evidence tests">{checks}</ol>
</div></td></tr>""")
        rows.append("</tbody>")
    return "\n".join(rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if not __debug__:
        raise ValueError("Keep assertions enabled")
    receipts()
    measurement_checks.verify()
    target = ROOT / "standard-model.html"
    old = target.read_text()
    assert old.count(START) == old.count(END) == 1
    new = (
        old.split(START)[0]
        + START
        + "\n"
        + render(load("candidates"))
        + "\n"
        + END
        + old.split(END)[1]
    )
    start = "<!-- BEGIN paths -->"
    end = "<!-- END paths -->"
    assert new.count(start) == new.count(end) == 1
    new = (
        new.split(start)[0]
        + start
        + "\n"
        + measurement_checks.cards()
        + "\n"
        + end
        + new.split(end)[1]
    )
    if args.check:
        if old != new:
            raise SystemExit("Rebuild with python tools/candidate_table.py")
        print("30 entries, 150 questions, controls and scorecards verified.")
    else:
        target.write_text(new)


if __name__ == "__main__":
    main()
