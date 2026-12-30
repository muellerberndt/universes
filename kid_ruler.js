"use strict";

// Why is there gravity: the budget rule in four steps, what observers read around a heavy body,
// two rulers on one patch (the proved step, to try out) and why the baby universes have no room for it.
// Expansion: the part of the world Ada has heard from.
// The numbers come from data/ruler-bench.js, a reduced copy of the bench records.
// Averages, counts and uncertainties are computed here from those records.
(() => {
  const R = window.OPH_RULER_BENCH;
  const $ = id => document.getElementById(id);
  if (!R) return;

  const frac = s => { const [a, b] = String(s).split("/").map(Number); return b ? a / b : a; };
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  // 2.5 -> "2.5", 7/3 -> "2⅓", 5/3 -> "1⅔"
  const ticks = v => {
    const whole = Math.floor(v + 1e-9), rest = v - whole;
    if (near(rest, 0)) return String(whole);
    if (near(rest, 1 / 3)) return whole + "⅓";
    if (near(rest, 2 / 3)) return whole + "⅔";
    return v.toFixed(2).replace(/0$/, "");
  };
  const tk = v => ticks(v) + (near(v, 1) ? " tick" : " ticks");
  const pct = (v, digits = 1) => Math.abs(v).toFixed(digits) + "%";
  const coin = f => (f <= 0 || f >= 1) ? 0 : -(f * Math.log2(f) + (1 - f) * Math.log2(1 - f));
  const WIRING = {catch: "A catch opens the shutter", miss: "A miss opens the shutter"};
  const levels = R.levels;

  // Every sealed forecast against the average of its eight echoes.
  const tally = (() => {
    let forecasts = 0, right = 0, echoes = 0;
    for (const level of levels) for (const wiring of ["catch", "miss"]) R.dial.forEach((_, d) => {
      const row = R.echo[level][wiring][d];
      forecasts += 1; echoes += row.length;
      if (near(mean(row), frac(R.forecast[level][wiring][d]))) right += 1;
    });
    const same = JSON.stringify(R.echo[levels[0]]) === JSON.stringify(R.echo[levels[1]]);
    return {forecasts, right, echoes, same};
  })();

  // ---- Why is there gravity? · the four steps ------------------------------------
  function why() {
    const host = $("why-gravity");
    if (!host) return;
    host.innerHTML = `<h3 class="kid-h">From notes to falling, in four steps</h3>
      <ol class="law-recipe kv-why">
        <li><strong>One stock of notes.</strong> Draw a ball around any region of Ada’s world. Everything that can be said about its inside is written on its boundary, and a boundary holds only so many notes. Some of them say what is inside. The rest stay open: they count what the outside might be. The more the inside says, the less is left open.</li>
        <li><strong>Area counts the open notes.</strong> The area of the boundary grows in step with the notes it leaves open, and every note takes the same tiny patch of area, far smaller than an atom. A single square metre of boundary has room for about 10<sup>69</sup> notes.</li>
        <li><strong>The budget rule.</strong> Keep the volume of the ball fixed. Then the notes inside and the area around them share one budget, and a full ball spends all of it. More inside means less boundary around the same volume. A rim too short for what it encloses is exactly what curved space is: the rim of a bowl is shorter than the edge of a flat sheet of the same size.</li>
        <li><strong>Ten scientists, one equation.</strong> Einstein’s equation of gravity is ten equations in one, arranged in a table. A scientist who draws a ball around herself checks one mix of them, the mix that belongs to her own motion: she compares the notes that entered her ball with the boundary it lost. Ten scientists passing the same spot at the same moment, in ten well-chosen motions, check ten mixes, and ten mixes fix the whole table. The strength of gravity is the exchange rate between notes and area. A small area holds so many notes that gravity comes out weak.</li>
      </ol>
      <p class="kid-note">Each step has a complete proof, and a computer program that accepts no gaps has checked the budget step and the ten-scientist step line by line. <a href="#gravity-proof-check">How does a computer check a proof?</a> · <a href="https://learn.floatingpragma.ai/book/outputs/chapter/16">The whole derivation, step by step ↗</a></p>
      <h3 class="kid-h">What the scientists read around a heavy body</h3>
      <ul class="kv-list">
        <li><b>Things fall.</b> A stone let go near a heavy ball falls towards it with Newton’s pull: at the Earth’s surface it gains 9.8 metres per second of speed every second.</li>
        <li><b>Clocks run slow.</b> Clocks nearer the ball run slower. On Earth a clock one metre higher runs faster by about one part in 10<sup>16</sup>, which the best atomic clocks resolve.</li>
        <li><b>Echoes come back late.</b> Radar echoes from Venus that pass close to the Sun return up to about 200 millionths of a second late.</li>
        <li><b>Light bends.</b> Starlight that grazes the Sun turns by 1.75 arcseconds, twice what Newton’s pull alone would give. Half comes from the slow clocks, half from the short rims of space.</li>
      </ul>
      <p class="kid-lead">Nobody has to pull. Picture a row of people marching side by side, each in step with a clock on the ground. Where the clocks run slow, that end of the row falls behind, and the whole row turns towards it. Bodies and light are waves, and they turn the same way. That is falling.</p>
      <div class="our-universe"><h3 class="comparison-label">OUR UNIVERSE</h3><p>Near the Sun clocks tick slower, which shifts the colour of sunlight as if the Sun moved away from us at about 633 metres per second. Scientists measured 639 ± 14 metres per second in sunlight reflected by the Moon. Starlight that grazes the Sun bends by 1.751 arcseconds, and photographs of the solar eclipse of 21 August 2017 gave 1.752 arcseconds, within about 3%. An arcsecond is the 3,600th part of a degree. <a href="https://arxiv.org/abs/2009.10558">The colour shift ↗</a> · <a href="https://arxiv.org/abs/1802.00343">The eclipse photographs ↗</a></p></div>
      <h3 class="kid-h">Shared notes pull too</h3>
      <p class="kid-lead">A full boundary counts every note recorded inside a ball, also the notes that two regions share and that no list of stars contains. Those notes pull at the ordinary strength of gravity, and that step is proved too. This is OPH’s account of why stars at the edge of a galaxy circle faster than its shining matter explains, with no invisible matter. With one fitted number, the forecasts for other galaxies typically land within a factor of 1.4 of the measured pull. <a href="#dark-matter">See Ada weigh her galaxies →</a></p>`;
  }

  // ---- Gravity bet · two rulers on one patch -----------------------------------
  function rulers() {
    const host = $("gravity-two-rulers");
    if (!host) return;
    host.innerHTML = `<h3 class="kid-h">Try the proof: two rulers on one patch</h3>
      <p class="kid-lead">The budget rule says how much area a ball loses. Choose a loss. Then let Ada read her ruler, and the theorem tells Cal what his ruler has to show before he reads it.</p>
      <div class="kn-lab kv-lab">
        <div class="kv-sliders">
          <label for="kv-loss">The patch loses <output id="kv-loss-out"></output> of its area</label>
          <input id="kv-loss" type="range" min="0" max="2" step="0.1" value="1">
          <label for="kv-ada">Ada reads her ruler: <output id="kv-ada-out"></output></label>
          <input id="kv-ada" type="range" min="-1.5" max="0.5" step="0.1" value="-0.3">
        </div>
        <div class="kv-fig" id="kv-fig"></div>
        <p class="kn-out" id="kv-say" aria-live="polite"></p>
      </div>
      <p class="kid-note">Drawn fifteen times larger than life. For small changes the two ruler readings add up to the change in area, so one reading forecasts the other.</p>
      <details class="dive" id="gravity-proof-check" data-current><summary>How does a computer check a proof?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> Like a strict chess referee. A program called Lean accepts a step only if it follows from the steps before, and it accepted the budget step and the step from ten scientists to Einstein’s equation.</p>
        <p>A proof written for people skips small steps that look obvious. Lean skips nothing. Each statement has to be built from a few starting rules of mathematics, one allowed move at a time, and Lean refuses the first move that breaks the rules. Programs like this are called proof assistants. For each finished proof Lean also lists the starting rules it rests on. We asked about eight statements behind this page: the budget step, three about rulers, three about Einstein’s equation and one about the extra pull of shared notes. The answer was the same eight times: the three standard starting rules of Lean’s mathematics and nothing else. No step was taken on trust.</p>
        <p><b>Which balls follow the budget rule?</b> The rule speaks about full balls, which spend their whole budget. A theorem finds full balls at the centre of each observer’s own map, for one kind of source that looks like light arriving from one direction. In small balls around her, the notes that her records count and the area that her ruler loses cancel.</p>
        <p><b>For the curious.</b> The tiny patch that one note takes is about three Planck areas. Physicists build the Planck area from three constants of nature: the speed of light, the strength of gravity and Planck’s constant of quantum physics. It is about 2.6 × 10<sup>−70</sup> square metres.</p>
        <p class="kid-note">The proofs of the budget step and of the Einstein steps are public: <a href="https://github.com/FloatingPragma/observer-patch-holography/blob/main/Lean/ObserverPatchHolography/EinsteinBranch/StationarityReadout.lean">budget step ↗</a> · <a href="https://github.com/FloatingPragma/observer-patch-holography/blob/main/Lean/ObserverPatchHolography/EinsteinBranch/QuantitativeSmallBall.lean">Einstein’s equation with its error bound ↗</a> · <a href="https://github.com/FloatingPragma/observer-patch-holography/blob/main/Lean/ObserverPatchHolography/EinsteinBranch/SharedRecordGravity.lean">the extra pull of shared information ↗</a>. The ruler proofs are from the workshop of this site.</p>
      </div></details>`;
    const loss = $("kv-loss"), ada = $("kv-ada");
    const word = v => near(v, 0) ? "unchanged" : pct(v) + (v < 0 ? " shorter" : " longer");
    const draw = () => {
      const L = Number(loss.value), x = Number(ada.value), y = -L - x;
      $("kv-loss-out").textContent = L.toFixed(1) + "%";
      $("kv-ada-out").textContent = word(x);
      const K = 15, S = 150, w = S * (1 + K * x / 100), h = S * (1 + K * y / 100), x0 = 150, y0 = 214;
      $("kv-fig").innerHTML = `<svg viewBox="0 0 420 262" role="img" aria-label="A square patch with two rulers at a right angle. Ada’s ruler along the bottom is ${word(x)}. Cal’s ruler along the side must be ${word(y)}.">
        <rect x="${x0}" y="${y0 - S}" width="${S}" height="${S}" fill="none" stroke="#9fb0bc" stroke-dasharray="5 4"/>
        <rect x="${x0}" y="${(y0 - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="#e3f2ef" stroke="#087c72" stroke-width="1.5"/>
        <path d="M${x0} ${y0 - 14}h14v14" fill="none" stroke="#35505f" stroke-width="1.2"/>
        <g stroke="#087c72" stroke-width="3" stroke-linecap="round"><line x1="${x0}" y1="${y0 + 16}" x2="${(x0 + w).toFixed(1)}" y2="${y0 + 16}"/><line x1="${x0}" y1="${y0 + 10}" x2="${x0}" y2="${y0 + 22}"/><line x1="${(x0 + w).toFixed(1)}" y1="${y0 + 10}" x2="${(x0 + w).toFixed(1)}" y2="${y0 + 22}"/></g>
        <g stroke="#7157bf" stroke-width="3" stroke-linecap="round"><line x1="${x0 - 16}" y1="${y0}" x2="${x0 - 16}" y2="${(y0 - h).toFixed(1)}"/><line x1="${x0 - 22}" y1="${y0}" x2="${x0 - 10}" y2="${y0}"/><line x1="${x0 - 22}" y1="${(y0 - h).toFixed(1)}" x2="${x0 - 10}" y2="${(y0 - h).toFixed(1)}"/></g>
        <text x="${x0 + S / 2}" y="${y0 + 40}" text-anchor="middle" class="kv-t kv-ada">Ada’s ruler: ${word(x)}</text>
        <text x="${x0 - 26}" y="${y0 - S / 2}" text-anchor="end" class="kv-t kv-cal"><tspan x="${x0 - 26}" dy="-6">Cal’s ruler:</tspan><tspan x="${x0 - 26}" dy="16">${word(y)}</tspan></text>
        <text x="${x0 + S + 12}" y="${y0 - S + 4}" class="kv-t kv-ref">the quiet patch</text>
      </svg>`;
      const area = near(L, 0) ? "The patch keeps its area." : `The patch loses ${L.toFixed(1)}% of its area.`;
      const first = near(x, 0) ? "Ada’s ruler reads the same as before." : `Ada’s ruler comes out ${word(x)}.`;
      const second = near(y, 0) ? "So Cal’s ruler must read the same as before." : `So Cal’s ruler must come out <b>${word(y)}</b>.`;
      const twist = x > 0 && L > 0 ? " A ruler may even grow. Then the other one has to shrink by more than the whole loss." : near(L, 0) && !near(x, 0) ? " With no loss of area, what one ruler loses the other gains." : "";
      $("kv-say").innerHTML = `${area} ${first} ${second}${twist}`;
    };
    loss.addEventListener("input", draw); ada.addEventListener("input", draw);
    draw();
  }

  // ---- Why is there gravity? · the baby universes ---------------------------------
  function small() {
    const host = $("gravity-baby-universes");
    if (!host) return;
    host.innerHTML = `<h3 class="kid-h">Can the scientists of a baby universe see gravity?</h3>
      <p class="kid-box"><b>Short answer.</b> The rule holds there as well, but a baby universe has no room to show it. At Level 202 there is room, and its scientists find the gravity we know.</p>
      <p class="kid-lead">Einstein’s smooth equation is what the budget rule says about balls of a middle size. A ball has to be much larger than one home, so that the grain of the homes does not blur its rim. And it has to be much smaller than the whole universe, so that the bend inside it stays gentle.</p>
      <ul class="kv-list">
        <li><b>Level 4.</b> About 20 homes from Ada to the edge of her universe. Between one home and 20 there is no ball of a middle size.</li>
        <li><b>Level 8.</b> About 320 homes from Ada to the edge. A ball of a middle size barely fits.</li>
        <li><b>Level 202.</b> About 10<sup>61</sup> homes from Ada to the edge. Every ball from a grain of sand to a galaxy fits, and its scientists measure falling, slow clocks and bent light.</li>
      </ul>
      <p class="kid-note">The metre-wide laboratory that weighs gravity on Earth fits in no baby universe either. <a href="#constants">See the constants page.</a></p>`;
  }

  // ---- Expansion · the part of the world Ada has heard from ----------------------
  function heard() {
    const host = $("kid-heard");
    if (!host) return;
    const S = R.survey, top = Math.max(...S.heard), last = S.heard.length - 1;
    const bars = S.heard.map((v, i) => `<div class="kv-col kv-travel"><b>${v}</b><i style="height:${Math.max(3, Math.round(120 * v / top))}px"></i><span>${S.ticks[i]}</span></div>`).join("");
    host.innerHTML = `<details class="dive" id="heard-from" data-current><summary>What does grow on a holographic screen?</summary><div class="dive-body">
      <p class="kid-box"><b>Short answer.</b> The part of it that Ada has heard from. That is measured, and it is a different thing from growing distances.</p>
      <p>On a bench of ${top} homes Ada sends one question from home 0 by ordinary payments. Every resident who hears it signs an answer with an address and a date. On Ada’s own clock, which ticks once for every payment she receives, the list of residents she has heard from grows. After ${S.ticks[last]} ticks it holds all ${top}. Cal receives the same signed answers and checks every one.</p>
      <div class="kn-lab kv-lab"><div class="kv-cols kv-heard" role="img" aria-label="Residents Ada has heard from after ${S.ticks.join(", ")} ticks of her clock: ${S.heard.join(", ")}.">${bars}</div>
      <p class="kn-unit">Residents Ada has heard from, against the ticks of her own clock since she asked. The same on the full Level 4 holographic screen and on the Level 202 patch.</p></div>
      <p><b>What this does not show.</b> No distance between two residents has changed. One resident who waits before answering enters the list ${S.late.ticks[1] - S.late.ticks[0]} ticks later and looks farther away, although nothing has moved. And a count of residents is no volume. That takes a ruler.</p>
      <p>Ada’s kind mixes three things up easily: the part of the world they have heard from grows, the distances grow, the box grows. Only the first is measured here. In our universe the first one holds as well: light from farther away needs longer to arrive, so the part of the world we can have heard from grows with time.</p>
      <p class="kid-note"><b>Made by the homes:</b> a list of distances for the scientist who reads the answers. <b>The set-up:</b> the residents’ addresses, the couriers’ fares and the rule for passing a question on.</p>
    </div></details>`;
  }

  const start = () => {
    for (const f of [why, rulers, small, heard]) { try { f(); } catch (error) { console.error(error); } }
    // A link into one of these boxes can arrive before they exist. Ask the tabs once more.
    let wanted = null;
    try { wanted = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (error) { wanted = null; }
    const mine = ["why-gravity", "gravity-two-rulers", "gravity-baby-universes", "kid-heard"].some(id => $(id) && wanted && $(id).contains(wanted));
    if (mine) window.dispatchEvent(new Event("hashchange"));
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
