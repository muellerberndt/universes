"use strict";

(() => {
  const host = document.getElementById("cosmologist-interview");
  const level = host.querySelector("#interview-level");
  const branchChoice = host.querySelector("#interview-branch");
  const resolution = document.getElementById("hand-resolution");
  const darkMode = host.querySelector("#interview-dark-mode");
  const questions = [
    ["age", "When was your Big Bang?"],
    ["sky", "How hot is your sky?"],
    ["volume", "How much space have you measured?"],
    ["memory", "What’s your earliest memory?"],
    ["dark", "How much dark matter would you infer?"],
    ["gravity", "Could your instruments see the extra gravity?"],
  ];
  const earth = window.OPH_OUR_UNIVERSE;
  const clocks = window.OPH_MODULAR_CLOCKS;
  const skySource = "https://arxiv.org/abs/0911.1955";
  const directQuestions = {"#dark-matter-question":"dark", "#gravity-discrepancy":"gravity"};
  let selected = directQuestions[location.hash] || "age";

  function scientific(value, digits = 2) {
    const [mantissa, power] = value.toExponential(digits).split("e");
    return '<span class="interview-number">' + mantissa + " × 10<sup>" + String(Number(power)).replace("-", "−") + "</sup></span>";
  }
  const receipt = (name, url) => '<a href="' + url + '">' + name + ' ↗</a>';
  const address = tag => "<code>" + tag + "</code>";
  const planck = receipt("Planck’s parameter table", earth.planckTable);
  const clockBook = receipt("Open the modular clock book", "data/modular_clocks.js");
  const branches = {
    prior: "frozen 83-record survey",
    benchmarkBranch: "Planck H₀ and matter fraction",
    exactTargetFit: "explicit age target",
  };
  const matterData = window.OPH_DARK_BUDGET;
  const humanMatter = matterData.planck;
  const percent = value => value.toFixed(1) + "%";
  const peer = {
    dark: [percent(humanMatter.residualOfMatterPercent) + " of the matter budget in Planck’s fit is nonbaryonic today.",
      "Planck’s flat ΛCDM fit to CMB temperature, polarization and lensing counts the late massive-neutrino contribution in that remainder. Cold dark matter alone is about " + percent(humanMatter.coldOfMatterPercent) + " of all matter. As shares of today’s total energy budget the figures are " + percent(humanMatter.residualOfTotalEnergyPercent) + " and " + percent(humanMatter.coldOfTotalEnergyPercent) + ", respectively. These are central estimates from Planck’s published parameters.", planck],
    age: [earth.ageGyr + " ± " + earth.ageUncertaintyGyr + " billion years", "Human cosmologists fit ΛCDM to sky measurements. That age is about " + scientific(earth.ageSeconds, 3) + " seconds.", planck],
    sky: [earth.temperatureK + " ± " + earth.temperatureErrorK + " K", "Our sky’s microwave spectrum gives this temperature. COBE/FIRAS measured brightness across many bands.", receipt("Measured CMB temperature", skySource) + " · " + receipt("FIRAS spectrum", "https://lambda.gsfc.nasa.gov/product/cobe/firas_monopole_spect.html")],
    volume: ["Eightfold at the same change in scale", "In our fitted cosmology a comoving region increases its proper volume by 2³ as the scale factor doubles. Planck’s fit gives a transverse comoving distance of 1,986 ± 11 Mpc at redshift 0.51. A human survey would need its own four identified landmarks to compare absolute volumes.", planck],
    memory: ["Ancient light, detected much later", "Our telescopes receive the microwave background today. Planck infers that it last scattered at redshift " + earth.lastScatteringZ + " ± " + earth.lastScatteringErrorZ + ". A detector records the arrival on its own clock. The inferred emission epoch comes from interpreting that signal.", planck],
  };

  function ageAnswer(n, row, branch) {
    if (n === 202) {
      const b = branch || clocks.age202.prior;
      const exact = branchChoice.value === "exactTargetFit";
      const value = b.ageGyr.toFixed(exact ? 3 : 5);
      const note = !branch
        ? "This is the age I infer in the frozen 83-record survey. My original clock and density measurements stay in that book."
        : exact
          ? "My experimenter chose this age first and adjusted the scale until my recovered history met the target."
          : "My experimenter gave me Planck’s Hubble rate and matter fraction. I inferred the age from my clock without using the quoted human age to set my scale. The human rate and age estimates share Planck data.";
      const evidence = branch ? [
        "This preparation sets H₀ = " + b.H0KmPerSecondPerMpc.toFixed(exact ? 5 : 2) + " km/s/Mpc, Ωₘ = " + b.omegaMatter + " and " + b.cellAreaPlanckSquared.toFixed(6) + " Planck areas per home.",
        "Home 1’s three hand readings start at " + address(b.sourceClockReadings[0].tag) + ". The reserved interval measured " + scientific(b.measuredCheckGapSeconds, 5) + " s. The forecast gave " + scientific(b.expectedCheckGapSeconds, 5) + " s and passed the recorded tolerance.",
        "The resulting conditional age interval is " + b.ageIntervalGyr.map(x => x.toFixed(5)).join(" to ") + " billion years. Six originals belong to this preparation.",
      ] : [
        "The frozen survey infers H₀ = " + b.H0KmPerSecondPerMpc.toFixed(5) + " km/s/Mpc. Its independent interval on home 1 is " + scientific(row.ageInference.measuredCheckGapSeconds, 5) + " s.",
        "The same history includes the late pilot " + address(row.ageInference.scalePilotTag) + ". The frozen age is " + b.posteriorErrors.toFixed(2) + " published Planck age errors above the Earth estimate.",
      ];
      return {lead:"I place my Big Bang about", value, unit:"billion years ago.", body:note + " My date is the zero-scale limit of an assumed flat ΛCDM history.", evidence, source:clockBook};
    }
    const book = clocks.byLevel[n];
    const fit = book[resolution.value];
    const [first, second] = fit.clockGapTicks;
    const interval = fit.ageIntervalWithOnePlanckUnitSigma;
    const control = row.ageInference.prehistoryControl;
    return {
      lead:"I place my Big Bang about", value:scientific(fit.ageSeconds), unit:"seconds ago.",
      body:"That’s about " + Math.round(fit.ageSeconds / clocks.reference.planckSeconds) + " ticks at my companion’s clock rate. I wasn’t there. My companion timed two changes in a beacon’s signal. The first gap sets the scale of my flat ΛCDM history. The second checks it. I turn the calendar back until its scale factor hits zero. Bea asked for a photograph of my first birthday. All I could show her was the calendar.",
      evidence:[
        "Home 1 recorded gaps of " + first + " and " + second + " modular ticks at three appointments, beginning with " + address(fit.sourceClockStamps[0]) + ". The second gap " + (fit.checkAccepted ? "passed" : "failed") + " the reserved check.",
        "Assigning " + scientific(clocks.reference.planckSeconds, 6) + " s per tick puts the fit at about " + (fit.ageSeconds / clocks.reference.planckSeconds).toFixed(1) + " ticks before my late gate. The conditional age interval is " + scientific(interval[0], 3) + " to " + scientific(interval[1], 3) + " s, including the stated clock and unit allowances.",
        "A different expansion before the earliest registered emission adds " + scientific(control.addedAgeSeconds, 2) + " s while preserving every tested reading. Those original readings therefore leave my extrapolated birthday model-dependent.",
      ], source:clockBook,
    };
  }

  function skyAnswer(n, row, branch) {
    if (branch) {
      const meter = branch.sourceThermometer;
      const occupation = meter.occupationCode * 1e-9;
      const temp = (6.62607015e-34 / 1.380649e-23) * meter.frequencyHz / Math.log1p(1 / occupation);
      return {
        lead:"Through my 160 GHz aperture, I infer", value:temp.toFixed(5), unit:"kelvin.",
        body:"That is the temperature of a blackbody with my measured occupation. My six-entry book carries one thermal band. To test the shape of the spectrum myself, I would need another frequency.",
        evidence:["Home 0’s " + address(meter.tag) + " records occupation code " + meter.occupationCode + " at " + meter.frequencyHz / 1e9 + " GHz. Each code step represents 10⁻⁹ in mean occupation.",
          "Using the blackbody thermometer, T = (hν/k) / ln(1 + 1/n), gives " + temp.toFixed(8) + " K. The preparation supplies the thermal radiation and its calibration."],
        source:clockBook,
      };
    }
    const t = row.thermal;
    const fit = t.fit;
    const angular = n === 202 ? null : window.OPH_SKY_LEVELS.find(book => book.level === n);
    return {
      lead:"My sky thermometer reads about", value:n === 202 ? fit.TfitK.toFixed(5) : scientific(fit.TfitK), unit:"kelvin.",
      body:n === 202
        ? "I fitted the supplied thermal glow in one band and forecast a second. My separate, calibrated 160 GHz aperture also reads " + row.fixedBand.measuredTemperatureK.toFixed(5) + " K. The experiment supplied the late temperature."
        : "My first detector sampled a thermal glow at an extremely high frequency. From that one band I predicted what a second detector would count. Calling it a microwave sky would give you the wrong picture of my instruments.",
      evidence:["I used " + address(t.training.tag) + " at " + scientific(t.training.frequencyHz) + " Hz to fit the temperature and fixed my forecast at edition " + t.forecastEdition + ".",
        "Home " + t.reserved.home + " returned " + address(t.reserved.tag) + " at edition " + t.heldAccessEdition + ". Its occupation interval includes the forecast of " + fit.predictedOccupation.toPrecision(6) + ". The altered greybody control failed this check.",
        "An identified source line arrived with redshift " + t.redshift.toFixed(0) + ". The source spectrum, detector response and physical scale belong to the preparation.",
        ...(angular ? ["A separate seven-direction instrument at this same home and late gate tested a supplied quadrupole pattern. Its reserved beam " + address(angular.heldOut.tag) + " was " + Math.abs(angular.heldOut.observedPPM).toFixed(2) + " parts per million cooler than the mean."] : [])],
      source:surveyBook(n) + (angular ? " · " + receipt("Seven addressed sky pointings", "data/sky_levels.js") : ""),
    };
  }

  function surveyBook(n) {
    return receipt("Open the addressed survey records", n === 202 ? "data/late_202_slice.js" : "data/late_levels.js");
  }
  function volumeAnswer(n, row, branch) {
    if (branch) return {
      lead:"For a region bounded by four beacons, I have", value:"no range survey", unit:"in this preparation.",
      body:"I have a density meter and a calibrated reference cell. I have no returned ranges between four beacons in this preparation. That rules out reporting an independently surveyed region here.",
      evidence:["Home 0 used a reference cell of " + scientific(branch.sourceDensityReading.referenceCellM3) + " m³ at " + address(branch.sourceDensityReading.tag) + ". Its size is an input to the density measurement.",
        "My other originals are one thermometer, one pilot and three clock readings. The four-beacon ranges belong to the separate frozen 83-record survey, selectable above."], source:clockBook,
    };
    const v = row.volume;
    const first = v.samples[0], last = v.samples.at(-1);
    return {
      lead:"My four beacons enclose", value:scientific(last.volumeM3), unit:"cubic metres now.",
      body:"I can vouch for that tetrahedron. I measured its six edges at three appointments. By the last appointment the same four beacons enclosed " + v.lateToEarlyRatio.toFixed(2) + " times the volume they did at the first. How much space lies beyond them is a different question.",
      evidence:["Homes " + v.beaconHomes.join(", ") + " made " + last.stampCount + " signal stamps at each survey. The first and last pilots are " + address(first.pilotTag) + " and " + address(last.pilotTag) + ".",
        "The inferred early proper volume was " + scientific(first.volumeM3) + " m³. The calibrated growth interval is " + v.lateToEarlyInterval.map(x=>x.toFixed(5)).join(" to ") + " across a = " + first.a + " to " + last.a + ". Volume in m³ also uses the supplied physical length scale."],
      source:surveyBook(n),
    };
  }

  function memoryAnswer(n, row, branch) {
    if (branch) {
      const counts = branch.publicationEditionCounts;
      return {
        lead:"When I first open my book, I can read", value:counts[0].toString(), unit:"home records.",
        body:"A density reading, a thermometer reading and a reference signal are already on my desk. Three companion-clock readings reach me later, bringing the total to " + counts.at(-1) + ". My companion starts its own hand at its first appointment.",
        evidence:["Home 0 retains " + [branch.sourceDensityReading,branch.sourceThermometer,branch.sourcePilot].map(r=>address(r.tag)).join(", ") + ".",
          "Counts in successive publication editions are " + counts.join(", ") + ". They tell me when a copy became available in the protocol. Measuring elapsed time requires the clock readings."], source:clockBook,
      };
    }
    const p = row.publication;
    const opening = Object.keys(p.firstSeen).filter(tag=>p.firstSeen[tag] === 1);
    return {
      lead:"At my own clock zero I can read", value:opening.length.toString(), unit:"home records.",
      body:"A density reading, a band of sky light, a line arrival and a survey pilot. Copies from other homes later give me evidence of things that happened before I opened my book. My own memories start here.",
      evidence:["The first comparable addresses are " + opening.map(address).join(", ") + ". The opening count is " + p.editionCounts[0] + ".",
        "Edition " + p.lastEdition + " contains " + p.originalCount + " distinct originals. Across the editions I can read " + p.editionCounts.join(", ") + ". Edition counts describe the delivery of evidence. My local clock zero belongs to " + address(clocks.byLevel[n].observerZeroTag) + "."],
      source:surveyBook(n),
    };
  }

  function darkAnswer(n, row, branch) {
    const branchKeys = {prior:"frozen", benchmarkBranch:"benchmark", exactTargetFit:"exactAge"};
    const key = n === 202 ? branchKeys[branchChoice.value] : "frozen";
    const book = matterData.byLevel[n].branches[key];
    const density = branch ? branch.sourceDensityReading : row.epoch.densityStamps.find(stamp => Number(stamp.home) === 0);
    const count = branch ? branch.publicationEditionCounts.at(-1) : row.publication.originalCount;
    const ranges = book.original;
    const energyRange = ranges.energyIntervalPercent;
    const followup = book.primary;
    const choice = darkMode.value;
    const evolution = "In my model both cold components dilute as 1/a³. Once they are separately conserved, their ratio stays fixed as space expands. The expansion law leaves its starting value open.";
    const earlyScope = "Constancy applies while both components are separately conserved and pressureless. The extrapolation through baryogenesis or an epoch when a species is relativistic requires more physics.";
    const energyScope = "The total-energy denominator also contains radiation and vacuum energy, which evolve differently. The energy-budget percentages here apply at the observer’s late gate.";
    const intervalText = range => range.map(value=>value.toFixed(4) + "%").join(" to ");
    const proof = [
      "Home 0’s total cold inventory at " + address(density.tag) + " is " + scientific(density.coldMatterEnergyJ) + " J. Assigning all of that cold stock to baryons, or assigning all of it to the other pressureless component, preserves the " + count + " original records in this preparation. The original thermal bands measure the supplied sky spectrum. They carry no independent measurement of baryon loading in acoustic peaks.",
    ];
    if (book.externalBBN) {
      const external = book.externalBBN;
      proof.push("An independent human observation measured primordial D/H = (" + external.deuteriumTimes1e5.toFixed(3) + " ± " + external.deuteriumSigmaTimes1e5.toFixed(3) + ") × 10⁻⁵ in seven absorption systems. At this branch’s fixed Hubble rate and matter density, the paper’s two nuclear-rate calibrations imply " + percent(external.calculatedRate.darkOfMatterPercent) + " or " + percent(external.empiricalRate.darkOfMatterPercent) + " nonbaryonic matter. This external comparison uses the human spectroscopy and nucleosynthesis calculation. " + receipt("Cooke, Pettini & Steidel", external.source));
    }
    const source = receipt("Open the matter inventory and follow-up counts", "data/dark_budget.js") + " · " + (branch ? clockBook : surveyBook(n)) + " · " + receipt("Compare two cross-level calibrations", "#dark-transfer");
    if (choice === "original") return {
      lead:"On the book I started with, I can defend", value:ranges.matterIntervalPercent.join("–") + "%", unit:"of all matter.",
      body:"I asked Bea to label the missing ingredient. She wrote “total minus ordinary” on an empty jar. My scales weigh the whole cold inventory. With the calibrated baryon meter I assign " + percent(followup.darkOfMatterPercent) + " of the matter in my model to that remainder. " + evolution,
      evidence:proof.concat(["If the components are allowed to exchange matter while preserving the total, the counterexample changes the dark share from " + ranges.separateConservation.conversionControlDarkOfMatterPercent.map(percent).join(" to ") + " between a = 0.5 and a = 1. The old total-density observations still agree.", "The original book allows " + energyRange[0] + "–" + percent(energyRange[1]) + " of the total energy budget in unseen matter. Under the primary follow-up its share of that budget is " + percent(followup.darkOfTotalEnergyPercent) + ". " + energyScope, earlyScope]), source,
    };
    const reading = book[choice];
    const counts = reading.receipts;
    const held = reading.heldOut;
    const altered = choice === "control";
    return {
      lead:"After counting ordinary matter, my fit assigns", value:percent(reading.darkOfMatterPercent), unit:"of its matter budget to the dark component.",
      body:(altered ? "This time the experimenter gave me a half-baryonic sample and kept the total cold inventory fixed. My old instruments see the same total, but the new beam count changes." : "Home 1 sent a weak beam through a prepared sample. Ordinary matter scattered some of the light. I used that count to estimate the baryonic share, then subtracted it from the total I had already weighed.") + " " + evolution,
      evidence:proof.concat([
        "The calibration " + address(counts.calibration.tag) + " supplies a fully ionized hydrogen/helium sample, its dilution, the scattering response per electron and the mass per electron. " + (n < 202 ? "The baryonic fraction is transferred from the frozen Level 202 calibration. Physical operation of this apparatus at the tiny assigned radius remains open." : "The primary composition uses Planck’s Ωᵦh² = 0.02237 with this preparation’s Hubble scale.") + (altered ? " The control replaces that primary composition with a half-baryonic one." : ""),
        "Home 1’s beam record " + address(counts.training.tag) + " counted " + counts.training.lost.toLocaleString("en-US") + " losses in " + counts.training.launched.toLocaleString("en-US") + " trials. The forecast at edition " + held.forecastEdition + " was " + held.predictiveLostCountInterval.map(i=>i.toLocaleString("en-US")).join(" to ") + " losses through twice the column. Home 48’s record " + address(counts.reserved.tag) + " arrived at edition " + held.accessEdition + " with " + held.observedLostCount.toLocaleString("en-US") + " losses. It " + (held.accepted ? "passed" : "failed") + " that check.",
        "The exact binomial 99% primary-count interval, propagated through the stated calibration bounds, gives " + intervalText(reading.darkMatterIntervalPercent) + " of all matter. That corresponds to " + percent(reading.darkOfTotalEnergyPercent) + " of the total energy budget, with interval " + intervalText(reading.darkEnergyBudgetIntervalPercent) + ". " + energyScope,
        "Electron yield matters. In the primary preparation, doubling the baryonic share from " + percent(book.ionizationAlias.primaryBaryonMatterPercent) + " to " + percent(book.ionizationAlias.alternativeBaryonMatterPercent) + " while halving the free electrons per unit baryonic mass preserves both beam probabilities exactly. The supplied ionization calibration resolves that ambiguity. The subtraction leaves the identity of the dark component open.",
        earlyScope,
      ]), source,
    };
  }

  const answers = {age:ageAnswer, sky:skyAnswer, volume:volumeAnswer, memory:memoryAnswer, dark:darkAnswer};
  const nav = host.querySelector("#interview-questions");
  for (const [key, question] of questions) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.question = key;
    button.textContent = question;
    button.setAttribute("aria-controls", "interview-reading");
    button.addEventListener("click", () => { selected = key; display(); });
    nav.append(button);
  }
  function display() {
    host.querySelector("#interview-dark-controls").hidden = selected !== "dark";
    host.querySelector("#interview-gravity-controls").hidden = selected !== "gravity";
    const n = Number(level.value);
    const row = n === 202 ? window.OPH_LATE_202_SLICE : window.OPH_LATE_LEVELS.byLevel[n];
    const branch = n === 202 && branchChoice.value !== "prior" ? clocks.age202[branchChoice.value] : null;
    const name = n === 202 ? branches[branchChoice.value] : "fixed area per home";
    host.querySelector("#interview-branch-label").hidden = n !== 202;
    document.getElementById("how-old").hidden = n === 202;
    for (const button of nav.querySelectorAll("button")) button.setAttribute("aria-pressed", button.dataset.question === selected);
    const result = selected === "gravity"
      ? window.ophGravityInterview(n, row, branch, branchChoice.value)
      : answers[selected](n, row, branch);
    const [comparison, context, source] = result.comparison || peer[selected];
    host.querySelector("#interview-reading").innerHTML =
      '<article class="interview-reply"><div class="interview-byline">Observer 0 · Level ' + n + ' · ' + name + '</div>' +
      '<p class="interview-quote">' + result.lead + ' <strong>' + result.value + '</strong> ' + result.unit + '</p><p>' + result.body + '</p></article>' +
      '<aside class="interview-earth our-universe"><h4 class="comparison-label">OUR UNIVERSE</h4><strong>' + comparison + '</strong><p>' + context + '</p><p>' + source + '</p></aside>';
    host.querySelector("#interview-receipts").innerHTML =
      "<ul>" + result.evidence.map(line=>"<li>" + line + "</li>").join("") + "</ul><p>" + result.source + "</p>";
  }
  level.value = String(window.ophTestedLevel || 7);
  level.addEventListener("change", () => {
    if (Number(level.value) === 202) display();
    else window.dispatchEvent(new CustomEvent("oph:level", {detail:{level:Number(level.value)}}));
  });
  window.addEventListener("oph:level", event => {
    const value = Number(event.detail.level);
    if (value >= 4 && value <= 8) { level.value = String(value); display(); }
  });
  window.addEventListener("hashchange", () => {
    const direct = directQuestions[location.hash];
    if (direct) { selected = direct; display(); }
  });
  branchChoice.addEventListener("change", display);
  resolution.addEventListener("change", display);
  darkMode.addEventListener("change", display);
  for (const control of host.querySelectorAll("#interview-gravity-controls select")) control.addEventListener("change", display);
  display();
})();
