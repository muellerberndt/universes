"use strict";

(() => {
  const data = window.OPHObserverDoors;
  const get = id => document.getElementById(id);
  const level = get("door-level");
  if (!data || !level) return;

  // The same button advances each book to its own next visible boundary crossing.
  // Neither the walk's interior steps nor a shared time coordinate are displayed.
  let cursor = 0;
  const number = new Intl.NumberFormat("en");
  const element = (tag, content) => {
    const node = document.createElement(tag);
    node.textContent = content;
    return node;
  };
  function drawDoors(id, record) {
    const moves = record.moves.slice(0, cursor);
    let inside = 0, highest = 0, collected = 0;
    for (const move of moves) {
      if (move === "i") inside += 1;
      if (move === "o") inside -= 1;
      if (move === "h") collected += 1;
      highest = Math.max(highest, inside);
    }
    const board = element("dl", "");
    board.className = "door-register";
    for (const [name, value] of [["Bea’s stars", highest], ["Ada’s deliveries", collected]]) {
      board.append(element("dt", name), element("dd", value));
    }
    const ended = moves.length === record.moves.length;
    const last = {i:"Entered the neighbourhood.", o:"Left the neighbourhood.", h:"Arrived at Ada’s door."};
    const status = !moves.length ? "Both books are open." : last[moves.at(-1)];
    const note = ended ? (highest === collected ? "Every star has a delivery receipt." :
      "The third counter found an empty home. The sender is still waiting for Ada’s receipt.") : status;
    get(id).replaceChildren(board, element("p", note));
  }
  function paintDoors() {
    const small = data.doors[level.value], patch = data.doors["202"];
    const end = Math.max(small.moves.length, patch.moves.length);
    const sample = data.modular[level.value];
    get("modular-level").textContent = "Level " + level.value + " · full sphere";
    get("modular-small").textContent = "This book has " + sample.portCounts.join(", ") +
      " arrivals at the three doors. With the calibrated detector, the second phase hand should turn " +
      sample.secondAngleDegrees.toFixed(1) + "° during the first hand’s 120° turn. This is a prediction for this cohort.";
    get("door-name").textContent = "Level " + level.value + " · full sphere";
    drawDoors("door-small", small);
    drawDoors("door-big", patch);
    get("door-next").disabled = get("door-end").disabled = cursor >= end;
    get("door-reset").disabled = cursor === 0;
    get("door-status").textContent = cursor >= end
      ? "The full Level " + level.value + " run took " + number.format(small.transfers) +
        " transfers. The patch run took 889. Each board shows crossings at its own doors. These preparations have different stocks of counters."
      : "Each press advances one recorded crossing on each board that still has one. The two screens keep separate time.";
  }
  level.addEventListener("change", () => { cursor = 0; paintDoors(); });
  get("door-next").addEventListener("click", () => { cursor += 1; paintDoors(); });
  get("door-reset").addEventListener("click", () => { cursor = 0; paintDoors(); });
  get("door-end").addEventListener("click", () => {
    cursor = Math.max(data.doors[level.value].moves.length, data.doors["202"].moves.length);
    paintDoors();
  });
  paintDoors();

  function bar(label, caption, left, size) {
    const row = element("div", "");
    row.className = "ring-bar door-bar";
    const track = element("span", "");
    track.className = "ring-track";
    const fill = element("i", "");
    fill.style.marginLeft = left + "%";
    fill.style.width = size + "%";
    track.append(fill);
    row.append(element("span", label), element("strong", caption), track);
    return row;
  }
  const radius = get("orbit-radius");
  for (const [i, r] of data.clock.rings.entries()) {
    radius.add(new Option(r.outerKpc.toFixed(2) + " kpc", i));
  }
  radius.selectedIndex = radius.options.length - 1;
  function paintOrbit() {
    const r = data.clock.rings[radius.selectedIndex];
    const gain = r.clockGainMsPerInnerDay, light = r.gasAndStarsForecastMsPerDay;
    get("orbit-bars").replaceChildren(bar("From motion", gain.toFixed(3) + " ms", 0, 100*gain/3.1),
      bar("From gas and stars", light.toFixed(3) + " ms", 0, 100*light/3.1));
    const [a,b] = r.shapeEnvelopeMsPerDay;
    get("orbit-shape").textContent = radius.selectedIndex === 0
      ? "Both clocks are at the starting radius. Their predicted rate difference is zero."
      : "Allow the speed between each pair of rings to stay anywhere between their two measured speeds. The clock gain could then be " +
        a.toFixed(3) + "–" + b.toFixed(3) + " milliseconds per inner day, before measurement errors.";
  }
  radius.addEventListener("change", paintOrbit);
  paintOrbit();

  const reveal = get("radar-reveal");
  let shown = false;
  const fixed = n => n.toFixed(1);
  function radarPlot(id, record) {
    const interval = (label, pair) => bar(label, fixed(pair[0]) + "–" + fixed(pair[1]),
      100*pair[0]/250, 100*(pair[1]-pair[0])/250);
    const measured = shown ? interval("Timed range", record.observed) : bar("Timed range", "Sealed", 0, 0);
    get(id).replaceChildren(interval("Map forecast", record.predicted), measured,
      element("p", "Both tracks run from 0 to 250 of Ada’s radar units."));
  }
  function paintRadar() {
    radarPlot("radar-small", data.radar["4"]);
    radarPlot("radar-big", data.radar["202"]);
    reveal.textContent = shown ? "Seal the return" : "Unseal the return";
    reveal.setAttribute("aria-expanded", String(shown));
  }
  reveal.addEventListener("click", () => { shown = !shown; paintRadar(); });
  paintRadar();
})();
