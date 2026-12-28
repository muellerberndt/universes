"use strict";

// What would prove OPH wrong? The scoreboard: how many error bars lie between each
// measurement and the value that OPH gives for Level 202. The rows from the microwave sky and the distance
// ladder read data/matched-level202.js. The others are the published comparisons named
// in the table view: the synthesis paper and OPH's empirical status on GitHub.
(() => {
  const host = document.getElementById("prove-scoreboard");
  if (!host) return;
  const ref = (window.OPH_MATCHED_SKY || {}).reference || {};
  const pull = (key, fallback) => ref[key] ? Math.abs(ref[key].standard_errors) : fallback;
  const fit = (key, digits, fallback) => ref[key] ? Number(ref[key].fit).toFixed(digits) : fallback;
  const MAX = 7;
  // [comparison, data, low, high of a spread (0 for one value), used to pick the level, Level 202, measured]
  const ROWS = [
    ["Age of the universe", "the microwave sky", pull("age_Gyr", .58), 0, true,
      fit("age_Gyr", 2, "13.81") + " billion years", "13.797 ± 0.023 billion years (Planck)"],
    ["Expansion rate", "the microwave sky", pull("H0_km_s_Mpc", .63), 0, true,
      fit("H0_km_s_Mpc", 2, "67.02") + " km/s per megaparsec", "67.36 ± 0.54 (Planck)"],
    ["Share of matter", "the microwave sky", pull("matter_share", .62), 0, true,
      (ref.matter_share ? (100 * ref.matter_share.fit).toFixed(2) : "31.98") + "%", "31.53 ± 0.73% (Planck)"],
    ["Tilt of the earliest ripples", "four fits of the microwave sky", .3, 2.4, false,
      "0.966021", "from 0.9649 ± 0.0042 (Planck) to 0.9743 ± 0.0034 (Atacama Cosmology Telescope with Planck, lensing and DESI)"],
    ["Dark energy that stays the same", "DESI, the microwave sky and exploding stars", 2.8, 4.2, false,
      "the same at every time", "a change, preferred in DESI’s own analysis with each of three collections of exploding stars"],
    ["Cosmological constant", "the energy of empty space · DESI galaxies with the microwave sky", 4.3, 0, false,
      "1.071 × 10⁻⁵² per square metre", "1.136 ± 0.015 × 10⁻⁵² per square metre"],
    ["Expansion rate", "the distance ladder", pull("H0_against_distance_ladder", 5.8), 0, false,
      fit("H0_against_distance_ladder", 2, "67.02") + " km/s per megaparsec", "73.04 ± 1.04 (Riess and colleagues)"]
  ];
  const pos = v => (100 * Math.min(v, MAX) / MAX).toFixed(3) + "%";
  const say = r => r[3] ? `${r[2].toFixed(1)} to ${r[3].toFixed(1)}` : (r[2] < 1 ? r[2].toFixed(2) : r[2].toFixed(1));
  const row = (r, i) => {
    const [name, data, low, high, used] = r;
    const bars = high
      ? `<i class="pv-bar pv-split" style="width:${pos(low)}"></i><i class="pv-more" style="left:calc(${pos(low)} + 2px);width:calc(${pos(high - low)} - 2px)"></i>`
      : `<i class="pv-bar" style="width:${pos(low)}"></i>`;
    return `<li class="pv-row ${used ? "fit" : "test"}" tabindex="0" data-row="${i}">
      <span class="pv-name">${name}<small>${data}</small></span>
      <span class="pv-track"><span aria-hidden="true">${bars}</span><b class="pv-val" style="left:${pos(high || low)}">${say(r)}<span class="pv-hide"> error bars apart</span></b></span></li>`;
  };
  const ticks = Array.from({length: MAX + 1}, (_, k) => `<span style="left:${pos(k)}">${k}</span>`).join("");
  host.innerHTML = `<figure class="pv-board">
      <div class="pv-legend"><span><i class="pv-key fit"></i>From the three microwave clues that Ada fits</span><span><i class="pv-key test"></i>Measurements beyond those clues</span><span><i class="pv-key more"></i>Spread between data sets</span></div>
      <div class="pv-head" aria-hidden="true"><span></span><span class="pv-scale"><em class="pv-luck" style="width:${pos(2)}">ordinary luck</em><em class="pv-five" style="left:${pos(5)}">5: a discovery</em></span></div>
      <ul class="pv-rows">${ROWS.map(row).join("")}</ul>
      <div class="pv-foot" aria-hidden="true"><span></span><span class="pv-scale">${ticks}</span></div>
      <figcaption>Error bars between each measurement and the OPH value</figcaption>
      <div class="pv-tip" aria-hidden="true" hidden></div>
    </figure>
    <details class="pv-numbers"><summary>The numbers behind the bars</summary>
      <div class="kv-tablewrap"><table class="kv-table"><thead><tr><th scope="col">Comparison</th><th scope="col">OPH, Level 202</th><th scope="col">Measured</th><th scope="col">Error bars apart</th></tr></thead>
      <tbody>${ROWS.map(r => `<tr><th scope="row">${r[0]}<small>${r[1]}</small></th><td>${r[5]}</td><td>${r[6]}</td><td>${say(r)}</td></tr>`).join("")}</tbody></table></div>
      <p class="kid-note">Sources: <a href="https://arxiv.org/abs/1807.06209">Planck 2018 ↗</a> · <a href="https://arxiv.org/abs/2503.14738">DESI 2025 ↗</a> · <a href="https://arxiv.org/abs/2112.04510">the distance ladder of Riess and colleagues ↗</a> · <a href="https://github.com/FloatingPragma/observer-patch-holography/blob/main/docs/EMPIRICAL_STATUS.md#the-microwave-sky">the four fits of the tilt ↗</a> · <a href="https://philpapers.org/rec/MUEFOC">the synthesis paper ↗</a></p>
    </details>`;

  // A hover or a keyboard focus shows both values of a bar. The table above holds the same numbers.
  const figure = host.querySelector(".pv-board"), tip = host.querySelector(".pv-tip");
  const line = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el; };
  const show = item => {
    const r = ROWS[Number(item.dataset.row)];
    tip.replaceChildren(line("b", say(r) + " error bars apart"), line("span", "OPH: " + r[5]), line("span", "Measured: " + r[6]));
    tip.hidden = false;
    const box = figure.getBoundingClientRect(), track = item.querySelector(".pv-track").getBoundingClientRect();
    const end = track.left - box.left + track.width * Math.min(r[3] || r[2], MAX) / MAX;
    tip.style.left = Math.max(8, Math.min(end + 14, box.width - tip.offsetWidth - 8)) + "px";
    tip.style.top = (track.bottom - box.top + 2) + "px";
  };
  const hide = () => { tip.hidden = true; };
  for (const item of host.querySelectorAll(".pv-row")) {
    item.addEventListener("pointerenter", () => show(item));
    item.addEventListener("pointerleave", hide);
    item.addEventListener("focus", () => show(item));
    item.addEventListener("blur", hide);
  }
  host.addEventListener("keydown", e => { if (e.key === "Escape") hide(); });
})();
