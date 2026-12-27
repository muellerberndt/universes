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
      ? `The holographic screen at Level ${level}: a ball of ${Kid.grouped(Kid.triangles(level))} triangles.`
      : `The holographic screen at Level ${level}. Its triangles are too small to draw.`);
  }

  // One OPH cell: an icosahedron whose twelve corners are its ports.
  function cellSvg() {
    const {v, f} = mesh(0), W = 132, c = W / 2, r = 57;
    const yaw = .62, tilt = .46, cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
    const p = v.map(([x, y, z]) => {
      const x1 = x * cy + z * sy, z1 = z * cy - x * sy;
      return [x1, y * ct - z1 * st, z1 * ct + y * st];
    });
    const X = i => (c + r * p[i][0]).toFixed(1), Y = i => (c - r * p[i][1]).toFixed(1);
    const key = (i, j) => i < j ? i * 12 + j : j * 12 + i;
    const near = new Set(), all = new Map();
    let faces = "";
    for (const [a, b, d] of f) {
      const facing = (p[b][0] - p[a][0]) * (p[d][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[d][0] - p[a][0]) > 0;
      for (const [i, j] of [[a, b], [b, d], [d, a]]) { all.set(key(i, j), [i, j]); if (facing) near.add(key(i, j)); }
      if (facing) {
        const depth = (p[a][2] + p[b][2] + p[d][2]) / 3;
        faces += `<path d="M${X(a)} ${Y(a)}L${X(b)} ${Y(b)}L${X(d)} ${Y(d)}Z" fill="#0f766e" opacity="${(.08 + .16 * depth).toFixed(2)}"/>`;
      }
    }
    let back = "", front = "";
    for (const [k, [i, j]] of all) {
      const line = `<path d="M${X(i)} ${Y(i)}L${X(j)} ${Y(j)}"/>`;
      if (near.has(k)) front += line; else back += line;
    }
    const ports = p.map((q, i) => [q[2], `<circle cx="${X(i)}" cy="${Y(i)}" r="${q[2] < -.05 ? 4 : 5.6}" fill="${q[2] < -.05 ? "#a8cdc8" : "#0f766e"}" stroke="#fff" stroke-width="1.5"/>`])
      .sort((a, b) => a[0] - b[0]).map(d => d[1]).join("");
    return `<svg viewBox="0 0 ${W} ${W}" role="img" aria-label="One cell: an icosahedron with a port at each of its twelve corners"><g fill="none" stroke="#9fc4be" stroke-width="1.1" stroke-dasharray="3 3">${back}</g>${faces}<g fill="none" stroke="#2f6f68" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${front}</g>${ports}</svg>`;
  }

  // ---------- Why baby universes: the level dial ----------
  const dial = get("why-small");
  if (dial) {
    const digits = Kid.triangles(202).toString().length;
    dial.innerHTML = `<h2 class="kid-h">Holographic screens come in sizes: the levels</h2>
      <p class="kid-lead">A holographic screen is built from cells, one on every triangle of a ball, and cells wrap around a ball only in certain numbers. Start with 20 triangles. Split every triangle into four and blow the ball up until each piece is as large as the old triangle was. That gives 80 cells, then 320, then 1,280, and never a number in between. The number of splits is the <b>level</b> of the holographic screen. One level up means four times as many cells of the same size, so four times the area and twice the radius.</p>
      <div class="kl-fig" role="group" aria-label="One cell, and the first four sizes of a holographic screen">
        <figure class="kl-cell">${cellSvg()}<figcaption><b>One cell</b>twelve ports</figcaption></figure>
        ${[0, 1, 2, 3].map(k => `<figure><canvas data-kl-ball="${k}" role="img"></canvas><figcaption><b>Level ${k}</b>${Kid.grouped(Kid.triangles(k))} cells</figcaption></figure>`).join("")}
        <figure class="kl-more"><span aria-hidden="true">…</span><figcaption><b>Level 202</b>a number of cells with ${digits} digits</figcaption></figure>
      </div>
      <h3 class="kid-h" id="why-baby">Why do we build baby universes?</h3>
      <p class="kid-lead">OPH puts our universe on the holographic screen of Level 202. Its number of cells has ${digits} digits. Everything we can see contains about 10<sup>80</sup> atoms. Turn every atom into a memory chip that holds one notebook and you are short by a factor of 10<sup>${digits - 81}</sup>. So we run small holographic screens completely: the baby universes of Levels 4 to 8. On the big one we follow the patch of cells whose notes can reach one scientist.</p>
      <div class="kid-dial">
        <canvas id="kd-ball" role="img"></canvas>
        <div>
          <div class="kd-level">Level <output id="kd-n" for="kd-range"></output><small id="kd-tag"></small></div>
          <div class="kd-count" id="kd-count"></div><p>cells on the holographic screen</p>
          <div class="kd-read">
            <div><span>Sky temperature · measured</span><b id="kd-sky"></b></div>
            <div><span>Age · concluded</span><b id="kd-age"></b></div>
            <div><span>How far she thinks she can see · concluded</span><b id="kd-size"></b></div>
          </div>
          <p class="kd-fits" id="kd-fits" aria-live="polite"></p>
          <div class="kd-slide"><button type="button" id="kd-less" aria-label="One level down">−</button>
            <input type="range" id="kd-range" min="0" max="210" step="1" value="4" aria-label="Level of the holographic screen">
            <button type="button" id="kd-more" aria-label="One level up">+</button></div>
          <div class="kd-jumps" id="kd-jumps" role="group" aria-label="Jump to a level"></div>
        </div>
      </div>
      <p class="kid-note">Slide through the levels to see what fits. With our kit, one level up doubles the age that its scientist works out and cools her sky by a factor of about 1.4. A proton first fits at Level ${firstLevelFor(1.7e-15)}, you at Level ${firstLevelFor(1.7)} and the Earth at Level ${firstLevelFor(1.2742e7)}. For Levels 4 to 8 and the Level 202 patch the numbers come from our runs. For every other level they follow the doubling rule. One triangle has area P times one Planck area, about ${cal.areaPerHomePlanckSquared.toFixed(3)} Planck areas, about ${Kid.sci(cal.areaPerHomeM2, 2)} m². A Planck area is the natural unit of area that comes out of the constants of nature, and it is tiny.</p>`;
    const range = get("kd-range"), ball = get("kd-ball");
    for (const el of dial.querySelectorAll("[data-kl-ball]")) new ResizeObserver(() => drawBall(el, Number(el.dataset.klBall))).observe(el);
    const jumps = [[0, "Level 0"], [4, "Level 4"], [8, "Level 8"],
      [firstLevelFor(1.7e-15), "Room for a proton"], [firstLevelFor(1.7), "Room for you"],
      [firstLevelFor(1.2742e7), "Room for the Earth"], [201, "201"], [202, "202 · ours"], [203, "203"]];
    get("kd-jumps").innerHTML = jumps.map(([n, label]) =>
      `<button type="button" data-jump="${n}" aria-pressed="false">${label}</button>`).join("");
    function show() {
      const n = Number(range.value);
      get("kd-n").textContent = n;
      const tag = get("kd-tag");
      tag.textContent = n === 202 ? "the holographic screen OPH says is ours" :
        Kid.SMALL.includes(n) ? "we run every cell" : "from the doubling rule";
      tag.className = n === 202 ? "ours" : Kid.SMALL.includes(n) ? "run" : "";
      get("kd-count").textContent = Kid.grouped(Kid.triangles(n));
      const r = radiusAt(n), age = ageAt(n), sky = skyAt(n);
      get("kd-size").innerHTML = r > 1e15 ? Kid.num(r / Kid.LIGHT_YEAR, 3) + " light-years" : Kid.sci(r, 3) + " m";
      get("kd-age").innerHTML = Kid.time(age);
      get("kd-sky").innerHTML = Kid.kelvin(sky);
      const fits = things.filter(([w]) => w <= 2 * r).at(-1), next = things.find(([w]) => w > 2 * r);
      const ticks = age / Kid.TICK;
      let text = n === 202 ? "<b>This is the one.</b> Its scientist measures the sky temperature we measure and concludes an age close to the one in our textbooks. <a href=\"#level-202\">How close?</a>" :
        (fits ? `Wide enough to hold <b>${fits[1]}</b>.` : "Too small to hold a single proton.") +
        (next && fits ? ` Too small for ${next[1]}.` : "");
      if (n < 4) text = "Too few triangles for a scientist with a telescope. Our runs start at Level 4.";
      else if (ticks < 1e4) text += ` Its scientist works out an age of <b>${Math.round(ticks).toLocaleString("en-US")} clock ticks</b>.`;
      else if (n === 201) text += ` Its scientist would measure a sky of ${sky.toFixed(2)} K and conclude that her universe is half as old as ours. We measure 2.725 K.`;
      else if (n === 203) text += ` Its scientist would measure a sky of ${sky.toFixed(2)} K and conclude that her universe is twice as old as ours. We measure 2.725 K.`;
      else if (n > 203) text = "Its scientist would measure a cooler sky still, and conclude that her universe is older and larger.";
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
    // One measured Planck temperature band is shown on each card. All three models
    // were fitted only to the compressed sky. Full precision is in neighbouring-screen-sky.json.
    const peakForecast = {[n - 1]: 1.1265, [n]: 0.7272, [n + 1]: 0.5896};
    // What the Level 202 astronomer concludes when her sky looks like ours and she fits her own
    // matter with the screen's cosmological constant held fixed: data/area-transfer.json,
    // variant massiveNeutrino, entry ophArea (and freeArea for the textbook fit).
    // Scores: sky = chi-squared on the three sky summaries; bands = all 613 measured
    // bands of the Planck sky; galaxies = thirteen DESI distances at the best fit, and "Wide" with the
    // leeway of the sky fit counted in (tools/fixed_screen_check.py, part 8).
    const FIT = {h0: 67.07, matter: 32.1, age: 13.78, sky: 0.41, bands: 602, bandsFree: 598,
      galaxies: 39.4, galaxiesFree: 28.0, galaxiesWide: 38.5, galaxiesFreeWide: 14.3};
    const card = (level, title) => {
      const f = step(level);
      return `<article${level === n ? ' class="yes"' : ""}><h4>Level ${level}</h4><span class="verdict">${title}</span>
        <dl><div><dt>Forecast for Earth’s hot-and-cold patches</dt><dd>${peakForecast[level].toFixed(4)} <small>μK² at the first peak</small></dd></div>
        <div><dt>Sky temperature in the kit</dt><dd>${skyAt(level).toFixed(level === n ? 5 : 2)} K</dd></div>
        <div><dt>Age she infers in the kit</dt><dd>${(ageAt(level) / Kid.YEAR / 1e9).toFixed(2)} billion years</dd></div>
        <div><dt>Expansion rate in the kit model</dt><dd>${(cal.h0KmPerSecondPerMpc / f).toFixed(2)} <small>km/s per megaparsec</small></dd></div></dl></article>`;
    };
    const A = window.OPH_ACOUSTIC_SOURCE, sky = M.fixedSky;
    const angle = A && sky ? Math.abs((sky.theta100 - A.earth.theta100[0]) / A.earth.theta100[1]) : null;
    const row = (who, age, rate, matter, skyFit, cls) => `<tr${cls ? ` class="${cls}"` : ""}><th scope="row">${who}</th><td>${age}</td><td>${rate}</td><td>${matter}</td><td>${skyFit}</td></tr>`;
    // One table for the three neighbouring levels and Earth. Cells, entropy and capacity
    // follow from the size alone; the cosmological constant and the horizon follow once the
    // model takes the area of the screen for the area of its horizon (12 pi / area).
    const cells = k => 20 * 4 ** k, nats = k => cells(k) * Number(cal.P) / 4;
    const lambda52 = k => 12 * Math.PI / (cells(k) * cal.areaPerHomeM2) * 1e52;
    const horizonGly = k => Math.sqrt(cells(k) * cal.areaPerHomeM2 / (4 * Math.PI)) / Kid.LIGHT_YEAR / 1e9;
    const near = [n - 1, n, n + 1];
    const cellsOf = k => k === n ? ` class="ours"` : "";
    // On a phone every row becomes a small card, so each value carries the name of its column.
    const line = (label, hint, f, earth) => `<tr${!earth || earth.includes("kl-quiet") ? ` class="kl-three"` : ""}><th scope="row">${label}<small>${hint}</small></th>${near.map(k => `<td${cellsOf(k)} data-l="Level ${k}">${f(k)}</td>`).join("")}${earth}</tr>`;
    const earthCell = body => `<td class="earth" data-l="Our universe">${body}</td>`;
    const about = x => "about " + Math.round(x);
    const verdict = {[n - 1]: "too strong", [n]: "inside the measured range", [n + 1]: "too weak"};
    const levelTable = `<div class="kid-board-wrap"><table class="kl-table">
        <thead><tr><td></td><th scope="col">Level ${n - 1}<small>one level smaller</small></th><th scope="col" class="ours">Level ${n}<small>ours, says OPH</small></th><th scope="col">Level ${n + 1}<small>one level larger</small></th><th scope="col" class="earth">Our universe<small>measured or worked out on Earth</small></th></tr></thead>
        <tbody>
        <tr class="kl-group"><th colspan="5" scope="colgroup">Fixed by the size alone</th></tr>
        ${line("Cells", "the homes of our story", k => Kid.sci(cells(k), 3), `<td rowspan="3" class="earth kl-quiet">No instrument counts cells. Their number reaches scientists as the cosmological constant below.</td>`)}
        ${line("Entropy", "in nats", k => Kid.sci(nats(k), 3), "")}
        ${line("Information capacity", "in bits", k => Kid.sci(nats(k) / Math.LN2, 3), "")}
        <tr class="kl-group"><th colspan="5" scope="colgroup">What its late scientists conclude</th></tr>
        ${line("Cosmological constant", "× 10<sup>−52</sup> per square metre", k => lambda52(k).toFixed(2), earthCell((3 / E.vacuumRadiusM ** 2 * 1e52).toFixed(2)))}
        ${line("Distance to the horizon", "billion light-years", k => horizonGly(k).toFixed(1), earthCell((E.vacuumRadiusM / Kid.LIGHT_YEAR / 1e9).toFixed(1)))}
        ${line("Age of the universe", "billion years", k => k === n ? FIT.age.toFixed(2) : about(ageAt(k) / Kid.YEAR / 1e9), earthCell(`${E.ageGyr}<small>± ${E.ageUncertaintyGyr}</small>`))}
        ${line("Expansion rate today", "km/s per megaparsec", k => k === n ? FIT.h0.toFixed(1) : about(cal.h0KmPerSecondPerMpc / step(k)), earthCell(`${planck.h0KmSecMpc}<small>± ${planck.h0SigmaKmSecMpc}</small>`))}
        <tr class="kl-group"><th colspan="5" scope="colgroup">Tested against our sky</th></tr>
        ${line("Hot and cold patches", "strength near the first peak, μK²", k => `${peakForecast[k].toFixed(2)}<small>${verdict[k]}</small>`, earthCell(`0.745<small>± 0.021, measured by Planck</small>`))}
        </tbody></table></div>`;
    why.innerHTML = `<h2 class="kid-h">Which level is ours? Level ${n}</h2>
      <p class="kid-lead">The scientists of a holographic screen are late observers, as we are: they look around long after the notes have spread. They cannot count its cells. Its size reaches them as one number in their model: the <b>cosmological constant</b>, the energy they book for empty space. One level up, the area is four times larger and that number four times smaller. Our measurements pin it down to a few percent. So one level fits, and its neighbours miss by a factor of four.</p>
      ${levelTable}
      <p class="kid-note"><b>How do we know that it is Level ${n}?</b> Read the row for the cosmological constant. Level ${n} gives ${lambda52(n).toFixed(2)} and our sky gives ${(3 / E.vacuumRadiusM ** 2 * 1e52).toFixed(2)}. Level ${n - 1} gives four times as much and Level ${n + 1} a quarter. Scientists on those two would call their universe about half as old as ours, or about twice as old. At Level ${n} a scientist who fits her own sky concludes what ours conclude, each number within one error bar.</p>
      <p class="kid-note"><b>Is that a test?</b> The level is read off such measurements, so this match alone is no test. The tests are the forecasts that follow from it: the pattern of the sky in the last row, and the map of galaxies, where the fixed holographic screen misses.</p>
      <p class="kid-note"><b>What is fixed and what is fitted?</b> Cells, entropy and capacity follow from the size alone, with every triangle at ${Number(cal.P).toFixed(3)} Planck areas. Entropy and capacity are one quantity in two units. The rule comes from black holes: a quarter of a nat for each Planck area of surface, and one bit is 0.693 nats. <a href="#related-reconstruct">Try how much fits on a surface.</a> The cosmological constant and the horizon follow once the model takes the area of the holographic screen for the area of its cosmic horizon. Age and expansion rate need the rest of the model. At Level ${n} Ada fits her matter to a sky like ours. For the two neighbours we scaled the same recipe to their size.</p>
      <details class="dive" id="level-sky-test"><summary>How was the sky test done?</summary><div class="dive-body">
      <p class="kid-box"><b>Short answer.</b> On each of the three holographic screens Ada gets three clues from our sky and fits the amount of matter. Then she forecasts how strong the hot and cold patches are near the first peak. Level ${n} lands inside the range that Planck measured. Level ${n - 1} forecasts patches that are too strong and Level ${n + 1} patches that are too weak.</p>
      <p class="kid-measure"><b>Our universe.</b> The Planck satellite mapped tiny hot and cold patches in the microwave sky. For patches near the first peak in its temperature pattern, it measured <b>0.7449 ± 0.0212 μK²</b>. This measures how strongly the temperature varies on that angular scale. The number is Planck’s window-averaged temperature power (Cℓ near ℓ = 221). Can Ada forecast it? She gets three clues from our sky, the same cosmology on each holographic screen and a fixed triangle area of <b>${Number(cal.P).toFixed(3)} Planck areas</b>. She fits the amount of matter before checking the peak.</p>
      <details class="dive"><summary>See the triangle area at full precision</summary><p>P = <code style="overflow-wrap:anywhere">${cal.P}</code> Planck areas. OPH calculates this number without any astronomy data.</p></details>
      <div class="kid-three">${card(n - 1, "One level smaller")}${card(n, "The holographic screen OPH says is ours")}${card(n + 1, "One level larger")}</div>
      <p class="kid-note"><b>Which forecast comes closest?</b> Earth’s measured range is 0.7237–0.7661 μK² at one standard deviation. Level ${n} lands inside. Level ${n - 1} makes these patches too strong and Level ${n + 1} too weak. Across 613 temperature and polarization bands, the three forecasts land within one reported error bar <b>155, 423 and 199 times</b>, respectively. Nearby bands can vary together. The calculation includes those correlations. <a href="data/neighbouring-screen-sky.json">See the measured bands, forecasts and fit scores</a>.</p>
      <p class="kid-note"><b>What changed between holographic screens?</b> Ada’s model treats the holographic screen’s area as the area of a cosmic horizon. Changing that area changes which skies her model can fit. The temperature, age and expansion rate below the forecast on each card come from the kit’s separate size rule. We set the Level ${n} thermometer to ours. The fit scored above instead uses Earth’s temperature at all three levels. <a href="https://arxiv.org/abs/1808.05724">Where the three sky clues come from</a>.</p>
      </div></details>
      <details class="dive" id="level-conclusions"><summary>What does the Level ${n} scientist conclude, number by number?</summary><div class="dive-body">
      <p class="kid-box"><b>Short answer.</b> With her matter fitted to a sky like ours: an age of ${FIT.age.toFixed(2)} billion years, an expansion rate of ${FIT.h0.toFixed(1)} km/s per megaparsec and a matter share of ${FIT.matter.toFixed(1)}%. Each lies within one error bar of the Planck team’s value. One comparison misses: the map of galaxies.</p>
      <div class="kid-board-wrap"><table class="kid-board kid-conclude"><thead><tr><th scope="col">Who</th><th scope="col"><em class="kb-kind concluded">concluded</em>Age<small>billion years</small></th><th scope="col"><em class="kb-kind concluded">concluded</em>Expansion rate<small>km/s per megaparsec</small></th><th scope="col"><em class="kb-kind concluded">concluded</em>Matter share<small>the rest is booked as dark energy</small></th><th scope="col"><em class="kb-kind concluded">compared</em>Sky pattern<small>which check?</small></th></tr></thead>
        <tbody class="kb-stars">${row(`Level ${n}, matter share copied from our textbooks<small>the boards on this site today</small>`, top.ageGyr.toFixed(2), cal.h0KmPerSecondPerMpc.toFixed(1), (100 * cal.omegaMatter).toFixed(1) + "%", angle ? `acoustic angle off by ${Math.round(angle)} error bars` : "does not match", "kb-big")}
        ${row(`Level ${n}, matter fitted by Ada to a sky like ours`, FIT.age.toFixed(2), FIT.h0.toFixed(1), FIT.matter.toFixed(1) + "%", `three sky clues, χ² = ${FIT.sky}`, "kb-big")}
        ${row("Our universe<small>the Planck team’s fit</small>", `${E.ageGyr} ± ${E.ageUncertaintyGyr}`, `${planck.h0KmSecMpc} ± ${planck.h0SigmaKmSecMpc}`, `${(100 * planck.matterFraction).toFixed(1)} ± ${(100 * planck.matterSigma).toFixed(1)}%`, "the sky itself", "kb-earth")}</tbody></table></div>
      <p class="kid-note"><b>Why are there two Level ${n} rows?</b> The fixed holographic screen settles one number in Ada’s model. Her matter is still open. In the run behind today’s boards we typed in the matter share of our textbooks, ${(100 * cal.omegaMatter).toFixed(1)}%. On a fixed holographic screen that share means 1.7% less matter in every cubic metre than in our universe, and it shifts the pattern of her sky away from ours. That, and no flaw of the holographic screen, is where the gap of ${(top.ageGyr - E.ageGyr).toFixed(2)} billion years in the age comes from. A real scientist does not copy her matter from a textbook. She measures her sky and fits. The second row does that, and every conclusion lands within one error bar of ours.</p>
      <p class="kid-measure"><b>Our universe.</b> Measured: the microwave glow has a temperature of ${E.temperatureK} ± ${E.temperatureErrorK} K, and its bright and dark patches have a pattern. Concluded: the Planck team fitted that pattern with the ΛCDM model and got an age of ${E.ageGyr} ± ${E.ageUncertaintyGyr} billion years and an expansion rate of ${planck.h0KmSecMpc} ± ${planck.h0SigmaKmSecMpc} km/s per megaparsec. <a href="${M.comparison.temperatureSource}">Sky spectrum</a> · <a href="${E.planckTable}">Planck fit</a></p>
      <p class="kid-note"><b>What fixing the holographic screen costs.</b> One comparison gets worse: the map of galaxies. Galaxies bunch at a favourite spacing, and the DESI telescope has measured it at thirteen distances. About 13 points would be a normal score. With the holographic screen fixed and the sky fitted, Ada’s forecast scores ${FIT.galaxies.toFixed(1)}, or ${FIT.galaxiesWide.toFixed(1)} once the leeway of her fit is counted in. Luck alone does that about once in 4,000 tries, so this is a real miss. A model that may choose its dark energy freely scores ${FIT.galaxiesFree.toFixed(1)}. Its fit has ten times the leeway, and counting that in brings it down to ${FIT.galaxiesFreeWide.toFixed(1)}. So the galaxies are where a fixed holographic screen can be caught out. On the microwave sky the two tie: over all 613 measured bands the fixed holographic screen scores ${FIT.bands} and the free model ${FIT.bandsFree}. <a href="#area-galaxies">Read the galaxy test</a> or <a href="data/fixed-screen-sky-scores.json">open the measured-band and galaxy fit scores</a>.</p>
      </div></details>`;
    // A link into one of these folds arrived before they existed. Ask the tabs once more.
    let wanted = null;
    try { wanted = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (error) { wanted = null; }
    if (wanted && wanted !== why && why.contains(wanted)) window.dispatchEvent(new Event("hashchange"));
  }

  if (document.readyState === "complete") showReferenceLevels();
  else window.addEventListener("DOMContentLoaded", showReferenceLevels, {once: true});

  // ---------- What the observers were handed ----------
  const kit = get("kit");
  if (kit) {
    const icon = body => `<svg viewBox="0 0 26 26" fill="none" stroke="#076f68" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
    const cards = [
      ["The holographic screen and the sharing rule", icon('<path d="M13 3l9 16H4z"/><path d="M13 3v16M8.5 11h9"/>'),
        "Every home writes down what it measures, with a stamp from its own clock. It swaps pages with its three neighbours and keeps one copy of each original. That is the whole rule. Bea can check what Ada saw once Ada’s page has reached her. The cell at every home has twelve ports, fixed by OPH. Plain note swapping pushes none of them. <a href='#inside-a-home'>Look inside a home.</a>", "the rule itself", true],
      ["Clocks", icon('<circle cx="13" cy="13" r="9.5"/><path d="M13 7.5V13l4 2.5"/>'),
        `Every home has a clock of its own, and no clock rules them all. Ada’s is a hand that turns. She reads where it points and counts its laps. We built the clocks, and we chose the length of a tick: one Planck time, ${Kid.sci(Kid.TICK, 2)} seconds. Without that choice her ages would come in ticks and never in years. <span class='kit-out'><b>Out of the kit:</b> equal clock speeds for calling a race. <a href='#clock-race'>Call a close race.</a></span>`, "handed over"],
      ["Light", icon('<path d="M2 13c2.5-6 4.5-6 7 0s4.5 6 7 0 4.5-6 8 0"/>'),
        "Signals travel at the speed of light. On a long trip their colour arrives redder, and the kit decides by how much. Ada measures the shift. She explains it the way our textbooks do: space stretched the waves on their way. <span class='kit-out'><b>Out of the kit:</b> the two numbers of the wave rule, on a test bench. <a href='#s-less'>See doors make a wave.</a></span>", "handed over"],
      ["A model for the beacon readings", icon('<circle cx="13" cy="13" r="4"/><circle cx="13" cy="13" r="9.5" stroke-dasharray="2.5 3"/>'),
        "Our biggest cheat. We prepared the colours and return times of the signals at Ada’s beacons with the textbook recipe, Einstein’s equations for a space that grows. One number in the recipe comes from counting triangles. If the whole holographic screen is the horizon that Ada’s clock and ruler would find, its area fixes the cosmological constant. How matter and light shape the signals is supplied by us. Ada gets only clock readings, colours and echoes. When her map then shows a growing space, that could not have come out differently. <span class='kit-out'><b>Out of the kit:</b> many of its look-ups, each on one instrument. <a href='#kit-swaps'>See the swaps.</a></span>", "handed over"],
      ["A hot early sky", icon('<path d="M13 3c3 4 6 6 6 11a6 6 0 01-12 0c0-2 1-3.5 2.5-5 .5 2 1.500 3 2.5 3 0-3-1-5 1-9z"/>'),
        `A faint glow from every direction, with its colour shifted ${Math.round(cal.emissionRedshift + 1).toLocaleString("en-US")}-fold, as in our own sky. In Ada’s model it is light from a time when everything was ${Math.round(cal.emissionRedshift + 1).toLocaleString("en-US")} times closer together. <span class='kit-out'><b>Out of the kit:</b> its temperature and the eight hand-set numbers for its pattern, each on one instrument. <a href='#kit-swaps'>See the swaps.</a></span>`, "handed over"],
      ["Quantum detectors", icon('<rect x="4" y="5" width="18" height="16" rx="2"/><circle cx="9.5" cy="10.5" r="1.4"/><circle cx="16.5" cy="15.500" r="1.4"/><circle cx="16.5" cy="10.5" r="1.4"/>'),
        "Ada and Bea can agree on every click once the note has arrived. Forecasting the next click takes odds. OPH proves the square rule of quantum physics from three fair demands on the odds of every detector question. Whether detectors built by the sharing rule alone meet those demands is open, so the kit builds the rule in. <a href='#q-square'>See how the square rule follows.</a> The benches get different help. Particle detectors get the odds that Earth’s laboratories measured. Ada’s polarisation bench gets only the calibration of her filter, and the odds of 9 in 25 follow. At the two slits the computer rolls dice by the textbook rule. On the lamp bench we connect a payment reading to an electric field by hand. <a href='hydrogen-lines.html#retained-payment'>Swap the lamp connections.</a> <span class='kit-out'><b>Out of the kit:</b> the reset after a click, the table of detector yields and the brightness curve of a turning filter, each on a test bench. <a href='#q-between'>See a filter in between</a> or <a href='#squares-from-yes-no'>squares from yes and no</a>.</span>", "handed over, in three ways"],
      ["The size of a triangle", icon('<path d="M4 20h18M4 20V8M4 20l6-10 5 6 3-4 4 8"/>'),
        `Each triangle covers P ≈ ${Number(cal.P).toFixed(3)} Planck areas, on every holographic screen. OPH calculates this number before anybody looks at the sky, and we may not adjust it. The level of our holographic screen, 202, is fixed in the same way.`, "fixed by OPH"]
    ];
    kit.innerHTML = `<h2 class="kid-h">What we handed the scientists</h2>
      <p class="kid-lead">Nobody can do science with a notebook alone. So we cheat. We hand the scientists a starter kit: clocks, light, detectors, a glowing sky and even the textbook model that prepares their signals. In the starting kit we enter Earth measurements as targets. Once we replace an input, the Level 202 forecast can miss. Bea’s lamp got close to two galaxy wavelengths and missed the depths of two other lines. The plan is to take the kit away piece by piece. Each time, Ada and Bea must get the same reading out of their own notes, or we record that the forecast missed. Each card names what has come out.</p>
      <p class="kid-lead">What does the sketch test? Whether the notes a scientist needs arrive. Whether different observers end up with the same record of each event. And whether a scientist in a tiny, young universe would reach the conclusions that we reached, right or wrong.</p>
      <div class="kid-cards">${cards.map(([title, picture, text, tag, law]) =>
        `<article class="kid-card"><h4>${picture}${title}</h4><p>${text}</p><span class="tag${law ? " law" : ""}">${tag}</span></article>`).join("")}</div>
      <p class="kid-note">The research plan is to take the pieces of the kit away one at a time and see how much the sharing rule produces by itself. Each piece that goes turns a number we supplied into a prediction that can fail.</p>`;
  }

  // ---------- Questions for the astronomers ----------
  const questions = get("kid-questions");
  if (questions) {
    const ticks = n => Math.round(M.byLevel[n].ageSeconds / Kid.TICK);
    const cards = [
      ["history", "How old do they think it is?", `From ${ticks(4)} ticks of a clock to ${top.ageGyr.toFixed(1)} billion years. No clock shows any of it: every age is worked out.`],
      ["gravity", "Would they invent dark matter too?", "Their clocks disagree with the atoms they can count. Watch them reach for invisible matter, as we did."],
      ["sky", "What does the sky look like?", "The same speckled glow at very different temperatures."],
      ["growth", "Does space grow?", "Four beacons, six echoes and the story Ada tells about them."],
      ["hilbert", "What changes when a detector clicks?", "Ada gets a result. Bea has to wait for the note."],
      ["pairs", "Spooky action at a distance?", "Two far-apart laboratories, two lists of coin flips and a match that no message carried."],
      ["quantum", "Two slits, one dot at a time", "Stripes build up from single hits."],
      ["particles", "Can Ada recover the same lab readings?", "Light through a filter, the sign of a charge and a count of collisions, beside three Earth laboratories."],
      ["constants", "Can they measure the constants?", "A metre stick is awkward luggage in a universe smaller than a proton."],
      ["bulk", "When does everyone agree?", "How many pages a note needs to reach every home."],
      ["laboratory", "Watch the sharing rule at work", "Open the notebooks of a Level 3 holographic screen."]
    ];
    questions.innerHTML = '<h2 class="kid-h">Pick a question for the scientists</h2><div class="kid-qs">' +
      cards.map(([id, q, t], i) => `<a href="#${id}">${i < 10 ? `<small>Ada’s story · part ${i + 1}</small>` : ""}<b>${q}</b><span>${t}</span></a>`).join("") + "</div>";
  }

  // ---------- A path through the tabs ----------
  // One closing line per page from inside the box.
  const quips = {
    history: "Ada arrived late to her own universe and missed the whole start. She filled the gap with a curve that has worked in every laboratory she ever built. Our scientists did exactly the same.",
    gravity: "Ada’s recipe for the universe lists 95 parts in 100 as “ingredient unknown”. It is also the most precise recipe she has ever written. Ours reads the same.",
    bet: "Ada would not bet a single counter on notebooks. She has ordered a bigger detector for her invisible matter instead. The last one found nothing, very precisely.",
    sky: "The far sides of Ada’s sky agree, although in her box they never had time to talk. So she adds a burst of growth at the very first instant and calls it a very short meeting. We call ours inflation.",
    growth: "Every distance doubled, so Ada orders a bigger box. Delivery address: everywhere, please. On the holographic screen no home has moved an inch.",
    hilbert: "Ada announces that her click collapsed a wave across the entire universe at once. Bea, a few homes away, has heard nothing about it. The universe forgot to tell the neighbours.",
    pairs: "The box needs a secret line between the two laboratories that is faster than light and never carries a message. The notebooks manage with the ordinary post, one home per page.",
    quantum: "Ada proudly confirms the square rule on 384 clicks. Then she reads the label on her detector: “square rule included”.",
    particles: "Asked where the 19 to 26 numbers of her rule book come from, Ada says: “From the box. The box knows.” Our own textbooks put it more politely.",
    constants: "At Level 202 Ada measures the speed of light and gets exactly the number we typed in. She calls it a constant of nature. We call it a constant of the keyboard.",
    bulk: "Ada looks for the clock on the wall of the box, the one that would settle every argument about “at the same time”. The wall is in every drawing she makes. The clock never turns up for work.",
    laboratory: "Ada was sure that every home has a fixed spot in the great box of space. It took her four echoes and a page of sums to find out where she lives.",
    related: "Every scientist of Level 202, us included, grows up sure that the world is a box with an inside. Black holes keep pointing at the wrapping paper."
  };
  const tour = [["sketch", "Start"], ["works", "How does a holographic screen work?"], ["ours", "Which holographic screen is ours?"], ["history", "How old do they think it is?"], ["gravity", "Would they invent dark matter too?"], ["bet", "How far has OPH’s gravity bet got?"],
    ["sky", "What does the sky look like?"], ["growth", "Does space grow?"], ["hilbert", "What changes when a detector clicks?"], ["pairs", "Spooky action at a distance?"],
    ["quantum", "Two slits, one dot at a time"], ["particles", "Can Ada recover the same three laboratory readings?"],
    ["constants", "Can they measure the constants?"], ["bulk", "When does everyone agree?"], ["starter", "Where do we cheat? The starter kit"], ["laboratory", "Watch the sharing rule at work"], ["related", "Who else works on ideas like these?"]];
  tour.forEach(([id], i) => {
    const panel = get(id), next = tour[(i + 1) % tour.length];
    if (!panel || panel.querySelector(".kid-next")) return;
    panel.insertAdjacentHTML("beforeend",
      `${quips[id] ? `<aside class="kid-quip"><b>Meanwhile, inside the box</b><p>${quips[id]}</p></aside>` : ""}<nav class="kid-next" aria-label="Continue the tour"><span>${i + 1 < tour.length ? "Next page" : "Back to the beginning"}</span><a href="#${next[0]}">${next[1]} →</a></nav>`);
  });

  // A link with data-office opens that dispatch of the press office before the page scrolls there.
  document.addEventListener("click", e => {
    const link = e.target.closest && e.target.closest(".kst-foot [data-office]");
    const button = link && document.querySelector(`[data-rw-case="${link.dataset.office}"]`);
    if (button) button.click();
  });

  // ---------- One story through every tab ----------
  // Under each tab's headline: what the friends measure, what they conclude
  // in their container picture, and what there is on the holographic screen.
  const thread = [
    ["history", "The age nobody clocked", "rewind", "The Big Rewind",
      "Far light arrives redder, and a clock times how long the colour takes to change.",
      "The box has a birthday. Wind its one master clock back and everything starts in a single point, close to 14 billion years ago. What came before? Please do not ask.",
      "No master clock exists, and no notebook holds an age. Ada works the number out with her theory. Asking what came before is like asking which page of a book comes before page one. On this site the growth curve behind her number comes from the starter kit."],
    ["gravity", "The matter nobody sees", "pull", "Missing matter",
      "The last stretch on Ada’s clock takes about a fifth longer than her forecast from the atoms she can count.",
      "The box must hold matter that nobody can see, about five times as much as all the atoms. Nobody has caught a crumb of it. She books 84% of her matter as dark and keeps looking.",
      "OPH’s bet needs no new stuff. Count what each region owns and you miss what regions share, the way flatmates’ lists miss the shared sofa. The shared part could pull like matter. A proof assistant has checked the steps from this bet to a forecast for two rulers, and <a href='#bet'>the bet itself is open</a>. On this site the extra pull is typed into the starter kit."],
    ["sky", "The glow from everywhere", "sky", "Thermostats",
      "A faint microwave glow from every direction, speckled with slightly warmer and cooler spots.",
      "The oldest light in the box. Far sides of the sky agree in temperature although they never met, so the box gets a patch: inflation, a split second of furious growth.",
      "Every cell of one holographic screen starts with the same odds, so far-apart regions agree without ever meeting. The speckles are a pattern of the whole holographic screen. OPH has a first guess at it and nothing that makes it from the sharing rule. On this site the glow and its pattern come from the starter kit."],
    ["growth", "The space that grows", "push", "The budget committee",
      "Echo times between four beacons, taken three times.",
      "Every distance doubles, so the box grows. It even grows faster and faster, so empty space gets an energy of its own: dark energy. Nobody knows what it is.",
      "No home moves. OPH’s bet: the push is the size of the holographic screen in disguise, as the pitch of an organ pipe is set by its length. Sizes come in steps of four, and Level 202 lands within 2% of the number our scientists work out from the sky. On this site the doubling comes from the starter kit."],
    ["hilbert", "The click and the forecast", "", "",
      "Which detector fired, flash after flash, in Ada’s notebook and in Bea’s.",
      "A blurry wave fills the box and collapses everywhere at once when somebody looks. Nobody has ever seen the wave, only the clicks.",
      "The wave is a forecast in Ada’s notebook. A click writes one more line and the forecast updates: Ada’s at once, Bea’s when the note arrives. A forecast says rain, then it rains, and nothing in the sky collapsed. A theorem that OPH builds on shows that only the square rule meets three fair demands on the odds. On this site the rule is typed into the starter kit."],
    ["pairs", "The match nobody sent", "", "",
      "Two lists of plus and minus signs from laboratories far apart. Each list alone looks like coin flips.",
      "Side by side the lists match more often than any answer sheet allows. So the box needs a link between the two laboratories that is faster than light and never carries a message. Einstein called it spooky.",
      "Neither list holds the pattern. It exists only where the two lists meet, and they travel to that meeting page by page, like any other note. Nothing passes between the laboratories. Whether the sharing rule alone makes such pairs is open. On this site the pairs come from the starter kit."],
    ["quantum", "The dot and the stripes", "", "",
      "One dot per arrival. After many arrivals, bright and dark stripes.",
      "A thing in the box that travels like a wave and lands like a ball. It goes through both slits, unless somebody watches. Then it behaves.",
      "A dot is one line in a notebook, and the stripes come from the ways that nobody wrote down. Record the way, like footprints in snow, and the stripes fade. Whether the homes make stripes by themselves is open. On this site the dots follow the square rule from the starter kit."],
    ["particles", "The rule book of clicks", "", "",
      "The exit a particle of light takes at a filter, the sign of a charge, a count of collisions.",
      "The box holds 17 kinds of particles. Their rule book, the Standard Model, needs 19 to 26 numbers that nobody can explain, so they are measured and typed in. It works superbly, which is a little embarrassing.",
      "Particles belong to the picture that observers build from their detector records. A theorem says that twelve ports which pass four tests can only sort their pushes as 8 + 3 + 1, the pattern of the three forces in the rule book. Which particles exist, and how heavy they are, is open. On this site particles and odds are typed in."],
    ["constants", "The numbers nobody chose", "", "",
      "The speed of light, the strength of electric forces and the strength of gravity, each on a laboratory instrument.",
      "Numbers that came with the box, such as 137 for the strength of electric forces. Why these? The box does not say.",
      "OPH has one equation that ties the strength of electric forces to the area of one triangle. It claims no forecast of 137, because the equation was written with the measured value known. On this site all three constants are typed into the starter kit and read back."],
    ["bulk", "The room nobody has seen", "", "",
      "Her own pages, and the pages that a friend confirms.",
      "One room for everybody, where each event has its place and its time whether or not anybody looks.",
      "First come the notebooks. The shared world is what is left when all of them are compared: which event had news of which. OPH proves that swaps which end and join up leave the homes with one shared history, whatever their order. A city map is trusted because every street on it was walked and checked twice. Clocks, distances and maps are each observer’s own."]
  ];
  thread.forEach(([id, title, office, officeName, measured, concluded, actual], i) => {
    const panel = get(id);
    if (!panel || panel.querySelector(".kst-thread")) return;
    const head = panel.querySelector("header.brief") || panel;
    const h2 = head.querySelector("h2");
    if (!h2) return;
    const box = head.querySelector(".kid-box");
    const after = box && box.parentElement === h2.parentElement ? box : h2;
    after.insertAdjacentHTML("afterend", `<aside class="kst-thread" aria-label="Ada’s story, part ${i + 1} of ${thread.length}">
      <p><b>Ada’s story · part ${i + 1} of ${thread.length}</b>${title}</p>
      <dl><div class="m"><dt>They measure</dt><dd>${measured}</dd></div><div class="c"><dt>Inside the box, they conclude</dt><dd>${concluded}</dd></div><div class="s"><dt>On the holographic screen, says OPH</dt><dd>${actual}</dd></div></dl>
      <p class="kst-foot"><a href="#kid-story">The story so far</a>${office ? `<a href="#tiny-press-office" data-office="${office}">Ada’s press office on this: ${officeName}</a>` : ""}</p></aside>`);
  });
})();
