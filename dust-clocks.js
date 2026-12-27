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
    const plain = record.trials.sham.rims[Number(rim.value)];
    const control = weight.value === "sham";
    const source = control ? "No extra counter. Ada’s sums hand back the age that came with the Earth ruler." :
      record.distance === 0 ? "The extra counter reached Ada after " + record.legs.toLocaleString("en") + " payments from home to home." :
      "After " + record.legs + " payments the extra counter stopped " + record.distance +
      " steps from Ada, outside all four rings. Her sums come out as if there were no extra counter.";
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
      el("span","billion years: Ada’s age for her own neighbourhood"), ageRuler,
      el("p","Extra room Einstein’s equations put inside the ring, reading by reading"), bars,
      el("b","+"+growth+"% room" + (control ? "" :
        " (+" + ((plain.volume[step] - 1) * 100).toFixed(2) + "% with no extra counter)")),
      el("p","By the last reading, Einstein’s equations have stretched the light from this ring by " +
        (100*ring.z).toFixed(3)+"%" + (control ? "." : " (" + (100*plain.z).toFixed(3) + "% with no extra counter).")));
  }
  function paint() {
    const pair = records.cases.filter(c => String(c.opening) === opening.value);
    draw("shell-small", pair.find(c => c.level === 4));
    draw("shell-large", pair.find(c => c.level === 202));
    get("shell-time-label").textContent = "Reading " + (Number(time.value) + 1) + " of 7";
  }
  for (const control of [opening, weight, rim, scale]) control.addEventListener("change", paint);
  const ladder = records.ruler;
  get("shell-candle-verdict").textContent = "So Ada shortened her ruler to " + ladder.rulerMpc.toFixed(2) +
    " megaparsecs, the length the nearby candles ask for. With it she forecast " + ladder.heldCurves +
    " farther light curves before looking. Their average brightness came out " +
    Math.abs(ladder.magnitudeResidual).toFixed(3) + " ± " + ladder.residualError.toFixed(3) +
    " magnitudes from her forecast. A smooth universe with no extra counter did just as well. With the shorter ruler her model gives her neighbourhood an age of " +
    ladder.calibratedAgeGyr.estimate.toFixed(2) + " billion years (" +
    ladder.calibratedAgeGyr["95Percent"].map(x => x.toFixed(2)).join(" to ") +
    " if only the ruler’s own error is counted). The star cluster needs at least 11.00. It fits with nothing to spare.";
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
    menu.add(new Option(row.name + " · survey row " + row.row));
  }
  function paint() {
    const row = rows[menu.selectedIndex];
    get("candle-forecast").textContent = row.mean.toFixed(3) + " ± " + row.error.toFixed(3) + " magnitudes";
    get("candle-context").textContent = "The light of this supernova arrived stretched by " + (100 * row.z).toFixed(2) +
      "% (a redshift of " + row.z.toFixed(5) + ").";
    const residual = row.observed - row.mean;
    get("candle-actual").textContent = revealed ?
      row.observed.toFixed(3) + " magnitudes. The supernova looked " + (residual < 0 ? "brighter" : "fainter") +
      " than forecast, by " + Math.abs(residual / row.error).toFixed(2) + " error bars." :
      "Earth’s brightness record is covered.";
    open.textContent = revealed ? "Cover the Earth record" : "Open the Earth record";
    open.setAttribute("aria-expanded", String(revealed));
  }
  open.addEventListener("click", () => { revealed = !revealed; paint(); });
  menu.addEventListener("change", () => { revealed = false; paint(); });
  paint();
})();
