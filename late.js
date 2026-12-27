"use strict";

(() => {
  let receiver = window.OPH_LATE_OBSERVER;
  const runs = window.OPH_LATE_LEVELS.byLevel;
  const endpoint = window.OPH_LATE_202_SLICE;
  const physical = window.OPH_OUR_UNIVERSE;
  const histories = window.OPH_MINI_UNIVERSE.byLevel;
  const el = id => document.getElementById(id);
  const level = el("history-level");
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
    for (const n of values) group.append(new Option(n === 202 ? "Level 202 OPH Universe" : "Level " + n, String(n)));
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
    el("sky202-evidence").textContent = "A neighbour’s own 160 GHz reading reaches Ada on page " +
      extra.nativeNeighbour.firstSeenEdition + ". On page " + band.sourceForecastEdition +
      ", from the source’s thermometer and its labelled light, she predicts what home " + band.reserved.home +
      " will read. That reading, held back until then, arrives on page " + band.heldAccessEdition +
      " and agrees to within half a step of the detector’s display.";
    el("sky202-limit").textContent = "Tuned to 2.5 × 10⁴⁰ Hz, the colour used on the five small spheres, the Level 202 detector reads zero. " +
      "Anything fainter than " + numeric(extra.highFrequency.occupationInterval[1]) + " light particles per channel is too faint for it to see.";
    el("age202-provenance").textContent = "By her eighth page Ada, at home 0, holds " + endpoint.publication.originalCount +
      " original notes from the " + endpoint.publication.coneHomes +
      " homes that can reach her by then. One wait timed on the companion’s clock at home " + age.companionClockStamps[0].home +
      " sets the pace of the growth curve we supplied. A second wait checks it.";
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
    const scale = histories[n].fixedCell;
    const step = Number(slider.value);
    const epoch = rows[step];
    const end = step === last;
    const active = receiver.calibration;
    const radiusMetres = scale.radiusMetres;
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
    const elapsed = end && n === 202 ? endpoint.ageInference.estimateSeconds :
      epoch.ageHLambda * scale.radiusMetres / 299792458;
    el("history-age").textContent = ageReading(elapsed);
    el("history-position").textContent = (step + 1) + " / " + rows.length;
    slider.setAttribute("aria-valuetext", "Reconstructed redshift " + numeric(epoch.z));
    const available = scale.continuumPhotonsInRadiusBall < 10
      ? " A ball as wide as the horizon would hold only about " + numeric(scale.continuumPhotonsInRadiusBall) +
        " particles of glow. The sky camera here is a perfect instrument we supplied."
      : "";
    const standing = n === 202 || runs[n] ?
      "This archived survey uses the fixed OPH triangle and an earlier matter calibration. Home 0 received six edge measurements at each of three appointments. Other frames interpolate or extrapolate within its supplied expansion history." :
      "This level projects the archived history with the same fixed OPH triangle area. A composite observer and a settled book at this level are still assumptions.";
    el("history-scope").textContent = standing +
      " Today, the detector’s band sits at " +
      numeric(receiver.thermal.training.frequencyHz * scale.temperatureK / receiver.thermal.TlateK / 1e9) + " GHz." + available;
    drawBeacons(Number(epoch.a));
    const earth = physical.frames[step];
    el("earth-history-frame").textContent = "At the same redshift z = " + numeric(earth.redshift) +
      ", a late human observer infers an age of " + ageReading(earth.ageSeconds) +
      " and a thermal background of " + numeric(earth.temperatureK) +
      " K. In their model a region carried along by the growth then has " + numeric(earth.volumeRatio) +
      " times its present volume, and its points are drifting apart " +
      (earth.accelerating ? "faster and faster." : "ever more slowly.");
    el("earth-history-size").textContent = "If humans drew a pyramid of the same shape on their textbook curve, it would hold " +
      numeric(lateVolume * physical.vacuumRadiusM**3 * earth.volumeRatio) +
      " m³ at this moment of the curve. This is only a worked example. Human observers have no measurements from these four named OPH beacons.";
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
  for (const control of [slider]) {
    control.addEventListener(control === slider ? "input" : "change", () => { stop(); render(); });
  }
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
    el("late-edition-label").textContent = "L" + receiver.observer.level + " · page " + edition;
    el("late-access").textContent = "Ada holds " + visible + " original notes. " +
      surveys + " of the three beacon surveys can be checked. " +
      (line ? "The source’s thermometer and the frequency ratio now forecast the held-back colour reading. " :
        "Her own thermometer can already forecast the glow’s colours. The source’s notes are still on their way. ") +
      (band ? "The detector reading from home " + receiver.thermal.reserved.home + " completes the comparison." : "The held-back detector reading has not arrived yet.");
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
