"use strict";

(() => {
  const id = key => document.getElementById(key);
  const matched = window.OPH_MATCH_HISTORY;
  const clocks = matched.calibration;
  const galaxy = window.OPH_GALAXY_RESOLUTION;
  const inventory = window.OPH_DARK_BUDGET;
  const earth = window.OPH_OUR_UNIVERSE;
  const test = id("gravity-test");
  const year = 31557600;
  const choices = document.querySelectorAll("[data-pie]");
  let small = window.ophTestedLevel;
  let budget = "whole";

  // Reconstruct the matching time comparison for the Planck reference.
  // Both hypotheses calibrate their own time scale from the same first gap.
  function gap(matter, a, b) {
    const steps = 2048;
    const size = (b-a)/steps;
    let sum = 0;
    for (let i = 0; i < steps; i++) {
      const x = a + (i+.5)*size;
      sum += x / Math.sqrt(earth.omegaLambda*x**4 + matter*x + earth.omegaR);
    }
    return size * sum;
  }
  const timeScale = earth.ageGyr / gap(earth.omegaM,0,1);
  const first = timeScale * gap(earth.omegaM,.5,.8);
  const baryons = inventory.planck.omegaBaryon;
  const ourClock = {
    prediction: first * gap(baryons,.8,1) / gap(baryons,.5,.8),
    actual: timeScale * gap(earth.omegaM,.8,1),
    unit: "billion years", note: "Planck satellite model"
  };

  const Kid = window.Kid;
  const isEarth = n => n === "earth";
  const fixed = (x, digits = 2) => Number(x.toFixed(digits)).toLocaleString("en-US");

  function reading(n) {
    if (test.value === "galaxy" || test.value === "macro") {
      if (isEarth(n)) return {prediction: galaxy.human.baryonKmS, actual:galaxy.human.observedKmS,
        unit:"km/s", resolved:true, note:"Galaxy DDO 154, measured"};
      const experiment = galaxy.byLevel[n][test.value === "macro" ? "halfRadius":"fixedCell"];
      if (!experiment.fits) return null;
      return {prediction:galaxy.human.baryonKmS,actual:experiment.primary.measuredKmS,
        unit:"km/s", resolved:true, note:"Model galaxy"};
    }
    if (isEarth(n)) return {...ourClock, model:true};
    const row = matched.byLevel[n].ordinaryComparison[test.value];
    const scale = n === 202 ? clocks.secondsPerLocalTick/(1e9*year) : 1;
    return {prediction:row.baryonsOnly.forecastTicks*scale, actual:row.observedGapTicks*scale,
      unit:n === 202 ? "billion years":"ticks", resolved:row.excludesBaryonsOnly};
  }
  function split(n) {
    const meter = !isEarth(n) && matched.byLevel[n].ordinaryComparison;
    const matter = 100*(meter ? clocks.omegaMatter : earth.omegaM);
    const ordinary = meter ? matter*(1-meter.darkOfMatterPercent/100) : baryons*100;
    const radiation = (meter ? clocks.omegaRadiation : earth.omegaR)*100;
    return {matter, ordinary, dark:matter-ordinary, radiation, energy:100-matter-radiation};
  }
  function pie(n, big) {
    const all = budget === "whole";
    const mix = split(n);
    const unit = all ? 1 : 100/mix.matter;
    const components = [
      ["Dark matter",mix.dark*unit,"#41467d"],
      ["Ordinary matter",mix.ordinary*unit,"#e3a545"],
      ["Dark energy",all ? mix.energy : 0,"#91d4d1"],
      ["Radiation",all ? mix.radiation : 0,"#abb5bc"]
    ];
    let start = 0;
    const segments = [], parts = [];
    for (const [name,share,color] of components) {
      const end = start+share;
      segments.push(`${color} ${start}% ${end}%`);
      start = end;
      if (share) parts.push(`<li style="--dot:${color}"><span>${name}</span><b>${share.toFixed(share<.1?3:1)}%</b></li>`);
    }
    const disc = `<div class="budget-pie${big?"":" mini"}" aria-hidden="true" style="background:conic-gradient(${segments.join(",")})"><div>${big?`<strong>${(mix.dark*unit).toFixed(1)}%</strong>dark matter`:""}</div></div>`;
    return big ? disc + `<ul>${parts.join("")}</ul>` : disc;
  }
  function render() {
    const orbit = ["galaxy","macro"].includes(test.value);
    id("gravity-question").textContent = orbit ?
      "Stars and gas circle the centre of a galaxy. At the same distance from the centre, a faster orbit needs a stronger pull inward. How much of that pull is missing when the astronomer counts only the stars and the gas?" :
      "How long do distances take to grow from 80% of today’s size to 100%? Grey shows Einstein’s forecast with ordinary matter alone. Colour shows what the astronomer’s clock recorded.";
    const waitCell = n => {
      const r = reading(n);
      if (!r) return {html:"No galaxy", sub:"A galaxy is larger than everything this astronomer can see."};
      return {pair:[{value:r.prediction,label:fixed(r.prediction)+" "+r.unit},{value:r.actual,label:fixed(r.actual)+" "+r.unit}],
        sub:r.model ? "Both bars come from the model that fits our sky. Nobody has timed this wait with a clock." : r.note||""};
    };
    const gapCell = n => {
      const r = reading(n);
      if (!r) return null;
      const difference = orbit ? 1-(r.prediction/r.actual)**2 : r.actual/r.prediction-1;
      if (r.model) return {html:(100*difference).toFixed(1)+"% longer", sub:"in the model. Humans infer dark matter from galaxies, lensing and the microwave sky."};
      return {html:(100*difference).toFixed(1)+"% "+(orbit?"of the pull is missing":"longer"),
        chip:r.resolved ? "Ordinary matter alone ruled out" : "Clock too coarse to tell", ok:r.resolved};
    };
    const darkCell = n => {
      const mix = split(n), share = 100*mix.dark/mix.matter;
      return {html:share.toFixed(isEarth(n)?1:3)+"%", bar:share,
        sub:isEarth(n) ? "Planck satellite fit" : n === 202 ? "from its light meter and clock" : ""};
    };
    Kid.board(id("gravity-gaps"),{
      columns: orbit ? [
        {label:"Orbit speed at one ring",short:"Orbit speed",hint:"grey: forecast from stars and gas · colour: measured",cell:waitCell},
        {label:"The gap",hint:"share of the inward pull that stars and gas cannot explain",cell:gapCell}
      ] : [
        {label:"Wait from 80% to 100% of today’s size",short:"The wait",hint:"grey: Einstein’s forecast with ordinary matter · colour: the clock",cell:waitCell},
        {label:"The gap",hint:"how much longer the clock ran than the forecast",cell:gapCell},
        {label:"Share of matter that is dark",short:"Dark share",hint:"what the astronomer concludes",cell:darkCell}
      ],
      gap:orbit ? "A galaxy needs room and time. The ring fits from Level "+galaxy.minimumFixedAreaLevel.ringRadius+" up, and one full orbit fits into the age from Level "+galaxy.minimumFixedAreaLevel.oneOrbitAge+" up." :
        test.value==="integer" ? "A clock that counts whole ticks blurs the gap in the smallest universes." :
        "Same gap at every size: about a fifth longer than ordinary matter allows."});
    id("gravity-gap-note").innerHTML = orbit ?
      "The bars show speeds. The missing share of the pull uses speed squared. We compare one ring, 5.92 kiloparsecs from the centre of the dwarf galaxy DDO 154. The model galaxy is supplied in a separate, earlier experiment that used the first triangle size (1.631 Planck areas instead of 1.604)."+(test.value==="macro"?" In this version the baby universes get a larger radius than the size rule gives them, so the galaxy fits.":"") :
      (test.value==="integer" ? "A clock that counts whole ticks cannot separate the two forecasts at Levels 4 and 5. Their waits are 4 and 9 ticks long. " : "This clock reads to 1/64 of a tick. ")+
      "A tick is one Planck time. The gap is a difference in timing. The share of matter that is dark is a second result, from the light meter and the clock together. Both forecasts use Einstein’s equations.";
    const run = matched.byLevel[small].ordinaryComparison;
    const row = run[test.value === "integer" ? "integer" : "fractional"];
    id("gravity-say").innerHTML = orbit ? "" : Kid.say(small,
      `<p>“I counted the atoms. With those alone, Einstein gives me <b>${fixed(row.baryonsOnly.forecastTicks)} ticks</b> for the last stretch. My clock says <b>${fixed(row.observedGapTicks,3)}</b>. ${row.excludesBaryonsOnly ?
        "Something I cannot see is braking my universe. I am adding more matter to the books. The invisible kind." :
        "With a clock this coarse I cannot tell the difference. Somebody lend me a better clock."}”</p>
      <p class="kb-sub">The astronomer of Level ${small}. Select another baby universe in the table to hear from its astronomer.</p>`);
    id("dark-step-meter").textContent = `At Level ${small} the test beam lost ${(100*run.opacityTraining.lost/run.opacityTraining.launched).toFixed(1)} of every 100 photons.`;
    id("dark-step-clock").textContent = `A forecast with ${(100/(100-run.darkOfMatterPercent)).toFixed(1)} times as much matter fits the clock.`;
    id("budget-title").textContent = budget==="whole" ?
      "Add up everything that shapes the expansion. Dark energy drives the late speed-up." :
      "Set dark energy and radiation aside. How much of the matter is dark?";
    Kid.strip(id("gravity-pies"),{
      picture:pie,
      value:n=>{const mix=split(n);return (budget==="whole"?mix.dark:100*mix.dark/mix.matter).toFixed(1)+"% dark";},
      caption:n=>isEarth(n)?"Planck satellite fit":n===202?"from its light meter and clock":""});
    id("budget-note").textContent = "Every pie has the same slices because the recipe is part of the kit. Each astronomer recovers it with its own light meter and clock. At Level "+small+" the dark share of matter comes out between "+run.darkMatterIntervalPercent.map(v=>v.toFixed(3)).join("% and ")+"%. Here “dark matter” counts all matter beyond ordinary atoms and ions. In our universe that includes a small contribution from neutrinos.";
    id("gravity-notes").innerHTML = `<p>The two clock forecasts first match an earlier expansion interval. Both use the same ratio of radiation to vacuum energy in a flat Einstein model. Each fits its own clock scale. One includes only ordinary matter. The other includes the whole gravitating inventory. At Level ${small} that second prediction is ${row.full.forecastTicks.toFixed(2)} ticks, compared with ${row.observedGapTicks.toFixed(3)} recorded. The ranges ${row.fullCompatible?"overlap":"are separated"}. One tick corresponds to one Planck time by assumption. Home 1’s two clock gaps are available together. We hide one for this test. The row for our universe uses our fitted expansion history, with the time scale set to its published age. A different relation between curvature and matter can mimic a gap.</p>
    <p>In the galaxy test, the missing share is 1 − (predicted speed / measured speed)². The observed DDO 154 reference is ${galaxy.human.observedKmS} ± ${galaxy.human.observedErrorKmS} km/s. The simulated readout uses a model calibrated on a different ring. Its result can change with spectrometer precision. The two bars in each row use that row’s larger value as their full length.</p>
    <p>We use a separate ordinary-matter estimate and total density for the circles. Their difference is the sketch’s dark component. The first 83 survey notes allow any split. The extra meter finds ${run.darkOfMatterPercent.toFixed(3)}% non-ordinary matter at Level ${small}. In our universe, counting only cold dark matter gives ${inventory.planck.coldOfMatterPercent.toFixed(1)}% of all matter or ${inventory.planck.coldOfTotalEnergyPercent.toFixed(1)}% of all energy. The meter assumes a known relation between matter density and light scattered out of a beam. The baby universes use ideal instruments. Ordinary atoms and galaxies may never form there. A different expansion law or a different detector calibration can change the conclusion.</p>
    <p><a href="data/match_history.js">Clocks and matter meter</a> · <a href="data/galaxy_resolution.js">Galaxy experiment</a> · <a href="${earth.planckTable}">Planck</a> · <a href="${galaxy.human.sourceUrl}">SPARC</a></p>`;
  }
  for (const button of choices) button.onclick = () => {
    budget = button.dataset.pie;
    for (const other of choices) other.setAttribute("aria-pressed",String(button === other));
    render();
  };
  test.addEventListener("change",render);
  window.addEventListener("oph:level", e => { small = Number(e.detail.level); render(); });
  render();
})();
