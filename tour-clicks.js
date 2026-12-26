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
    caption.textContent = follow ? "First click ↓ / next click →" : "Detector 1 ↓ / detector 2 →";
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
      card.querySelector(".tour-number").textContent = total ? counts[1][1]+" of "+total : "No B with a next click";
      card.querySelector(".tour-caption").textContent = follow
        ? (total ? "middle clicks followed by another middle click" : "to test for a repeat")
        : "two-click pairs with B on both detectors";
      card.querySelector(".tour-stop").textContent = level === "4"
        ? row.pairs.toLocaleString("en-US")+" paired appointments. Both bookmarks came home together."
        : row.pairs+" paired appointments and one report still waiting for its partner when the courier left the chart.";
    }
    root.querySelector("#tour-explanation").textContent = follow
      ? "Keep the extra stop and change the starting doors. The same totals can come in a different order. A count in this table includes the last click followed by the first click of the next completed cycle on Level 4."
      : locked
        ? "Cover the extra stop. The two bookmarks now visit the same address together. The middle exit still accounts for 2 of every 24 clicks on either detector. Now those middle clicks line up."
        : "One bookmark visits 270 stops. The other visits the same stops and one extra quiet stop. As the courier circles, every first stop meets every second stop exactly once before both bookmarks come home together.";
    root.querySelector("#tour-earth-prediction").textContent = follow
      ? "1 in 12"
      : "1 in 144";
    root.querySelector("#tour-earth-caption").textContent = follow
      ? "predicted for the next click on a freshly prepared independent detector with B probability 1/12."
      : "predicted for B at both detectors if two fresh, independent readings each have B probability 1/12.";
  }
  menu.addEventListener("change",render);
  opening.addEventListener("change",render);
  render();
})();
