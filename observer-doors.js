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
    get("modular-small").textContent = "Door counts for Ada’s 60 deliveries: " + sample.portCounts.join(", ") +
      ". The pointer for doors 3 and 2 should then turn " +
      sample.secondAngleDegrees.toFixed(1) + "° while the pointer for doors 1 and 2 turns 120°, a third of a circle. This is a forecast for this batch of deliveries.";
    get("door-name").textContent = "Level " + level.value + " · full sphere";
    drawDoors("door-small", small);
    drawDoors("door-big", patch);
    get("door-next").disabled = get("door-end").disabled = cursor >= end;
    get("door-reset").disabled = cursor === 0;
    get("door-status").textContent = cursor >= end
      ? "The full Level " + level.value + " run took " + number.format(small.transfers) +
        " payments between homes. The patch run released 3 counters and took 889 payments. Each board shows only the crossings at its own doors. The two holographic screens started with different stocks of counters, so their totals cannot be compared."
      : "Each press shows the next line in each book that still has one. A press is no unit of time: the two holographic screens keep separate books.";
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
      ? "Both clocks sit at the innermost ring, so neither gains on the other."
      : "Astronomers measured speeds only at the rings. If the speed between two rings can be anything between their two measured values, the gain lies in the range " +
        a.toFixed(3) + "–" + b.toFixed(3) + " milliseconds per day of the inner clock. Measurement errors come on top.";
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

  // Rows are the four detector bases in modular_transfer/native-control.json
  // and receipts.json, in the order in which the apparatus labels them.
  const questions = [
    {name:"First mixer", mounted:[3,3,3], coherent:[3,1,1], starred:1},
    {name:"Second mixer", mounted:[3,3,3], coherent:[1,3,1], starred:2},
    {name:"Third mixer", mounted:[3,3,3], coherent:[1,1,3], starred:0},
    {name:"Straight paths", mounted:[6,3,0], coherent:[4,1,0], starred:2}
  ];
  const bright = document.createElement("details");
  bright.id = "bright-switch";
  bright.innerHTML = `
    <summary>Can one lamp show whether a switch lets paths interfere?</summary>
    <p class="kid-box"><b>Short answer.</b> It could. The switch we mounted is an ordinary one made of two dials, and its lamp lit in 9 of 9 settings. A switch that lets paths interfere would light it in 5 of 9. No holographic screen has produced that second switch. Its numbers here are calculated.</p>
    <p>Two switches pass the same simple test. Send a signal down one path at a time, and both steer it to the right exit. Does a switch also keep paths together, so that they can add up or cancel? Bea sends three paths into it at once and watches a lamp where they meet.</p>
    <button id="bright-page" type="button" aria-expanded="false" aria-controls="bright-questions">Open Bea’s bright-lamp record</button>
    <div id="bright-questions" hidden>
      <p><b>The lamp lit.</b> Bea seals that entry. Only now does she choose how the second detector will mix its paths. One of three exits lights, and Ada gets a copy of the answer. Choose Bea’s question.</p>
      <label class="orbit-radius">Bea’s question <select id="bright-choice"></select></label>
      <div class="ring-grid">
        <section><h4>Level 4 and Level 202 OPH Universe</h4><p>We mounted a switch that steers signals with two ordinary dials. On both holographic screens the lamp lit for all nine settings of the dials. The bars count which exit lit.</p><div id="bright-mounted"></div></section>
        <section><h4>An interfering switch (calculated)</h4><p>This is the part that would let Ada build more quantum clocks. With it the lamp should light 5 times in 9. The bars give the calculated chances among those bright entries. No home has made such a switch.</p><div id="bright-coherent"></div></section>
        <section class="clock-earth"><h4>Our universe</h4><p>In a laboratory, one particle of light controlled a swap between two others. The researchers checked where each input went and then tested whether a mix of paths kept its quantum pattern. They had two choices for each particle. Bea has three.</p><p><a href="https://www.nature.com/articles/srep45353">Read the experiment by Ono and colleagues</a></p></section>
      </div>
      <p><b>Why the stars?</b> For each question we starred one exit. We chose the stars from the theory, so that the two kinds of switch come out as far apart as possible. Imagine 100 bright entries for each of the four questions. A two-dial switch gives at least 100 starred exits among those 400, whatever the odds on its dials. An interfering switch gives 60. Fewer than 100 would be a sign of something dials cannot do. The test only counts if nothing inside the switch can steer which question Bea picks. It gives Ada a way to check whether a future rule supplies the missing switch.</p>
      <p id="bright-reading" aria-live="polite"></p>
    </div>`;
  get("modular-dials").append(bright);
  const choice = get("bright-choice");
  for (const question of questions) choice.add(new Option(question.name));
  function paintBright() {
    const q = questions[choice.selectedIndex];
    const draw = (id, weights, total) => get(id).replaceChildren(...weights.map((weight, exit) =>
      bar("Exit " + exit + (exit === q.starred ? " ★" : ""), weight + " in " + total, 0, 100*weight/total)));
    draw("bright-mounted", q.mounted, 9);
    draw("bright-coherent", q.coherent, 5);
    get("bright-reading").textContent = q.name + " · starred exit " + q.starred + ". The two-dial switch gives " +
      q.mounted[q.starred] + " in 9. An interfering switch would give " + q.coherent[q.starred] + " in 5.";
  }
  choice.addEventListener("change", paintBright);
  const page = get("bright-page"), readings = get("bright-questions");
  page.addEventListener("click", () => {
    readings.hidden = !readings.hidden;
    page.setAttribute("aria-expanded", String(!readings.hidden));
    page.textContent = readings.hidden ? "Open Bea’s bright-lamp record" : "Close Bea’s bright-lamp record";
  });
  paintBright();
})();
