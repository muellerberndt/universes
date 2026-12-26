"use strict";

(() => {
  const root = document.getElementById("first-bell");
  const books = window.OPH_FIRST_BELL?.levels;
  if (!root || !books) return;
  const get = id => root.querySelector("#" + id);
  const source = get("bell-source");
  const size = get("bell-size");
  const exits = ["A", "B", "C"];
  const colours = ["#286c72", "#b65b1a", "#7354a0"];
  let stop = 0;

  function buildRows(target) {
    return exits.map(exit => {
      const line = document.createElement("div");
      line.className = "bell-row";
      const name = document.createElement("b");
      name.textContent = exit;
      const track = document.createElement("span");
      track.className = "bell-track";
      const fill = document.createElement("i");
      track.append(fill);
      const result = document.createElement("span");
      line.append(name, track, result);
      target.append(line);
      return [fill, result];
    });
  }
  const rows = ["bell-small", "bell-large", "bell-earth"].map(id => buildRows(get(id)));

  function fraction(n, d) {
    let a = n, b = d;
    while (b) [a, b] = [b, a % b];
    return (n / a) + "/" + (d / a);
  }

  function showCounts(row, counts, total, prediction) {
    counts.forEach((n, i) => {
      const [fill, result] = row[i];
      fill.style.width = (100 * n / total) + "%";
      fill.style.backgroundColor = colours[i];
      result.textContent = prediction ? fraction(n, total) : n + " of " + total;
    });
  }

  function render() {
    const entry = books["4"][source.value];
    const options = Array.from(size.options);
    for (const option of options) option.disabled = !entry.stops[option.value];
    if (!entry.stops[size.value]) size.value = "6";
    const k = Number(size.value);
    const sequence = entry.stops[size.value];
    const farSequence = books["202"][source.value].stops[size.value];
    const near = exits.map((_, i) => [...sequence].filter(exit => exit === String(i)).length);
    const far = exits.map((_, i) => [...farSequence].filter(exit => exit === String(i)).length);
    const total = entry.ready.reduce((a, b) => a + b, 0);
    showCounts(rows[0], near, k, false);
    showCounts(rows[1], far, k, false);
    showCounts(rows[2], entry.ready, total, true);
    const bands = Array.from(sequence, (id, i) =>
      colours[Number(id)] + " " + (i * 360 / k) + "deg " + ((i + 1) * 360 / k) + "deg");
    const width = 360 / k;
    get("bell-dial").style.backgroundImage =
      "repeating-conic-gradient(#fff 0deg .9deg,transparent .9deg " + width + "deg),conic-gradient(" + bands.join(",") + ")";
    get("bell-hand").style.transform = "rotate(" + ((stop + .5) * width) + "deg)";
    const a = exits[Number(sequence[stop])], b = exits[Number(farSequence[stop])];
    get("bell-now").textContent = "Stop " + (stop + 1) + " of " + k +
      (a === b ? " · Both spheres heard " + a + " first." : " · Level 4 heard " + a + "; Level 202 heard " + b + ".");
    if (source.value === "new") {
      get("bell-finding").textContent = k === 6 ?
        "The clock takes every fourth name. B sits at places 15 and 16 on the list of 24 ready gates, so six stops skip it. Try twelve stops." :
        (k === 12 ? "B rings once in twelve trials, just as its share of the ready gates predicts." :
          "B rings six times in 72 trials. Every one of the 24 ready gates gets three chances to ring first.");
    } else if (source.value === "bright") {
      get("bell-finding").textContent = "Eight gates are ready at each exit. The clock gives all three an equal share. Choose the new mix to keep the same brightness and change how the light is divided.";
    } else {
      get("bell-finding").textContent = "Two A gates, two B gates and eight C gates are ready. C gets two thirds of the first bells over a full turn.";
    }
  }
  const hands = window.OPH_FIRST_BELL.handScreens;
  const mode = get("bell-hand-mode");
  const handRows = ["bell-hand-small", "bell-hand-large", "bell-hand-earth"]
    .map(id => buildRows(get(id)));
  let launch = 0;

  function renderHands() {
    const raw = mode.value === "raw";
    const reset = mode.value === "reset";
    const lineKey = raw ? "blind377" : "ready144";
    const profile = reset ? "maximumEntropyOnAllPrivateHandStarts" : "stationary";
    const near = hands["4"].sources[source.value][lineKey];
    const far = hands["202"].sources[source.value][lineKey];
    const line = hands["4"].lines[lineKey];
    const period = line.initialHandsByPhase.length;
    const attempts = reset ? 243 : period;
    const start = reset ? launch.toString(3).padStart(5, "0") : line.initialHandsByPhase[launch];
    const oldPhase = [...start].reduce((sum, port, i) => sum + line.localDials[i][Number(port)], 0) % period;
    const newPhase = (oldPhase + 1) % period;
    const outcome = near.firstByPhase[newPhase];
    const names = { "0": "Exit A rang first.", "1": "Exit B rang first.", "2": "Exit C rang first.",
      "-": "The chosen address was quiet.", "X": "The dial pointed past the last address." };
    get("bell-hands").setAttribute("aria-label", "Starting doors " + [...start].map(port => Number(port) + 1).join(", "));
    get("bell-hands").replaceChildren(...[...start].map(port => {
      const icon = document.createElement("i");
      icon.style.setProperty("--port", (120 * Number(port)) + "deg");
      return icon;
    }));
    get("bell-hand-status").textContent = "Start " + (launch + 1) + " of " + attempts + " · " + names[outcome];
    for (const [row, trial, caption] of [[0, near, "bell-hand-small-caption"], [1, far, "bell-hand-large-caption"]]) {
      const counts = trial[profile].exits;
      const clicks = counts.reduce((a, b) => a + b, 0);
      get(caption).textContent = clicks + " first bells in " + attempts + " trials";
      showCounts(handRows[row], counts, clicks, false);
    }
    const ready = books["4"][source.value].ready;
    showCounts(handRows[2], ready, ready.reduce((a, b) => a + b, 0), true);
    const data = near[profile];
    get("bell-hand-lesson").textContent = raw ?
      "Six hands have 377 steps. Here the kit takes the address at each step without first asking whether it will ring. " +
        data.quiet + " addresses stayed quiet and 107 steps pointed beyond the 270 addresses. The bars count the trials that rang." :
      reset ? "Each hand has three doors, so five hands have 243 starting arrangements. Try each one once and some steps of the dial turn up more often than others, which shifts the shares. Compare B here with the five hands that keep turning." :
      "The five hands step through a round of 144 and then repeat. The kit reads the step and takes a ready gate from a list sorted A, B, C. Over a full round every ready gate goes first equally often, and the bells come in blocks, all the A first. As odds for Ada’s next bell these shares hold only if she starts at a step she could not have picked.";
  }

  mode.addEventListener("change", () => { launch = 0; renderHands(); });
  get("bell-deposit").addEventListener("click", () => {
    const trials = mode.value === "reset" ? 243 : mode.value === "raw" ? 377 : 144;
    launch = (launch + 1) % trials;
    renderHands();
  });
  renderHands();
  source.addEventListener("change", () => { stop = 0; launch = 0; render(); renderHands(); });
  size.addEventListener("change", () => { stop = 0; render(); });
  get("bell-next").addEventListener("click", () => { stop = (stop + 1) % Number(size.value); render(); });
  render();
})();
