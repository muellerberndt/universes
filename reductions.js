"use strict";

function campaignSelector(id, cases, label, render) {
  const select = document.getElementById(id);
  for (const [index, campaign] of cases.entries()) {
    select.add(new Option(label(campaign), String(index)));
  }
  select.addEventListener("change", () => render(cases[select.selectedIndex]));
  render(cases[0]);
}

function showForecast(id, steps, reading, check) {
  const target = document.getElementById(id);
  const timeline = document.createElement("p");
  timeline.className = "reading-order";
  timeline.textContent = steps;
  const comparison = document.createElement("p");
  comparison.className = "forecast-value";
  comparison.textContent = reading;
  const control = document.createElement("p");
  control.textContent = check;
  target.replaceChildren(timeline, comparison, control);
}

campaignSelector("optical-campaign", window.OPH_OPTICS.campaigns, run => run.name, run => {
  const length = value => Number(value).toFixed(8);
  const steps = "page " + run.readyPage + " · " + run.fitCount + " returns in hand   →   page " +
    run.decisionPage + " · forecast   →   page " + run.returnPage + " · echo back";
  const reading = "0 → " + run.reserved + "   ·   " + length(run.predicted) +
    " forecast   /   " + length(run.measured) + " measured";
  const budget = run.boundedForecast;
  const lower = (Math.floor(Number(budget.interval[0]) * 1e6) / 1e6).toFixed(6);
  const upper = (Math.ceil(Number(budget.interval[1]) * 1e6) / 1e6).toFixed(6);
  const check = "With ±" + budget.perStampCycles + " cycles per stamp and ±" + budget.launchFrequencyError +
    " in pilot frequency, the forecast spans " + lower + "–" + upper +
    " source clock-length units. A 10% mirror gain error shifts the exact return by " +
    Number(run.wrongPilotResidual).toFixed(8) + ", within this interval.";
  showForecast("optical-result", steps, reading, check);
});

const phaseCampaign = window.OPH_PHASE_REDUCTION;
campaignSelector("phase-campaign", [phaseCampaign.main, phaseCampaign.alternative], run => "Dial " + run.dial, run => {
  const steps = "page " + run.versions.fitConfirmed + " · common record   →   page " +
    run.versions.forecastCommitted + " · forecast   →   page " + run.versions.heldOutConfirmed + " · confirmed";
  const reading = "M–Q   ·   " + run.forecast + " forecast   /   " + run.bright +
    " of " + run.total + " bright";
  const check = "Reader " + phaseCampaign.reader + " and detector " + phaseCampaign.peer +
    " measure dial coefficients (" + run.phase.join(", ") + "). The " + run.total +
    " indexed outcomes exhaust this finite apparatus’s population.";
  showForecast("phase-result", steps, reading, check);
});
