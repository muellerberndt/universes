"use strict";

(() => {
  const el = id => document.getElementById(id);
  const link = (title, url) => '<a href="' + url + '">' + title + ' ↗</a>';
  const addr = tag => "<code>" + tag + "</code>";
  function measure(value, decimals = 2) {
    const x = Number(value);
    if (x === 0) return "0";
    if (Math.abs(x) >= 1e6 || Math.abs(x) < 0.001) {
      const [significand, power] = x.toExponential(decimals).split("e");
      return '<span class="interview-number">' + significand + " × 10<sup>" + Number(power).toString().replace("-", "−") + "</sup></span>";
    }
    return x.toLocaleString("en-US", {minimumFractionDigits:0, maximumFractionDigits:decimals});
  }
  const range = (pair, digits) => pair.map(x => measure(x, digits)).join(" to ");
  const clockSource = () => link("Clock and aperture comparisons", "data/gravity_resolution.js");
  const galaxySource = () => link("Galaxy reach and spectral readings", "data/galaxy_resolution.js");
  const hubbleSource = () => link("Calibrated baryon measurement", "data/dark_budget.js");
  const fullName = "Fixed area per home";
  const macroName = "Macroscopic mini-universe";

  function humanComparison(choice) {
    if (choice === "expansion") {
      const planck = window.OPH_DARK_BUDGET.planck;
      return ["Our CMB fit also separates ordinary and cold dark matter.",
        "Planck’s observed temperature, polarization and lensing spectra give Ωᵦh² = 0.02237 ± 0.00015 and Ωch² = 0.1200 ± 0.0012 in flat ΛCDM. About " + measure(planck.coldOfBaryonsAndColdPercent, 1) + "% of those two matter components combined is cold dark matter. This human inference uses sky spectra. The sketch compares two late expansion intervals on a companion’s clock.",
        link("Planck’s temperature, polarization and lensing fit", window.OPH_OUR_UNIVERSE.planckTable)];
    }
    const h = window.OPH_GALAXY_RESOLUTION.human;
    return [
      h.name + " gave " + measure(h.observedKmS, 1) + " ± " + measure(h.observedErrorKmS, 1) + " km/s.",
      "At " + measure(h.testRadiusKpc) + " kpc, astronomers inferred this circular speed from the galaxy’s rotation. The gas and light-based stellar mass model gives " + measure(h.baryonKmS, 1) + " km/s at the same radius. Their difference in radial acceleration, (v² − vᵦ²)/r, is " + measure(h.excessAccelerationMS2, 2) + " m/s². The quoted velocity uncertainty is the catalogue’s random error. Inclination, distance and stellar mass calibration also matter. A local excess pull alone cannot give a cosmic dark-matter percentage.",
      link(h.name + " in the SPARC mass models", h.sourceUrl) + " · " + link("Galaxy acceleration comparison", "https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.117.201101"),
    ];
  }

  function original(n, row, branch) {
    const count = branch ? branch.publicationEditionCounts.at(-1) : row.publication.originalCount;
    const parent = branch ? branch.sourceDensityReading.tag : row.epoch.densityStamps.find(stamp=>Number(stamp.home) === 0).tag;
    const sites = window.OPH_GALAXY_RESOLUTION.byLevel[n];
    const fits = sites.fixedCell.fits;
    const galaxyTest = fits
      ? "In a separate supplied galaxy experiment, the fine spectrometer distinguishes an excess local pull under either radius prescription."
      : sites.halfRadius.primary?.resolved
        ? "A DDO 154–sized galaxy lies beyond my fixed-area world. On the macroscopic radius prescription, a separate supplied galaxy does fit, and its fine spectrometer resolves the excess."
        : "The local galaxy question needs an admitted source, two opposed spectral lines and adequate frequency resolution.";
    const whole = window.OPH_GRAVITY_RESOLUTION.byLevel[n].integer;
    const tested = n === 202 && branch
      ? "The companion-clock comparison on this page uses a separate follow-up to the frozen 83-record survey."
      : whole.excludesBaryonsOnly
        ? "Give me the calibrated baryon-sensitive sample as well, and my companion’s recorded expansion interval separates the two gravitational forecasts, even with whole ticks."
        : "Give me the calibrated baryon-sensitive sample as well, and I can compare two expansion forecasts. At whole-tick resolution my companion’s intervals still overlap.";
    return {
      lead:"From my original book, I can show you", value:"no resolved excess pull", unit:"over the gravity of ordinary matter.",
      body:"My density meter counts all cold matter together. " + tested + " " + galaxyTest,
      evidence:[
        "My " + count + " original readings include " + addr(parent) + ". Holding the total mass fixed and redistributing it between two pressureless components leaves the original gravitational comparisons unchanged.",
        "The clock comparison adds a baryon-sensitive aperture on the matching preparation and compares two late expansion intervals. The galaxy experiment starts a different book with a calibrated source profile, a physical distance and two spectral lines.",
        fits
          ? "The frozen fixed-area radius and age can accommodate the supplied galaxy experiment at this level. An observing campaign is still needed to obtain its two Doppler readings."
          : "The frozen fixed-area radius and age fail the reach test for the supplied galaxy experiment at this level. Changing the physical radius prescription changes the experiment that can fit there.",
      ], source:clockSource() + " · " + galaxySource(),
    };
  }

  function expansion(n, row, branch, radius, mode) {
    const q = window.OPH_GRAVITY_RESOLUTION.byLevel[n];
    const r = q[mode];
    const other = n === 202 && branch ? "This follow-up uses the frozen 83-record survey, a separate preparation from the selected clock-only interview. " : "";
    const hands = q.receiptTags.hands;
    if (radius === "halfRadius" && n !== 202) {
      return {
        lead:"For this larger radius, my expansion-clock comparison has", value:"no matched receipt", unit:"at this calibration.",
        body:"The fixed-area experiment records the two intervals at a different physical scale. Transferring its fitted expansion shape would give a forecast for this setup. I would still need appropriately calibrated baryon and clock readings on this larger preparation.",
        evidence:["The clock and baryon-attenuation originals belong to " + addr(hands[0]) + " and the fixed-area source at this level. Reusing the physical electron-column calibration requires new evidence when the length and density scale change.",
          "In the independent galaxy book, the macroscopic radius can be tested directly against the required light reach, age and spectral resolution. Use the galaxy option to inspect that test."], source:clockSource() + " · " + galaxySource(),
      };
    }
    const word = {integer:"whole-tick", fractional:"fractional-phase", eightTick:"degraded eight-tick"}[mode];
    const seeing = r.excludesBaryonsOnly;
    const inventory = r.gravitatingInventory;
    const inferred = [];
    if (inventory) {
      const [lower, upper] = inventory.matterToVacuumInterval;
      const bounds = upper === null ? "at least " + measure(lower, 4) : range([lower, upper], 4);
      inferred.push("Inverting the two clock intervals gives gravitating pressureless matter " + bounds + " times the independently calibrated vacuum density. This inversion leaves the total-matter calorimeter out. Combining its lower bound with the independent baryon aperture requires at least " + measure(inventory.excessShareOfGravitatingMatterLowerPercent, 2) + "% of all effective gravitating pressureless matter beyond the registered baryons, under the same flat Einstein expansion.");
    }
    return {
      lead:seeing ? "Yes. My expansion clock" : "At this resolution my expansion clock",
      value:seeing ? "separates the two forecasts" : "leaves both forecasts possible", unit:"on this preparation.",
      body:other + "My companion used " + measure(r.trainingGapTicks, 3) + " ticks to set the clock scale independently for each model. At the next appointment the hand gave " + measure(r.observedGapTicks, 3) + " ticks. All the gravitating matter predicts " + measure(r.full.forecastTicks, 3) + " ticks. The calibrated ordinary-matter inventory alone predicts " + measure(r.baryonsOnly.forecastTicks, 3) + ". This measures a discrepancy in the homogeneous expansion history.",
      evidence:["Home 1’s three pilot addresses are " + hands.map(addr).join(", ") + ". At " + word + " resolution the check interval spans " + range(r.observedIntervalTicks, 4) + " ticks. Clock calibration assigns one Planck time per tick.",
        (n === 202 && radius === "halfRadius" ? "Both radius prescriptions coincide at the frozen Level 202 endpoint. " : "") + "The all-matter forecast spans " + range(r.full.forecastIntervalTicks, 4) + " ticks. The baryons-only model, with the measured baryon inventory and the same radiation and vacuum inputs, spans " + range(r.baryonsOnly.forecastIntervalTicks, 4) + " ticks. The first clock interval is available to both fits.",
        "The source meter " + addr(q.receiptTags.aperture) + " counted " + q.independentCount.lost.toLocaleString("en-US") + " losses in " + q.independentCount.launched.toLocaleString("en-US") + " launches. Its calibrated electron column supplies the independent baryonic estimate. The clock inputs and final hand were available at editions " + q.publication.readersInputsAvailableEdition + " and " + q.publication.finalHandAvailableEdition + ", respectively. The reserved comparison is retrospective.",
        ...inferred,
        "In the all-baryonic control the original clock intervals agree with the newly measured ordinary-matter forecast. Releasing the separate vacuum-density constraint also allows a baryons-only fit to the original gaps, at " + measure(q.freeVacuumControl.vacuumRatioToReference, 4) + " times the reference vacuum density. The exclusion uses the stated radiation, vacuum, ionization and homogeneous Einstein calibrations."], source:clockSource() + " · " + hubbleSource(),
    };
  }

  function galaxy(n, branch, radius, mode) {
    const r = window.OPH_GALAXY_RESOLUTION.byLevel[n][radius];
    const h = window.OPH_GALAXY_RESOLUTION.human;
    const name = radius === "fixedCell" ? fullName : macroName;
    const other = n === 202 && branch ? "These are separate follow-ups to the frozen Level 202 survey. " : "";
    const reach = name + " assigns a reach of " + measure(r.availableRadiusM, 3) + " m and a fitted age of " + measure(r.availableAgeS, 3) + " s. The specified observation needs a reach of " + measure(r.requiredReachM, 3) + " m, including its source distance. Required light travel is " + measure(r.lightTravelS, 3) + " s. A circular orbit takes " + measure(r.orbitalPeriodS, 3) + " s. The age is scaled from the frozen level survey.";
    if (!r.fits) return {
      lead:"I couldn’t observe this galaxy from here.", value:"It is outside my reach.", unit:"",
      body:other + "For the proposed observation I would need a " + measure(h.testRadiusKpc) + " kpc ring in a galaxy " + measure(h.distanceMpc) + " Mpc away. This radius and age calibration cannot accommodate the experiment. A more precise spectrometer would still have no pair of incoming lines to compare.",
      evidence:[reach, "This book contains a feasibility calculation. Its spectral result is empty. The radius selector tests whether identical physical dimensions could fit a different calibration. The formation of such a galaxy from the repair law remains open."], source:galaxySource(),
    };
    const reading = r[mode];
    const disjoint = reading.resolved;
    const counters = reading.records.filter(record => record.gate);
    const controlOverlap = reading.controlIntervalKmS[0] <= reading.baryonIntervalKmS[1] && reading.controlIntervalKmS[1] >= reading.baryonIntervalKmS[0];
    return {
      lead:disjoint ? "Yes. In the supplied galaxy experiment my spectrometer" : "In the supplied galaxy experiment my spectrometer",
      value:disjoint ? "resolves an excess" : "cannot resolve the excess", unit:"at this radius.",
      body:other + "I compare the approaching and receding sides of one rotating hydrogen ring. My spectral bins put its circular speed between " + range(reading.intervalKmS, 2) + " km/s. The calibrated baryonic model allows " + range(reading.baryonIntervalKmS, 2) + " km/s. " + (disjoint ? "The intervals are separated." : "At this bin width the intervals overlap."),
      evidence:[reach,
        "The spectrometer has " + measure(reading.frequencyBinHz) + " Hz bins. Its central speed reading is " + measure(reading.measuredKmS, 2) + " km/s at " + measure(h.testRadiusKpc) + " kpc. The two counters measure independent " + measure(reading.localGateSeconds, 3) + " s local windows. " + counters.map(counter => "Home " + counter.home + " records " + counter.roundedPhaseCycles.toLocaleString("en-US") + " cycles at " + addr(counter.tag)).join(". ") + ". Observer 0 can compare both originals at edition " + reading.publicationEdition + ". That edition orders delivery.",
        "A calibration on an inner ring at " + measure(h.trainingRadiusKpc) + " kpc fixes the selected excess profile before the outer ring is opened. The independent Earth speed at that outer ring is " + measure(h.observedKmS, 1) + " ± " + measure(h.observedErrorKmS, 1) + " km/s. The model forecast is " + measure(h.extraPredictionKmS, 2) + " km/s. The matched baryons-only control spans " + range(reading.controlIntervalKmS, 2) + " km/s and " + (controlOverlap ? "overlaps" : "misses") + " the baryonic interval.",
        "The analog galaxy, its baryonic inventory, geometry and detector are supplied. This test distinguishes two local motion readings under those inputs. Deriving a galaxy or its excess-mass profile from repairs, and inferring a cosmic fraction from it, are separate questions."], source:galaxySource(),
    };
  }

  window.ophGravityInterview = (n, row, branch) => {
    const choice = el("interview-gravity-book").value;
    const radius = el("interview-gravity-radius").value;
    const clock = el("interview-gravity-clock").value;
    const spectrum = el("interview-gravity-spectrum").value;
    el("gravity-radius-label").hidden = choice === "original";
    el("gravity-clock-label").hidden = choice !== "expansion";
    el("gravity-spectrum-label").hidden = choice !== "galaxy";
    const result = choice === "original" ? original(n, row, branch)
      : choice === "expansion" ? expansion(n, row, branch, radius, clock)
      : galaxy(n, branch, radius, spectrum);
    result.comparison = humanComparison(choice);
    return result;
  };
})();
