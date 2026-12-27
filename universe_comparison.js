"use strict";

(() => {
  const earth = window.OPH_OUR_UNIVERSE;
  const clocks = window.OPH_MODULAR_CLOCKS;
  const el = id => document.getElementById(id);
  function fmt(x, digits=4) {
    if (x === 0) return "0";
    return Math.abs(x) < 0.001 || Math.abs(x) >= 100000 ?
      x.toExponential(digits-1) : Number(x.toPrecision(digits)).toString();
  }

  const hand = el("modular-tick");
  function displayHand() {
    const probe = clocks.reference.probeRecords[Number(hand.value)];
    el("hand-needle").style.transform = "rotate(" + (30 * probe.sector) + "deg)";
    el("hand-tick").textContent = String(probe.tick);
    el("hand-reading").textContent = "The local counter retains " + probe.windings +
      (probe.windings === 1 ? " full turn." : " full turns.") + " The modular law predicts positive-outcome probabilities of " +
      fmt(probe.xPlus) + " and " + fmt(probe.yPlus) + " on the two prepared probes. The elapsed time from this hand’s zero is " +
      fmt(probe.tick*clocks.reference.planckSeconds) + " s.";
  }
  hand.addEventListener("input", displayHand);
  displayHand();

  const beam = el("ripple-beam");
  function comparePointings() {
    const ripple = earth.hiddenSkyRipple;
    el("ripple-result").textContent = beam.value === "new"
      ? "Aiming along (1, −2, 4)/√21 separates the skies. The added ripple makes this beam " +
        ripple.eighthChangePPM + " parts per million hotter than the quadrupole forecast. The first band would give code " + ripple.eighthBrightnessCodes[0][0].toLocaleString("en-US") + " for the smooth sky and " + ripple.eighthBrightnessCodes[1][0].toLocaleString("en-US") + " for the rival. This is a proposed eighth measurement."
      : "The smooth sky and the sky with the added ripple agree at all " + ripple.directions +
        " registered directions. Repeating these directions would leave the observer with the same thermal records.";
  }
  beam.addEventListener("change", comparePointings);
  comparePointings();

  const firas = earth.nearestFiras;
  el("sky202-earth").textContent = "COBE/FIRAS reports " + firas.intensityMJySr.toFixed(3) +
    " ± " + firas.uncertaintyMJySr.toFixed(3) + " MJy/sr at " + firas.frequencyGHz.toFixed(2) +
    " GHz, the nearest published band to 160 GHz. Interpolating a blackbody at the measured " +
    "2.72548 ± 0.00057 K gives a 160 GHz occupation of " + fmt(earth.occupation160, 7) +
    " (temperature-only range " + fmt(earth.occupation160Interval[0],5) + "–" +
    fmt(earth.occupation160Interval[1],5) + "). At 2.5 × 10⁴⁰ Hz the blackbody extrapolation is unresolved. "+
    "From their data, human scientists work out a redshift of 1089.92 ± 0.25 for the glow. The sketch instead measures the ratio of two frequencies of a light we prepared.";
  const footer = el("earth-age-row").insertRow();
  const title = document.createElement("th");
  title.scope = "row";
  title.textContent = "OUR UNIVERSE";
  footer.append(title);
  for (const content of [fmt(earth.ageSeconds,5) + " ± 7.26e14", fmt(earth.vacuumRadiusM,4),
    fmt(earth.particleRadiusM,4), "Survey-dependent. The four named OPH beacons have no observed human counterparts."]) {
    footer.insertCell().textContent = content;
  }

  const matched = window.OPH_MATCH_HISTORY;
  const now = matched.byLevel[202];
  const area = matched.calibration.areaPerHomePlanckSquared;
  const rate = matched.calibration.h0KmPerSecondPerMpc;
  el("age202-summary").innerHTML = "<b>Short answer.</b> Close, and the gap has a known cause. With the two OPH numbers fixed and the matter share copied from our textbooks, Ada’s growth model gives an age of " + now.ageGyr.toFixed(4) +
    " billion years. Earth’s Planck fit gives " + earth.ageGyr + " ± " + earth.ageUncertaintyGyr +
    " billion years. The difference is " + matched.comparison.ageResidualGyr.toFixed(3) +
    " billion years, about " + matched.comparison.ageResidualInQuotedErrors.toFixed(1) + " of Planck’s quoted age errors. The copied share is the cause: when Ada fits the matter to her own sky, her age lands within one error bar. <a href=\"#level-conclusions\">See both versions side by side</a>";
  const calibration = clocks.age202;
  el("clock202-branches").textContent = "The current comparison uses " + Number(area).toFixed(10) + " Planck areas per triangle and predicts H₀ = " + rate.toFixed(3) + " km/s/Mpc. In an earlier fixed-area experiment with a different matter fraction, the patch inferred " + fmt(calibration.prior.ageGyr,7) +
    " Gyr. Two archived tuning tests illustrate what fitting a dial can do. One took the Planck fit’s H₀ = 67.36 km/s/Mpc and matter fraction 0.3153. " +
    "It inferred " + fmt(calibration.benchmarkBranch.ageGyr,7) + " Gyr without using the quoted age to set its scale. " +
    "To impose the stipulated age of precisely 13.797 Gyr, the other set H₀ = " +
    fmt(calibration.exactTargetFit.H0KmPerSecondPerMpc,7) + " km/s/Mpc and the area per home to " +
    fmt(calibration.exactTargetFit.cellAreaPlanckSquared,7) + " Planck areas. A second modular-clock interval checked each archived preparation.";
  el("clock202-earth").textContent = "The human CMB fit gives 13.797 ± 0.023 Gyr and H₀ = 67.36 ± 0.54 km/s/Mpc. "+
    "Those two estimates use the same Planck observations. The independent local distance ladder gives 73.04 ± 1.04 km/s/Mpc. "+
    "The fixed-area result lies below that ladder value. From Planck’s expansion rate, human scientists work out a Hubble radius (the speed of light divided by the expansion rate) of about "+
    fmt(earth.hubbleRadiusM) + " m. The horizon sizes in the age table come from the textbook curve with matter, light and dark energy.";
  el("earth-survey").textContent = "Planck’s late fit gives a matter-to-vacuum ratio of about " +
    fmt(earth.omegaM/earth.omegaLambda) + ". A human using the textbook model also works out that a region grows 8-fold in volume while its distances double.";
  el("earth-vacuum").textContent = "Read with the textbook model (flat ΛCDM), Planck’s data give a horizon of " +
    fmt(earth.vacuumRadiusM) + " m and a cosmological constant of about " + fmt(earth.curvaturePlanckSquared) +
    " in Planck units. No human lab has counted the homes of any holographic screen. Physical age and growth on a specified comoving interval are the comparable quantities.";

  const resolution = el("hand-resolution");
  let level = window.ophTestedLevel;
  function showAge() {
    const record = clocks.byLevel[level];
    if (!record) return;
    const fit = record[resolution.value];
    const interval = fit.ageIntervalWithOnePlanckUnitSigma;
    const whole = resolution.value === "integer";
    const range = whole ? record.range.integerResolvesPositive : record.range.fractionalResolvesPositive;
    el("cosmologist-answer").textContent = "A late Level " + level + " observer fitting the sketch’s flat ΛCDM history would place its Big Bang about " +
      fmt(fit.ageSeconds,4) + " seconds before its late gate, equivalent to about " +
      fmt(fit.ageSeconds/clocks.reference.planckSeconds,4) + " local Planck-time ticks.";
    el("cosmologist-provenance").textContent = "The companion actually records two gaps of " + fit.clockGapTicks.join(" and ") +
      " ticks. The first fixes a scale and the second checks it. The resulting age interval is [" +
      fmt(interval[0],5) + ", " + fmt(interval[1],5) + "] s with the stated clock resolution and Planck-unit allowance. "+
      (range ? "This clock resolves a positive length on the registered return." :
        "At this resolution the registered return is also compatible with zero length.") +
      " A different history before the earliest light can preserve the observer’s later readings.";
  }
  resolution.addEventListener("change", showAge);
  window.addEventListener("oph:level", event => { level = event.detail.level; showAge(); });
  showAge();
})();
