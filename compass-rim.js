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
