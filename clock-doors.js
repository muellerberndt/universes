"use strict";
(() => {
  const reports = window.OPHClockDoors;
  const select = document.getElementById("clock-doors-mark");
  if (!select || !reports) return;
  const exits = ["A", "B", "C"];

  function draw(id, histories, mark) {
    const table = document.createElement("table");
    table.setAttribute("aria-label", "Exit hits for the two arrival orders");
    const headings = table.createTHead().insertRow();
    for (const name of ["Exit", "1 then 2", "2 then 1"]) {
      const h = document.createElement("th");
      h.scope = "col";
      h.textContent = name;
      headings.append(h);
    }
    const body = table.createTBody();
    const values = histories.map(history => history.marks[mark]);
    const max = Math.max(...values.flat());
    for (const [i, exit] of exits.entries()) {
      const row = body.insertRow();
      const h = document.createElement("th");
      h.scope = "row";
      h.textContent = exit;
      row.append(h);
      for (const counts of values) {
        const bar = document.createElement("span");
        bar.textContent = counts[i];
        bar.className = "gap-count";
        bar.style.setProperty("--level", counts[i] / max);
        row.insertCell().append(bar);
      }
    }
    document.getElementById(id).replaceChildren(table);
    return values;
  }

  function render() {
    const mark = Number(select.value);
    const values = draw("clock-doors-small", reports.levels["4"].arrivals, mark);
    draw("clock-doors-202", reports.levels["202"].arrivals, mark);
    const winners = values.map(row => exits[row.indexOf(Math.max(...row))]);
    document.getElementById("clock-doors-reading").textContent =
      mark === 0 ? "All three exits start equally bright for both arrival orders." :
      mark === 3 ? "The three exits are equally bright again. Ada’s notebook still tells her which door paid second." :
      "Doors 1 then 2 made exit " + winners[0] + " brightest. Doors 2 then 1 made exit " + winners[1] +
      " brightest. Ada and Bea each counted the same hits.";
  }
  select.addEventListener("change", render);
  render();
})();

(() => {
  const panel = document.getElementById("clock-on-return");
  const data = window.OPHClockReturn;
  if (!panel || !data) return;
  const buttons = Array.from(panel.querySelectorAll("[data-return-step]"));
  const body = panel.querySelector("tbody");
  const exits = ["A", "B", "C"];

  function render(mark) {
    const readings = ["4", "202"].map(level => data.levels[level].returns[mark]);
    body.replaceChildren();
    const labels = ["Came in through", "Went out through", ...exits.map(id => "Hits at exit " + id)];
    labels.forEach((label, i) => {
      const row = body.insertRow();
      const head = document.createElement("th");
      head.scope = "row";
      head.textContent = label;
      row.append(head);
      for (const reading of readings) {
        const cell = row.insertCell();
        if (i < 2) {
          cell.textContent = "Door " + (i === 0 ? reading.in : reading.out);
        } else {
          const value = reading.hits[i - 2];
          const bar = document.createElement("span");
          bar.className = "gap-count";
          bar.style.setProperty("--level", value / Math.max(...reading.hits));
          bar.textContent = value;
          cell.append(bar);
        }
      }
    });
    buttons.forEach(button => button.setAttribute("aria-pressed", String(Number(button.dataset.returnStep) === mark)));
    panel.querySelector("[aria-live]").textContent = mark === 0
      ? "Ada’s first return looks the same in both notebooks. Both record the most hits at exit B."
      : "On the second return Ada sends through the same door in both runs. The incoming doors differ. Exit A is brightest on Level 4 and exit B on the Level 202 patch.";
  }
  buttons.forEach(button => button.addEventListener("click", () => render(Number(button.dataset.returnStep))));
  render(1);
})();
