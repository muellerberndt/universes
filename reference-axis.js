"use strict";
(() => {
  const panel = document.getElementById("reference-axis");
  const data = window.OPH_REFERENCE_AXIS;
  if (!panel || !data) return;

  const steps = Array.from(panel.querySelectorAll("[data-axis-step]"));
  const best = counts => data.exitOrder[counts.indexOf(Math.max(...counts))];

  function draw(target, counts, maximum) {
    const table = document.createElement("table");
    const heading = table.createTHead().insertRow();
    for (const name of ["Exit", ...data.sourceOrder]) {
      const col = document.createElement("th");
      col.scope = "col";
      col.textContent = name;
      heading.append(col);
    }
    const rows = table.createTBody();
    data.exitOrder.forEach((letter, i) => {
      const row = rows.insertRow();
      const label = document.createElement("th");
      label.scope = "row";
      label.textContent = letter;
      row.append(label);
      counts.forEach(values => {
        const span = document.createElement("span");
        span.className = "gap-count";
        span.textContent = String(values[i]);
        span.style.setProperty("--level", values[i] / maximum);
        row.insertCell().append(span);
      });
    });
    target.replaceChildren(table);
  }

  function show(step) {
    const maximum = Math.max(...Object.values(data.levels).flatMap(sample => sample.stages[step].flat()));
    for (const [level, id] of [[4, "axis-small"], [202, "axis-large"]]) {
      draw(document.getElementById(id), data.levels[level].stages[step], maximum);
    }
    steps.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.axisStep === step)));
    const [first, turned] = data.levels[4].stages[step];
    const verdict = document.getElementById("axis-verdict");
    if (step === "paths") {
      verdict.textContent = "The two columns match at every exit. Ada can’t tell which source she has from these readings.";
    } else if (step === "mixer") {
      verdict.textContent = `Mixed, the original source lights all three exits equally and the turned one lights exit ${best(turned)} most. Now the two can be told apart. With a different mixer it is the turned source that looks even.`;
    } else {
      verdict.textContent = `The program saved its forecast. Each clock then moved on one mark, and the same light went into paths A and B. Exit ${best(first)} was brightest for the original source and exit ${best(turned)} for the turned one, as forecast. The match was certain, because forecast and bench do the same sum.`;
    }
  }

  steps.forEach(button => button.addEventListener("click", () => show(button.dataset.axisStep)));
  show("paths");
})();
