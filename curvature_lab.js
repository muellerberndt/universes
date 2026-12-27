"use strict";

(() => {
  const host = document.getElementById("curvature-detective");
  if (!host) return;
  const report = window.OPH_CURVATURE_LAB;
  const format = n => Math.round(n).toLocaleString("en-US");
  host.innerHTML = `<h3>Can a bend in space hide missing matter?</h3>
    <p>An astronomer times three arriving flashes. Two explanations can fit those times by changing how space curves. A second instrument counts the wave crests of a light beam. Can both explanations predict its last reading?</p>
    <div class="curve-choices"><label>Universe<select data-choice="level"><option value="7">Level 7</option><option value="8">Level 8</option><option value="202">Level 202</option></select></label>
    <label>Clock precision<select data-choice="hand"><option value="fractional">Read 1/64 of a tick</option><option value="integer">Read whole ticks</option></select></label></div>
    <p data-view="clues"></p><div class="curve-models"><div><b>All the measured matter pulls</b><span data-view="full"></span></div><div><b>Only ordinary matter pulls</b><span data-view="rival"></span></div></div>
    <button class="curve-open" type="button" aria-expanded="false">Reveal the last light count</button>
    <div data-view="answer" aria-live="polite" aria-atomic="true"></div>
    <details><summary>What did the astronomer assume?</summary>
    <p>Each explanation uses Einstein’s equations for a universe that expands the same way in every direction. We keep the ordinary matter and leftover light she measured, the amount of dark energy in her model, the clock and the light counter. We allow the overall clock rate and the bend in space to change.</p>
    <p data-view="curvature"></p><p>The astronomer’s companion made all three light counts, and the astronomer had them on page 3 of its notebook. This game covers the last count while the two explanations make their predictions from the saved notes.</p>
    <a href="data/curvature_lab.js">See the saved readings and error bounds ↗</a></details>
    <aside class="curve-earth"><b>OUR UNIVERSE</b><p>The Planck satellite’s map of the microwave sky, its map of how gravity bends that light and the patterns in galaxy surveys give a bend of +0.0007 ± 0.0019. Zero, which is flat space, fits. Earth’s instruments made different measurements from the light counter here. <a href="${report.earth.sourceUrl}">The Planck satellite’s curvature comparison ↗</a></p></aside>`;
  const find = name => host.querySelector(`[data-view="${name}"]`);
  const level = host.querySelector('[data-choice="level"]');
  const hand = host.querySelector('[data-choice="hand"]');
  const open = host.querySelector(".curve-open");
  let revealed = false;

  function rangeText(band) {
    if (!band) return "The clock is too coarse to give a bounded prediction here.";
    return "Predicted counter range: " + Math.floor(band[0]).toLocaleString("en-US") + " to " + Math.ceil(band[1]).toLocaleString("en-US") + ".";
  }
  function chart(full, rival, count) {
    if (!full || !rival) return "";
    const left = Math.min(count,full[0],rival[0]), right = Math.max(count,full[1],rival[1]);
    const x = value => 109 + 515*(value-left)/(right-left);
    function segment(band,y,color) {
      const lo=x(band[0]),hi=x(band[1]);
      return `<line x1="${lo}" x2="${hi}" y1="${y}" y2="${y}" stroke="${color}" stroke-width="7" stroke-linecap="round"/>`;
    }
    return `<figure class="curve-tracks"><svg viewBox="0 0 650 73" role="img" aria-label="Prediction ranges for the final light count. A vertical marker shows the measured code.">
      <g fill="#304565" font-family="system-ui,sans-serif" font-size="14"><text x="3" y="24">All matter</text><text x="3" y="53">Ordinary only</text></g>
      ${segment(full,19,"#39786b")}${segment(rival,48,"#a26420")}
      <line x1="${x(count)}" x2="${x(count)}" y1="5" y2="60" stroke="#162740" stroke-width="2.5" stroke-dasharray="3 2"/>
      </svg><figcaption>The bars show predicted light counts on one scale. The dotted line marks the saved reading.</figcaption></figure>`;
  }
  function draw() {
    const book=report.byLevel[level.value], reading=book[hand.value];
    const [one,two,last]=book.codes;
    find("clues").textContent="The first two light counts were " + format(one) + " and " + format(two) + ".";
    find("full").textContent=rangeText(reading.fullForecast);
    find("rival").textContent=rangeText(reading.rivalForecast);
    open.textContent=revealed?"Cover the last count":"Reveal the last light count";
    open.setAttribute("aria-expanded",String(revealed));
    const limit=reading.minimumMiss;
    const answer=reading.ordinaryMatterFits ?
      `At this precision a curved model with only ordinary matter fits every clock reading and all three light counts. Its largest clock difference is ${reading.rivalWholeWitnessMaxHandResidual.toFixed(3)} tick, inside the half-tick limit. Try reading smaller parts of a tick.` :
      `Even after choosing its best allowed bend, the ordinary-matter-only explanation misses by at least ${Math.floor(limit).toLocaleString("en-US")} counter marks. The explanation with all the measured matter fits.`;
    find("answer").innerHTML=revealed ? `<p class="curve-answer">The last light count was ${format(last)}.</p><p>${answer}</p>` + chart(reading.fullForecast,reading.rivalForecast,last) : "";
    const omega=reading.omegaInterval.map(v => Number(v.toPrecision(3)).toString().replace("-","−"));
    find("curvature").textContent=`With all the measured matter, the clock readings allow a bend in space between ${omega[0]} and ${omega[1]} (rounded). Astronomers write that number as ΩK, and zero means flat. Flat space and tiny bends either way give the same recorded answers. So these readings cannot settle the shape of the whole universe.`;
  }
  [level,hand].forEach(select => select.addEventListener("change",() => {revealed=false;draw();}));
  open.addEventListener("click",() => {revealed=!revealed;draw();});
  draw();
})();
