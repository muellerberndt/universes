"use strict";
(() => {
  const data = window.OPH_THREE_GAP_CLOCK;
  const panel = document.getElementById("three-gap-clock");
  if (!data || !panel) return;

  const mix = panel.querySelector("#gap-reference");
  const gap = panel.querySelector("#gap-pair");
  const marks = panel.querySelector("#gap-marks");
  const caption = panel.querySelector("#gap-reading");
  const letters = ["A", "B", "C"];

  function book(container, forecast, observed) {
    const table = document.createElement("table");
    const header = table.createTHead().insertRow();
    for (const name of ["Counter", "Expected", "Recorded"]) {
      const cell = document.createElement("th");
      cell.scope = "col";
      cell.textContent = name;
      header.append(cell);
    }
    const rows = table.createTBody();
    for (let i = 0; i < letters.length; i++) {
      const row = rows.insertRow();
      const label = document.createElement("th");
      label.scope = "row";
      label.textContent = `Exit ${letters[i]}`;
      row.append(label);
      for (const value of [forecast[i], observed[i]]) {
        const cell = row.insertCell();
        const count = document.createElement("span");
        count.className = "gap-count";
        count.style.setProperty("--level", String(value / 72));
        count.textContent = String(value);
        cell.append(count);
      }
    }
    container.replaceChildren(table);
  }

  function render() {
    for (const [level, id] of [[4, "gap-small"], [202, "gap-large"]]) {
      const screen = data[level];
      book(document.getElementById(id), screen[mix.value].expected[marks.value][gap.value], screen.observed[marks.value][gap.value]);
    }
    const specimen = data[4];
    const expected = specimen[mix.value].expected[marks.value][gap.value];
    const observed = specimen.observed[marks.value][gap.value];
    const brightest = row => letters[row.indexOf(Math.max(...row))];
    const matched = brightest(expected) === brightest(observed);
    const missed = specimen[mix.value].missed;
    const finding = matched ? `Both homes got the expected bright exit ${brightest(observed)}.` :
      `Ada expected exit ${brightest(expected)}. Both homes found exit ${brightest(observed)} brightest.`;
    const summary = missed === 0 ? `This mix passed all ${specimen.reserved} new comparisons on each screen.` :
      `Changing the mix left the hand untouched. This mix missed ${missed} of ${specimen.reserved} new comparisons on each screen.`;
    caption.textContent = finding + " " + summary;
  }

  [mix, gap, marks].forEach(control => control.addEventListener("change", render));
  render();
})();
