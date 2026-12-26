"use strict";

// Start page: what a level is, why we run baby universes, what follows from a fixed screen
// area and which readings a cosmological model can explain.
(() => {
  const Kid = window.Kid, M = window.OPH_MATCH_HISTORY, E = window.OPH_OUR_UNIVERSE;
  const top = M.byLevel[202], cal = M.calibration;
  const get = id => document.getElementById(id);
  const settled = n => Kid.SMALL.includes(n) || n === 202;
  // The size rule of the sketch: R(n) = R(202) × 2^(n − 202). Settled
  // levels use their own readings.
  const step = n => 2 ** (n - 202);
  const ageAt = n => settled(n) ? M.byLevel[n].ageSeconds : top.ageSeconds * step(n);
  const radiusAt = n => settled(n) ? M.byLevel[n].particleHorizonM : top.particleHorizonM * step(n);
  const skyAt = n => settled(n) ? M.byLevel[n].temperatureK : top.temperatureK / Math.sqrt(step(n));

  const things = [
    [1.7e-15, "a proton"], [1.06e-10, "a hydrogen atom"], [1e-7, "a virus"],
    [7e-6, "a red blood cell"], [1e-3, "a grain of sand"], [1.7, "you"], [30, "a blue whale"],
    [8849, "Mount Everest"], [1.2742e7, "the Earth"], [1.3927e9, "the Sun"],
    [2.992e11, "the Earth’s orbit around the Sun"], [9e12, "the orbit of Neptune"],
    [Kid.LIGHT_YEAR, "one light-year"], [1e21, "the Milky Way"]
  ];
  const firstLevelFor = width => {
    for (let n = 0; n <= 210; n++) if (2 * radiusAt(n) >= width) return n;
    return 210;
  };

  // ---------- A geodesic ball: the screen after k splits ----------
  const unit = p => { const r = Math.hypot(...p); return p.map(x => x / r); };
  const meshes = new Map();
  function mesh(k) {
    if (meshes.has(k)) return meshes.get(k);
    const t = (1 + Math.sqrt(5)) / 2;
    const v = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(unit);
    let f = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
      [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
    for (let i = 0; i < k; i++) {
      const seen = new Map();
      const mid = (a, b) => {
        const key = a < b ? a * 1e6 + b : b * 1e6 + a;
        if (!seen.has(key)) { v.push(unit([0,1,2].map(j => v[a][j] + v[b][j]))); seen.set(key, v.length - 1); }
        return seen.get(key);
      };
      const next = [];
      for (const [a, b, c] of f) {
        const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
        next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
      }
      f = next;
    }
    const made = {v, f};
    meshes.set(k, made);
    return made;
  }
  function drawBall(canvas, level) {
    const size = canvas.clientWidth;
    if (!size) return;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = canvas.height = Math.round(size * scale);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const k = Math.min(level, 5), {v, f} = mesh(k);
    const yaw = .5 + level * .37, tilt = .42, r = size * .44, c = size / 2;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
    const p = v.map(([x, y, z]) => {
      const x1 = x * cy + z * sy, z1 = z * cy - x * sy;
      return [x1, y * ct - z1 * st, z1 * ct + y * st];
    });
    const [hue, sat] = level === 202 ? [255, 46] : level >= 4 && level <= 8 ? [174, 62] : [208, 30];
    const lines = k <= 4;
    ctx.lineJoin = "round";
    for (const [a, b, d] of f) {
      const A = p[a], B = p[b], D = p[d];
      const nz = (B[0]-A[0])*(D[1]-A[1]) - (B[1]-A[1])*(D[0]-A[0]);
      if (nz <= 0) continue;
      const mx = (A[0]+B[0]+D[0])/3, my = (A[1]+B[1]+D[1])/3, mz = (A[2]+B[2]+D[2])/3;
      const light = Math.max(0, Math.min(1, .12 + .58*mz - .3*mx + .42*my));
      ctx.fillStyle = `hsl(${hue},${sat}%,${(28 + 38 * light).toFixed(1)}%)`;
      ctx.beginPath();
      ctx.moveTo(c + r*A[0], c - r*A[1]); ctx.lineTo(c + r*B[0], c - r*B[1]); ctx.lineTo(c + r*D[0], c - r*D[1]);
      ctx.closePath(); ctx.fill();
      if (lines) { ctx.strokeStyle = `rgba(255,255,255,${k < 3 ? .9 : k < 4 ? .6 : .3})`; ctx.lineWidth = k < 3 ? 1.5 : k < 4 ? .8 : .5; ctx.stroke(); }
      else { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = .7; ctx.stroke(); }
    }
    canvas.setAttribute("aria-label", level <= 4
      ? `The screen at Level ${level}: a ball of ${Kid.grouped(Kid.triangles(level))} triangles.`
      : `The screen at Level ${level}. Its triangles are too small to draw.`);
  }

  // ---------- Why baby universes: the level dial ----------
  const dial = get("why-small");
  if (dial) {
    const digits = Kid.triangles(202).toString().length;
    dial.innerHTML = `<h2 class="kid-h">Why do we build baby universes?</h2>
      <p class="kid-lead">A level says how often the triangles of the screen have been split. Level 0 is a ball of 20 triangles. For the next level, split every triangle into four and blow the ball up until each piece is as large as the old triangle was. So one level up means four times as many triangles of the same size. The screen has four times the area and twice the radius. The light horizon and inferred age also double in our expansion model. Its thermometer follows a separate thermal assumption.</p>
      <p class="kid-lead">The sketch fixes Level 202 for our universe. Its number of triangles has ${digits} digits. Everything we can see contains about 10<sup>80</sup> atoms. Turn every atom into a memory chip that holds one notebook and you are short by a factor of 10<sup>${digits - 81}</sup>. So we run small screens completely. On the big screen we follow the patch of triangles whose notes can reach one astronomer.</p>
      <div class="kid-dial">
        <canvas id="kd-ball" role="img"></canvas>
        <div>
          <div class="kd-level">Level <output id="kd-n" for="kd-range"></output><small id="kd-tag"></small></div>
          <div class="kd-count" id="kd-count"></div><p>triangles on the screen</p>
          <div class="kd-read">
            <div><span>Inferred light horizon today</span><b id="kd-size"></b></div>
            <div><span>Age from its clock and model</span><b id="kd-age"></b></div>
            <div><span>Sky temperature</span><b id="kd-sky"></b></div>
          </div>
          <p class="kd-fits" id="kd-fits" aria-live="polite"></p>
          <div class="kd-slide"><button type="button" id="kd-less" aria-label="One level down">−</button>
            <input type="range" id="kd-range" min="0" max="210" step="1" value="4" aria-label="Level of the screen">
            <button type="button" id="kd-more" aria-label="One level up">+</button></div>
          <div class="kd-jumps" id="kd-jumps" role="group" aria-label="Jump to a level"></div>
        </div>
      </div>
      <p class="kid-note">Slide through the levels to see what fits. A proton first fits at Level ${firstLevelFor(1.7e-15)}, you at Level ${firstLevelFor(1.7)} and the Earth at Level ${firstLevelFor(1.2742e7)}. For Levels 4–8 and the Level 202 patch, the reconstructing astronomer uses prepared clock and light records. Other levels illustrate the same size rule. One triangle has area P times one Planck area, about ${cal.areaPerHomePlanckSquared.toFixed(3)} Planck areas, about ${Kid.sci(cal.areaPerHomeM2, 2)} m². A Planck area is the natural unit of area that comes out of the constants of nature, and it is tiny.</p>`;
    const range = get("kd-range"), ball = get("kd-ball");
    const jumps = [[0, "Level 0"], [4, "Level 4"], [8, "Level 8"],
      [firstLevelFor(1.7e-15), "Room for a proton"], [firstLevelFor(1.7), "Room for you"],
      [firstLevelFor(1.2742e7), "Room for the Earth"], [201, "201"], [202, "202 · reference"], [203, "203"]];
    get("kd-jumps").innerHTML = jumps.map(([n, label]) =>
      `<button type="button" data-jump="${n}" aria-pressed="false">${label}</button>`).join("");
    function show() {
      const n = Number(range.value);
      get("kd-n").textContent = n;
      const tag = get("kd-tag");
      tag.textContent = n === 202 ? "fixed reference level" :
        Kid.SMALL.includes(n) ? "we run every triangle" : "from the doubling rule";
      tag.className = n === 202 ? "ours" : Kid.SMALL.includes(n) ? "run" : "";
      get("kd-count").textContent = Kid.grouped(Kid.triangles(n));
      const r = radiusAt(n), age = ageAt(n), sky = skyAt(n);
      get("kd-size").innerHTML = r > 1e15 ? Kid.num(r / Kid.LIGHT_YEAR, 3) + " light-years" : Kid.sci(r, 3) + " m";
      get("kd-age").innerHTML = Kid.time(age);
      get("kd-sky").innerHTML = Kid.kelvin(sky);
      const fits = things.filter(([w]) => w <= 2 * r).at(-1), next = things.find(([w]) => w > 2 * r);
      const ticks = age / Kid.TICK;
      let text = n === 202 ? "<b>This is the one.</b> Its astronomer can compare her clock and thermometer with Earth. Her inferred age and horizon depend on the model. <a href=\"#level-202\">Which comparisons can miss?</a>" :
        (fits ? `Wide enough to hold <b>${fits[1]}</b>.` : "Too small to hold a single proton.") +
        (next && fits ? ` Too small for ${next[1]}.` : "");
      if (n < 4) text = "Too few triangles for an astronomer with a telescope. Our runs start at Level 4.";
      else if (ticks < 1e4) text += ` Its astronomer works out an age of <b>${Math.round(ticks).toLocaleString("en-US")} clock ticks</b>.`;
      else if (n === 201) text += " The same recipe gives this hypothetical screen half the reference age.";
      else if (n === 203) text += " The same recipe gives this hypothetical screen twice the reference age.";
      else if (n > 203) text = "The recipe gives this screen a larger inferred radius, a later age and a cooler sky.";
      get("kd-fits").innerHTML = text;
      for (const b of get("kd-jumps").children) b.setAttribute("aria-pressed", String(Number(b.dataset.jump) === n));
      drawBall(ball, n);
    }
    range.oninput = show;
    get("kd-less").onclick = () => { range.value = Math.max(0, Number(range.value) - 1); show(); };
    get("kd-more").onclick = () => { range.value = Math.min(210, Number(range.value) + 1); show(); };
    get("kd-jumps").onclick = e => {
      const b = e.target.closest("[data-jump]");
      if (b) { range.value = b.dataset.jump; show(); }
    };
    new ResizeObserver(show).observe(ball);
    show();
  }

  // Compare distinct screen levels under the fixed-area optical history.
  const why = get("level-202");
  function showReferenceLevels() {
    if (!why) return;
    const n = cal.referenceLevel ?? 202, planck = window.OPH_PARALLAX_HISTORY.earth;
    const card = (level, title) => {
      const f = step(level);
      return `<article${level === n ? ' class="yes"' : ""}><h4>Level ${level}</h4><span class="verdict">${title}</span>
        <dl><div><dt>Sky thermometer</dt><dd>${skyAt(level).toFixed(level === n ? 5 : 2)} K</dd></div>
        <div><dt>Age inferred from the model</dt><dd>${(ageAt(level) / Kid.YEAR / 1e9).toFixed(2)} billion years</dd></div>
        <div><dt>Expansion rate in that model</dt><dd>${(cal.h0KmPerSecondPerMpc / f).toFixed(2)} <small>km/s per megaparsec</small></dd></div>
        <div><dt>Inferred light horizon</dt><dd>${(radiusAt(level) / Kid.LIGHT_YEAR / 1e9).toFixed(1)} <small>billion light-years</small></dd></div></dl></article>`;
    };
    why.innerHTML = `<h2 class="kid-h">What does fixing Level ${n} let us test?</h2>
      <p class="kid-lead">The sketch starts with two numbers. Our screen has level <b>${n}</b>, and the dimensionless area factor is <b>P ≈ ${Number(cal.P).toFixed(3)}</b>. Each triangle covers P times one Planck area. That fixes the area of the screen. Ada still needs clocks, light and a rule relating that area to a horizon before she can infer a size in metres or an age in years.</p>
      <details class="dive"><summary>See the area factor at full precision</summary><p>The displayed central value is <code style="overflow-wrap:anywhere">${cal.P}</code>. The sketch takes this coefficient from an independent OPH calculation, before comparing any astronomy data.</p></details>
      <div class="kid-three">${card(n - 1, "One level smaller")}${card(n, "Fixed reference")}${card(n + 1, "One level larger")}</div>
      <p class="kid-note">Each column shows what an astronomer would report with the supplied clock, thermal sky and flat expansion model. The neighbouring levels illustrate the size rule. One step doubles lengths and durations in that model.</p>
      <p class="kid-measure"><b>Our universe.</b> The microwave spectrum gives a temperature of ${E.temperatureK} ± ${E.temperatureErrorK} K. The Planck team fitted the sizes and strengths of bright and dark patches using flat ΛCDM. That model gave an age of ${E.ageGyr} ± ${E.ageUncertaintyGyr} billion years and an expansion rate of ${planck.h0KmSecMpc} ± ${planck.h0SigmaKmSecMpc} km/s per megaparsec. <a href="${M.comparison.temperatureSource}">Sky spectrum</a> · <a href="${E.planckTable}">Planck fit</a></p>
      <p class="kid-note"><b>Where a forecast can miss.</b> A telescope records galaxy directions and redshifts. From them, astronomers measure a preferred spacing across the sky and along the line of sight. A forecast using the fixed screen area and microwave data misses some DESI distances. The triangle keeps the same area throughout the test. <a href="#area-galaxies">Read the galaxy test</a>.</p>`;
  }

  if (document.readyState === "complete") showReferenceLevels();
  else window.addEventListener("DOMContentLoaded", showReferenceLevels, {once: true});

  // ---------- What the observers were handed ----------
  const kit = get("kit");
  if (kit) {
    const icon = body => `<svg viewBox="0 0 26 26" fill="none" stroke="#076f68" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
    const cards = [
      ["The screen and the sharing rule", icon('<path d="M13 3l9 16H4z"/><path d="M13 3v16M8.5 11h9"/>'),
        "Ada writes down a click and a stamp from her own clock. When Bea receives that page she can check who saw it and when. Each home swaps pages with three neighbours and keeps one copy of each original.", "the rule itself", true],
      ["Clocks", icon('<circle cx="13" cy="13" r="9.5"/><path d="M13 7.5V13l4 2.5"/>'),
        `Each observer has a clock from modular flow in its own algebra of measurements. We set a tick to one Planck time, ${Kid.sci(Kid.TICK, 2)} seconds.`, "handed over"],
      ["Light", icon('<path d="M2 13c2.5-6 4.5-6 7 0s4.5 6 7 0 4.5-6 8 0"/>'),
        "Signals travel at the speed of light and stretch as space expands, which shifts their colour.", "handed over"],
      ["Einstein’s expanding space", icon('<circle cx="13" cy="13" r="4"/><circle cx="13" cy="13" r="9.5" stroke-dasharray="2.5 3"/>'),
        "We give Ada a flat expansion model with matter, radiation and a cosmological constant. She can fit a history to clocks and light within that model.", "handed over"],
      ["A hot early sky", icon('<path d="M13 3c3 4 6 6 6 11a6 6 0 01-12 0c0-2 1-3.5 2.5-5 .5 2 1.500 3 2.5 3 0-3-1-5 1-9z"/>'),
        `A glow that set out when all distances were ${Math.round(cal.emissionRedshift + 1).toLocaleString("en-US")} times smaller than today, as in our own sky.`, "handed over"],
      ["Quantum detectors", icon('<rect x="4" y="5" width="18" height="16" rx="2"/><circle cx="9.5" cy="10.5" r="1.4"/><circle cx="16.5" cy="15.500" r="1.4"/><circle cx="16.5" cy="10.5" r="1.4"/>'),
        "The Earth reference supplies the Standard Model response for a chosen detector. On Ada’s polarization bench, the preparation, calibration and equivalence of two ways of asking a question fix the click odds. <a href='#q-square'>See how the square rule follows.</a>", "calibrated detector"],
      ["The size of a triangle", icon('<path d="M4 20h18M4 20V8M4 20l6-10 5 6 3-4 4 8"/>'),
        `The area of each triangle is P times the Planck area, with P ≈ ${Number(cal.P).toFixed(3)} at every level. It gives us the screen area before we compare the sky measurements.`, "fixed by the sketch"]
    ];
    kit.innerHTML = `<h2 class="kid-h">What we handed the astronomers</h2>
      <p class="kid-lead">Our starting sketch gives a late Level 202 observer the measured responses of Earth experiments. We remove one instruction at a time. Each time, Ada and Bea have to recover the reading from their exchanged pages or record which forecast missed.</p>
      <p class="kid-lead">Here is what the sketch does test. Do the notes an astronomer needs arrive? Do different observers end up with the same record of each event? Could a human-like astronomer in a tiny, young universe work out the same physics that we did?</p>
      <div class="kid-cards">${cards.map(([title, picture, text, tag, law]) =>
        `<article class="kid-card"><h4>${picture}${title}</h4><p>${text}</p><span class="tag${law ? " law" : ""}">${tag}</span></article>`).join("")}</div>
      <p class="kid-note">The research plan is to take the pieces of the kit away one at a time and see how much the sharing rule produces by itself. Each piece that goes turns a number we supplied into a prediction that can fail.</p>`;
  }

  // ---------- Questions for the astronomers ----------
  const questions = get("kid-questions");
  if (questions) {
    const ticks = n => Math.round(M.byLevel[n].ageSeconds / Kid.TICK);
    const cards = [
      ["history", "How old is each universe?", `From ${ticks(4)} ticks of a clock to ${top.ageGyr.toFixed(1)} billion years.`],
      ["gravity", "Would they invent dark matter too?", "Compare the measured speed of orbiting gas with the pull inferred from the visible stars and gas."],
      ["sky", "What does the sky look like?", "The same speckled glow at very different temperatures."],
      ["growth", "Watch space grow", "Four beacons drift apart in every universe."],
      ["hilbert", "What changes when a detector clicks?", "Ada gets a result. Bea has to wait for the note."],
      ["quantum", "Two slits, one dot at a time", "Stripes build up from single hits."],
      ["particles", "What did the detector catch?", "Particles of light, electrons and sprays of heavier particles."],
      ["constants", "Can they measure the constants?", "A metre stick is awkward luggage in a universe smaller than a proton."],
      ["bulk", "When does everyone agree?", "How many pages a note needs to reach every home."],
      ["laboratory", "Watch the sharing rule at work", "Open the notebooks of a Level 3 screen."]
    ];
    questions.innerHTML = '<h2 class="kid-h">Pick a question for the astronomers</h2><div class="kid-qs">' +
      cards.map(([id, q, t]) => `<a href="#${id}"><b>${q}</b><span>${t}</span></a>`).join("") + "</div>";
  }

  // ---------- A path through the tabs ----------
  const tour = [["sketch", "Start"], ["history", "How old is each universe?"], ["gravity", "Would they invent dark matter too?"],
    ["sky", "What does the sky look like?"], ["growth", "Watch space grow"], ["hilbert", "What changes when a detector clicks?"],
    ["quantum", "Two slits, one dot at a time"], ["particles", "What did the detector catch?"],
    ["constants", "Can they measure the constants?"], ["bulk", "When does everyone agree?"], ["laboratory", "Watch the sharing rule at work"], ["related", "Who else works on ideas like these?"]];
  tour.forEach(([id], i) => {
    const panel = get(id), next = tour[(i + 1) % tour.length];
    if (!panel || panel.querySelector(".kid-next")) return;
    panel.insertAdjacentHTML("beforeend",
      `<nav class="kid-next" aria-label="Continue the tour"><span>${i + 1 < tour.length ? "Next question" : "Back to the beginning"}</span><a href="#${next[0]}">${next[1]} →</a></nav>`);
  });
})();
