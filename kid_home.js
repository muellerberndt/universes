"use strict";

// Start page: what a level is, why we run baby universes, why our universe
// matches Level 202, and what the observers were handed.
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
      <p class="kid-lead">A level says how often the triangles of the screen have been split. Level 0 is a ball of 20 triangles. Each level up splits every triangle into four, so the screen has four times as many triangles and twice the radius. Its observers get a universe twice as large and twice as old, with a cooler sky.</p>
      <p class="kid-lead">The screen of our own universe is Level 202. Its number of triangles has ${digits} digits. Everything we can see contains about 10<sup>80</sup> atoms. Turn every atom into a memory chip that holds one notebook and you are short by a factor of 10<sup>${digits - 81}</sup>. So we run small screens completely. On the big screen we follow the patch of triangles whose notes can reach one observer.</p>
      <div class="kid-dial">
        <canvas id="kd-ball" role="img"></canvas>
        <div>
          <div class="kd-level">Level <output id="kd-n" for="kd-range"></output><small id="kd-tag"></small></div>
          <div class="kd-count" id="kd-count"></div><p>triangles on the screen</p>
          <div class="kd-read">
            <div><span>How far its astronomer can see</span><b id="kd-size"></b></div>
            <div><span>Age its astronomer infers</span><b id="kd-age"></b></div>
            <div><span>Sky temperature</span><b id="kd-sky"></b></div>
          </div>
          <p class="kd-fits" id="kd-fits" aria-live="polite"></p>
          <div class="kd-slide"><button type="button" id="kd-less" aria-label="One level down">−</button>
            <input type="range" id="kd-range" min="0" max="210" step="1" value="4" aria-label="Level of the screen">
            <button type="button" id="kd-more" aria-label="One level up">+</button></div>
          <div class="kd-jumps" id="kd-jumps" role="group" aria-label="Jump to a level"></div>
        </div>
      </div>
      <p class="kid-note">Levels 4 to 8 and the Level 202 patch show what their observers recorded. Every other level uses the size rule of the sketch: one level up doubles every length and every duration. The triangles keep the same area at every level, ${cal.areaPerHomePlanckSquared.toFixed(3)} Planck areas, about ${Kid.sci(cal.areaPerHomeM2, 2)} m².</p>`;
    const range = get("kd-range"), ball = get("kd-ball");
    const jumps = [[0, "Level 0"], [4, "Level 4"], [8, "Level 8"],
      [firstLevelFor(1.7e-15), "Room for a proton"], [firstLevelFor(1.7), "Room for you"],
      [firstLevelFor(1.2742e7), "Room for the Earth"], [201, "201"], [202, "202 · ours"], [203, "203"]];
    get("kd-jumps").innerHTML = jumps.map(([n, label]) =>
      `<button type="button" data-jump="${n}" aria-pressed="false">${label}</button>`).join("");
    function show() {
      const n = Number(range.value);
      get("kd-n").textContent = n;
      const tag = get("kd-tag");
      tag.textContent = n === 202 ? "the screen our universe runs on" :
        Kid.SMALL.includes(n) ? "we run every triangle" : "from the size rule";
      tag.className = n === 202 ? "ours" : Kid.SMALL.includes(n) ? "run" : "";
      get("kd-count").textContent = Kid.grouped(Kid.triangles(n));
      const r = radiusAt(n), age = ageAt(n), sky = skyAt(n);
      get("kd-size").innerHTML = r > 1e15 ? Kid.num(r / Kid.LIGHT_YEAR, 3) + " light-years" : Kid.sci(r, 3) + " m";
      get("kd-age").innerHTML = Kid.time(age);
      get("kd-sky").innerHTML = Kid.kelvin(sky);
      const fits = things.filter(([w]) => w <= 2 * r).at(-1), next = things.find(([w]) => w > 2 * r);
      const ticks = age / Kid.TICK;
      let text = n === 202 ? "<b>This is the one.</b> Its astronomer reads the age, the size and the sky temperature that we measure." :
        (fits ? `Wide enough to hold <b>${fits[1]}</b>.` : "Too small to hold a single proton.") +
        (next && fits ? ` Too small for ${next[1]}.` : "");
      if (n < 4) text = "Too few triangles for an observer with a telescope. Our runs start at Level 4.";
      else if (ticks < 1e4) text += ` Its whole history lasts <b>${Math.round(ticks).toLocaleString("en-US")} ticks</b> of the observer’s clock.`;
      else if (n === 201) text += " Half the age we measure, with a sky at 3.85 K. Our telescopes read 2.73 K.";
      else if (n === 203) text += " Twice the age we measure, with a sky at 1.93 K. Our telescopes read 2.73 K.";
      else if (n > 203) text = "Larger and older than anything we measure. Its sky is colder than ours.";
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

  // ---------- Why our universe is Level 202 ----------
  const why = get("level-202");
  if (why) {
    const gyr = top.ageGyr, h0 = cal.h0KmPerSecondPerMpc, sky = top.temperatureK;
    const reach = top.particleHorizonM / Kid.LIGHT_YEAR / 1e9;
    const card = (n, verdict, yes, remark) => {
      const f = 2 ** (n - 202);
      return `<article${yes ? ' class="yes"' : ""}><h4>Level ${n}</h4><span class="verdict">${verdict}</span>
        <dl><div><dt>Age its astronomer infers</dt><dd>${(gyr * f).toFixed(n === 202 ? 3 : 1)} billion years</dd></div>
        <div><dt>Expansion rate</dt><dd>${(h0 / f).toFixed(n === 202 ? 2 : 1)} <small>km/s per megaparsec</small></dd></div>
        <div><dt>Sky temperature</dt><dd>${(sky / Math.sqrt(f)).toFixed(n === 202 ? 5 : 2)} K</dd></div>
        <div><dt>How far it can see</dt><dd>${(reach * f).toFixed(1)} <small>billion light-years</small></dd></div></dl>
        <p>${remark}</p></article>`;
    };
    // Which level a measured expansion rate points to, for a given triangle area.
    const levelFor = (rate, area) => 202 + Math.log2(h0 / rate) - Math.log(area / cal.areaPerHomePlanckSquared) / Math.log(4);
    const marks = [
      [levelFor(67.36, cal.areaPerHomePlanckSquared), "microwave sky, our triangle size"],
      [levelFor(67.36, cal.frozenAreaPerHomePlanckSquared), "microwave sky, OPH’s own triangle size"],
      [levelFor(73.04, cal.areaPerHomePlanckSquared), "nearby supernovae, our triangle size"],
      [levelFor(73.04, cal.frozenAreaPerHomePlanckSquared), "nearby supernovae, OPH’s own triangle size"]];
    const low = Math.min(...marks.map(m => m[0])), high = Math.max(...marks.map(m => m[0]));
    const x = n => 40 + 620 * (n - 200.5) / 3;
    const line = `<svg viewBox="0 0 700 118" role="img" aria-label="A number line of levels from 201 to 203. The four estimates from measured expansion rates lie between ${low.toFixed(2)} and ${high.toFixed(2)}, next to Level 202.">
      <path d="M40 62H660" stroke="#b9c7d2" stroke-width="2"/>
      ${[201, 202, 203].map(n => `<path d="M${x(n)} 50V74" stroke="${n === 202 ? "#7157bf" : "#8ea1b1"}" stroke-width="${n === 202 ? 3 : 2}"/>
        <text x="${x(n)}" y="96" text-anchor="middle" style="font-weight:700;font-size:14px;fill:${n === 202 ? "#7157bf" : "#506579"}">Level ${n}</text>`).join("")}
      ${[201.5, 202.5].map(n => `<path d="M${x(n)} 56V68" stroke="#c9d4dc" stroke-width="1.5"/>`).join("")}
      <rect x="${x(low) - 5}" y="52" width="${x(high) - x(low) + 10}" height="20" rx="10" fill="#ab5818" opacity=".2"/>
      ${marks.map(m => `<circle cx="${x(m[0])}" cy="62" r="5" fill="#ab5818" stroke="#fff" stroke-width="1.5"><title>${m[1]}: ${m[0].toFixed(2)}</title></circle>`).join("")}
      <path d="M${x((low + high) / 2)} 44V30" stroke="#ab5818" stroke-width="1.5"/>
      <text x="${x((low + high) / 2)}" y="22" text-anchor="middle" style="font-weight:650;fill:#ab5818">what our measurements point to: ${low.toFixed(2)} to ${high.toFixed(2)}</text>
      <text x="${x(201)}" y="112" text-anchor="middle">half as old</text><text x="${x(203)}" y="112" text-anchor="middle">twice as old</text></svg>`;
    why.innerHTML = `<h2 class="kid-h">How do we know our universe runs on Level 202?</h2>
      <p class="kid-lead">Levels are whole numbers. There is a Level 201 and a Level 203, and nothing in between. Each step changes every answer by a large factor, so the neighbours of Level 202 look nothing like home.</p>
      <div class="kid-three">
        ${card(201, "Too young, too hot", false, "The oldest star clusters in our galaxy are about 13 billion years old. They would be older than this universe.")}
        ${card(202, "Matches what we measure", true, "The age, the expansion rate and the temperature of the microwave sky all land on our measurements.")}
        ${card(203, "Too old, too cold", false, "Space would expand at half the rate that every method on Earth measures.")}
      </div>
      <p class="kid-measure"><b>What humans measure.</b> Age ${E.ageGyr} ± ${E.ageUncertaintyGyr} billion years. Expansion rate between 67 and 73 km/s per megaparsec, depending on the method. Sky temperature ${E.temperatureK} ± ${E.temperatureErrorK} K. <a href="https://arxiv.org/abs/1807.06209">Planck satellite</a> · <a href="https://doi.org/10.3847/2041-8213/ac5c5b">supernova distance ladder</a> · <a href="https://arxiv.org/abs/0911.1955">sky temperature</a> · <a href="https://arxiv.org/abs/2007.06594">oldest star clusters</a></p>
      <figure class="kid-fig">${line}<figcaption>Work backwards from a measured expansion rate to a level and you land between ${low.toFixed(2)} and ${high.toFixed(2)}. The spread comes from two ways of measuring the expansion and two values for the area of a triangle. The nearest whole number is 202 every time.</figcaption></figure>
      <p class="kid-note">The area of a triangle is the one size we chose. With ${cal.areaPerHomePlanckSquared.toFixed(3)} Planck areas, Level 202 expands at the ${h0} km/s per megaparsec that the Planck satellite team infers. OPH’s own estimate of that area is ${cal.frozenAreaPerHomePlanckSquared.toFixed(3)}, which gives an age of ${M.comparison.frozenAgeGyr.toFixed(2)} billion years at Level 202. Level 201 or 203 would need triangles four times larger or four times smaller. The values for 201 and 203 come from the size rule. We ran the patch around one observer at Level 202.</p>`;
  }

  // ---------- What the observers were handed ----------
  const kit = get("kit");
  if (kit) {
    const icon = body => `<svg viewBox="0 0 26 26" fill="none" stroke="#076f68" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
    const cards = [
      ["The screen and the notebook rule", icon('<path d="M13 3l9 16H4z"/><path d="M13 3v16M8.5 11h9"/>'),
        "Triangles write down readings, swap pages with three neighbours and keep each original once. This is the repair rule under study.", "the rule itself", true],
      ["Clocks", icon('<circle cx="13" cy="13" r="9.5"/><path d="M13 7.5V13l4 2.5"/>'),
        `Every observer has its own clock. One tick lasts one Planck time, ${Kid.sci(Kid.TICK, 2)} seconds.`, "handed over"],
      ["Light", icon('<path d="M2 13c2.5-6 4.5-6 7 0s4.5 6 7 0 4.5-6 8 0"/>'),
        "Signals travel at the speed of light and stretch as space expands, which shifts their colour.", "handed over"],
      ["Einstein’s expanding space", icon('<circle cx="13" cy="13" r="4"/><circle cx="13" cy="13" r="9.5" stroke-dasharray="2.5 3"/>'),
        "Space grows by the equations of general relativity, with the mix of matter and dark energy that we infer for our own universe.", "handed over"],
      ["A hot early sky", icon('<path d="M13 3c3 4 6 6 6 11a6 6 0 01-12 0c0-2 1-3.5 2.5-5 .5 2 1.500 3 2.5 3 0-3-1-5 1-9z"/>'),
        `A glow that left its source when distances were ${Math.round(cal.emissionRedshift + 1).toLocaleString("en-US")} times smaller, as in our sky.`, "handed over"],
      ["Quantum detectors", icon('<rect x="4" y="5" width="18" height="16" rx="2"/><circle cx="9.5" cy="10.5" r="1.4"/><circle cx="16.5" cy="15.500" r="1.4"/><circle cx="16.5" cy="10.5" r="1.4"/>'),
        "Detectors click with the probabilities of the Standard Model of particle physics, including the Born rule.", "handed over"],
      ["The size of a triangle", icon('<path d="M4 20h18M4 20V8M4 20l6-10 5 6 3-4 4 8"/>'),
        `${cal.areaPerHomePlanckSquared.toFixed(3)} Planck areas, set so that Level 202 expands at the rate we measure.`, "tuned by us"]
    ];
    kit.innerHTML = `<h2 class="kid-h">What we handed the observers</h2>
      <p class="kid-lead">This study is a sketch. The repair rule moves notes around the screen. Everything else on this list comes from the physics of our own universe, and we gave it to the observers as a kit. So a match between Level 202 and our universe follows from the kit and from one tuned size.</p>
      <p class="kid-lead">Here is what the sketch does test. Do the notes an observer needs arrive? Do different observers end up with the same record of each event? Could a human-like observer in a tiny, young universe work out the same physics that we did?</p>
      <div class="kid-cards">${cards.map(([title, picture, text, tag, law]) =>
        `<article class="kid-card"><h4>${picture}${title}</h4><p>${text}</p><span class="tag${law ? " law" : ""}">${tag}</span></article>`).join("")}</div>
      <p class="kid-note">The research plan is to take the pieces of the kit away one at a time and see how much the repair rule produces by itself. Each piece that goes turns a supplied number into a prediction that can fail.</p>`;
  }

  // ---------- Questions for the astronomers ----------
  const questions = get("kid-questions");
  if (questions) {
    const ticks = n => Math.round(M.byLevel[n].ageSeconds / Kid.TICK);
    const cards = [
      ["history", "How old is each universe?", `From ${ticks(4)} ticks of a clock to ${top.ageGyr.toFixed(1)} billion years.`],
      ["gravity", "Would they invent dark matter too?", "Every astronomer weighs the atoms and comes up short."],
      ["sky", "What does the sky look like?", "The same speckled glow at very different temperatures."],
      ["growth", "Watch space grow", "Four beacons drift apart in every universe."],
      ["hilbert", "What changes when a detector clicks?", "Ada gets a result. Bea has to wait for the note."],
      ["quantum", "Two slits, one dot at a time", "Stripes build up from single hits."],
      ["particles", "What did the detector catch?", "Photons, electrons and sprays of hadrons."],
      ["constants", "Can they measure the constants?", "A metre stick is awkward luggage in a universe smaller than a proton."],
      ["bulk", "When does everyone agree?", "How many pages a note needs to reach every home."],
      ["laboratory", "Look inside the repair", "Open the notebooks of a Level 3 screen."]
    ];
    questions.innerHTML = '<h2 class="kid-h">Pick a question for the astronomers</h2><div class="kid-qs">' +
      cards.map(([id, q, t]) => `<a href="#${id}"><b>${q}</b><span>${t}</span></a>`).join("") + "</div>";
  }

  // ---------- A path through the tabs ----------
  const tour = [["sketch", "Start"], ["history", "How old is each universe?"], ["gravity", "Would they invent dark matter too?"],
    ["sky", "What does the sky look like?"], ["growth", "Watch space grow"], ["hilbert", "What changes when a detector clicks?"],
    ["quantum", "Two slits, one dot at a time"], ["particles", "What did the detector catch?"],
    ["constants", "Can they measure the constants?"], ["bulk", "When does everyone agree?"], ["laboratory", "Look inside the repair"]];
  tour.forEach(([id], i) => {
    const panel = get(id), next = tour[(i + 1) % tour.length];
    if (!panel || panel.querySelector(".kid-next")) return;
    panel.insertAdjacentHTML("beforeend",
      `<nav class="kid-next" aria-label="Continue the tour"><span>${i + 1 < tour.length ? "Next question" : "Back to the beginning"}</span><a href="#${next[0]}">${next[1]} →</a></nav>`);
  });
})();
