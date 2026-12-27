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
    return `<svg viewBox="0 0 225 98" width="100%" style="display:block;max-width:23rem" role="img" aria-label="${homes.length} links in a closed trip. The returned dial reads ${labels[peak]}."><polyline points="${ring} ${xy[0].join(",")}" fill="none" stroke="${ink}" stroke-width="2"/>${dots}<g font-family="system-ui,sans-serif" font-size="10" fill="#354853">${dial}<text x="50" y="91" text-anchor="middle">${homes.length} links</text><text x="164" y="91" text-anchor="middle">Returned dial</text></g></svg>`;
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
        `<strong>${["Back where it started", "One stop on", "One stop back"][peak]}</strong><p>The detector counted ${counts.join(" · ")} clicks at the three settings.</p>`;
    }
    if (coupling.value === "plain") {
      verdict.textContent = "Carried unchanged, the dial came back as it left on every trip. Nothing lined it up, so nothing could turn it.";
    } else if (circuit.value === "rim") {
      verdict.textContent = "The big trip goes round one five-home corner and two six-home corners, so the dial comes back one stop on: 1 + 0 + 0. That forecast could not have failed. The big trip is the three small trips joined together, and every link they share is crossed once in each direction, which cancels.";
    } else if (circuit.value === "five") {
      verdict.textContent = "Five homes, one stop. Go round the other way and the dial comes back one stop the other way.";
    } else {
      verdict.textContent = "Six homes bring the dial back to where it started, in either direction.";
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
    counter: "We placed one extra counter at home 1 three times on the same starting arrangement. The second one set off towards home 12, and that is the one shown. The dashed line is where straight on would be. No home has a door there, so every payment turns the path by 60° or sends it back. Home 12’s hand chose the way: three earlier payments had left it pointing at home 6. The third counter came back to home 1 by way of home 3. In home 1’s payment book its leaving and its return are neighbouring lines. With one counter on the move and every other home at rest, nothing else can be written in between, so the book cannot say how long the trip took.",
    pilot: "This stopwatch is part of the kit and sits at home 1. Its flash went to home 12 and back over the same link. The kit charges 64 marks for a link. It adds a wait of 32 at a door that has been paid through an odd number of times, which happened on the way back. So the stopwatch read 160, and 128 of that is two links at 64 each. Both maps were drawn to agree with the 128.",
    clocks: "Nothing on the holographic screen falls yet. This is a sum on paper. Take two maps of space that both give the 128-mark echo: a flat one, and a curved one from Einstein’s theory with a heavy ball in the middle whose weight we picked. Let go of both clocks at rest and start them at zero. At its own mark 128, home 1 flashes at home 12, which bounces the flash straight back. On the flat map the echo takes 128 marks. On the curved map both clocks have fallen inwards and it takes 106.48. A different weight would give a different number. Telling the maps apart needs clocks that travel with something falling freely, and the one rule has not produced one."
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
        '<path d="M112 70H205" stroke="#87949a" stroke-dasharray="4 4"/><text x="176" y="96">no door this way</text>' +
        '<text x="137" y="59">60°</text>' + station(22,70,"1",93) + station(112,70,"12",93) + station(145,13,"6",37);
      return art(diagram,"The recorded counter went from 1 to 12 to 6 and turned at 12.",color) +
        '<strong>Home 12 paid it on to home 6</strong><p>Home 12’s payment book has the arrival from home 1 on line ' + arrival[1] +
        ' and the payment to home 6 on line ' + departure[1] + '. The counter came to rest after ' + row.payments + ' payments.</p>';
    }
    if (mode === "pilot") {
      const [out, back] = row.pilot.legs;
      const diagram = '<path d="M30 51H202M196 47L202 51L196 55M202 66H30M36 62L30 66L36 70" fill="none" stroke="INK" stroke-width="2"/>' +
        '<text x="116" y="35">out ' + out.interval + '</text><text x="116" y="90">back ' + back.interval + '</text>' +
        station(26,58,"1",81) + station(207,58,"12",81);
      return art(diagram,"Stationary pulse times for each leg.",color) +
        '<strong>' + row.pilot.correctedRoundtrip + ' marks for two links</strong><p>The stopwatch at home 1 read ' +
        (out.interval+back.interval) + ' marks. The extra 32 are a wait on the way back.</p>';
    }
    const [flat, curved] = forecast.returnIntervals;
    const chart = '<text x="5" y="20" style="text-anchor:start">Flat map</text><rect x="5" y="28" width="210" height="9" fill="INK"/>' +
      '<text x="214" y="20" style="text-anchor:end">' + flat + '</text><text x="5" y="61" style="text-anchor:start">Curved map</text>' +
      '<rect x="5" y="69" width="' + (210*curved/flat) + '" height="9" fill="INK" opacity=".7"/><text x="214" y="61" style="text-anchor:end">' +
      curved.toFixed(2) + '</text><text x="111" y="98">marks from sending to return</text>';
    return art(chart,"Two sums for a falling clock: 128 and 106.48 marks.",color) +
      '<strong>Two sums for home 1</strong><p>When the echo returns, its clock would read ' + forecast.returnsClock1[0] + ' on the flat map and ' +
      forecast.returnsClock1[1].toFixed(2) + ' on the curved one.</p>';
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
