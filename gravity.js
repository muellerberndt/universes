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
      "How long does the last stretch take? Grey shows Einstein’s forecast with ordinary matter alone. Colour shows what the astronomer’s clock recorded. The menu swaps in a clock that counts only whole ticks, or the spin of a galaxy.";
    const waitCell = n => {
      const r = reading(n);
      if (!r) return {html:"No galaxy", sub:"A galaxy is larger than everything this astronomer can see."};
      return {pair:[{value:r.prediction,label:fixed(r.prediction)+" "+r.unit},{value:r.actual,label:fixed(r.actual)+" "+r.unit}],
        sub:r.model ? "Both bars are calculated from the model that best fits our sky. No clock has run long enough to time this wait." : r.note||""};
    };
    const gapCell = n => {
      const r = reading(n);
      if (!r) return null;
      const difference = orbit ? 1-(r.prediction/r.actual)**2 : r.actual/r.prediction-1;
      if (r.model) return {html:(100*difference).toFixed(1)+"% longer", sub:"in the model. Humans infer dark matter from how galaxies spin, how light bends and the glow left over from the early universe."};
      return {html:(100*difference).toFixed(1)+"% "+(orbit?"of the pull is missing":"longer"),
        chip:r.resolved ? "Ordinary matter alone ruled out" : "Clock too coarse to tell", ok:r.resolved};
    };
    const darkCell = n => {
      const mix = split(n), share = 100*mix.dark/mix.matter;
      return {html:share.toFixed(1)+"%", bar:share,
        sub:isEarth(n) ? "from the Planck satellite’s map of the sky" : n === 202 ? "from its light meter and clock" : ""};
    };
    Kid.board(id("gravity-gaps"),{
      columns: orbit ? [
        {label:"Orbit speed at one ring",short:"Orbit speed",hint:"grey: forecast from stars and gas · colour: measured",cell:waitCell},
        {label:"The gap",hint:"share of the inward pull that stars and gas cannot explain",cell:gapCell}
      ] : [
        {label:"The last stretch: 80% to 100% of today’s size",short:"The wait",hint:"grey: Einstein’s forecast with ordinary matter · colour: the clock, a reading",cell:waitCell},
        {label:"The gap",hint:"how much longer the clock ran than the forecast",cell:gapCell},
        {label:"Dark matter the model needs",short:"Dark share",hint:"as a share of all matter · an inference",cell:darkCell}
      ],
      gap:orbit ? "A galaxy needs room and time. The ring fits from Level "+galaxy.minimumFixedAreaLevel.ringRadius+" up, and one full orbit fits into the age from Level "+galaxy.minimumFixedAreaLevel.oneOrbitAge+" up." :
        test.value==="integer" ? "A clock that counts whole ticks blurs the gap in the smallest universes." :
        "Same gap at every size: about a fifth longer than ordinary matter allows."});
    const apart = n => { const c = matched.byLevel[n].ordinaryComparison.integer; return (c.full.forecastTicks-c.baryonsOnly.forecastTicks).toFixed(1); };
    id("gravity-gap-note").innerHTML = orbit ?
      "The bars show speeds. The missing share of the pull uses speed squared. We compare one ring, 5.92 kiloparsecs (about 19,300 light-years) from the centre of the dwarf galaxy DDO 154. We typed the model galaxy in for a separate, earlier experiment that used the first triangle size (1.631 Planck areas instead of 1.604). Whether a galaxy forms on a screen by itself is an open question."+(test.value==="macro"?" In this version the baby universes get a larger radius than the size rule gives them, so the galaxy fits.":"") :
      "The coloured bars are readings: waits timed on a clock. The last column is an inference. The light meter gives the visible matter, the clock gives the total, and the model books the difference as dark matter. "+
      (test.value==="integer" ? `A clock that counts only whole ticks can be off by up to one tick on each wait. At Levels 4 and 5 the forecasts with and without dark matter lie only ${apart(4)} and ${apart(5)} ticks apart, so this clock cannot tell which one is right. From Level 6 up the waits are long enough.` : "One tick is "+Kid.sci(Kid.TICK,2)+" seconds, a unit physicists call the Planck time. This clock reads to 1/64 of a tick. Each clock stamp is rounded to that step, so the rows can differ by a tenth or two of a percent. With a clock that counts only whole ticks, Levels 4 and 5 cannot see the gap. Try it in the menu above.");
    const run = matched.byLevel[small].ordinaryComparison;
    const row = run[test.value === "integer" ? "integer" : "fractional"];
    id("gravity-say").innerHTML = orbit ? "" : Kid.say(small,
      `<p>“I counted the atoms. With those alone, Einstein gives me <b>${fixed(row.baryonsOnly.forecastTicks)} ticks</b> for the last stretch. My clock says <b>${fixed(row.observedGapTicks)}</b>${row.excludesBaryonsOnly ?
        ". The clock is a reading, so my forecast has to give way. I am adding matter to the books until it fits. The invisible kind." :
        ", give or take a tick. That is too coarse to rule my forecast out. Somebody lend me a better clock."}”</p>
      <p class="kb-sub">The astronomer of Level ${small}. Select another baby universe in the table to hear from its astronomer.</p>`);
    const times = 100/(100-run.darkOfMatterPercent);
    id("dark-step-meter").textContent = `At Level ${small} the test beam lost ${(100*run.opacityTraining.lost/run.opacityTraining.launched).toFixed(1)} of every 100 photons. That count tells the astronomer how many atoms the beam met.`;
    id("dark-step-clock").textContent = `At Level ${small} a forecast with ${times.toFixed(1)} times as much matter fits the clock. That is ${(times-1).toFixed(1)} unseen parts for every part the light meter found, so ${run.darkOfMatterPercent.toFixed(1)}% of all matter would be dark.`;
    const sample = split(small), ofMatter = (100*sample.dark/sample.matter).toFixed(1), ofAll = sample.dark.toFixed(1);
    id("budget-title").textContent = budget==="whole" ?
      `Add up everything that shapes the growth of space: matter, which slows it, and dark energy, which speeds it up. Dark matter comes to ${ofAll}% of everything. The ${ofMatter}% in the table above is the same dark matter, as a share of matter alone. Press “Share of matter” to see that pie.` :
      `Set dark energy and radiation aside and look at matter alone. The same dark matter is ${ofMatter}% of all matter, the number from the table above. It was ${ofAll}% of everything.`;
    const keys = id("budget-keys");
    if (keys) keys.innerHTML = [["#41467d","dark matter"],["#e3a545","ordinary matter"]].concat(budget==="whole" ? [["#91d4d1","dark energy"],["#abb5bc","radiation, the light left over from the hot early universe (a sliver)"]] : [])
      .map(([colour,name])=>`<span><i style="background:${colour}"></i>${name}</span>`).join("");
    Kid.strip(id("gravity-pies"),{
      picture:pie,
      value:n=>{const mix=split(n);return (budget==="whole"?mix.dark:100*mix.dark/mix.matter).toFixed(1)+"% dark";},
      caption:n=>(budget==="whole"?"of everything":"of all matter")+(isEarth(n)?" · from the Planck satellite’s map of the sky":n===202?" · from its light meter and clock":"")});
    id("budget-note").textContent = "Every pie has the same slices because we typed the mix of our own universe into every kit. Each astronomer measures it back with its own light meter and clock. At Level "+small+" the model books between "+run.darkMatterIntervalPercent.map(v=>v.toFixed(3)).join("% and ")+"% of all matter as dark. Here “dark matter” means all the matter that the light meter does not see.";
    id("gravity-notes").innerHTML = `<p><b>The clock test.</b> Each astronomer makes two forecasts. Both use the same Einstein model of a flat universe, with the same balance between radiation and dark energy. Both set their time scale by the earlier stretch, from 50% to 80%. One forecast holds only the ordinary matter. The other holds all the matter that has gravity. At Level ${small} the second forecast says ${row.full.forecastTicks.toFixed(2)} ticks, and the clock recorded ${row.observedGapTicks.toFixed(3)}. Their error bars ${row.fullCompatible?"overlap":"do not overlap"}. An error bar says how unsure a number is. One tick equals one Planck time because we set it that way. A companion of the astronomer times both waits and sends them together. For the test we set the second wait aside while the forecast is made. So the forecast is a check within one notebook, made after the fact. The row for our universe uses the growth history that best fits our sky, with its clock set to the published age. One caution: a different link between curved space and matter can produce the same gap with no extra matter at all.</p>
    <p><b>The galaxy test.</b> The missing share of the pull is 1 − (forecast speed ÷ measured speed)². For the galaxy DDO 154 humans measured ${galaxy.human.observedKmS} ± ${galaxy.human.observedErrorKmS} km/s. The Level 202 speed comes from a model galaxy that was calibrated on a different ring of that galaxy. The reading can change with how finely the instrument splits the colours of light. In each row the longer of the two bars sets the full length.</p>
    <p><b>The pies.</b> They use two numbers: the ordinary matter from the light meter and the total from the clock. The difference is the dark part. Before the light meter, the astronomer’s notebook held 83 survey notes. They allow any split between the two, so the light meter decides. With it, ${run.darkOfMatterPercent.toFixed(3)}% of the matter at Level ${small} is not ordinary. Here “dark matter” counts all matter beyond ordinary atoms and ions, which are atoms that have lost electrons. In our universe that includes a small contribution from neutrinos, very light particles that fly through almost everything. Counting only the slow kind that physicists call cold dark matter gives ${inventory.planck.coldOfMatterPercent.toFixed(1)}% of all matter, or ${inventory.planck.coldOfTotalEnergyPercent.toFixed(1)}% of everything. The light meter assumes a known link between the density of matter and the light scattered out of a beam. The baby universes use ideal instruments. Ordinary atoms and galaxies may never form there. A different growth law or a different calibration of the detector can change the conclusion.</p>
    <p><a href="data/match_history.js">Clocks and light meter</a> · <a href="data/galaxy_resolution.js">Galaxy experiment</a> · <a href="${earth.planckTable}">Planck satellite table</a> · <a href="${galaxy.human.sourceUrl}">SPARC galaxy catalogue</a></p>`;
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
