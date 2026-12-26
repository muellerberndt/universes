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
      (a === b ? " · Both screens heard " + a + " first." : " · Level 4 heard " + a + "; Level 202 heard " + b + ".");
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
  source.addEventListener("change", () => { stop = 0; render(); });
  size.addEventListener("change", () => { stop = 0; render(); });
  get("bell-next").addEventListener("click", () => { stop = (stop + 1) % Number(size.value); render(); });
  render();
})();
