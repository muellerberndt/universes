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
    unit: "Gyr", note: "Planck model"
  };

  function reading(n) {
    if (test.value === "galaxy" || test.value === "macro") {
      if (!n) return {prediction: galaxy.human.baryonKmS, actual:galaxy.human.observedKmS,
        unit:"km/s", note:"DDO 154 · SPARC"};
      const experiment = galaxy.byLevel[n][test.value === "macro" ? "halfRadius":"fixedCell"];
      if (!experiment.fits) return null;
      return {prediction:galaxy.human.baryonKmS,actual:experiment.primary.measuredKmS,
        unit:"km/s", note:"Model galaxy"};
    }
    if (!n) return ourClock;
    const row = matched.byLevel[n].ordinaryComparison[test.value];
    const scale = n === 202 ? clocks.secondsPerLocalTick/(1e9*year) : 1;
    return {prediction:row.baryonsOnly.forecastTicks*scale, actual:row.observedGapTicks*scale,
      unit:n === 202 ? "Gyr":"ticks",note:row.excludesBaryonsOnly ? "Gap resolved":"Too close to tell"};
  }
  function bar(value,unit,width,style) {
    return `<div class="gap-bar ${style}"><i style="width:${width}%"></i><span>${Number(value.toFixed(2))} ${unit}</span></div>`;
  }
  function chart(n, label, orbit) {
    const r = reading(n);
    const title = `<h4>${label}</h4>`;
    if (!r) return `<article>${title}<strong>Too small</strong><p class="hint">This galaxy would exceed the available radius. No orbit reading.</p></article>`;
    const difference = orbit ? 1-(r.prediction/r.actual)**2 : r.actual/r.prediction-1;
    const max = Math.max(r.prediction, r.actual);
    return `<article>${title}<strong>${(100*difference).toFixed(1)}%</strong>
      <span class="gap-kind">${orbit?"unexplained pull":"longer wait"}</span>
      ${bar(r.prediction,r.unit,100*r.prediction/max,"prediction")}
      ${bar(r.actual,r.unit,100*r.actual/max,"observed")}
      <p class="hint">${r.note}</p></article>`;
  }
  function mix(n,label) {
    const all = budget === "whole";
    const meter = n && matched.byLevel[n].ordinaryComparison;
    const matter = 100*(n ? clocks.omegaMatter : earth.omegaM);
    const ordinary = n ? matter*(1-meter.darkOfMatterPercent/100) : baryons*100;
    const radiation = (n ? clocks.omegaRadiation : earth.omegaR)*100;
    const dark = matter - ordinary;
    const unit = all ? 1 : 100/matter;
    const components = [
      ["Dark matter",dark*unit,"#41467d"],
      ["Ordinary matter",ordinary*unit,"#e3a545"],
      ["Dark energy",all ? 100-matter-radiation : 0,"#91d4d1"],
      ["Radiation",all ? radiation : 0,"#abb5bc"]
    ];
    let start = 0;
    const segments = [];
    const parts = [];
    for (const [name,share,color] of components) {
      const end = start+share;
      segments.push(`${color} ${start}% ${end}%`);
      start = end;
      if (share) parts.push(`<li style="--dot:${color}"><span>${name}</span><b>${share ? share.toFixed(share<.1?3:1)+"%" : "—"}</b></li>`);
    }
    return `<article><h4>${label}</h4><div class="budget-pie" aria-hidden="true" style="background:conic-gradient(${segments.join(",")})"><div><strong>${(dark*unit).toFixed(1)}%</strong>dark matter</div></div><ul>${parts.join("")}</ul></article>`;
  }
  function render() {
    const orbit = ["galaxy","macro"].includes(test.value);
    id("gravity-question").textContent = orbit ?
      "At the same radius, faster orbits need a stronger inward pull. How much of the pull is missing when we count just the stars and gas?" :
      "How long does it take for distances to grow from 80% of today’s size to 100%? Compare the predicted wait with the time on the clock.";
    id("gravity-reading-key").textContent = orbit ? "Orbital speed" : "Clock reading or Planck fit";
    const worlds = [[small,"Level "+small],[202,"Level 202 slice"],[null,"Our universe"]];
    id("gravity-gaps").innerHTML = worlds.map(([n,label])=>chart(n,label,orbit)).join("");
    id("gravity-gap-note").textContent = orbit ?
      "The bars show speed. The missing fraction of the pull uses speed squared. Here we compare one ring, 5.92 kiloparsecs from the centre. The galaxy is supplied in a separate experiment with the original size rule or a larger radius." :
      "The percentage shows how much longer the wait was than predicted. It is a timing gap, separate from the fraction of matter that is dark. Einstein’s equations describe both models. Gyr means billion years.";
    id("budget-title").textContent = budget==="whole" ?
      "Today’s ΛCDM picture includes dark energy, which drives the late acceleration." :
      "Set dark energy and radiation aside. How much of the matter is dark?";
    id("gravity-pies").innerHTML = worlds.map(([n,label])=>mix(n,label)).join("");
    id("budget-note").textContent = "Here “dark matter” counts all matter beyond ordinary atoms and ions. That includes a small neutrino contribution in our universe. The sketch supplies the mix, then observers estimate it from how much light an ionized gas scatters.";
    const run = matched.byLevel[small].ordinaryComparison[test.value === "fractional"?"fractional":"integer"];
    id("gravity-notes").innerHTML = `<p>The two clock forecasts first match an earlier expansion interval. Both use the same ratio of radiation to vacuum energy in a flat Einstein model. Each fits its own clock scale. One includes only ordinary matter. The other includes the whole gravitating inventory. At Level ${small} that second prediction is ${run.full.forecastTicks.toFixed(2)} ticks, compared with ${run.observedGapTicks.toFixed(3)} recorded. The ranges ${run.fullCompatible?"overlap":"are separated"}. One tick corresponds to one Planck time by assumption. Home 1’s two clock gaps are already available together. We hide one for this test. The Earth column uses our fitted expansion history, with the time scale set to its published age. A different relation between curvature and matter can mimic a gap.</p>
    <p>In the galaxy test, the missing share is 1 − (predicted speed / measured speed)². The observed DDO 154 reference is ${galaxy.human.observedKmS} ± ${galaxy.human.observedErrorKmS} km/s. The simulated readout uses a model calibrated on a different ring. Its result can change with spectrometer precision. The bars in each column use that column’s larger value as their full length.</p>
    <p>We use a separate ordinary-matter estimate and total density for the circles. Their difference is the sketch’s dark component. The first 83 survey notes allow any split. The extra meter finds ${matched.byLevel[small].ordinaryComparison.darkOfMatterPercent.toFixed(3)}% non-ordinary matter at Level ${small}. In our universe, counting only cold dark matter gives ${inventory.planck.coldOfMatterPercent.toFixed(1)}% of all matter or ${inventory.planck.coldOfTotalEnergyPercent.toFixed(1)}% of all energy. The meter assumes a known relation between matter density and light scattered out of a beam. The tiny spheres use ideal instruments. Ordinary atoms and galaxies may never form there. A different expansion law or a different detector calibration can change the conclusion.</p>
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
