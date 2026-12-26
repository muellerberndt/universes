"use strict";

const bulkCases = window.OPH_BULK.campaigns;
const precision = (value, places) => Number(value).toFixed(places);

campaignSelector("bulk-choice", [bulkCases[1], bulkCases[0]], run => run.name, run => {
  const epochs = run.volumeEpochs;
  const volumeSequence = epochs.map(epoch => precision(epoch.value, 6)).join(" → ");
  const chronology = "v" + run.lastFitPage + " · calibration ready   →   v" + run.decisionPage +
    " · forecast   →   v" + run.returnPage + " · return";
  showForecast("bulk-forecast", chronology,
    "0 → 730   ·   " + precision(run.forecast, 8) + " forecast   /   " + precision(run.measured, 8) + " read",
    "The same four beacons enclose " + volumeSequence +
    " cubic clock-length units across three appointments on observer 0’s clock.");

  const tide = run.gravity;
  const budgetText = tide.detectorBudget.excludesCoasting
    ? "The calibrated three-range interval excludes uniform coasting."
    : "The calibrated three-range interval still includes uniform coasting.";
  document.getElementById("bulk-tide").textContent = "Probe 1 returns a third length of " +
    precision(tide.measured, 8) + ". Coasting after the first two readings predicts " +
    precision(tide.coasting, 8) + ". " + budgetText +
    " This comparison uses ±0.001 cycles, ±0.01 in frequency and equal calibrated proper-time gaps.";

  const experiment = window.OPH_JOINT.campaigns.find(item => item.name === run.name);
  showForecast("joint-forecast",
    "0 emits   →   730 measures and chooses   →   0 receives the outcome and echo",
    "Frequency   ·   " + precision(run.spectral.emitted, 1) + " emitted   /   " +
      precision(run.spectral.received, 6) + " received",
    experiment.extendedPolicies.toLocaleString("en-US") +
      " sign-dependent policies give the same joint probabilities as the ideal one-photon calculation. " +
      "The mirror can choose among 24 calibrated rotations, three analyzer axes and two waits.");
});

for (const bin of window.OPH_PHYSICAL.geometry.rows) {
  const tr = document.createElement("tr");
  for (const value of [bin.z.toFixed(3), bin.dustLambda.pull.toFixed(2), bin.deSitter.pull.toFixed(2)]) {
    const cell = document.createElement("td");
    cell.textContent = value;
    tr.append(cell);
  }
  document.getElementById("physical-distances").append(tr);
}
