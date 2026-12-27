(() => {
  "use strict";

  const panel = document.getElementById("angular-prediction");
  const data = window.OPH_ANGULAR_PREDICTION;
  if (!panel || !data) return;

  const clues = panel.querySelector("#angular-clues");
  const choice = panel.querySelector("#angular-choice");
  const verdict = panel.querySelector("#angular-verdict");
  const reveal = panel.querySelector("#angular-reveal");
  const readings = panel.querySelector("#angular-readings");
  const number = new Intl.NumberFormat("en-US");
  const angle = degrees => degrees + "°";

  function element(tag, text, style) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (style) node.className = style;
    return node;
  }

  for (const pair of data.calibrationPairs) {
    const card = element("section", undefined, "angular-clue");
    card.append(
      element("h4", angle(pair.first.degrees) + " against " + angle(pair.second.degrees)),
      element("strong", angle(pair.forecastBrighterDegrees) + " was brighter"),
      element("p", number.format(pair.first.hz) + " vs " + number.format(pair.second.hz) + " pairs/s")
    );
    clues.append(card);
  }

  for (const [index, pair] of data.examples.entries()) {
    const repeated = data.examples.filter(other => other.first.degrees === pair.first.degrees);
    const exposure = repeated.length > 1 ? " · exposure " + (repeated.indexOf(pair) + 1) : "";
    choice.add(new Option(angle(pair.first.degrees) + " vs " + angle(pair.second.degrees) + exposure, index));
  }

  // Keep one scale across every pair so a reader can compare separate settings.
  const scale = 18000;
  function rateRow(record) {
    const row = element("div", undefined, "angular-rate");
    const track = element("span", undefined, "angular-track");
    track.setAttribute("aria-hidden", "true");
    const bar = element("span");
    bar.style.width = (100 * record.hz / scale) + "%";
    track.append(bar);
    row.append(element("b", angle(record.degrees)), track, element("span", number.format(record.hz)));
    return row;
  }

  function showReadings(visible) {
    readings.hidden = !visible;
    reveal.setAttribute("aria-expanded", String(visible));
    reveal.textContent = visible ? "Hide the readings" : "Reveal the readings";
  }

  function changePair() {
    const pair = data.examples[Number(choice.value)];
    verdict.textContent = angle(pair.forecastBrighterDegrees) + " will be brighter.";
    readings.replaceChildren(
      element("p", "Coincident pairs per second"),
      rateRow(pair.first),
      rateRow(pair.second)
    );
    showReadings(false);
  }

  choice.addEventListener("change", changePair);
  reveal.addEventListener("click", () => showReadings(readings.hidden));
  changePair();
  panel.querySelector(".angular-test").hidden = false;
})();
