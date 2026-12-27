"use strict";

(() => {
  const experiment = window.OPH_BORN_SLITS;
  const el = id => document.getElementById(id);
  const level = el("quantum-level"), setting = el("quantum-setting");
  const phase = el("quantum-phase"), policy = el("quantum-policy");
  const prefix = el("quantum-prefix");
  const play = el("quantum-play");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let player = null;
  function stopPlayback() {
    if (player !== null) { clearInterval(player); player = null; }
    play.setAttribute("aria-pressed","false");
    play.textContent = "Play click by click";
    el("quantum").dataset.clickPlay="off";
    el("quantum-totals").setAttribute("aria-live","polite");
  }
  function playClicks() {
    if (player !== null) { stopPlayback(); return; }
    if (Number(prefix.value) >= Number(prefix.max)) prefix.value = "0";
    play.setAttribute("aria-pressed","true");
    play.textContent="Pause clicks";
    el("quantum").dataset.clickPlay="on";
    el("quantum-totals").setAttribute("aria-live","off");
    showPrefix();
    player=setInterval(()=>{
      if (document.hidden || el("quantum").hidden) { stopPlayback(); return; }
      prefix.value=String(Math.min(Number(prefix.max),Number(prefix.value)+1));
      showPrefix();
      if (Number(prefix.value) === Number(prefix.max)) stopPlayback();
    }, reducedMotion.matches ? 260 : 110);
  }
  const pct = share => (100 * share).toFixed(1) + "%";
  const campaigns = Object.values(experiment.byLevel).flatMap(book => Object.values(book.policies));
  const acrossCampaigns = Math.min(1, campaigns.length * Math.min(...campaigns.map(book=>book.bornFit.pValue)));

  function option(select, value, name) { select.add(new Option(name, String(value))); }
  for (const n of experiment.levels) option(level, n, "Level " + n);
  for (const prep of experiment.settings) option(setting, prep.id, prep.label);
  for (const angle of experiment.phases) option(phase, angle, angle + "°" + (angle === 60 ? " · reserved" : ""));
  const description = {
    coherent:"With both paths open, their arrows add before squaring. The relative phase moves the bright fringe across the detector.",
    tagged:"Orthogonal path tags distinguish the two alternatives. The prepared detector sums their intensities and the interference contrast vanishes.",
    screened:"Partly distinguishable routes retain some interference. A separate marker comparison calibrates the overlap of their tags.",
    oneA:"Only path A is open. The six screen bins have the same forecast, and the blocked route contributes stopped launches.",
    oneB:"Only path B is open. The six screen bins have the same forecast, and the blocked route contributes stopped launches.",
    closed:"Both paths are closed. Every recorded launch stops before the screen. The total number of attempts is still observable.",
  };
  level.value = String(window.ophTestedLevel || 7);
  setting.value = "coherent";
  phase.value = "60";
  policy.value = "equal";

  function visibleRow() {
    const levelBook = experiment.byLevel[level.value];
    const exposure = levelBook.policies[policy.value];
    const row = exposure.rows.find(item => item.setting === setting.value && item.phase === Number(phase.value));
    return {levelBook,exposure,row};
  }

  const bins = [];
  for (const angle of experiment.screenAngles) {
    const slot = document.createElement("div");
    slot.className = "q-slot";
    const well = document.createElement("div");
    well.className = "q-well";
    const column = document.createElement("div"), born = document.createElement("i"), rival = document.createElement("i");
    column.className = "q-fill"; born.className = "q-line"; rival.className = "q-dash";
    well.append(column, born, rival);
    const tag = document.createElement("div");
    tag.className = "q-angle"; tag.textContent = angle + "°";
    const tally = document.createElement("span"); tally.className = "q-tally";
    slot.append(well,tag,tally);
    el("quantum-bars").append(slot);
    bins.push({column,born,rival,tally});
  }

  function testP(value) {
    return value < 0.001 ? Number(value).toExponential(2) : Number(value).toFixed(3);
  }
  function showStat(exposure, row) {
    const t = exposure.tests.quartic;
    const head = t.reject ? "This run rejects the specified fourth-power rule." : "This run leaves the specified fourth-power rule compatible at the chosen cutoff.";
    const fit = exposure.bornFit;
    const fitFinding = fit.reject ? " The stricter check over every bin of all six held-back settings in this batch rang against the square rule we supplied (adjusted p = " + fit.pValue.toFixed(5) + "). The bin it rang on is named below." : " The stricter check over every bin of all six held-back settings stays quiet in this batch.";
    el("quantum-verdict-text").textContent = head + fitFinding + " The complete reserved 60° run with both paths open recorded " +
      t.observed.toLocaleString("en-US") + " of " + t.n.toLocaleString("en-US") + " launches in the preselected 300° bin. Born predicts " + pct(t.born) + " there, the normalized fourth-power rule " + pct(t.rival) + "." +
      (row.setting !== "coherent" || row.phase !== 60 ? " The displayed preparation is a separate control or training run." : "");
    el("quantum-statistics").textContent = "The fourth-power rule is ruled out if the bin chosen in advance gets " + t.criticalMax + " clicks or fewer. Under that rule, a count as low as this one would turn up by luck with a chance of " +
      testP(t.pValue) + ", and the cutoff is " + t.alpha.toFixed(2) + ". If the square rule is right, a run of this size rules the rival out with a chance of " + pct(t.power) +
      ". The square rule squares the arrow. The rival squares each bin’s brightness once more and then rescales the six bins so that the same share of launches gets through. We supply the arrows, the marker, fair dice and the square rule that picks each click. The homes’ sharing rule gives Ada and Bea identical copies of every click.";
    const marginal = fit.bin === 6 ? "the stopped launches" : "the " + experiment.screenAngles[fit.bin] + "° bin";
    const fitLabel = (experiment.settings.find(prep => prep.id === fit.setting) || {label: fit.setting}).label;
    const marginalRow = exposure.rows.find(candidate => candidate.phase === 60 && candidate.setting === fit.setting);
    const marginalCount = fit.bin === 6 ? marginalRow.stopped : marginalRow.counts[fit.bin];
    const marginalChance = fit.bin === 6 ? marginalRow.stopProbability : marginalRow.probabilities[fit.bin];
    el("quantum-born-fit").textContent = "Across the six held-back settings, " + fit.checks + " checks compare the count in each bin, stopped launches included, with the square rule. The worst is " + marginal + " of the setting “" + fitLabel + "”, with " + marginalCount + " counted where " + (marginalChance * marginalRow.trials).toFixed(1) + " were expected. Luck alone gives a bin this far off with a chance of " + testP(fit.minimumMarginalP) + ". Allowing for all " + fit.checks + " checks, the chance is " + testP(fit.pValue) + ", against a threshold of " + pct(fit.alpha) + ". Allowing for all twelve batches of levels and budgets as well, it is " + testP(acrossCampaigns) + ".";
    const marker = exposure.marker;
    const mixture = exposure.tests.mixture;
    el("quantum-marker").textContent = "With a partial path mark, a separate comparison recorded " + marker.bright + "/" + marker.trials + " bright results. From that, the two routes still overlap by " + marker.estimatedOverlap.toFixed(3) + " (with 95% confidence between " + marker.overlapInterval.map(x=>x.toFixed(3)).join(" and ") + "), which forecasts " + pct(marker.predictedPeak) + " of the clicks in the peak bin of the held-back run. The screen recorded " + marker.peakCount + "/" + marker.trials + " and " + (marker.compatible ? "passed" : "missed") + " the stated tolerance." + " A separate test: if the held-back run with both paths open were a heap without stripes, one sixth in every bin, counts this uneven would turn up with a chance of " + testP(mixture.pValue) + ".";
  }

  function showPrefix() {
    const {exposure, row} = visibleRow();
    const n = Number(prefix.value);
    const observed = [0,0,0,0,0,0,0];
    for (let i=0; i<n; i++) observed[Number(row.encodedClicks[i])]++;
    const fractions = observed.slice(0,6).map(count=>n ? count/n : 0);
    const scale = Math.max(...fractions,...row.probabilities,...row.rivalProbabilities) > 0.5 ? 1 : 0.5;
    const screenCount = n-observed[6];
    el("quantum-progress").textContent = n.toLocaleString("en-US") + " / " + row.trials.toLocaleString("en-US");
    el("quantum-next").disabled = n === row.trials;
    el("quantum-all").disabled = n === row.trials;
    el("quantum-first").disabled = n === 1;
    el("quantum-scale").textContent = "Vertical scale 0–" + pct(scale) + " of all launches. Each bin is labelled by its place along the stripe, given as an angle.";
    const table = el("quantum-cells");
    table.replaceChildren();
    function addRow(label, count, prediction, alternative) {
      const tr = document.createElement("tr"), th=document.createElement("th");
      th.scope="row"; th.textContent=label;tr.append(th);
      for(const value of [count.toLocaleString("en-US") + (n ? " (" + pct(count / n) + ")" : ""),pct(prediction),pct(alternative)])tr.insertCell().textContent=value;
      table.append(tr);
    }
    bins.forEach(({column,born,rival,tally}, i) => {
      column.style.height = pct(fractions[i]/scale);
      born.style.bottom = pct(row.probabilities[i]/scale);
      rival.style.bottom = pct(row.rivalProbabilities[i]/scale);
      tally.textContent = observed[i].toLocaleString("en-US");
      addRow(experiment.screenAngles[i] + "°",observed[i],row.probabilities[i],row.rivalProbabilities[i]);
    });
    addRow("Stopped",observed[6],row.stopProbability,row.stopProbability);
    el("quantum-bars").setAttribute("aria-label", "Detector counts by screen phase " + experiment.screenAngles.map((a,i)=>a + " degrees, " + observed[i] + " clicks").join(". "));
    el("quantum-totals").textContent = n.toLocaleString("en-US") + " launches. " + screenCount.toLocaleString("en-US") + " screen clicks. " + observed[6].toLocaleString("en-US") + " stopped." + (n ? "" : " No observed fraction is defined before the first launch.");
    const bright = (6 - row.phase / 60) % 6, dark = (bright + 3) % 6;
    const pair = observed[bright] + observed[dark];
    const expectedPair = row.probabilities[bright] + row.probabilities[dark];
    const measuredVisibility = pair ? ((observed[bright] - observed[dark]) / pair).toFixed(2) : "undefined with zero clicks in this pair";
    const forecastVisibility = expectedPair ? ((row.probabilities[bright] - row.probabilities[dark]) / expectedPair).toFixed(2) : "undefined for a closed screen";
    el("quantum-visibility").textContent = "Fringe visibility on the preselected " + experiment.screenAngles[bright] + "° and " + experiment.screenAngles[dark] + "° bins is " + measuredVisibility + ". The Born forecast is " + forecastVisibility + ". Finite samples can fluctuate.";
    const last = n ? Number(row.encodedClicks[n-1]) : null;
    el("quantum-last-click").textContent = last === null ? "The detector book is ready for its first launch." : last === 6 ? "The latest launch stopped at the mask." : "The latest click landed in the " + experiment.screenAngles[last] + "° bin.";
    el("quantum-current").textContent=setting.selectedOptions[0].text + " · " + phase.value + "°";
    el("quantum-explanation").textContent=description[row.setting];
    const reserved = row.phase === 60;
    el("quantum-provenance").textContent = reserved
      ? "Bea at home 3 recorded these clicks, held back for the test. Ada at home 0 sealed her forecast on page 1 and received the original clicks on page 2."
      : "Ada at home 0 recorded these practice clicks herself. She uses them to set her forecast before Bea’s held-back clicks arrive.";
    el("quantum-provenance").textContent += " The slider plays the clicks in the order they were recorded. Its steps have no length in seconds.";
    el("quantum-address").textContent = row.address + " · author " + row.home + " · local acquisitions " + row.firstTrial + "–" + row.lastTrial;
    el("quantum-budget-note").textContent = "This run allowed " + exposure.shotsPerSetting + " launches per setting. " + (policy.value === "equal" ? "The equal budget gives every level the same planned precision. The counts that actually come out still differ." : "The budget that changes with the level is our choice. A different budget changes how sharply a rival can be ruled out, even with the same rule for the odds.") + " The Level 202 entry uses the same small region around the receivers. Nothing here gives the detector a length in metres or claims a free electron.";
    showStat(exposure,row);
  }

  function resetExposure() {
    stopPlayback();
    const {row} = visibleRow();
    prefix.max=String(row.trials);prefix.value=String(row.trials);
    showPrefix();
  }
  for(const control of [setting,phase,policy])control.addEventListener("change",resetExposure);
  prefix.addEventListener("input",()=>{stopPlayback();showPrefix();});
  play.addEventListener("click",playClicks);
  window.addEventListener("oph:tab", e=>{if(e.detail.panel!=="quantum")stopPlayback();});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stopPlayback();});
  reducedMotion.addEventListener("change",stopPlayback);
  el("quantum-first").addEventListener("click",()=>{stopPlayback();prefix.value="1";showPrefix();});
  el("quantum-next").addEventListener("click",()=>{stopPlayback();prefix.value=String(Math.min(Number(prefix.max),Number(prefix.value)+1));showPrefix();});
  el("quantum-all").addEventListener("click",()=>{stopPlayback();prefix.value=prefix.max;showPrefix();});
  level.addEventListener("change",()=>{
    const n=Number(level.value);
    if(n === 202)resetExposure();
    else window.dispatchEvent(new CustomEvent("oph:level",{detail:{level:n}}));
  });
  window.addEventListener("oph:level",event=>{
    const n=Number(event.detail.level);
    if(n>=4 && n<=8){level.value=String(n);resetExposure();}
  });
  resetExposure();
})();
