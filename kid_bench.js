"use strict";

// Benches with less typed in.
// Quantum clicks: a splitter slipped in before the "slanted?" question, in
// three columns, and two filters in a row.
// Two slits: doors that even out make a wave, a referee's yes and no pins down
// the squares, and two readings forecast the next ones.
// The counts come from data/bench-less.js, which repeats the numbers of
// data/sequential-polarizers.json and data/filter-contrast.json unchanged.
(() => {
  const B = window.OPH_BENCH;
  const $ = id => document.getElementById(id);
  if (!B) return;
  const nice = n => Number(n).toLocaleString("en-US");
  const signed = n => (n < 0 ? "−" : n > 0 ? "+" : "") + nice(Math.abs(n));
  const plain = n => (n < 0 ? "−" : "") + nice(Math.abs(n));

  // ---- Quantum clicks · a filter in between ---------------------------------
  function between() {
    const host = $("kid-between"), S = B.sequential;
    if (!host || !S) return;
    const m = S.diagonal.measurements, lab = S.laboratory;
    const cols = [
      ["level4", "Level 4", "full holographic screen", ""],
      ["level202", "Level 202 OPH Universe", "one patch", " kn-big"],
      ["earth", "Our universe", "a laboratory, " + lab.year, " kn-earth"]
    ];
    const row = (label, r) => `<div class="kn-row"><span>${label}</span><b>${nice(r.positive)} of ${nice(r.total)}</b><i><s style="width:${(100 * r.positive / r.total).toFixed(1)}%"></s></i></div>`;
    const part = id => S.sequential.find(x => x.id === id).measurements;
    const two = part("twoPlus").level4, arms = part("unequalArms").level4;
    const alike = id => JSON.stringify(part(id).level4) === JSON.stringify(part(id).level202);
    const says = w => w.split("").map(c => c === "+" ? "yes" : "no");
    const joint = r => S.sequentialSettings.jointOrder.map((w, i) => `<tr><td>${says(w)[0]}</td><td>${says(w)[1]}</td><td>${r.insert.joint[i]}</td></tr>`).join("");
    const pc = r => (100 * r.positive / r.total).toFixed(1) + "%";
    host.innerHTML = `<h4 class="kn-h" id="q-between">The same test on a bench with less typed in</h4>
      <p class="kf-p">A second bench runs the test with light slanted at 45°, exactly halfway between H and V. Before the “slanted?” question an H/V splitter can be slipped in. It sends the light two ways and keeps a record of the way taken. How many signals then answer “slanted”?</p>
      <div class="kn-three">${cols.map(([key, name, sub, tone]) => `<section class="kn-col${tone}"><h5>${name}<small>${sub}</small></h5>${row("Asked straight away", m[key].bypass)}${row("Splitter in between", m[key].insert)}</section>`).join("")}</div>
      <p class="kid-note">A holographic screen counts one full round of ${m.level4.bypass.total} labelled signals, so its numbers are exact. The laboratory counted the photons that reached its detectors: ${pc(m.earth.bypass)} and ${pc(m.earth.insert)}. <a href="https://doi.org/${lab.doi}">${lab.authors.replace(" et al.", " and colleagues")}, Scientific Reports, ${lab.year} ↗</a> · <a href="data/sequential-polarizers.json">All counts ↗</a></p>
      <details class="dive" id="q-two-filters"><summary>And with two filters in a row?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> The second filter says yes half as often once the first one stands in front of it: ${two.insert.positive} of ${two.insert.total} where it said ${two.bypass.positive} of ${two.bypass.total}. Nobody resets the light after the first filter. The exit that caught it passes it on.</p>
        <p>Take light that filter B passes three times out of four. Alone, B says yes to ${two.bypass.positive} of ${two.bypass.total} labelled signals. Then filter A goes in front. A sorts the signals into its two exits, and the exit that caught a signal hands it on to B. Bea and Dee stand at the exits and keep both answers for every signal.</p>
        <div class="kn-wrap"><table class="kn-table kn-joint"><thead><tr><th scope="col">Filter A says</th><th scope="col">Filter B says</th><th scope="col">Signals</th></tr></thead><tbody>${joint(two)}</tbody></table></div>
        <p>B says yes in the first and third rows: ${two.insert.joint[0]} + ${two.insert.joint[2]} = ${two.insert.positive}. The textbook sum agrees. One signal in four passes A, and three in four of those pass B. Three in four fail A, and one in four of those pass B. That makes 1/4 × 3/4 + 3/4 × 1/4 = 3/8, and 3/8 of ${two.insert.total} is ${two.insert.positive}.</p>
        <p>A second light source, with one beam twice as strong as the other, gives ${arms.bypass.positive} of ${arms.bypass.total} without filter A and ${arms.insert.positive} of ${arms.insert.total} with it.</p>
        <div class="ring-grid">
          <section><h3>Level 4</h3><p>The counts above, on a full holographic screen of 5,120 homes.</p></section>
          <section><h3>Level 202 OPH Universe · one patch</h3><p>${alike("twoPlus") && alike("unequalArms") ? "The same counts, signal for signal." : "The counts of the patch differ from Level 4. Open the file below."}</p></section>
          <section class="clock-earth"><h3>Our universe</h3><p>The laboratory paper above has no counts for these two light sources, so this row has no number from Earth. Quantum theory predicts the same 3/8.</p></section>
        </div>
        <p class="kid-note"><b>Made by the homes:</b> the reset after the first click. <b>The set-up:</b> the two light paths, the plates that shift one path against the other, the splitter, the store for the first answer, the detectors and the list of the signals that count. <a href="data/sequential-polarizers.json">All counts ↗</a></p>
      </div></details>`;
  }

  // ---- Two slits · doors that even out ---------------------------------------
  function doors(host) {
    const N = 9;
    const PRESETS = [
      ["Nine units through one door", [9, 0, 0, 0, 0, 0, 0, 0, 0]],
      ["Three units through each of three doors", [3, 0, 0, 3, 0, 0, 3, 0, 0]]
    ];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let pick = 0, a = [], b = [], moves = 0, last = null, timer = null;
    const total = i => a[i] + b[i];
    const reset = () => { clearInterval(timer); timer = null; a = PRESETS[pick][1].slice(); b = a.slice(); moves = 0; last = null; };
    // One move: a unit of the offer goes from the fullest door to the emptiest.
    const step = () => {
      let hi = 0, lo = 0;
      for (let i = 1; i < N; i++) { if (total(i) > total(hi)) hi = i; if (total(i) < total(lo)) lo = i; }
      if (total(hi) - total(lo) < 2) return false;
      b[hi]--; b[lo]++; moves++; last = [hi, lo];
      return true;
    };
    const done = () => Math.max(...a.map((_, i) => total(i))) - Math.min(...a.map((_, i) => total(i))) < 2;
    host.innerHTML = `<div class="kn-pick" role="group" aria-label="What comes in">${PRESETS.map(([name], i) => `<button type="button" class="kn-btn" data-kn-pick="${i}" aria-pressed="${i === pick}">${name}</button>`).join("")}</div>
      <div class="kn-wrap"><table class="kn-table kn-doors"><thead><tr><th scope="col">Door</th>${Array.from({length: N}, (_, i) => `<th scope="col">${i + 1}</th>`).join("")}</tr></thead><tbody data-kn="body"></tbody></table></div>
      <div class="kn-bar"><button type="button" class="kn-btn" data-kn="step">One move</button><button type="button" class="kn-btn" data-kn="run">Even out</button><button type="button" class="kn-btn" data-kn="reset">Start again</button></div>
      <p class="kn-out" data-kn="out" aria-live="polite"></p>`;
    const body = host.querySelector('[data-kn="body"]'), out = host.querySelector('[data-kn="out"]');
    const draw = () => {
      const top = Math.max(2, ...a.map((_, i) => Math.abs(total(i))));
      const cell = (v, i, row) => {
        const mark = row === "out" && last ? (last[0] === i ? " kn-from" : last[1] === i ? " kn-to" : "") : "";
        if (row === "sum") return `<td><i style="height:${Math.max(2, Math.round(34 * Math.abs(v) / top))}px"></i>${plain(v)}</td>`;
        return `<td class="${v ? "kn-on" : "kn-off"}${mark}">${row === "in" ? plain(v) : signed(v)}</td>`;
      };
      body.innerHTML = `<tr><th scope="row">came in</th>${a.map((v, i) => cell(v, i, "in")).join("")}</tr>
        <tr><th scope="row">sends back</th>${b.map((v, i) => cell(v, i, "out")).join("")}</tr>
        <tr class="kn-sum"><th scope="row">sum of both</th>${a.map((_, i) => cell(total(i), i, "sum")).join("")}</tr>`;
      const end = done();
      host.querySelector('[data-kn="step"]').disabled = end;
      host.querySelector('[data-kn="run"]').disabled = end;
      const sumIn = a.reduce((s, v) => s + v, 0), sumOut = b.reduce((s, v) => s + v, 0);
      const sqIn = a.reduce((s, v) => s + v * v, 0), sqOut = b.reduce((s, v) => s + v * v, 0);
      if (!moves) out.innerHTML = "Each door offers to send back what came in through it. The sums disagree. Press a button and watch single units move from the fullest door to the emptiest.";
      else if (!end) out.innerHTML = `Move ${moves}: one unit of the offer went from door ${last[0] + 1} to door ${last[1] + 1}.`;
      else out.innerHTML = `<b>Even after ${moves} moves.</b> Every sum reads ${total(0)}. ${pick === 0
        ? "Eight doors send 2 units back out. The door that took the nine sends −7, a signal with the opposite sign."
        : "The six empty doors send 2 units back out each. The three doors that took units send −1 each."} Units out: ${plain(sumOut)}, as many as came in (${plain(sumIn)}). Squares out: ${plain(sqOut)}, the same as the squares that came in (${plain(sqIn)}). Nothing is lost, and the squared size is kept.`;
      host.querySelectorAll("[data-kn-pick]").forEach(el => el.setAttribute("aria-pressed", String(Number(el.dataset.knPick) === pick)));
    };
    host.addEventListener("click", e => {
      const el = e.target.closest("button");
      if (!el || !host.contains(el)) return;
      if (el.dataset.knPick !== undefined) { pick = Number(el.dataset.knPick); reset(); draw(); return; }
      const what = el.dataset.kn;
      if (what === "reset") { reset(); draw(); }
      else if (what === "step") { clearInterval(timer); timer = null; step(); draw(); }
      else if (what === "run") {
        clearInterval(timer); timer = null;
        if (calm) { while (step()) { /* run to the end at once */ } draw(); return; }
        timer = setInterval(() => { if (!step()) { clearInterval(timer); timer = null; } draw(); }, 170);
      }
    });
    reset(); draw();
  }

  // ---- Two slits · squares from yes and no, and a forecast from two readings ----
  function forecast(host) {
    const C = B.contrast;
    if (!host || !C) return;
    const tones = ["", " kn-big", " kn-earth"];
    const names = ["Level 4<small>full holographic screen</small>", "Level 202 OPH Universe<small>one patch</small>", "Our universe<small>a teaching laboratory</small>"];
    host.innerHTML = C.panels.map((p, k) => {
      const top = Math.max(...p.rows.map(r => Math.max(Math.abs(r.forecast), Math.abs(r.observed))));
      const earth = k === 2;
      const rows = p.rows.map(r => {
        const w = 50 * Math.abs(r.observed) / top, left = r.observed < 0 ? 50 - w : 50, tick = 50 + 50 * r.forecast / top;
        const miss = Math.abs(r.observed - r.forecast);
        return `<div class="kn-fc"><span>${r.angle}° against ${r.partner}°</span><span>forecast <b>${signed(r.forecast)}</b> · counted <b>${signed(r.observed)}</b>${earth ? ` · off by ${nice(miss)}` : ""}</span>
          <div class="kn-div" role="img" aria-label="Forecast ${plain(r.forecast)}, counted ${plain(r.observed)}"><s style="left:${left.toFixed(1)}%;width:${w.toFixed(1)}%"></s><u style="left:calc(${tick.toFixed(1)}% - 1px)"></u></div></div>`;
      }).join("");
      return `<section class="kn-col${tones[k]}"><h5>${names[k]}</h5><p class="kn-unit">${earth ? "difference in clicks per second" : "difference in catches out of 20"}</p>${rows}</section>`;
    }).join("");
  }

  function less() {
    const host = $("kid-slit-less"), W = B.words, C = B.contrast;
    if (!host) return;
    const earth = C ? C.panels[2] : null;
    const first = earth ? earth.rows[0] : null;
    // The second measured difference returns as the forecast three steps of 60° later.
    const second = earth ? earth.rows.find(r => r.angle === 210).forecast : null;
    const hits = earth ? earth.rows.filter(r => Math.sign(r.forecast) === Math.sign(r.observed)).length : 0;
    const count = n => ["no", "one", "two", "three", "four"][n] || String(n);
    const tableRows = W.rows.map(r => `<tr><th scope="row">${r.beams}</th><td>${r.squares}</td><td>${r.level4[0]} and ${r.level4[1]}</td><td>${r.level202[0]} and ${r.level202[1]}</td></tr>`).join("");
    host.innerHTML = `<h3 class="kid-h" id="s-less">Can the homes make the wave and the square themselves?</h3>
      <p class="kid-box"><b>Short answer.</b> Part of the way, on a test bench. Doors that settle a disagreement make a wave, and a referee who says only yes or no pins down the squares. The detector, the signs of the signals and the list of signals that count come with the bench.</p>
      <p class="kid-lead">Everything above rests on two rules: a signal spreads as a wave, and the chance of a click is the square of the wave’s size. On a separate bench the homes make a piece of each rule themselves.</p>
      <h4 class="kn-h">A wave from doors that even out</h4>
      <p class="kf-p">A home on this bench has nine doors, one for each kind of report that it passes on. All nine lead through the three sides of its triangle. Signals arrive in units with a plus or a minus sign. Each door first offers to send back exactly what came in through it. Then the home compares its doors. For every door it adds what came in and what the door offers to send back. If two doors differ by two or more, one unit of the offer moves from the fuller door to the emptier one, until no two doors differ that much. This is a repair of a disagreement, the kind of step the whole holographic screen runs on.</p>
      <div class="kn-lab" id="kn-doors"></div>
      <p class="kf-p">Let every home do this and hand what its doors send back to the neighbours behind them. Add up what arrives at one home. That total obeys one rule. <b>The next total is twice the average of the neighbours’ totals, minus the home’s own total one step earlier.</b> Physicists call it the wave equation on a grid. A computer moves a ripple across a pond with the same rule. A program like that has its two numbers, 2 and −1, typed in. Here they come out of the doors.</p>
      <p class="kid-note"><b>Made by the homes:</b> the two numbers of the wave rule. <b>The set-up:</b> the signs of the signals, the layout of the doors, the edge of the bench, the detectors and the convention for the clocks. The units have to divide evenly among the doors. One lone unit on nine doors cannot be evened out, and where it ends up depends on the order of the moves. A second program, written apart from the bench, confirms the evening-out and the wave rule.</p>
      <details class="dive" id="squares-from-yes-no"><summary>Can a referee who says only yes or no find the square rule?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> On this bench, yes. Ada gets no table of detector yields. From 35 yes-or-no answers and one measured count she works out all 36, and they are the squared lengths of the arrows. The squaring itself sits inside the detector that we mounted.</p>
        <p>The second typed-in piece was a table: how many catches a detector makes for each kind of signal. A signal is an arrow, the kind that <a href="#s-why">makes the stripes</a>, and the bench has 36 different ones. A referee counts how many chances to catch the detector has in total, before and after a change, and answers one question for Ada with yes or no: did the total stay the same? The 35 changes are of two kinds. In some, an arrow is turned by a third of a turn. In the others the doors even out, which replaces every arrow by its mirror image about the average of all, with nine doors open or with eight.</p>
        <p>Only one rule fits all the answers. The yield of an arrow is its squared length times one fixed number, and one measured count sets that number to ${W.unit}. Ada hands in her forecasts before the first signal goes in, and both detectors sign for them.</p>
        <div class="kn-wrap"><table class="kn-table"><thead><tr><th scope="col">Two beams meet</th><th scope="col">Squared lengths of the sum arrow and the difference arrow</th><th scope="col">Level 4 · catches at the two detectors</th><th scope="col">Level 202 OPH Universe · one patch</th></tr></thead><tbody>${tableRows}</tbody></table></div>
        <p>Every forecast held, catch for catch. Look at the third row. Its two arrows are different, and no turn or flip makes one into the other, yet both have the squared length 7. A detector that had only memorised its calibrations could treat them differently. The referee’s answers pin down both, and both detectors caught 14.</p>
        <div class="ring-grid">
          <section><h3>Level 4 and Level 202</h3><p>The bench ran on a full Level 4 holographic screen and on a patch of Level 202, each with two orders of serving the homes. All four runs gave the counts of the table.</p></section>
          <section class="clock-earth"><h3>Our universe</h3><p>No laboratory has counted these four set-ups. The next question compares a forecast of the same kind with count rates from a laboratory on Earth.</p></section>
        </div>
        <p class="kid-note"><b>Made by the homes:</b> Ada’s table of yields. <b>The set-up:</b> the detector, whose comparing step squares differences inside, the signs of the signals, the premise that separate channels add up and respond alike, and the list of signals that count. A count over one full round of signals is no forecast for one surprise click. For that, somebody has to say what Ada knew before the click.</p>
      </div></details>
      <details class="dive" id="two-readings"><summary>Can two readings forecast the next four?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> Yes. Two measured differences in brightness fix all the later ones. On a laboratory’s published count rates the same sum names the brighter filter setting correctly ${count(hits)} times out of ${earth ? count(earth.rows.length) : "four"}${first ? ` and misses the first size by ${nice(Math.abs(first.observed - first.forecast))} clicks per second out of ${nice(Math.abs(first.forecast))}` : ""}.</p>
        <p>If yields are squares, Ada needs no brightness table. She turns a filter in steps of 30° and notes at each step how many more catches one exit gets than the other. For steps of this size the square rule ties the differences together. <b>Each new difference is the last one minus the one before it.</b> On the bench the first two differences were 16 and 8 catches out of 20. The rule gives the rest of the series as −8, −16, −8, 8, 16, 8 and −8. Four of these steps were held back and then counted.</p>
        <div class="kn-three" id="kn-forecast"></div>
        <p class="kid-note">A bar shows what was counted and a black tick the forecast. On the holographic screens the two agree exactly, because a count there covers a full round of signals. The laboratory in Erlangen turned a polariser in front of single photons and published its count rates.${earth ? ` Its first two differences, ${nice(earth.firstContrast)} and ${nice(second)} clicks per second, give the four forecasts.` : ""} The rates come without their measuring times, so no error bar can be put on the misses. <a href="${C ? C.earthSource : "#"}">Published rates ↗</a> · <a href="data/filter-contrast.json">All numbers ↗</a></p>
        <p class="kid-note"><b>Made by the homes:</b> a brightness curve with six typed-in points. <b>The set-up:</b> the light source, the plate that turns the arrow, the detector and the list of signals that count. The holographic screens and the laboratory use different light sources and detectors. The laboratory reads one detector at two filter settings a quarter turn apart, which stands for the two exits.</p>
      </div></details>`;
    doors($("kn-doors"));
    forecast($("kn-forecast"));
  }

  const start = () => {
    for (const f of [between, less]) { try { f(); } catch (error) { console.error(error); } }
    // A link into one of these boxes can arrive before they exist. Ask the tabs once more.
    let wanted = null;
    try { wanted = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (error) { wanted = null; }
    const mine = [$("kid-between"), $("kid-slit-less")].some(box => box && wanted && box.contains(wanted));
    if (mine) window.dispatchEvent(new Event("hashchange"));
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
