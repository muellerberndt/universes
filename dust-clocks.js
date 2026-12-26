"use strict";

(() => {
  const records = window.OPHDustClocks;
  const get = id => document.getElementById(id);
  if (!records || !get("shell-time")) return;
  const opening = get("shell-opening");
  const weight = get("shell-weight");
  const scale = get("shell-scale");
  const rim = get("shell-rim");
  const time = get("shell-time");
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function draw(id, record) {
    const trial = record.trials[weight.value];
    const ring = trial.rims[Number(rim.value)];
    const step = Number(time.value);
    const source = weight.value === "sham" ? "No counter was added. Ada uses the undisturbed survey." :
      record.distance === 0 ? "Ada received the counter after " + record.legs.toLocaleString("en") + " neighbour exchanges." :
      "After " + record.legs + " exchanges the counter stayed 42 contacts away, outside all four survey rings.";
    const age = trial.age * (scale.value === "candles" ? records.ruler.ageFactor : 1);
    const ageRuler = el("div", undefined, "shell-age-axis");
    ageRuler.setAttribute("aria-hidden", "true");
    const ageBar = el("i");
    ageBar.style.width = (100 * age / 15) + "%";
    ageRuler.append(ageBar);
    const growth = ((ring.volume[step] - 1) * 100).toFixed(2);
    const bars = el("div", undefined, "shell-volume");
    bars.setAttribute("role", "img");
    bars.setAttribute("aria-label", "Extra volume at seven clock readings, in percent: " +
      ring.volume.map(v => ((v-1)*100).toFixed(2)).join(", ") + ". Selected " + growth + " percent.");
    ring.volume.forEach((v, i) => {
      const bar = el("i");
      bar.style.height = Math.max(2, 100*(v-1)/0.45) + "%";
      if (i === step) bar.className = "chosen";
      bars.append(bar);
    });
    get(id).replaceChildren(el("p",source), el("strong",age.toFixed(2),"shell-age"),
      el("span","billion years inferred at the centre"), ageRuler,
      el("p","Survey volume at this clock reading"), bars, el("b","+"+growth+"% room"),
      el("p","At the final reading the model stretches the light’s wavelength by " +
        (100*ring.z).toFixed(3)+"%."));
  }
  function paint() {
    const pair = records.cases.filter(c => String(c.opening) === opening.value);
    draw("shell-small", pair.find(c => c.level === 4));
    draw("shell-large", pair.find(c => c.level === 202));
    get("shell-time-label").textContent = "Reading " + (Number(time.value) + 1) + " of 7";
  }
  for (const control of [opening, weight, rim, scale]) control.addEventListener("change", paint);
  const ladder = records.ruler;
  get("shell-candle-verdict").textContent = "Ada tried shortening her ruler to " + ladder.rulerMpc.toFixed(2) +
    " million parsecs using those nearby candles. Then she predicted " + ladder.heldCurves +
    " farther light curves before looking. Their average brightness missed by only " +
    Math.abs(ladder.magnitudeResidual).toFixed(3) + " ± " + ladder.residualError.toFixed(3) +
    " magnitudes. A smooth universe without the added counter did just as well. The shorter ruler also gives Ada " +
    ladder.calibratedAgeGyr.estimate.toFixed(2) + " billion years at the centre, with a 95% scale interval of " +
    ladder.calibratedAgeGyr["95Percent"].map(x => x.toFixed(2)).join("–") +
    ". That leaves very little room for a cluster whose own age estimate starts at 11 billion years.";
  time.addEventListener("input", paint);
  paint();
})();

(() => {
  const rows = window.OPHSealedCandles;
  const get = id => document.getElementById(id);
  if (!rows || !get("candle-row")) return;
  const menu = get("candle-row");
  const open = get("candle-open");
  let revealed = false;
  for (const row of rows) {
    menu.add(new Option(row.name + " · row " + row.row));
  }
  function paint() {
    const row = rows[menu.selectedIndex];
    get("candle-forecast").textContent = row.mean.toFixed(3) + " ± " + row.error.toFixed(3) + " magnitudes";
    get("candle-context").textContent = "This record has a corrected redshift of " + row.z.toFixed(5) + ".";
    const residual = row.observed - row.mean;
    get("candle-actual").textContent = revealed ?
      row.observed.toFixed(3) + " magnitudes. The supernova looked " + (residual < 0 ? "brighter" : "fainter") +
      " than predicted by " + Math.abs(residual / row.error).toFixed(2) + " times the forecast uncertainty." :
      "Earth’s brightness record is sealed.";
    open.textContent = revealed ? "Cover the Earth record" : "Open the Earth record";
    open.setAttribute("aria-expanded", String(revealed));
  }
  open.addEventListener("click", () => { revealed = !revealed; paint(); });
  menu.addEventListener("change", () => { revealed = false; paint(); });
  paint();
})();
