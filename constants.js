"use strict";

(() => {
  const el = id => document.getElementById(id);
  const level = el("constant-level"), family = el("constant-radius");
  const rulerMode = el("constant-ruler"), book = el("constant-book"), alphaPolicy = el("constant-alpha-policy");
  const link = (name,url) => '<a href="' + url + '">' + name + ' ↗</a>';
  const tag = text => '<code>' + text + '</code>';
  function num(x, digits = 4) {
    if (x === 0) return "0";
    if (Math.abs(x) < 1e-3 || Math.abs(x) >= 1e6) {
      const [m,e] = x.toExponential(digits-1).split("e");
      return '<span class="constant-number">' + m + ' × 10<sup>' + String(Number(e)).replace("-", "−") + '</sup></span>';
    }
    return Number(x.toPrecision(digits)).toLocaleString("en-US",{maximumSignificantDigits:digits});
  }
  const bounds = (values,digits) => values.map(value=>num(value,digits)).join(" to ");
  function answer(key, value, explanation, evidence, source) {
    el("constant-" + key).innerHTML = value;
    el("constant-" + key + "-why").innerHTML = explanation;
    el("constant-" + key + "-receipts").innerHTML = "<ul>" + evidence.map(line=>"<li>" + line + "</li>").join("") + "</ul><p>" + source + "</p>";
  }

  function ruler(n, row, current, original) {
    const survey = window.OPH_SI_RULER;
    const source = link("Open the clock, area calibration and rod measurements","data/si_ruler.js");
    const reference = survey.anchor;
    const convention = rulerMode.value === "light";
    const prescription = current === "fixedCell" ? "fixed area per home" : "macroscopic mini-universe";
    const transfer = row.matchedClockBook
      ? " The level has a matched range and clock book for this radius calibration."
      : " This distance transfer uses the specified radius law. A clock-and-phase echo on this same expanded preparation remains open.";
    el("constant-length").innerHTML = "<strong>How long is the surveyed edge?</strong> From home 1 to home 12 the late optical record gives " + num(row.referenceDistanceUnits,5) + " vacuum-radius units. Under the " + prescription + " prescription, the inferred proper radius is " + num(row.radiusM,5) + " m and the corresponding edge is " + num(row.edgeM,5) + " m." + transfer;
    const calibration = [
      "The physical anchor at Level 202 uses " + tag(reference.sourceTag) + " on clock home " + reference.clockHome + ". Its calibrated interval and the fitted expansion give an anchor radius of " + num(reference.radiusM,6) + " m under flat FLRW and SI c. Planck’s human Hubble and vacuum fractions imply " + num(survey.observedUniverse.planckRadiusM,5) + " m under the same flat background comparison.",
      "If we impose Planck’s central vacuum radius at Level 202, the selected level receives radius " + num(row.earthMatchedRadiusM,5) + " m and edge " + num(row.earthMatchedEdgeM,5) + " m. That endpoint choice rescales lengths by " + (100 * (1 - survey.observedUniverse.planckRadiusM / reference.radiusM)).toFixed(2) + "% below the frozen clock calibration. The Planck and frozen radii both assume SI c.",
      "For the selected prescription R/R₂₀₂ = " + num(row.radiusRatio,6) + ". The carried optical edge " + tag(row.referenceTag) + " maps to " + bounds(row.edgeIntervalM,7) + " m. The same scale gives the four-beacon region a proper volume of " + num(row.surveyedVolumeM3,5) + " m³. No corresponding pair of Earth galaxies is identified. A native metre standard remains open.",
    ];
    if (original) {
      answer("c","Round-trip phases and clock readings",
        "The original book fixes a relation between signal phase, path and local ticks under its supplied optical law. It has no separately calibrated metre for measuring a speed in m/s. Applying the SI light convention assigns " + survey.cSI.toLocaleString("en-US") + " m/s.",
        calibration, source);return;
    }
    if(convention){
      answer("c",survey.cSI.toLocaleString("en-US") + " m/s, by definition",
        "A light-defined metre assigns this speed to the reference vacuum light ray. Using the same ray to define distance and then dividing by its elapsed time returns the assigned number. Switch to the independent rod to test the carrier.",
        calibration.concat(["Under the supplied clock calibration, one local tick is " + num(survey.tickSeconds,7) + " s. The SI light distance for that tick is " + num(survey.lightMetresPerTick,7) + " m. The clock realization and equal light propagation are assumptions of this translation."]),source);return;
    }
    if(!row.bench){
      answer("c","The metre-scale test cannot fit here.",
        "This physical radius cannot accommodate the separately calibrated 1, 2 and 3 m rod experiment. The existing optical route supplies propagation in local units. No m/s reading from this rod-and-clock arrangement is available.",
        calibration.concat(["The metrological definition of c is still exact. A short enough independent rod and its calibration would be a different physical experiment."]),source);return;
    }
    const test = row.bench;
    const speed = value => Math.round(value).toLocaleString("en-US");
    answer("c",speed(row.calibratedC) + " m/s",
      "Separate rod and clock readings give a two-way signal speed from " + row.fittedCInterval.map(speed).join(" to ") + " m/s. The rod is calibrated independently of the signal under test. This uncertainty describes the measurement, while the SI numerical definition of c remains exact.",
      calibration.concat(["Rod author " + test.rodAuthor + " supplies the " + test.rodsM.join(", ") + " m ruler settings, with tolerance " + num(test.toleranceM,4) + " m at " + tag(test.receipts[0].tag) + ". Clock author " + test.author + " owns the timed echoes. The difference of the first two returns is " + num(test.intervalSeconds,6) + " s. The held third-path echo at " + tag(test.receipts.at(-1).tag) + " measures " + num(test.heldMeasuredS,7) + " s and " + (test.heldAgrees ? "agrees with" : "misses") + " the prediction.",
        "Keeping the same rod and clock but slowing the prepared carrier gives " + test.slowerInterval.map(speed).join(" to ") + " m/s. This comparison can distinguish signal travel at a different speed from a change of ruler." ]),source);
  }

  function alpha(n, original) {
    const data = window.OPH_ALPHA_CALIBRATION;
    const exposure = data.byLevel[n].policies[alphaPolicy.value];
    const source=link("Open all bridge settings and signed detector records","data/alpha_calibration.js");
    el("constant-alpha-controls").hidden = original;
    if(original) {
      answer("alpha","The original menu leaves α undetermined.",
        "The original phase and click probabilities are supplied responses. They contain no independent reading of the vacuum impedance relative to a quantum of resistance. Changes of α can be absorbed in those response calibrations.",
        ["Each of the earlier two-slit records supplies a screen bin or a stopped launch. Repeating those menus gives a more precise fringe but no separately calibrated electrical ratio.", "The added impedance experiment is dimensionless. Switching the cosmological radius does not give a new value of α."],source);return;
    }
    const primary=exposure.settings[0], controls=exposure.controls, publication=exposure.publication;
    answer("alpha","α ranges from " + bounds(exposure.alphaBounds,8),
      "Home 0 brackets the vacuum-to-quantum-Hall impedance ratio with a " + exposure.bits + "-bit dial. Dividing that ratio by two gives a midpoint " + num(exposure.alphaEstimate,8) + " and inverse-α bounds " + bounds(exposure.inverseAlphaBounds,8) + ". The finite interval is a calibrated resolution bound.",
      ["The first record is " + tag(primary.rows[0].address) + ". Reversing the polarity tests the sign at the same dial. The recovered Z₀/Rₖ ratio spans " + bounds(exposure.ratioBounds,8) + ". The identification α = Z₀/(2Rₖ) supplies low-energy electromagnetism and a calibrated integer quantum Hall plateau.",
        "Home " + publication.receiver + " fixes the bracket on page " + publication.firstEdition + ". Home " + publication.reserveAuthor + " returns another line geometry and the second plateau on page " + publication.receivedEdition + ". Both reproduce the bracket, while a deliberately wrong plateau is rejected.",
        "At this resolution 1/138 is " + (controls.nearby138Excluded ? "excluded" : "compatible") + " and 1/137 is " + (controls.nearby137Excluded ? "excluded" : "compatible") + ". Doubling the underlying vacuum impedance and halving an unknown common line gain preserves every detector sign. The independent gain calibration removes that ambiguity.",
        "This is a dimensionless follow-up on the bounded local cone. Both radius prescriptions display that same book. Realizing a physical quantum Hall sample and vacuum line on a tiny fixed-area sphere is an additional requirement."],source);
  }

  function gravity(n, current, original) {
    const dataset=window.OPH_SI_GRAVITY, row=dataset.byLevel[n];
    const source=link("Open the differential source and gravity records","data/si_gravity.js");
    if(!row) {
      answer("g","No matched local G book at this level.",
        "The original cosmological records constrain combinations of mass density, gravitation and elapsed time. A separately calibrated inertial source and a local differential response would fix G in SI units.",
        ["The admitted experiments and their radius choices are listed in the gravity book. A result at a different sphere level cannot be treated as an observation at this one."],source);return;
    }
    const homogeneous = row.homogeneous, selected = row.bench[current];
    const measure = selected.coincidentWith ? row.bench[selected.coincidentWith] : selected;
    const endpointNote = selected.coincidentWith ? "The two radius prescriptions coincide at Level 202, so this is the single frozen endpoint run. " : "";
    const unit = " m³ kg⁻¹ s⁻²";
    const cosmic = "A second route, at the level chosen above: the growth of space, timed on a clock, gives " + num(homogeneous.value,7) + unit + ", with interval " + bounds(homogeneous.interval,7) + unit + ". This route is circular. The density of empty space and the clock’s conversion to seconds already contain G, so it returns the value that was put in. The board at the top of the page shows the other route, the lab bench of the Level 202 OPH Universe.";
    if(original || !measure.measured) {
      answer("g", original ? "The cosmological book fixes a product." : "No metre-scale G measurement here.",
        original ? "The expansion clock and density comparisons constrain gravitational coupling times a source. An SI source mass realized without gravitational assumptions is needed to identify G itself." : "The 0.20 m source-distance test exceeds this assigned horizon, and the named late interval ends within one caesium period. The frozen homogeneous reference returns its assumed SI gravitational scale.",
        [cosmic, "A Planck-unit clock involves G in its definition. Converting an interval with that unit and then solving for G reuses the same calibration.", "The additional bench compares a known inertial source’s alternating gravitational pull with a blank. Its mass, time and length standards require their own records."],source);return;
    }
    answer("g",num(measure.value,7) + unit,
      endpointNote + "The separate synthetic source-reversal bench gives an effective G from " + bounds(measure.interval,7) + unit + ". It uses a nongravitational inertial-mass calibration and an independently clocked response under the supplied force law.",
      [cosmic,"The inertial source mass is " + num(measure.inertialMassKg,7) + " kg, bounded by " + bounds(measure.inertialMassIntervalKg,7) + " kg, from the impulse and recoil in " + tag(measure.receipts.recoil.tag) + ". The acceleration response is " + num(measure.accelerationMps2,7) + " m/s².",
      "Homes " + measure.modularClock.measuredAtHomes.join(", ") + " independently calibrate their local modular hand against a caesium reference. Home 0’s calibration " + tag(measure.receipts.localHands["0"].tag) + " gives " + num(measure.receipts.localHands["0"].fittedSecondsPerSector,6) + " s per sector. The kinematic measurements use these hands and their own zeroes, without assigning a Planck duration to a tick.",
      "On page " + measure.heldOut.trainingEdition + " the near pair fixes the forecast for the 0.20 m source distance. Page " + measure.heldOut.reservedEdition + " brings " + tag(measure.receipts.far[0].tag) + ". Its combined source-reversal reading is " + num(measure.heldOut.observedAccelerationMps2,7) + " m/s² against a forecast of " + bounds(measure.heldOut.predictedAccelerationIntervalMps2,7) + " m/s². The blank spans " + bounds(measure.blankIntervalMps2,5) + " m/s².",
      "At the Level 202 endpoint, a halved coupling gives a disjoint interval of " + bounds(dataset.controls.halfCoupling.interval,6) + unit + ". A changed coupling and compensating source mass keep the acceleration codes intact, but the nongravitational recoil distinguishes the masses. A compensating change of gravitational mass response can still hide G. Calling the measured product G requires the independent active and passive mass calibration."],source);
  }

  function display(){
    const n=Number(level.value), current=family.value, original=book.value === "original";
    ruler(n,window.OPH_SI_RULER.byLevel[n][current],current,original);
    alpha(n,original);gravity(n,current,original);
  }
  for(const control of [family,rulerMode,book,alphaPolicy])control.addEventListener("change",display);
  level.value=String(window.ophTestedLevel || 7);
  level.addEventListener("change",()=>{
    const n=Number(level.value);
    if(n===202)display();else window.dispatchEvent(new CustomEvent("oph:level",{detail:{level:n}}));
  });
  window.addEventListener("oph:level",event=>{
    const n=Number(event.detail.level);
    if(n>=4 && n<=8){level.value=String(n);display();}
  });
  display();
})();
