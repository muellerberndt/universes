"use strict";

const sourceRuns = window.OPH_SOURCE_CALIBRATION.runs;
const sourceNames = {
  "sourced/cold": "Massive packets at rest",
  "sourced/warm": "Moving massive packets",
  "sourced/light": "Radiation"
};
campaignSelector("source-kind", sourceRuns, run => sourceNames[run.preparation], run => {
  const field = window.OPH_SOURCE_JOINT.campaigns.find(c => c.preparation === run.preparation);
  const reading = "Energy density " + run.density + "   ·   pressure " + run.pressure;
  const strength = "Opening acceleration per unit separation " +
    Number(run.openingRelativeAcceleration).toFixed(6) + " in bench units. At clock 10 the same " +
    "four beacons enclose " + run.observedVolumeRatio.toFixed(6) + " times their initial volume.";
  showForecast("source-reading", "Release and flight records   →   source seal", reading, strength);
  const bound = run.durationInterval.map((x, i) =>
    ((i === 0 ? Math.floor(x*1e5) : Math.ceil(x*1e5)) / 1e5).toFixed(5));
  showForecast("source-clock", "Home 0   ·   forecast on page " + run.decisionPage +
    "   →   pilot crossing on page " + run.heldPage,
    run.predictedDuration.toFixed(7) + " predicted   /   " + run.measuredDuration.toFixed(7) + " read",
    "The bounded third gap spans " + bound.join("–") +
    " proper-clock units at the registered pilot thresholds. The later " +
    field.photonTag + " pulse gives 0 its range to 730.");
});
