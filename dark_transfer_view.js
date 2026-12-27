"use strict";

(() => {
  const data = window.OPH_DARK_TRANSFER;
  const budget = window.OPH_DARK_BUDGET;
  const section = document.getElementById("dark-transfer");
  if (!section || !data || !budget) return;
  const level = document.getElementById("interview-level");
  const size = document.getElementById("dark-size");
  const preparation = document.getElementById("interview-branch");
  const epoch = document.getElementById("matter-epoch");
  const evidence = document.getElementById("interview-dark-mode");
  const earth = budget.byLevel["202"].branches.frozen.primary;
  const ordinary = 1-earth.darkOfMatterPercent/100;
  function render() {
    const n = Number(level.value);
    const result = data[n][size.value];
    const branchKey = n === 202 ? {prior:"frozen", benchmarkBranch:"benchmark", exactTargetFit:"exactAge"}[preparation.value] : "frozen";
    const branch = budget.byLevel[n].branches[branchKey];
    const inverseScale = Number(epoch.value);
    const matterFactor = inverseScale**3;
    const atEpoch = evidence.value === "original" ? null :
      branch[evidence.value].inferredHistory.find(row => row.scale === 1/inverseScale);
    document.getElementById("matter-epoch-answer").textContent = atEpoch ?
      "In my " + (evidence.value === "control" ? "changed sample" : "calibrated reference sample") + " at Level " + n +
      ", my model assigns " + atEpoch.darkOfMatterPercent.toFixed(1) + "% of its matter budget to the dark component " +
      (inverseScale === 1 ? "at the late gate." : "at z = " + (inverseScale-1) + ", just as at my late gate.") +
      " The two matter densities are each " + matterFactor.toLocaleString("en-US") + " times their late values." :
      "With my original book I can carry a constant fraction backwards, but its value can be anywhere from 0% to 100% at every epoch. A clock times the waits that my model reads as expansion. I need a separate ordinary-matter measurement to find the fraction.";
    document.getElementById("matter-epoch-basis").textContent = "In this model, when distances double, each kind of matter spreads through eight times the room, so their ratio stays the same. " +
      (atEpoch ? "The model assigns " + atEpoch.darkOfTotalEnergyPercent.toFixed(1) + "% of its entire energy budget to this residual. " : "") +
      "Leftover light thins out sixteen times when distances double, and the energy of empty space does not thin out at all.";
    document.getElementById("dark-transfer-question").textContent = "Would changing the size make Level " + n + " look darker?";
    document.getElementById("dark-transfer-fixed").textContent =
      "Holding the ordinary share of all matter fixed gives " + earth.darkOfMatterPercent.toFixed(1) +
      "% dark matter by this effective budget. This transfer uses the original Level 202 clock calibration.";
    const baryonPct = 100*result.baryonShare;
    const fraction = baryonPct < 1e-5 ?
      "all but " + baryonPct.toExponential(2) + "% of the matter" :
      (100-baryonPct).toFixed(1) + "% of the matter";
    document.getElementById("dark-transfer-photons").textContent =
      "Holding baryons per thermal photon fixed instead gives " + fraction + " in the dark budget, or " +
      (100*result.darkShareOfTotal).toFixed(1) + "% of all the energy in the model’s budget. The ratio of this radius to Level 202 is " +
      Number(result.radiusRatio.toPrecision(4)) + ".";
    document.getElementById("dark-transfer-scope").textContent = result.continuumPhotons < 10 ?
      "At this radius the continuum estimate contains only " + Number(result.continuumPhotons.toPrecision(3)) +
      " thermal photons in a radius-sized ball. With so few particles of light, a count of ordinary atoms has no physical footing here. The percentage just pushes the formula past where it means anything." :
      "This is a competing forecast for a new ordinary-matter measurement. The original clock and sky records give no measured level law for the baryon-to-photon ratio.";
    document.getElementById("dark-transfer-reason").textContent =
      "At the same late density gate the model assigns total matter density proportional to 1/R². Blackbody photon number density scales as T³ with T proportional to 1/√R. If the baryon-to-photon ratio and mean energy per cold baryon are common, the ordinary share becomes " +
      (ordinary*100).toFixed(1) + "% × √(R/R₂₀₂). Both prescriptions meet at Level 202. The fixed-ratio forecast supplies a common baryon mass scale, thermal equilibrium and a representative sampling volume.";
  }
  epoch.addEventListener("change", render);
  preparation.addEventListener("change", render);
  evidence.addEventListener("change", render);
  size.addEventListener("change", render);
  level.addEventListener("change", render);
  window.addEventListener("oph:level", () => queueMicrotask(render));
  render();
})();
