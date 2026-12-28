"use strict";

// Gravity bet: what is proved, what is measured and what is open.
// - two rulers on one patch (the proved step, to try out),
// - Cal's sealed forecast against station A's echoes on the bench of 58 homes,
// - what the records leave open and what would settle it.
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

  // ---- Gravity bet · the score ------------------------------------------------
  function score() {
    const host = $("bet-score");
    if (!host) return;
    host.innerHTML = `<div class="kv-score">
      <article class="kv-card kv-proved"><span class="kv-tag">Proved</span><h3>From the budget rule to a ruler</h3>
        <p>Three steps, each checked line by line by a proof assistant, a program that accepts no gaps.</p>
        <ol><li><b>Budget spent, surface lost.</b> A region that spends its whole budget and gains shared information loses surface.</li>
        <li><b>Surface lost, ruler shorter.</b> A surface cannot shrink unless a ruler laid on it gets shorter somewhere. On one patch, two rulers at a right angle share the loss.</li>
        <li><b>Energy weighed, Einstein found.</b> If the same scientists also weigh the energy in the region and survey how its surface answers to bending, their readings obey Einstein’s equation of gravity, within a stated error.</li></ol>
        <a href="#bet-proof">Move the rulers ↓</a></article>
      <article class="kv-card kv-measured"><span class="kv-tag">Measured</span><h3>A click forecasts a later echo</h3>
        <p>A detector’s receipt works a shutter, and the shutter changes how long a later echo takes. Cal reads the old receipts and forecasts the average echo before the signal leaves.</p>
        <p class="kv-big">${tally.right} of ${tally.forecasts}<small>forecasts right, on a full Level 4 holographic screen and on a patch of Level 202</small></p>
        <a href="#bet-bench">Turn the dial ↓</a></article>
      <article class="kv-card kv-open"><span class="kv-tag">Open</span><h3>The budget rule itself</h3>
        <p>On the holographic screens of this site nobody has found a region that spends its whole budget. On the bench nobody has measured a volume, a surface or the exchange rate between information and surface.</p>
        <p>Without them step 1 has nothing to start from. <b>Struck out:</b> two simple recipes for turning the bench’s ticks into rulers.</p>
        <a href="#bet-open">What would settle it ↓</a></article>
    </div>`;
  }

  // ---- Gravity bet · two rulers on one patch -----------------------------------
  function rulers() {
    const host = $("bet-proof");
    if (!host) return;
    host.innerHTML = `<h3 class="kid-h">Try the proof: two rulers on one patch</h3>
      <p class="kid-lead">Step 1 says how much surface a patch loses. Nobody knows the exchange rate on a holographic screen, so choose a loss yourself. Then let Ada read her ruler, and step 2 tells Cal what his ruler has to show.</p>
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
      <p class="kid-note">Drawn fifteen times larger than life. For small changes the two ruler readings add up to the change in area. The proof asks for three things first: this patch carries the whole change, the right angle was checked in the quiet set-up, and both rulers were calibrated by a method that owes nothing to the echo further down.</p>
      <details class="dive" data-current><summary>What exactly did the proof assistant check?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> Eight statements, each down to the three basic rules that all of its mathematics rests on.</p>
        <p>The program is called Lean. A proof in Lean is a chain of small steps, and the program refuses every step that does not follow from the ones before. We ran it on the statements behind this page: the budget step, three statements on rulers, three on Einstein’s equation and one on the extra pull outside a ball. For each one it reports what the proof rests on. The answer was the same eight times: the three standard starting rules of Lean’s mathematics and nothing else. No step was taken on trust.</p>
        <p>A proof assistant checks the logic. It cannot check whether a holographic screen obeys the “if” at the start. That takes measurements.</p>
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

  // ---- Gravity bet · Cal's forecast against the echoes --------------------------
  function bench() {
    const host = $("bet-bench");
    if (!host) return;
    const O = R.order;
    host.innerHTML = `<h3 class="kid-h">The measurement: can Cal call the echo before it is sent?</h3>
      <p class="kid-lead">A bench is a small test set-up. Ours has ${R.homes} homes: Ada at home 0 and every home within six swaps of her. It runs once on a full Level 4 holographic screen and once on a patch of Level 202. The homes pay each other with counters, one counter per payment, and each home’s clock ticks once for every payment it receives.</p>
      <ol class="kv-steps">
        <li><b>A flash.</b> A flash of light is caught by Bea or by Dee. A dial on the lamp sets how often Bea is the one who catches it.</li>
        <li><b>A shutter.</b> Bea keeps one spare counter behind a shutter. Her own receipt for a catch opens it. The spare counter then travels from home to home by ordinary payments until it leaves the bench.</li>
        <li><b>An echo.</b> Later a home on the rim, station A, sends a question to station C and counts the ticks of its own clock until the answer is back. On a quiet bench that takes 1 tick. After a travelling counter it takes 3.</li>
        <li><b>A forecast.</b> Cal collects the eight old receipts and the two test echoes of step 3, works out the average echo and sends his forecast to station A. In all ${R.forecastBeforeLaunch} runs it reached A before A sent its question.</li>
      </ol>
      <div class="kn-lab kv-lab">
        <div class="kn-pick" role="group" aria-label="Dial on the lamp">${R.dial.map((deg, d) => `<button type="button" class="kn-btn" data-kv-dial="${d}" aria-pressed="${d === 1}">${deg}°</button>`).join("")}</div>
        <div class="kn-pick" role="group" aria-label="What opens the shutter">${Object.entries(WIRING).map(([key, label]) => `<button type="button" class="kn-btn" data-kv-wiring="${key}" aria-pressed="${key === "catch"}">${label}</button>`).join("")}</div>
        <div class="kv-echo" id="kv-echo"></div>
        <p class="kn-out" id="kv-echo-say" aria-live="polite"></p>
      </div>
      <p class="kid-note" id="kv-tally"></p>
      <p class="kid-lead" id="kv-mix"></p>
      <details class="dive" data-current><summary>Is the changed echo gravity?</summary><div class="dive-body" id="kv-controls"></div></details>
      <details class="dive" data-current id="tick-rulers"><summary>Can the bench’s own clocks serve as rulers?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> Two simple recipes were tried and the bench’s own records struck them out. A third gives a steady unit that cannot see the shutter.</p>
        <p>A ruler made of light needs a clock: time an echo, halve it, and you have a distance. Every home on the bench counts its payments, and Cal sends all of them the same pilot pages at a steady pace. The time between two pilot pages is one beat. Station A and its neighbour count three ticks to a beat.</p>
        <ol class="kv-recipes">
          <li><b>“A tick is travel time.”</b> Station A sends a question to its neighbour, and the neighbour notes how long it waited before answering. Take the wait away from the round trip, halve the rest, and the trip one way comes out as minus one sixth of a beat. No signal arrives before it leaves.</li>
          <li><b>“The open shutter makes a whole clock run faster or slower.”</b> Four round trips between station A and that neighbour demand that the neighbour’s clock sped up compared with A’s, and also that it slowed down compared with A’s. A proof assistant has checked that both cannot hold. The open shutter changes the pattern inside a beat, and one speed setting cannot do that.</li>
          <li><b>“Read the echo off the display.”</b> Each home has a display that opens at its next payment to the same door. Read there, the echo takes exactly one beat in every run, shutter closed or open. That is a steady unit which homes can hand to each other. It cannot see the shutter, and it cannot tell waiting for the display from travelling.</li>
        </ol>
        <p>What does fit is a railway timetable: stations joined by cables, each with its own delay. Cal sent two such timetables to the stations, one with cables four times slower than the other, and both forecast every receipt of the held questions. The records leave the lengths open. The bench lacks a clock that was checked against something other than the payments it is meant to time.</p>
      </div></details>
      <details class="dive" data-current><summary>Which notes count as shared information?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> That has to be settled before anyone weighs information, and a second bench shows why.</p>
        <p>On a whole holographic screen of 1,280 homes, Ada and a second observer each answer one yes-or-no question about the messages that reached them. Each says yes half the time. Prepare the runs so that the two answers disagree more often, from one time in six up to one time in two, and the pair of answers gets harder to guess. Its uncertainty goes up.</p>
        <p>Then keep one more fact: the order in which three messages arrived at one home. Where all six possible orders are equally likely, the gain is cancelled exactly. Counted together with the order, the total is level there.</p>
        <p>A third meter reads only what that home passes on to its three neighbours. They learn the winner and one early date, and the order of arrival stays at home. For this meter the uncertainty goes down.</p>
        <p>So three meters disagree about the same runs: one sees more to guess, one sees no change and one sees less. Nobody concludes from this that anything pushes where gravity pulls. Before the budget rule can forecast a ruler, it has to be settled which notes belong to a region, because that choice decides even the direction of the forecast.</p>
        <p>One check needs no measured strength of gravity. For a source spread evenly, a ball of twice the radius must show sixteen times the response. More notes from this bench never give more than the two answers do. So this set of notes cannot be the whole of an evenly spread source at both sizes. A source in one place, or further notes that vary independently, are not excluded. No pair of such balls has been found on that bench.</p>
      </div></details>
      <details class="dive" data-current><summary>What must a finished chain get right in our universe?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> Among other things, two readings of the Sun that belong together, and a far sky in which light is gathered.</p>
        <p>The chain ends in Einstein’s equation, and that equation ties the ticking of clocks to the bending of light. Near the Sun clocks tick slower, which shifts the colour of sunlight as if the Sun moved away from us at about 633 metres per second. And starlight that grazes the Sun’s edge bends by 1.751 arcseconds. An arcsecond is the 3,600th part of a degree.</p>
        <p><b>Our universe.</b> Scientists measured 639 ± 14 metres per second in sunlight reflected by the Moon, and 1.752 arcseconds, within about 3%, on photographs of the solar eclipse of 21 August 2017. Set the Sun’s pull by the measured colour shift alone, and Einstein’s rule forecasts 1.767 ± 0.039 arcseconds for the bending. <a href="https://arxiv.org/abs/2009.10558">The colour shift ↗</a> · <a href="https://arxiv.org/abs/1802.00343">The eclipse photographs ↗</a></p>
        <p><b>And far out.</b> How much of a distant sky does one degree cover? A pattern in the spacing of galaxies gives scientists a ruler. If the patch of sky it measures kept getting wider all the way back to the oldest glow, the glow’s ripples could look at most about 0.346° wide under the shared-ruler assumptions. The microwave measurements give 0.5965° in the Planck fit. The patch of sky must have narrowed somewhere on that account. <a href="https://arxiv.org/abs/2503.14738">The galaxy survey ↗</a> · <a href="https://arxiv.org/abs/2409.20549">The early galaxy ↗</a> · <a href="https://arxiv.org/abs/1807.06209">The glow ↗</a></p>
        <p><b>What did the narrowing?</b> A beam can also be stretched one way and squeezed the other as it travels. Two model lenses fit the galaxy measurements. In one, matter-like curvature focuses the beam. In the other, all the focusing comes from this changing shape, yet every image is within 0.52% of round. On the model instrument, three marks across the beam and their changing separations tell the two apart. To make that inference from our sky, scientists would need a limit on that rate of change along the same path.</p>
        <p><b>The holographic screens.</b> None of them has produced these numbers. The Sun’s mass and the space around it are typed into the forecasts, and so is the history of the glow. They mark the target for a chain that closes.</p>
      </div></details>`;
    let dial = 1, wiring = "catch";
    const level = levels[levels.length - 1];
    const draw = () => {
      const caught = R.caught[level][dial], echo = R.echo[level][wiring][dial], call = frac(R.forecast[level][wiring][dial]);
      const bea = caught.filter(Boolean).length, n = caught.length;
      const travel = echo.filter(v => v === 3).length, avg = mean(echo);
      const unit = 30;
      $("kv-echo").innerHTML = `<div class="kv-cols" style="--kv-call:${(call * unit).toFixed(1)}px">
        <span class="kv-line" aria-hidden="true"></span>
        ${echo.map((v, i) => `<div class="kv-col${v === 3 ? " kv-travel" : ""}"><b>${v}</b><i style="height:${v * unit}px"></i><span>${caught[i] ? "Bea" : "Dee"}</span></div>`).join("")}
      </div>
      <p class="kn-unit">Eight rounds. Under each bar: who caught the flash. Bar: ticks on station A’s clock until the answer was back. Dark bars: rounds with a travelling counter. Dashed line: Cal’s forecast of the average.</p>`;
      const rule = wiring === "catch"
        ? `Bea caught the flash in ${bea} of ${n} rounds, and each catch sent the spare counter travelling.`
        : `Bea missed the flash in ${n - bea} of ${n} rounds, and with this wiring each miss sent the spare counter travelling.`;
      $("kv-echo-say").innerHTML = `Dial at ${R.dial[dial]}°. ${rule} Cal’s forecast: 1 tick, plus 2 for each round with a travelling counter, so 1 + 2 × ${travel}/${n} = <b>${tk(call)}</b> on average. Station A’s echoes: ${echo.join(", ")}. Average: <b>${tk(avg)}</b>.`;
      host.querySelectorAll("[data-kv-dial]").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.kvDial) === dial)));
      host.querySelectorAll("[data-kv-wiring]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.kvWiring === wiring)));
    };
    host.addEventListener("click", e => {
      const b = e.target.closest && e.target.closest("button");
      if (!b) return;
      if (b.dataset.kvDial !== undefined) dial = Number(b.dataset.kvDial);
      else if (b.dataset.kvWiring) wiring = b.dataset.kvWiring;
      else return;
      draw();
    });
    draw();
    $("kv-tally").innerHTML = `Six dial settings, two wirings and two holographic screens: ${tally.forecasts} forecasts, ${tally.right} right, ${tally.echoes} echoes behind them.${tally.same ? " Both holographic screens gave the same echoes, tick for tick. That is no surprise: near Ada the two are built alike." : ""} One run in full, on the Level 202 patch at ${O.dial}°: Cal signed his forecast on tick ${O.calSigns} of his clock. Station A read it on tick ${O.aReads} of its own clock, sent the question on tick ${O.aAsks} and had the answer on tick ${O.aHears}.`;

    // A mix of complete rounds that makes Bea's catch less certain: five rounds at 60° and one at 0°.
    const at = deg => R.dial.indexOf(deg);
    const share = d => R.caught[level][d].filter(Boolean).length / R.caught[level][d].length;
    const mix = w => (5 * mean(R.echo[level][w][at(60)]) + mean(R.echo[level][w][at(0)])) / 6;
    const fMix = (5 * share(at(60)) + share(at(0))) / 6, f60 = share(at(60)), f0 = share(at(0));
    const asCoin = f => Math.round(100 * coin(f)) + "%";
    $("kv-mix").innerHTML = `So a recorded click, wired to a source, changes a later clock reading, and a scientist who holds only the records can say by how much. One more turn: mix five sets of rounds at 60° with one set at 0°. Bea then catches 2 flashes in 3 instead of 3 in 4, which makes one catch harder to guess (${asCoin(fMix)} as uncertain as a fair coin, up from ${asCoin(f60)}). The average echo shortens from ${ticks(mean(R.echo[level].catch[at(60)]))} to ${ticks(mix("catch"))} ticks.`;
    $("kv-controls").innerHTML = `<p class="kid-box"><b>Short answer.</b> The records cannot say, and three checks show why.</p>
      <ul class="kv-list">
        <li><b>Swap the wiring.</b> Let a miss open the shutter. The same mix of rounds then makes the average echo longer: from ${ticks(mean(R.echo[level].miss[at(60)]))} to ${ticks(mix("miss"))} ticks. More uncertainty shortens the echo with one wiring and lengthens it with the other.</li>
        <li><b>Same uncertainty, different echo.</b> At 0° Bea catches ${Math.round(f0 * 8)} of 8 flashes, at 60° she catches ${Math.round(f60 * 8)} of 8. One catch is exactly as hard to guess in both cases. The average echoes are ${ticks(mean(R.echo[level].catch[at(0)]))} and ${ticks(mean(R.echo[level].catch[at(60)]))} ticks.</li>
        <li><b>The way back.</b> The echo from station C to station A takes 1 tick in every run. A ruler that had shortened would be shorter in both directions.</li>
      </ul>
      <p>So the bench shows a source that changes a later clock reading by a forecast amount. That is a fact about timing. Whether it is the budget rule at work, the echo alone cannot tell.</p>`;
  }

  // ---- Gravity bet · what is open ------------------------------------------------
  function open() {
    const host = $("bet-open");
    if (!host) return;
    host.innerHTML = `<aside class="kid-box kv-openbox"><h3>Open: what would settle it</h3>
      <p>The bench has a source and a clock. The budget rule speaks about a volume, a surface and a ruler. Three measurements on one and the same patch would connect them.</p>
      <ol><li>Its volume, held fixed while the source changes.</li><li>Two sideways rulers on its surface, calibrated without the echo.</li><li>The exchange rate between shared information and surface, measured once and then left alone.</li></ol>
      <p>With those three in hand, Ada reads her ruler, and Cal has sealed his forecast for the second ruler before the shutter changed. One reading decides. And if all three measurements hold on the same records, the proof guarantees the shortening, even where it is smaller than the finest mark on the ruler.</p>
      <p><b>A hint from another rule.</b> On one other candidate rule in our workshop a quiet region does sit at its budget, for every push that was tried around 20 centres. Its surface is read from echo times by a recipe we chose, and a geometry that all its observers share has not been shown there. It counts as a hint.</p></aside>
      <details class="dive" data-current id="bend-test"><summary>How would Ada find a bend in space with light?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> By timing light around hoops. In a model laboratory with the bending typed in, the scientists found the bend from their own readings.</p>
        <p>The model laboratory is a second bench, the one where <a href="#three-ring-clocks">Ari times light around three hoops</a>. Its light paths and the clocks that time them are typed in, so it says nothing about what the sharing rule bends. It rehearses the measurements that the 58 homes lack.</p>
        <p><b>Picking the ball.</b> Two set-ups give exactly the same light readings around the outside of a ball, and one of them has extra room inside. Judged from outside alone, both pass the surface test. So the inside is surveyed with light first. Ada, at home 0, picks the radius that holds the original volume and forecasts the surface for two open shutters from three earlier surface readings. The reading is released after her forecast. On the patch of Level 202 the set-up with extra room misses by 23 millionths of the quiet surface, and the instrument is sharp enough to see that. The baby universes are too coarse.</p>
        <p><b>Two beams.</b> Light that leaves one point spreads out, and bent space changes the pace of the spreading. Ari times a lap of light around a hoop on the side of the open shutter and around its mirror hoop on the quiet side, at three distances. A longer lap means a wider beam.</p>
        <div class="kv-tablewrap"><table class="kv-table"><thead><tr><th>Hoop</th><th>Open side</th><th>Quiet side</th></tr></thead><tbody>
          <tr><th>First</th><td>363</td><td>363</td></tr>
          <tr><th>Middle</th><td>540</td><td>544</td></tr>
          <tr><th>Last</th><td>695 <small>ceiling 686</small></td><td>689</td></tr>
        </tbody></table></div>
        <p class="kid-note">Ticks of Ari’s light clock on the Level 4 instrument. The readings come from an earlier run of the same instrument, replayed with this order of release.</p>
        <p>At the middle hoop the open side has fallen behind. If the two sides never swapped roles after that, the last lap on the open side could take 686 ticks at most. Ada writes that ceiling into the shared notes before Ari’s reading is released, and the reading is 695. A proof assistant has checked what follows: somewhere along the way the open side bends light more strongly than the quiet side, and farther out less strongly. This test needs no promise about how the clocks between the hoops compare, as long as both sides share them.</p>
        <p><b>What the rehearsal asks of a real test.</b> The widths at the three pairs of hoops must be comparable to within 0.28% on Level 4. A further run replaces that matching by clocks: light and two slower travellers timed to the same mirror pin down its distance along the beam, which works on the patch of Level 202 and is too coarse on the baby universes.</p>
        <p class="kid-note"><b>Out of the kit in the model laboratory.</b> The promise that the ball kept its volume: Ada has it measured. The exact formula for the shape of the light paths: a limit on how sharply anything bends between two measured circles takes its place. The exact matching of the hoops: clocks bound the distances. The promise that the beam is round: Ari measures it. <b>Handed over.</b> The light paths, the rulers and angle marks, the clocks, that limit on sharp bends and the flight of the two slower travellers.</p>
      </div></details>
      <details class="dive" data-current id="pressure-box"><summary>Could Ada tell a box of particles at rest from a box of light?</summary><div class="dive-body">
        <p>Each box holds the same 6,144 counts of energy. Home 1 measures the push on one end wall for 16 ticks. The wall stays quiet with the contents at rest. Two light beams bouncing straight between the ends give 384 counts of momentum per tick. Spread the same energy equally in six directions and that wall gets 128 per tick. As much light crosses the middle going one way as the other.</p>
        <p>Ada uses that push, an earlier measurement of the shape of the region and Einstein’s equation to forecast how clock rates change in two sideways directions. Home 12 measures those changes using pulses. A second reader checks Ada’s forecast against the returned periods.</p>
        <div class="kv-tablewrap"><table class="kv-table"><thead><tr><th scope="col">Where?</th><th scope="col">What could the observers tell?</th></tr></thead><tbody>
          <tr><th scope="row">Level 4 regional bench</th><td>The wall meter tells the boxes apart. The clocks are too coarse to catch a swap between the two-beam box’s clock setup and the quiet one.</td></tr>
          <tr><th scope="row">Level 202 regional bench</th><td>The two-beam box forecasts a combined sideways reading near 0.125 in the bench’s units. Its clock setup gives 0.125. Swap in the quiet clock setup and it gives 0.03125, outside the forecast.</td></tr>
          <tr><th scope="row">Our universe</th><td>Researchers measure the push of a laser by reflecting it off a mirror on a sensitive balance. That experiment measures the force on the mirror. <a href="https://www.nist.gov/publications/use-radiation-pressure-measurement-high-power-laser-emission">Read the NIST measurement</a>.</td></tr>
        </tbody></table></div>
        <p class="kid-note"><b>Supplied for this test.</b> We set up the boxes, calibrated the wall meters and clocks, and chose which clock setup went with each box. The observers read the kicks and checked the forecast. The open question is whether changing a source under the repair law itself makes the clocks respond this way. <a href="data/pressure-box.json">Read the wall kicks and clock periods</a>.</p>
      </div></details>
      <details class="dive" data-current id="bend-kind"><summary>Is the bend in the model laboratory gravity?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> No. It spreads light where gravity gathers it. We typed it in, and the scientists’ own readings say so.</p>
        <p><b>Is the beam round?</b> In the <a href="#bend-test">test with the hoops</a> Ari timed one direction across the beam, and a beam squeezed into an oval gives the same laps with no bend of this kind. So Ari times the other direction across the beam as well, and a diagonal. From the first direction Ada forecasts 329 to 337 ticks for a round beam on the Level 6 instrument. Ari reads 334. With an oval lens mounted in its place the reading is 338, outside the forecast. On Levels 4 and 5 the instrument is too coarse to tell the two apart.</p>
        <p><b>What kind of bend is it?</b> With both directions measured, the three hoops give three sizes of the beam. Matter with ordinary weight gathers light. If nothing else bent this beam, the first two sizes would cap its width at the last hoop at 0.05943 in the meter’s units. On the patch of Level 202 the reading, replayed from an earlier run, is at least 0.05986. So this lens spreads light somewhere. Einstein’s rules say that ordinary matter cannot do that, and that the dark energy of the scientists’ models makes no difference to this test. A scientist who trusts the box would have to invent one more invisible stuff, a kind that pushes light apart. That is how patches are born. Here the answer is known: we typed this lens in to rehearse the measurement. A test of gravity needs a bend that the notes of the homes make themselves, and it has to be of the gathering kind, because the Sun gathers starlight.</p>
      </div></details>
      <details class="dive" data-current id="tick-echo"><summary>Does a later echo mean the path got longer?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> No. On the patch of Level 202 one extra note made Ada’s echo a tick later, and her question took exactly the same path. Her clock counts the notes she receives, so a busier day looks like a longer trip.</p>
        <p><b>Two runs.</b> Ada, at home 0, sends a question when her own clock reads 1,953. Her clock ticks once for every payment she receives. The question passes from home to home through 2,026 payments and comes back to her. In the second run home 19 also pays for one extra note, which travels to Ada on its own route of 45 payments.</p>
        <div class="kv-tablewrap"><table class="kv-table"><thead><tr><th scope="col">Ada’s clock</th><th scope="col">First run</th><th scope="col">Second run</th></tr></thead><tbody>
          <tr><th scope="row">1,953</th><td>She sends the question</td><td>She sends the question</td></tr>
          <tr><th scope="row">1,954</th><td>The question comes back</td><td>The extra note from home 19 arrives</td></tr>
          <tr><th scope="row">1,955</th><td></td><td>The question comes back</td></tr>
        </tbody></table></div>
        <p>All 2,026 payments of the question are the same in both runs. The extra tick is the extra note. The path did not change, so the later echo is no sign of a pull.</p>
        <p><b>Two maps of one record.</b> To read distances from her notes, Ada needs a map, and she can calibrate one in two ways. The two maps disagree about whether a funded source drew the question closer. One pair of echoes would decide: Ada times a round trip to home 6 and one to home 4 on the same calibrated clock. One map forecasts that the first takes 0.357 times as long as the second, the other 1.022 times. Even with a quarter of error on each echo the two forecasts stay apart.</p>
        <figure class="kid-fig" style="max-width:46rem;margin:1rem 0"><img src="figures/three-rulers.svg" width="1037" height="542" loading="lazy" style="width:100%;height:auto" alt="Two panels. In the de Sitter panel the ranges to three released markers grow together to about 1.17 times their start. In the Nariai panel one range grows to about 1.54 times its start and the other two stay at 1."><figcaption>Give one tick a length and light a speed, and two shapes of space fit the same flight. In one all three directions grow alike, in the other a single direction does the growing. Scientists call them de Sitter and Nariai. Three markers released nearby and measured in three directions would tell them apart. The curves continue past the recorded flight, so their end points are no measured age or size.</figcaption></figure>
        <p class="kid-note"><b>Out of the kit on this bench.</b> A clock outside the homes: Ada’s own count of receipts orders every event. <b>Handed over.</b> The fare of the extra note, the home that sends it and the device that triggers it, the length of one tick and the rules of light behind the two shapes. <a href="https://ldc.floatingpragma.ai/?view=openwave&amp;experiment=tracked-return">Replay both runs in the Collider ↗</a> (choose Matched payments).</p>
      </div></details>
      <p class="kid-note"><b>Out of the kit on this bench.</b> The all-clear before the probe: the home whose door sends the travelling counter out of the bench signs for it, and Ada waits for that slip. The word that the bench had settled: Ada works it out from 58 opening slips and 90 exit slips. A timing table for every dial setting: two calibration echoes and the measured share of catches forecast every average. A fixed route for the question: it travels with ordinary payments. <b>Handed over.</b> The lamp and its dial, the detector, the spare counter, the shutter and its link to the detector, the couriers’ fares and the time slots for the probe. <a href="#kit-swaps">All swaps on one page →</a></p>`;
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
      <p class="kid-note"><b>Out of the kit:</b> a list of distances for the scientist who reads the answers. <b>Handed over:</b> the residents’ addresses, the couriers’ fares and the rule for passing a question on.</p>
    </div></details>`;
  }

  const start = () => {
    for (const f of [score, rulers, bench, open, heard]) { try { f(); } catch (error) { console.error(error); } }
    // A link into one of these boxes can arrive before they exist. Ask the tabs once more.
    let wanted = null;
    try { wanted = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (error) { wanted = null; }
    const mine = ["bet-score", "bet-proof", "bet-bench", "bet-open", "kid-heard"].some(id => $(id) && wanted && $(id).contains(wanted));
    if (mine) window.dispatchEvent(new Event("hashchange"));
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
