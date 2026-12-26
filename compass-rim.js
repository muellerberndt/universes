"use strict";

(() => {
  const pane = document.getElementById("compass-rim");
  const examples = window.compassRimData;
  if (!pane || !examples) return;
  const circuit = pane.querySelector("#compass-circuit");
  const coupling = pane.querySelector("#compass-coupling");
  const flip = pane.querySelector("#compass-reverse");
  const verdict = pane.querySelector("#compass-verdict");
  let reverse = false;

  function drawCircuit(row, route, peak) {
    const ink = row.level === 4 ? "#086f66" : "#694ba1";
    const homes = route.homes;
    const step = 2 * Math.PI / homes.length;
    const xy = homes.map((_, i) => [48 + 31 * Math.cos(i * step), 41 + 31 * Math.sin(i * step)]);
    const ring = xy.map(point => point.join(",")).join(" ");
    const dots = xy.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i ? 2.6 : 4.2}" fill="${i ? ink : "#cf712b"}"/>`).join("");
    const labels = ["start", "+1", "−1"];
    const dial = labels.map((label, i) => {
      const rad = (i / 3 - 1 / 4) * 2 * Math.PI;
      const x = 164 + 24 * Math.cos(rad), y = 41 + 24 * Math.sin(rad);
      const hand = i === peak ? `<path d="M164 41L${x} ${y}" stroke="${ink}" stroke-width="3.5"/>` : "";
      return `${hand}<circle cx="${x}" cy="${y}" r="4" fill="${i === peak ? ink : "#bac0c6"}"/>
        <text x="${x + (i === 1 ? 11 : i === 2 ? -12 : 0)}" y="${y + (i ? 15 : -5)}" text-anchor="middle">${label}</text>`;
    }).join("");
    return `<svg viewBox="0 0 225 98" width="100%" style="display:block;max-width:23rem" role="img" aria-label="${homes.length} contacts in a closed trip. The returned pointer reads ${labels[peak]}."><polyline points="${ring} ${xy[0].join(",")}" fill="none" stroke="${ink}" stroke-width="2"/>${dots}<g font-family="system-ui,sans-serif" font-size="10" fill="#354853">${dial}<text x="50" y="91" text-anchor="middle">${homes.length} contacts</text><text x="164" y="91" text-anchor="middle">Returned dial</text></g></svg>`;
  }

  function render() {
    flip.setAttribute("aria-pressed", String(reverse));
    flip.textContent = reverse ? "Return to forward trip" : "Reverse the trip";
    for (const example of examples) {
      const track = example.loops[circuit.value];
      const counts = track.settings[coupling.value + (reverse ? "Back" : "Out")];
      const peak = counts.indexOf(8);
      const element = pane.querySelector(`[data-compass-level="${example.level}"]`);
      element.innerHTML = drawCircuit(example, track, peak) +
        `<strong>${["Same position", "One stop forward", "One stop back"][peak]}</strong><p>The counter read ${counts.join(" · ")} at the three settings.</p>`;
    }
    if (coupling.value === "plain") {
      verdict.textContent = "Both observers got the starting dial back on every route when the relays carried its message unchanged.";
    } else if (circuit.value === "rim") {
      verdict.textContent = "Before the 11-contact trip, both observers used the three smaller loops to predict which setting would win. The large loop contains one five-sided ring and two six-sided rings. Only the five-sided ring contributes a turn.";
    } else if (circuit.value === "five") {
      verdict.textContent = "The five-sided loop shifts the dial by one stop. Reverse the route and the shift reverses too.";
    } else {
      verdict.textContent = "Six contact changes bring the dial back to its starting position, in either direction.";
    }
  }
  flip.addEventListener("click", () => { reverse = !reverse; render(); });
  circuit.addEventListener("change", render);
  coupling.addEventListener("change", render);
  render();
})();

