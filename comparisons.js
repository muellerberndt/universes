"use strict";

(() => {
  const campaign = window.OPH_LATE_LEVELS;
  const cameras = window.OPH_SKY_LEVELS;
  const units = window.OPH_MINI_UNIVERSE;
  const el = id => document.getElementById(id);
  function value(x, digits=5) {
    const n = Number(x);
    if (!n) return "0";
    return Math.abs(n) < 1e-3 || Math.abs(n) >= 1e5 ? n.toExponential(digits-1) : Number(n.toPrecision(digits)).toString();
  }
  function addRow(table, n, readings) {
    const row = document.createElement("tr");
    row.dataset.level = n;
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = "Level " + n;
    row.append(label);
    for (const reading of readings) {
      const cell = document.createElement("td");
      cell.textContent = reading;
      row.append(cell);
    }
    el(table).tBodies[0].append(row);
  }
  for (const n of campaign.levels) {
    const run = campaign.byLevel[n];
    const camera = cameras.find(s => s.level === n);
    addRow("sky-table", n, [value(run.thermal.redshift), value(run.thermal.fit.TfitK),
      run.fixedBand.localOccupation.toFixed(8), camera.heldOut.observedPPM.toFixed(5)]);
    addRow("age-table", n, [value(run.ageInference.estimateSeconds), value(run.epoch.vacuumRadiusM),
      value(run.epoch.inferredParticleHorizonM), value(run.volume.samples.at(-1).volumeM3)]);
  }
  function metric(title, reading) {
    const box = document.createElement("article");
    const head = document.createElement("h3");
    head.textContent = title;
    const result = document.createElement("p");
    result.textContent = reading;
    box.append(head, result);
    return box;
  }
  function render(n) {
    const run = campaign.byLevel[n];
    const camera = cameras.find(s => s.level === n);
    const t = run.thermal, band = run.fixedBand, age = run.ageInference;
    for (const row of document.querySelectorAll(".numeric-table tbody tr"))
      row.classList.toggle("selected-row", Number(row.dataset.level) === n);
    el("sky-record").textContent = "Level " + n + " · Home 0 compares the line emitted at home " +
      t.lineStamps[0].home + " (" + value(t.lineStamps[0].frequencyHz) + " Hz) with its received frequency (" +
      value(t.lineStamps[1].frequencyHz) + " Hz). The source epoch fixes the expected redshift. " +
      "The source thermometer and line pair are available at edition " + band.sourceForecastEdition +
      ". They predict the common-frequency band at home " + band.reserved.home +
      ", whose reading arrives at edition " + band.heldAccessEdition + ".";
    el("history-sky-check").textContent = "The Level " + n + " camera predicts " +
      camera.heldOut.predictedPPM.toFixed(5) + " ppm at the seventh direction and reads " +
      camera.heldOut.observedPPM.toFixed(5) + " ppm. At this level the contrast is " +
      value(camera.angularContrastK) + " K. Home " + camera.copyReader + " can compare all seven original beam addresses at edition 2.";
    el("history-field-check").textContent = "The selected observer fits " + value(t.fit.TfitK) +
      " K at a band tuned to its own sky. A 20% high-band distortion fails the two-band comparison. " +
      "The separately registered 2.5 × 10⁴⁰ Hz detector uses a common physical frequency across all five levels.";
    el("age-metrics").replaceChildren(metric("Lookback from the original fine optical clock", value(age.estimateSeconds) + " s"),
      metric("Late Hubble radius", value(run.epoch.lateHubbleRadiusM) + " m"),
      metric("Volume between the four measured beacons", value(run.volume.samples.at(-1).volumeM3) + " m³"));
    el("age-check").textContent = "Level " + n + " · The calibration uses a proper interval of " +
      value(age.trainingGapSeconds) + " s on home " + age.companionClockStamps[0].home +
      " and the matter and thermal readings. It predicts a second interval of " +
      value(age.predictedCheckGapSeconds,7) + " s. The withheld clock gives " +
      value(age.measuredCheckGapSeconds,7) + " s. The age interval on this branch is [" +
      value(age.intervalSeconds[0],7) + ", " + value(age.intervalSeconds[1],7) + "] s. A changed history before emission can shift the age while preserving the later readings.";
    const macro = units.byLevel[n].halfRadius;
    const macroAge = age.estimateSeconds * macro.radiusMetres / run.epoch.vacuumRadiusM;
    el("alternative-age").textContent = "If each home can represent a different proper area, the macroscopic example gives Level " +
      n + " an inferred age of " + value(macroAge) + " s (" + value(macroAge/3.15576e16) +
      " billion years), a vacuum horizon scale of " + value(macro.radiusMetres) + " m and a late temperature of " +
      value(macro.temperatureK) + " K. These are transfers under the second calibration. Both prescriptions meet at Level 202.";
  }
  window.addEventListener("oph:level", e => render(e.detail.level));
  render(window.ophTestedLevel || 7);
})();
