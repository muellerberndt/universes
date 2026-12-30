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
    if (test.value === "galaxy") {
      if (isEarth(n)) return {prediction: galaxy.human.baryonKmS, actual:galaxy.human.observedKmS,
        unit:"km/s", resolved:true, note:"Galaxy DDO 154, measured"};
      const experiment = galaxy.byLevel[n].fixedCell;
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
    const orbit = test.value === "galaxy";
    id("gravity-question").textContent = orbit ?
      "Stars and gas circle the centre of a galaxy. At the same distance from the centre, a faster orbit needs a stronger pull inward. How much of that pull is missing when the scientist counts only the stars and the gas?" :
      "How long does the last stretch take? Grey shows Einstein’s forecast with ordinary matter alone. Colour shows the clock reading on the holographic screen. Both Earth bars are sums from the model that best matches the Planck satellite’s map of the microwave sky. The menu swaps in a clock that counts only whole ticks, or the spin of a galaxy.";
    const waitCell = n => {
      const r = reading(n);
      if (!r) return {html:"No galaxy", sub:"A galaxy is larger than everything this scientist can see."};
      return {pair:[{value:r.prediction,label:fixed(r.prediction)+" "+r.unit},{value:r.actual,label:fixed(r.actual)+" "+r.unit}],
        sub:r.model ? "Both bars are calculated from the model that best fits our sky. No clock has run long enough to time this wait." : r.note||""};
    };
    const gapCell = n => {
      const r = reading(n);
      if (!r) return null;
      const difference = orbit ? 1-(r.prediction/r.actual)**2 : r.actual/r.prediction-1;
      if (r.model) return {html:(100*difference).toFixed(1)+"% longer", sub:"in the model. Humans infer dark matter from how galaxies spin, how light bends and the glow left over from the early universe."};
      return {html:(100*difference).toFixed(1)+"% "+(orbit?"of the pull is missing":"longer"),
        chip:r.resolved ? "Atom-only forecast misses" : "Clock too coarse to tell", ok:r.resolved};
    };
    const darkCell = n => {
      const mix = split(n), share = 100*mix.dark/mix.matter;
      return {html:share.toFixed(1)+"%", bar:share,
        sub:isEarth(n) ? "from the standard model that best matches Planck’s map of the microwave sky" : "all-matter meter minus light meter"};
    };
    Kid.board(id("gravity-gaps"),{
      columns: orbit ? [
        {label:"Orbit speed at one ring",short:"Orbit speed",hint:"grey: forecast from stars and gas · colour: gas speed",cell:waitCell},
        {label:"The gap",hint:"share of the inward pull that stars and gas cannot explain",cell:gapCell}
      ] : [
        {label:"The last stretch: 80% to 100% of today’s spacing",short:"The wait",hint:"grey: ordinary-matter forecast · colour: reading on a holographic screen, or the Earth model",cell:waitCell},
        {label:"The gap",hint:"how much longer the clock ran than the forecast",cell:gapCell},
        {kind:"concluded",label:"Dark matter in her model",short:"Dark share",hint:"share of the model’s matter that the scientists conclude is dark",cell:darkCell}
      ],
      gap:orbit ? "A galaxy needs room and time. The ring fits from Level "+galaxy.minimumFixedAreaLevel.ringRadius+" up, and one full orbit fits into the age from Level "+galaxy.minimumFixedAreaLevel.oneOrbitAge+" up." :
        test.value==="integer" ? "A clock that counts whole ticks blurs the gap in the smallest universes." :
        "Same gap at every size: the clock runs about a fifth longer than the atom-only forecast."});
    const apart = n => { const c = matched.byLevel[n].ordinaryComparison.integer; return (c.full.forecastTicks-c.baryonsOnly.forecastTicks).toFixed(1); };
    id("gravity-gap-note").innerHTML = orbit ?
      "The bars show gas speed. The shortfall in the model’s pull uses speed squared. We compare one ring, 5.92 kiloparsecs (about 19,300 light-years) from the centre of the dwarf galaxy DDO 154. The model galaxy is a separate prepared experiment using the fixed OPH triangle area. Whether a galaxy forms from the repair law is open." :
      "The coloured bars of the holographic screens are the companion’s clock readings. Both Earth bars are sums from the expansion story that best matches our sky. On the holographic screen the light meter counts ordinary matter and a second meter reads all the matter. The last column is what is left of all the matter once the light meter’s share is taken away. The clock separately checks which growth forecast fits. "+
      (test.value==="integer" ? `A clock that counts only whole ticks can be off by up to one tick on each wait. At Level 4 the two forecasts are ${apart(4)} ticks apart and a whole-tick reading fits both. At Level 5 they are ${apart(5)} ticks apart. The recorded wait there separates them, as it does at Levels 6–8.` : "On this site one tick counts as "+Kid.sci(Kid.TICK,2)+" seconds, a unit physicists call the Planck time. This clock reads to 1/64 of a tick. Each clock stamp is rounded to that step, so the rows can differ a little, most of all at Level 4, where the waits are shortest. With a clock that counts only whole ticks, Level 4 cannot see the gap. Try it in the menu above.");
    const run = matched.byLevel[small].ordinaryComparison;
    const row = run[test.value === "integer" ? "integer" : "fractional"];
    id("gravity-say").innerHTML = orbit ? "" : Kid.say(small,
      `<p>“I counted the atoms. With those alone, Einstein gives me <b>${fixed(row.baryonsOnly.forecastTicks)} ticks</b> for the last stretch. My clock says <b>${fixed(row.observedGapTicks)}</b>${row.excludesBaryonsOnly ?
        ". My atom-only forecast missed. The forecast using the total-density meter fits. What did my light meter miss?" :
        ", give or take a tick. That is too coarse to rule my forecast out. Somebody lend me a better clock."}”</p>
      <p class="kb-sub">The scientist of Level ${small}. Select another baby universe in the table to hear from its scientist.</p>`);
    const times = 100/(100-run.darkOfMatterPercent);
    id("dark-step-meter").textContent = `At Level ${small} the test beam lost ${(100*run.opacityTraining.lost/run.opacityTraining.launched).toFixed(1)} of every 100 photons. That count tells the scientist how many atoms the beam met.`;
    id("dark-step-clock").textContent = `At Level ${small} the separate total-density meter gives ${times.toFixed(1)} times what the light meter finds. Take the light meter’s share away and ${run.darkOfMatterPercent.toFixed(1)}% of the model’s matter is left. The scientist books it as dark. The clock checks the two forecasts.`;
    const sample = split(small), ofMatter = (100*sample.dark/sample.matter).toFixed(1), ofAll = sample.dark.toFixed(1);
    id("budget-title").textContent = budget==="whole" ?
      `Split today’s energy in the Level ${small} scientist’s model into 100 units. All matter together takes ${sample.matter.toFixed(1)}. Its dark component takes ${ofAll}. The cosmological constant takes ${sample.energy.toFixed(1)}, with a trace of radiation. Switch to “All matter only” to see what changes.` :
      `Make a new pie using only today’s matter. In the Level ${small} fit, ${ofMatter} of every 100 matter units are assigned to the dark component. The very same component takes ${ofAll} of every 100 units in the total energy budget.`;
    const keys = id("budget-keys");
    if (keys) keys.innerHTML = [["#41467d","dark matter"],["#e3a545","ordinary matter"]].concat(budget==="whole" ? [["#91d4d1","dark energy"],["#abb5bc","radiation, the light left over from the hot early universe (a sliver)"]] : [])
      .map(([colour,name])=>`<span><i style="background:${colour}"></i>${name}</span>`).join("");
    Kid.strip(id("gravity-pies"),{
      picture:pie,
      value:n=>{const mix=split(n);return (budget==="whole"?mix.dark:100*mix.dark/mix.matter).toFixed(1)+"% dark";},
      caption:n=>(budget==="whole"?"of today’s energy budget in the model":"of the matter in the model")+(isEarth(n)?" · from the standard model that best matches Planck’s map of the microwave sky":n===202?(budget==="whole"?" · matter split by the two meters, the rest set by the growth law we supplied":" · split by the two meters"):"")});
    id("budget-note").textContent = "We hand the scientists on the holographic screens the way their universe grows, a meter for all matter and a light meter tuned to ordinary matter. Those choices decide what their pies show. The Earth pie comes from a separate Planck ΛCDM fit. At Level "+small+" the model books between "+run.darkMatterIntervalPercent.map(v=>v.toFixed(3)).join("% and ")+"% of all matter as dark. Here the fitted dark component counts the remainder after ordinary matter is subtracted. Finding its physical source is a separate test.";
    id("gravity-notes").innerHTML = `<p class="kid-box"><b>Short answer.</b> The forecasts come from Einstein’s equations with a growth law we supplied. The percentages come from two meters we supplied, one for all matter and one for ordinary matter. The clock reading is the check.</p>
    <p><b>The clock test.</b> Each scientist makes two forecasts. Both use the same Einstein model, with flat space and the same amounts of leftover light and dark energy. Both set their time scale by the earlier stretch, from 50% to 80%. One forecast holds only the ordinary matter. The other holds all the matter that has gravity. At Level ${small} the second forecast says ${row.full.forecastTicks.toFixed(2)} ticks, and the clock recorded ${row.observedGapTicks.toFixed(3)}. Their error bars ${row.fullCompatible?"overlap":"do not overlap"}. An error bar says how unsure a number is. One tick equals one Planck time because we set it that way. A companion of the scientist times both waits and sends them together. For the test we set the second wait aside while the forecast is made. So the forecast is a check within one notebook, made after the fact. The row for our universe uses the growth story that best fits our sky, with its clock set to the age scientists infer from that fit. One caution: a different link between curved space and matter can produce the same gap with no extra matter at all.</p>
    <p><b>The galaxy test.</b> The missing share of the pull is 1 − (forecast speed ÷ measured speed)². For the galaxy DDO 154 humans measured ${galaxy.human.observedKmS} ± ${galaxy.human.observedErrorKmS} km/s. The Level 202 speed comes from a model galaxy that we tuned on a different ring of DDO 154. The reading can change with how finely the instrument splits the colours of light. In each row the longer of the two bars sets the full length.</p>
    <p><b>The pies.</b> The matter split uses two readings. One meter gives total matter density. Counts of light lost from a beam give ordinary matter, using a rule we supplied for how much light the atoms knock out. Subtract to get the dark remainder. The clock tests the growth forecast separately, so a coarse clock can fail to resolve the extra pull even when the meters give a percentage. Before the light meter, the scientist’s notebook held 83 survey notes. They fit any split between ordinary and dark matter, so the light meter decides. With it, the scientist’s model books ${run.darkOfMatterPercent.toFixed(3)}% of the matter at Level ${small} as not ordinary. Here “dark matter” counts all matter beyond ordinary atoms and ions, which are atoms that have lost electrons. In our universe that includes a small contribution from neutrinos, very light particles that fly through almost everything. Counting only the slow kind that physicists call cold dark matter gives ${inventory.planck.coldOfMatterPercent.toFixed(1)}% of all matter, or ${inventory.planck.coldOfTotalEnergyPercent.toFixed(1)}% of everything. The light meter assumes a known link between the density of matter and the light scattered out of a beam. The baby universes use ideal instruments. Ordinary atoms and galaxies may never form there. A different growth law or a different calibration of the detector can change the conclusion.</p>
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