(() => {
  const panel = document.getElementById("free-clock-trip");
  const results = window.freeClockTest;
  if (!panel || !results) return;
  const choice = panel.querySelector("#free-clock-mode");
  const forecast = results.assumedFreeClockExperiment;
  const explain = {
    counter: "This was the second of three releases on the same starting arrangement. At home 12 the two doors were 120° apart on the mounted ruler. If those doors point along the path, the arriving counter turned 60°. A third counter did return to home 1, via home 3. The first entry after its departure was its return.",
    pilot: "This clock belongs to a supplied instrument at home 1. Its message went to home 12 and back along the same contact. The return included a 32-mark wait at the relay. Both maps reproduce the corrected 128 marks on the stationary clock.",
    clocks: "Imagine taking both clocks off their supports while they are at rest and starting them at zero. At its own mark 128, home 1 sends light directly to home 12, which reflects it immediately. The two maps agree on the original echo and disagree on this one. The screen experiment still needs clocks that move with those observers and a direct light signal."
  };
  function art(body, alt, color) {
    return '<svg viewBox="0 0 240 108" role="img" width="100%" style="display:block;max-width:23rem" aria-label="' + alt +
      '"><g font-family="system-ui,sans-serif" font-size="12" fill="#30444d" text-anchor="middle">' +
      body.replaceAll("INK", color) + '</g></svg>';
  }
  function station(x, y, label, ty) {
    return '<circle cx="' + x + '" cy="' + y + '" r="5" fill="INK"/><text x="' + x + '" y="' + ty + '">' + label + '</text>';
  }
  function show(row, mode) {
    const color = row.level === 4 ? "#13766d" : "#7556a4";
    if (mode === "counter") {
      const [arrival, departure] = row.incident;
      const diagram = '<path d="M22 70H112L145 13" stroke="INK" stroke-width="3" fill="none"/>' +
        '<path d="M112 70H205" stroke="#87949a" stroke-dasharray="4 4"/><text x="180" y="96">straight ahead</text>' +
        '<text x="137" y="59">60°</text>' + station(22,70,"1",93) + station(112,70,"12",93) + station(145,13,"6",37);
      return art(diagram,"The recorded counter went from 1 to 12 to 6 and turned at 12.",color) +
        '<strong>Home 12 turned the counter</strong><p>Its journal recorded arrival from home 1 at entry ' + arrival[1] +
        ' and payment to home 6 at entry ' + departure[1] + '. The counter stopped after ' + row.payments + ' payments in all.</p>';
    }
    if (mode === "pilot") {
      const [out, back] = row.pilot.legs;
      const diagram = '<path d="M30 51H202M196 47L202 51L196 55M202 66H30M36 62L30 66L36 70" fill="none" stroke="INK" stroke-width="2"/>' +
        '<text x="116" y="35">out ' + out.interval + '</text><text x="116" y="90">back ' + back.interval + '</text>' +
        station(26,58,"1",81) + station(207,58,"12",81);
      return art(diagram,"Stationary pulse times for each leg.",color) +
        '<strong>' + row.pilot.correctedRoundtrip + ' marks of travel</strong><p>Home 1’s mounted clock read ' +
        (out.interval+back.interval) + ' marks including the relay wait.</p>';
    }
    const [flat, curved] = forecast.returnIntervals;
    const chart = '<text x="5" y="20" style="text-anchor:start">Flat map</text><rect x="5" y="28" width="210" height="9" fill="INK"/>' +
      '<text x="214" y="20" style="text-anchor:end">' + flat + '</text><text x="5" y="61" style="text-anchor:start">Curved map</text>' +
      '<rect x="5" y="69" width="' + (210*curved/flat) + '" height="9" fill="INK" opacity=".7"/><text x="214" y="61" style="text-anchor:end">' +
      curved.toFixed(2) + '</text><text x="111" y="98">marks from sending to return</text>';
    return art(chart,"Conditional free-flight forecasts of 128 and 106.48 marks.",color) +
      '<strong>Two predictions for home 1</strong><p>Its own clock would read ' + forecast.returnsClock1[0] + ' at return in flat space and ' +
      forecast.returnsClock1[1].toFixed(2) + ' in one curved vacuum.</p>';
  }
  function render() {
    for (const row of results.cases) {
      panel.querySelector('[data-free-clock="' + row.level + '"]').innerHTML = show(row, choice.value);
    }
    panel.querySelector("#free-clock-explanation").textContent = explain[choice.value];
  }
  choice.addEventListener("change", render);
  render();
})();
