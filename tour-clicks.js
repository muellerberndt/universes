"use strict";
(() => {
  const root = document.getElementById("tour-clicks");
  const records = window.OPHTourClicks;
  if (!root || !records) return;
  const menu = root.querySelector("#tour-question");
  const opening = root.querySelector("#tour-opening");
  const letters = ["A", "B", "C"];

  function table(container, cells, follow) {
    const t = document.createElement("table");
    const caption = document.createElement("caption");
    caption.textContent = follow ? "This click ↓ / the next click →" : "Detector 1 ↓ / detector 2 →";
    t.append(caption);
    const heading = t.createTHead().insertRow();
    ["", ...letters].forEach(label => {
      const h = document.createElement("th");
      h.scope = "col";
      h.textContent = label;
      heading.append(h);
    });
    const body = t.createTBody();
    cells.forEach((line, i) => {
      const row = body.insertRow();
      const letter = document.createElement("th");
      letter.scope = "row";
      letter.textContent = letters[i];
      row.append(letter);
      line.forEach((value,j) => {
        const cell = row.insertCell();
        cell.textContent = value.toLocaleString("en-US");
        if (i === 1 && j === 1) cell.className = "tour-hit";
      });
    });
    container.replaceChildren(t);
  }

  function render() {
    const follow = menu.value === "sequence";
    const locked = menu.value === "locked";
    const key = opening.value + (locked ? "-locked" : "-extra");
    for (const level of ["4","202"]) {
      const row = records.charts[level][key];
      const card = root.querySelector('[data-tour-level="' + level + '"]');
      const counts = follow ? row.successivePaidTable : row.pairTable;
      const total = follow ? counts[1].reduce((a,b)=>a+b,0) : row.twoClicks;
      table(card.querySelector(".tour-table"),counts,follow);
      card.querySelector(".tour-number").textContent = total ? counts[1][1]+" of "+total : "No click at B";
      card.querySelector(".tour-caption").textContent = follow
        ? (total ? "clicks at B that were followed by another click at B" : "so there is nothing to follow")
        : "double clicks with B on both detectors";
      card.querySelector(".tour-stop").textContent = level === "4"
        ? row.pairs.toLocaleString("en-US")+" pairs of readings. Both lists came back to the start together."
        : row.pairs+" pairs of readings, and one reading still waiting for its partner when the courier walked off the patch.";
    }
    root.querySelector("#tour-explanation").textContent = follow
      ? "Keep the extra stop and look at one detector alone. Which click comes after a click at B? That depends on the courier’s round, so try both starts. On Level 4 the last click of a lap counts as followed by the first click of the next."
      : locked
        ? "The extra stop is covered. Both lists are 270 long and stay in step, so the same switch is read for both detectors. B still makes 2 of the 24 clicks on each detector. Now those clicks at B fall together."
        : "The second list has one extra quiet stop: 271 against 270. As the courier walks its rounds, every switch of the first list meets every switch of the second exactly once before both lists are back at the start together.";
    root.querySelector("#tour-earth-prediction").textContent = follow
      ? "1 in 12"
      : "1 in 144";
    root.querySelector("#tour-earth-caption").textContent = follow
      ? "is what quantum theory gives for B as the next click of a fresh detector, whatever came before."
      : "is what quantum theory gives for B at both of two fresh, independent detectors that each show B once in 12 clicks.";
  }
  menu.addEventListener("change",render);
  opening.addEventListener("change",render);
  render();
})();
