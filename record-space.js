"use strict";

(() => {
  const workshop = document.getElementById("nine-lamps");
  const data = window.OPH_NINE_LAMPS;
  if (!workshop || !data) return;
  const byId = id => document.getElementById(id);
  const paths = ["A", "B", "C"];
  let mask = 1 | 8 | 64;
  let revealed = false;
  const lamps = [];

  function addLamps() {
    for (const [path, name] of paths.entries()) {
      const row = document.createElement("div");
      row.className = "nine-lamp-row";
      row.innerHTML = "<b>Path " + name + "</b>";
      for (let beat = 0; beat < 3; beat++) {
        const i = 3 * path + beat;
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = name + (beat + 1);
        b.setAttribute("aria-label", "Path " + name + ", lamp " + (beat + 1));
        b.addEventListener("click", () => {
          mask ^= 1 << i;
          cover();
        });
        row.appendChild(b);
        lamps.push(b);
      }
      byId("nine-lamp-switches").appendChild(row);
    }
  }

  // Predict from just the empty run, individual lamps and pairs. Keep all the
  // measured counts for the later reveal, including when this prediction fails.
  function forecast(book, column, on) {
    const dark = book[0][column];
    let marks = dark;
    for (const [k, i] of on.entries()) {
      const a = 1 << i;
      marks += book[a][column] - dark;
      for (const j of on.slice(0, k)) {
        const b = 1 << j;
        marks += book[a | b][column] - book[a][column] - book[b][column] + dark;
      }
    }
    return marks;
  }

  function render() {
    const question = Number(byId("nine-question").value);
    const panel = Number(byId("nine-counter").value);
    const on = [];
    lamps.forEach((button, i) => {
      const lit = Boolean(mask & (1 << i));
      button.setAttribute("aria-pressed", String(lit));
      if (lit) on.push(i);
    });
    const reserved = on.length > 2;
    const terrain = reserved ? "Held back. The forecast has to come from the solos and duets." :
      "Calibration. These readings teach Ada the solos and duets.";
    byId("nine-status").textContent = on.length + (on.length === 1 ? " lamp lit. " : " lamps lit. ") + terrain;
    const reveal = byId("nine-reveal");
    reveal.setAttribute("aria-expanded", String(revealed));
    reveal.textContent = revealed ? "Cover the readings" : "Open Ada and Bea’s notebooks";

    for (const [level, suffix] of [[4, "small"], [202, "large"]]) {
      const book = data.counts[data.levels[level].tableForCounter[panel]];
      const exits = paths.map((name, i) => {
        const column = 3 * question + i;
        return {name, predicted: forecast(book, column, on), observed: book[mask][column]};
      });
      // Fix the scale from the prediction until the opening. A hidden reading
      // must never leak through the height of a bar or the apparent axis.
      const scale = Math.max(1, ...exits.map(v => Math.max(v.predicted, revealed ? v.observed : 0)));
      byId("nine-" + suffix).innerHTML = exits.map(v => {
        const mark = revealed ? v.observed : v.predicted;
        const compare = "Forecast " + v.predicted + (revealed ? " · Recorded " + v.observed : "");
        return '<div class="nine-meter"><b>Exit ' + v.name + '</b><i aria-hidden="true"><em style="width:' +
          (100 * Math.max(0, mark) / scale) + '%"></em></i><span>' + compare + '</span></div>';
      }).join("");
    }
  }

  function cover() {
    revealed = false;
    render();
  }

  function renderOrder() {
    const setting = Number(byId("nine-reference").value);
    for (const [level, suffix] of [[4, "small"], [202, "large"]]) {
      const orders = data.levels[level].orderedFilters;
      byId("nine-loop-" + suffix).innerHTML = [
        ["Red then blue", orders["0/1"][setting]],
        ["Blue then red", orders["1/0"][setting]]
      ].map(([name, n]) => '<p class="nine-loop-row"><span>' + name + '</span><b>' +
        n + ' clicks</b></p>').join("");
    }
  }

  const envelopes = Array.from(workshop.querySelectorAll("[data-envelope]"));
  function openEnvelope(m) {
    envelopes.forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.envelope) === m)));
    for (const [level, suffix] of [[4, "small"], [202, "large"]]) {
      const rows = data.counts[data.levels[level].tableForCounter[0]];
      const exits = rows[m].slice(3, 6);
      const total = exits.reduce((a, b) => a + b, 0);
      byId("nine-trine-" + suffix).innerHTML = exits.map((n, i) =>
        '<div class="nine-meter"><b>Exit ' + paths[i] + '</b><i aria-hidden="true"><em style="width:' +
        (100 * n / total) + '%"></em></i><span>' + n + ' of ' + total + ' clicks</span></div>').join("");
    }
  }
  envelopes.forEach(b => b.addEventListener("click", () => openEnvelope(Number(b.dataset.envelope))));
  openEnvelope(9);

  let heard = 0;
  function renderClicks() {
    const total = data.levels[4].clicks.labels.length;
    for (const [level, suffix] of [[4, "small"], [202, "large"]]) {
      const source = data.levels[level].clicks;
      const page = source.labels.slice(0, heard);
      const local = home => Array.from(page).filter((_, i) => source.holders[i] === home)
        .map(label => paths[Number(label)]).join(" ");
      byId("nine-book-" + suffix).innerHTML = [["Ada", 0], ["Bea", 3]].map(([name, home]) =>
        '<p class="nine-book-row"><b>' + name + '</b> <samp>' +
        (local(home) || "Waiting…") + '</samp></p>').join("");
    }
    byId("nine-next").disabled = heard === total;
    byId("nine-restart").disabled = heard === 0;
    let reading = "Click " + heard + " of " + total + ".";
    if (heard) {
      const c = data.levels[4].clicks;
      reading += " Exit " + paths[Number(c.labels[heard - 1])] + ". " +
        (c.holders[heard - 1] === 0 ? "Ada" : "Bea") + " holds the token.";
    }
    if (heard === total) reading += " Each reader recorded one A, one B and four C clicks. " +
      "Counting the wrap to the next sweep, nine of twelve neighbouring clicks agree.";
    byId("nine-event-status").textContent = reading;
  }
  byId("nine-next").addEventListener("click", () => { heard++; renderClicks(); });
  byId("nine-restart").addEventListener("click", () => { heard = 0; renderClicks(); });
  renderClicks();

  addLamps();
  byId("nine-question").addEventListener("change", cover);
  byId("nine-counter").addEventListener("change", cover);
  byId("nine-reveal").addEventListener("click", () => { revealed = !revealed; render(); });
  byId("nine-reference").addEventListener("change", renderOrder);
  render();
  renderOrder();
})();
