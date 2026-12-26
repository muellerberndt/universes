"use strict";

(() => {
  let receiver = window.OPH_LATE_OBSERVER;
  const runs = window.OPH_LATE_LEVELS.byLevel;
  const endpoint = window.OPH_LATE_202_SLICE;
  const physical = window.OPH_OUR_UNIVERSE;
  const clocks = window.OPH_MODULAR_CLOCKS;
  const histories = window.OPH_MINI_UNIVERSE.byLevel;
  const el = id => document.getElementById(id);
  const level = el("history-level");
  const calibration = el("history-calibration");
  const endpointFit = el("endpoint-fit");
  const slider = el("history-epoch");
  const button = el("history-play");
  const canvas = el("history-beacons");
  let rows = receiver.history;
  let last = rows.length - 1;
  function projectedCorners(run) {
    const corners = run.volume.samples.at(-1).chartCoordinates;
    const centre = [0, 1, 2].map(axis => corners.reduce((sum, p) => sum + p[axis], 0) / corners.length);
    const projected = corners.map(p => {
      const [x,y,z] = p.map((v, i) => v - centre[i]);
      return [0.8*x - 0.6*z, -0.3*x - Math.sqrt(0.75)*y - 0.4*z];
    });
    const extent = Math.max(...projected.flat().map(Math.abs));
    return projected.map(p => p.map(v => v / extent));
  }
  let points = projectedCorners(receiver);
  let timer = null;
  const featured = [3, 4, 5, 6, 7, 8, 202];
  const remaining = histories.map((_, n) => n).filter(n => !featured.includes(n));
  for (const [label, values] of [["Experiment and reference levels", featured], ["Other levels", remaining]]) {
    const group = document.createElement("optgroup");
    group.label = label;
    for (const n of values) group.append(new Option(n === 202 ? "Level 202 · receiver slice" : "Level " + n, String(n)));
    level.append(group);
  }
  level.value = "7";
  slider.max = String(last);
  slider.value = String(last);

  function numeric(x) {
    if (x === 0) return "0";
    return Math.abs(x) < 0.001 || Math.abs(x) >= 100000 ? x.toExponential(3) : Number(x.toPrecision(5)).toString();
  }
  function ageReading(seconds) {
    const year = 31557600;
    if (seconds > 1e7 * year) return numeric(seconds / (1e9 * year)) + " billion years (" + numeric(seconds) + " s)";
    if (seconds >= year) return numeric(seconds / year) + " years (" + numeric(seconds) + " s)";
    return numeric(seconds) + " s";
  }
  function showEndpoint() {
    const band = endpoint.fixedBand;
    const thermal = endpoint.thermal;
    const extra = endpoint.additionalExposures;
    const ladder = endpoint.externalComparison;
    const age = endpoint.ageInference;
    const occupationFormat = n => n.toFixed(9);
    el("sky202-redshift").textContent = numeric(thermal.redshift);
    el("sky202-occupation").textContent = occupationFormat(band.localOccupation);
    el("sky202-temperature").textContent = band.measuredTemperatureK.toFixed(5) + " K";
    el("sky202-evidence").textContent = "A neighbouring home’s independent 160 GHz reading arrives at edition " +
      extra.nativeNeighbour.firstSeenEdition + ". At edition " + band.sourceForecastEdition +
      ", the emitter’s thermometer and the matched line predict the brightness at home " + band.reserved.home +
      ". Its reserved reading arrives at edition " + band.heldAccessEdition +
      " and agrees within the detector’s half-code uncertainty.";
    el("sky202-limit").textContent = "At the 2.5 × 10⁴⁰ Hz setting used on the five small spheres, the Level 202 detector reports code zero. " +
      "Positive occupation below " + numeric(extra.highFrequency.occupationInterval[1]) + " remains unresolved.";
    el("age202-provenance").textContent = "Home 0 receives " + endpoint.publication.originalCount +
      " primary originals from the complete network region needed for its eighth edition (" + endpoint.publication.coneHomes +
      " homes). A proper interval on companion home " + age.companionClockStamps[0].home +
      " sets the timescale of the supplied flat Einstein history. A second interval checks it.";
    el("age202-age").textContent = (age.estimateSeconds / 3.15576e16).toFixed(4) + " billion years";
    el("age202-volume").textContent = numeric(endpoint.volume.samples.at(-1).volumeM3) + " m³";
    el("age202-expansion").textContent = ladder.H0KmPerSecondPerMpc.toFixed(3) + " km/s/Mpc";
    el("age202-ladder").textContent = "The independent SH0ES distance ladder gives " + ladder.externalH0KmPerSecondPerMpc.toFixed(2) +
      " ± " + ladder.externalOneSigma.toFixed(2) + " km/s/Mpc. The receiver’s value is " +
      Math.abs(ladder.residualKmPerSecondPerMpc).toFixed(2) + " km/s/Mpc lower, or " +
      Math.abs(ladder.differenceInPublishedErrors).toFixed(2) + " published ladder errors at the fixed clock, area and fluid calibration.";
  }
  function drawBeacons(a) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    const radius = Math.min(width * 0.37, height * 0.38);
    const center = [width / 2, height * 0.46];
    function draw(scale, reference) {
      const xy = points.map(([x,y]) => [center[0] + radius*scale*x, center[1] + radius*scale*y]);
      ctx.setLineDash(reference ? [4, 5] : []);
      ctx.lineWidth = reference ? 1 : 2;
      ctx.strokeStyle = reference ? "#729799" : "#9be1d3";
      for (let i=0; i<4; i++) for (let j=0; j<i; j++) {
        ctx.beginPath();
        ctx.moveTo(...xy[j]);
        ctx.lineTo(...xy[i]);
        ctx.stroke();
      }
      if (reference) return;
      for (const [i, [x,y]] of xy.entries()) {
        ctx.fillStyle = i === 0 ? "#ffd590" : "#c7f3ec";
        ctx.beginPath();
        ctx.arc(x, y, 3.5, 0, 2*Math.PI);
        ctx.fill();
      }
    }
    draw(1, true);
    draw(a, false);
    ctx.fillStyle = "#d4e9e7";
    ctx.font = "12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Four comoving beacons · dashed outline at the late gate", width/2, height-12, width-16);
  }
  function render() {
    const n = Number(level.value);
    const scale = histories[n][calibration.value];
    const step = Number(slider.value);
    const epoch = rows[step];
    const end = step === last;
    const alternate = n === 202 && endpointFit.value !== "prior";
    const active = alternate ? clocks.age202[endpointFit.value] : receiver.calibration;
    const radiusMetres = alternate ? active.vacuumRadiusM : scale.radiusMetres;
    el("endpoint-choice").hidden = n !== 202;
    calibration.disabled = n === 202;
    el("history-redshift").textContent = end ? "Late reception · z = 0" : "Source redshift z = " + numeric(epoch.z);
    el("history-temperature").textContent = numeric(scale.temperatureK * epoch.temperatureRatio) + " K";
    el("history-volume").textContent = numeric(Number(epoch.volumeRatio));
    const lateVolume = receiver.volume.samples.at(-1).volume;
    el("history-proper-volume").textContent = numeric(Number(epoch.volumeRatio) * lateVolume * radiusMetres**3) + " m³";
    const {omegaMatter, omegaRadiation, omegaVacuum} = active;
    const tidalRate = 1 - omegaMatter / (2 * omegaVacuum * epoch.a**3)
                        - omegaRadiation / (omegaVacuum * epoch.a**4);
    el("history-acceleration").textContent = tidalRate > 0 ? "Increasing faster" :
      tidalRate < 0 ? "Increasing more slowly" : "Constant growth rate";
    const elapsed = alternate ? physical.endpointAgeCurves[endpointFit.value][step] :
      end && n === 202 ? endpoint.ageInference.estimateSeconds :
      epoch.ageHLambda * scale.radiusMetres / 299792458;
    el("history-age").textContent = ageReading(elapsed);
    el("history-position").textContent = (step + 1) + " / " + rows.length;
    slider.setAttribute("aria-valuetext", "Reconstructed redshift " + numeric(epoch.z));
    const branch = calibration.value === "fixedCell"
      ? "Each home retains the project’s Planck-scale proper area."
      : "This illustrative calibration chooses a Level 7 horizon half the Level 202 radius and allows each home to represent a different proper area at each level.";
    const available = scale.continuumPhotonsInRadiusBall < 10
      ? " The continuum estimate gives only " + numeric(scale.continuumPhotonsInRadiusBall) +
        " thermal photons in a fiducial horizon-radius ball. A sky camera here is a supplied ideal instrument."
      : "";
    const standing = alternate ?
      "This Level 202 preparation settles six new modular-clock, source and calibration records. The animated beacons transfer the shape of the original survey to its new radius. Their physical volume is an extrapolation. " +
      (endpointFit.value === "exactTargetFit" ? "The human age is an input to this calibration." : "The measured Hubble fit and matter fraction calibrate this branch independently of the quoted age.") :
      n === 202 ?
      "The Level 202 receiver’s own six-edge surveys fix this beacon shape and the late volume. Earlier frames reconstruct the motion of those same beacons. Both area prescriptions reach the same physical calibration here." :
      runs[n] ? (calibration.value === "fixedCell" ?
      "This is the unit assignment in the Level " + n + " receipt archive." :
      "The Level " + n + " book supplies the relative readings. The macroscopic example transfers them to a different physical scale.") :
      "This view projects the normalized history to Level " + n +
      ". Realizing the corresponding composite and its late book at this level is a separate premise.";
    el("history-scope").textContent = standing + (n === 202 ? "" : " " + branch) +
      " At the late gate, the calibration band corresponds to " +
      numeric(receiver.thermal.training.frequencyHz * scale.temperatureK / receiver.thermal.TlateK / 1e9) + " GHz." + available;
    drawBeacons(Number(epoch.a));
    const earth = physical.frames[step];
    el("earth-history-frame").textContent = "At the same redshift z = " + numeric(earth.redshift) +
      ", a late human observer infers an age of " + ageReading(earth.ageSeconds) +
      " and a thermal background of " + numeric(earth.temperatureK) +
      " K. A fixed comoving region occupies " + numeric(earth.volumeRatio) +
      " times its present proper volume. Its separation is increasing " +
      (earth.accelerating ? "faster." : "more slowly.");
    el("earth-history-size").textContent = "If a human survey used the same dimensionless tetrahedron in this cosmology, its proper volume would be " +
      numeric(lateVolume * physical.vacuumRadiusM**3 * earth.volumeRatio) +
      " m³ at this epoch. This is a matched geometric example. Human observers have no measurements from these four named OPH beacons.";
  }
  function stop() {
    if (timer !== null) clearInterval(timer);
    timer = null;
    button.textContent = "Play history";
    button.setAttribute("aria-pressed", "false");
  }
  button.addEventListener("click", () => {
    if (timer !== null) { stop(); return; }
    if (Number(slider.value) === last) slider.value = "0";
    render();
    button.textContent = "Pause history";
    button.setAttribute("aria-pressed", "true");
    timer = setInterval(() => {
      slider.value = String(Math.min(last, Number(slider.value) + 1));
      render();
      if (Number(slider.value) === last) stop();
    }, Math.max(65, Math.floor(12500 / last)));
  });
  for (const control of [calibration, slider]) {
    control.addEventListener(control === slider ? "input" : "change", () => { stop(); render(); });
  }
  endpointFit.addEventListener("change", () => { stop(); render(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  window.addEventListener("resize", render);
  const editionSlider = el("late-edition");
  editionSlider.max = String(receiver.publication.lastEdition);
  function showEdition() {
    const edition = Number(editionSlider.value);
    const visible = receiver.publication.editionCounts[edition-1];
    const surveys = receiver.volume.samples.filter(survey => survey.publicationEdition <= edition).length;
    const line = edition >= receiver.thermal.sourceForecastEdition;
    const band = edition >= receiver.thermal.heldAccessEdition;
    el("late-edition-label").textContent = "L" + receiver.observer.level + " · edition " + edition;
    el("late-access").textContent = visible + " addressed originals are available. " +
      surveys + " of the three complete beacon surveys can be checked. " +
      (line ? "The emitter’s thermometer and the frequency ratio now forecast the reserved band. " :
        "The local thermometer can issue a spectral forecast. The emitter’s matching records are still in transit. ") +
      (band ? "Home " + receiver.thermal.reserved.home + "’s detector reading closes the comparison." : "The reserved detector reading is still pending.");
  }
  editionSlider.addEventListener("input", showEdition);
  function selectLevel(n) {
    level.value = String(n);
    receiver = n === 202 ? endpoint : runs[n] || window.OPH_LATE_OBSERVER;
    rows = receiver.history;
    last = rows.length - 1;
    slider.max = String(last);
    points = projectedCorners(receiver);
    stop();
    showEdition();
    el("history-receipts").textContent = "The displayed book belongs to home 0 on Level " +
      receiver.observer.level + ". It holds " + receiver.publication.originalCount +
      " original records at edition " + receiver.publication.lastEdition +
      ". Its measured late matter-to-vacuum ratio is " + numeric(receiver.epoch.measuredMatterToVacuum) +
      ". Three surveys give " + numeric(receiver.volume.lateToEarlyRatio) +
      " times the initial volume. Earlier ages use the supplied comoving-clock reconstruction.";
    render();
  }
  level.addEventListener("change", () => {
    const n = Number(level.value);
    if (runs[n] && n !== window.ophTestedLevel) {
      window.dispatchEvent(new CustomEvent("oph:level", {detail:{level:n}}));
    } else {
      selectLevel(n);
    }
  });
  window.addEventListener("oph:level", e => selectLevel(e.detail.level));
  for (const link of document.querySelectorAll("[data-open-202-growth]")) {
    link.addEventListener("click", () => selectLevel(202));
  }
  showEndpoint();
  selectLevel(7);
})();
