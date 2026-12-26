"use strict";
(() => {
  const experiment = document.getElementById("reciprocal-range");
  const data = window.OPHReciprocalRange;
  if (!experiment || !data) return;

  const caught = experiment.querySelector("[name=range-catchers]");
  const opening = experiment.querySelector("[name=range-opening]");
  const format = new Intl.NumberFormat("en-US");
  const rail = value => (100 * value / 16384).toFixed(3) + "%";

  function show() {
    for (const card of experiment.querySelectorAll("[data-range-level]")) {
      const book = data.levels[card.dataset.rangeLevel].readings[opening.value][caught.value];
      for (const row of card.querySelectorAll("[data-range-home]")) {
        const key = row.dataset.rangeHome;
        const reading = book.actual[key];
        const value = row.querySelector("output");
        const track = row.querySelector(".range-rail");
        const forecast = row.querySelector("small");
        const active = reading !== undefined;
        track.hidden = !active;
        forecast.hidden = !active;
        value.textContent = active ? format.format(reading) : "not catching in this run";
        if (active) {
          const [lo, hi] = book.forecast[key];
          track.style.setProperty("--start", rail(lo));
          track.style.setProperty("--width", rail(hi - lo));
          track.style.setProperty("--reading", rail(reading));
          forecast.textContent = "Forecast " + format.format(lo) + "–" + format.format(hi);
        }
      }
    }
  }
  caught.addEventListener("change", show);
  opening.addEventListener("change", show);
  show();
})();
