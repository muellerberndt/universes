"use strict";
(() => {
  const box = document.getElementById("source-bearing");
  const sample = window.sourceBearingData;
  if (!box || !sample) return;
  const donor = box.querySelector("#source-bearing-donor");
  const hands = box.querySelector("#source-bearing-seed");
  const number = n => n.toLocaleString("en-US");
  const band = ([lo, hi]) => number(lo) + "–" + number(hi);

  function catcher(values, color) {
    const top = Math.max(...values);
    const width = count => 1.8 + 10 * count / top;
    return '<svg viewBox="0 0 240 105" role="img" width="100%" style="display:block;max-width:23rem"' +
      ' aria-label="Bea, at home 3, caught ' + number(values[0]) + ' counters through her door towards home 1 and ' + number(values[1]) + ' through her door towards home 2.">' +
      '<g fill="none" stroke="' + color + '" stroke-linecap="round">' +
      '<path d="M35 41L112 77" stroke-width="' + width(values[0]) + '"/>' +
      '<path d="M205 41L128 77" stroke-width="' + width(values[1]) + '"/></g>' +
      '<g fill="' + color + '"><circle cx="35" cy="41" r="5"/><circle cx="205" cy="41" r="5"/><circle cx="120" cy="79" r="11"/></g>' +
      '<g fill="#263e49" font-size="12" text-anchor="middle" font-family="system-ui,sans-serif">' +
      '<text x="37" y="25">Home 1</text><text x="202" y="25">Home 2</text>' +
      '<text x="120" y="83" fill="white">3</text><text x="120" y="102">Bea</text></g></svg>';
  }
  function render() {
    const sender = donor.value;
    for (const level of sample.levels) {
      const data = level.conditions[sender];
      const read = data.observed[hands.value];
      const ink = level.level === 4 ? "#13776d" : "#7054a2";
      const rows = [0,1].map(k => '<tr><td>Towards home ' + sample.doorNeighbors[k] +
        '</td><td>' + band(data.doorBounds[k]) + '</td><td><b>' + number(read.byDoor[k]) + '</b></td></tr>').join("");
      const view = box.querySelector('[data-bearing-level="' + level.level + '"]');
      view.innerHTML = catcher(read.byDoor, ink) + '<strong>' + number(read.caught) + ' caught from home ' + sender + '</strong>' +
        '<table style="border-collapse:separate;border-spacing:.25em .35em;width:100%;text-align:left;font-size:.88em;font-variant-numeric:tabular-nums">' +
        '<thead><tr><th>Bea’s door</th><th>Forecast</th><th>Caught</th></tr></thead><tbody>' + rows + '</tbody></table>';
    }
    const near = sender === "19" ? "1" : "2", far = sender === "19" ? "2" : "1";
    box.querySelector("#source-bearing-verdict").textContent =
      "Home " + sender + " is 11 links from home " + near + " and 13 from home " + far + ", so more of its counters reach Bea by way of home " + near +
      ". The forecast said so, and both spheres agreed on both arrangements of the hands.";
  }
  for (const option of [donor,hands]) option.addEventListener("change",render);
  render();
})();
