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
    const n = cal.referenceLevel ?? 202;
    const sky = window.OPH_MATCHED_SKY, fixed = sky.fixed, free = sky.free;
    const near = [n - 1, n, n + 1];
    const cells = k => 20 * 4 ** k;
    const lambda52 = k => 12 * Math.PI / (cells(k) * cal.areaPerHomeM2) * 1e52;
    const horizonGly = k => Math.sqrt(cells(k) * cal.areaPerHomeM2 / (4 * Math.PI)) / Kid.LIGHT_YEAR / 1e9;
    const col = (value, name, cls = "") => `<td class="${cls}" data-l="${name}">${value}</td>`;
    const group = title => `<tr class="kl-group"><th colspan="5" scope="colgroup">${title}</th></tr>`;
    const line = (title, unit, show, earth) => `<tr><th scope="row">${title}<small>${unit}</small></th>${near.map(k => col(show(k), "Level " + k, k === n ? "ours" : "")).join("")}${col(earth,"Our universe","earth")}</tr>`;
    const compare = (title, unit, x, y, earth) => `<tr class="kl-three"><th scope="row">${title}<small>${unit}</small></th>${col(x, "Fixed horizon", "ours")}${col(y, "Free horizon")}${col(earth, "Our universe", "earth")}</tr>`;
    const start = '<div class="kid-board-wrap"><table class="kl-table"><thead><tr><th scope="col">Comparison</th><th scope="col" class="ours">Level 202 · fixed horizon</th><th scope="col">Free horizon</th><th scope="col" class="earth">Our universe</th></tr></thead><tbody>';
    const end = "</tbody></table></div>";
    const ref = sky.reference, galaxy = sky.galaxy;
    const earthFit = (reading, digits) => `${reading.planck.toFixed(digits)} ± ${reading.sigma}`;
    const board = `<div class="kid-board-wrap"><table class="kl-table"><thead><tr><th scope="col">Comparison</th>${near.map(k => `<th scope="col" class="${k === n ? "ours" : ""}">Level ${k}</th>`).join("")}<th scope="col" class="earth">Our universe</th></tr></thead><tbody>
      ${group("From the holographic screen and its assumed horizon")}
      ${line("Screen cells", "triangular homes", k => Kid.sci(cells(k),3), "Unknown")}
      ${line("Entropy", "in nats", k => Kid.sci(cells(k) * Number(cal.P) / 4,3), "Inferred from a horizon model")}
      ${line("Information capacity", "in bits", k => Kid.sci(cells(k) * Number(cal.P) / (4 * Math.LN2),3), "Inferred from a horizon model")}
      ${line("Cosmological constant", "× 10<sup>−52</sup> per square metre", k => lambda52(k).toFixed(2), (3 / E.vacuumRadiusM ** 2 * 1e52).toFixed(2) + "<small>from a flat-universe fit</small>")}
      ${line("Horizon radius", "billion light-years", k => horizonGly(k).toFixed(1), (E.vacuumRadiusM / Kid.LIGHT_YEAR / 1e9).toFixed(1) + "<small>vacuum horizon inferred from that fit</small>")}
      ${group("After fitting the same three microwave clues")}
      ${line("Inferred age", "billion years", k => sky.levels[k].age.toFixed(2), earthFit(ref.age_Gyr,3))}
      ${line("Inferred expansion rate", "km/s per megaparsec", k => sky.levels[k].h0.toFixed(2), earthFit(ref.H0_km_s_Mpc,2))}
      ${line("Sky bands within one error bar", "band powers compared after the fit", k => sky.levels[k].inBand + " / 613", "613 measured by Planck")}
      ${end}`;
    const fits = start +
      compare("Expansion rate", "km/s per megaparsec", fixed.h0.toFixed(2), free.h0.toFixed(2), earthFit(ref.H0_km_s_Mpc,2)) +
      compare("Matter share", "inferred with a flat model", fixed.share.toFixed(2)+"%", free.share.toFixed(2)+"%", (100*ref.matter_share.planck).toFixed(2)+" ± "+(100*ref.matter_share.sigma).toFixed(2)+"%") +
      compare("Age", "billion years on model clocks", fixed.age.toFixed(2), free.age.toFixed(2), earthFit(ref.age_Gyr,3)) + end;
    const scores = start +
      compare("Microwave fit", "χ² on the three clues used to fit", fixed.sky.toFixed(3), "≈ 0", "3 correlated Planck summaries") +
      compare("Microwave patterns", "χ² on 613 bands after fitting", fixed.bands.toFixed(2), free.bands.toFixed(2), "613 band powers from the same sky") +
      compare("Galaxy distances", "χ² at the central forecast", fixed.point.toFixed(2), free.point.toFixed(2), "13 ratios from a separate survey") +
      compare("Galaxy distances", "χ² allowing for the sky fit’s uncertainty", fixed.wide.toFixed(2), free.wide.toFixed(2), "The same 13 correlated ratios") + end;
    const lower = Math.floor(2 * (galaxy.earth - 2 * galaxy.error)) / 2;
    const upper = Math.ceil(2 * (Math.max(fixed.at0934,free.at0934) + galaxy.error)) / 2;
    const pos = x => ((x-lower) / (upper-lower) * 100).toFixed(3) + "%";
    const point = (who,x,cls,err=0) => `<li><span>${who}</span><span class="kl-axis" aria-hidden="true">${err ? `<i class="kl-error" style="left:${pos(x-err)};width:${200*err/(upper-lower)}%"></i>` : ""}<b class="kl-pin ${cls}" style="left:${pos(x)}"></b></span><strong>${x.toFixed(3)}${err ? " ± " + err.toFixed(3) : ""}</strong></li>`;
    const plot = `<figure class="kl-distance"><figcaption><b>One galaxy reading at redshift 0.934</b><br>Distance across the sky, in lengths of the galaxy-spacing ruler. The shaded strip shows DESI’s quoted uncertainty.</figcaption><ul>${point("Our universe · DESI",galaxy.earth,"earth",galaxy.error)}${point("Level 202 · fixed horizon",fixed.at0934,"fixed")}${point("Free horizon",free.at0934,"free")}</ul></figure>`;
    why.innerHTML = `<h2 class="kid-h">Which level fits our sky?</h2>
      <p class="kid-lead">Level ${n} comes closest of these three. Ada gives a model three clues from Earth’s microwave sky. The model treats her holographic screen’s area as the area of a cosmic horizon. A holographic screen one level larger has four times the area and a quarter of the cosmological constant. That changes the sky Ada expects to see.</p>
      ${board}
      <p class="kid-note">A triangle covers ${Number(cal.P).toFixed(3)} Planck areas in all three cases. The clocks, early light and flat-universe equations come with the kit. The neighbouring levels are calculated alternatives. The separately dated two-observer forecast below used Level ${n}. Planck tests the same sky that supplied the clues. <a href="#level-sky-test">The separate DESI galaxy survey finds a discrepancy.</a></p>
      <details class="dive" id="level-sky-test"><summary>Does the independent galaxy survey agree?</summary><div class="dive-body">
        <p>Galaxies bunch up at a favourite spacing. DESI uses it like a ruler. Before Ada opened the survey page, she wrote down what each of two models expected. One keeps the horizon fixed by the Level ${n} holographic screen. The other may choose its horizon. Both forecasts put these galaxies farther away than DESI reports.</p>
        ${plot}${scores}
        <p>A smaller χ² means a closer match. The score counts the uncertainties and how the readings vary together. Across the 13 DESI values, an error at least this large would occur about ${(100*fixed.tail).toFixed(3)}% of the time under the fixed model’s assumptions, or ${(100*free.tail).toFixed(1)}% under the free model’s. The seven readings below redshift 1 account for ${sky.desiSplit[0].toFixed(2)} of the fixed model’s ${fixed.wide.toFixed(2)} points. After accounting for those seven, the six more distant readings add ${sky.desiSplit[1].toFixed(2)}. <a href="data/matched-level202-desi-split.json">See the distance split</a>.</p>
        <p>Planck’s 613 bands also helped produce the three sky clues. Checking those bands measures how well the models describe the <b>same sky</b>. DESI was a separate survey. Its measured ratios played no part in either sky fit.</p>
      </div></details>
      <details class="dive" id="level-conclusions"><summary>What does a Level ${n} scientist infer?</summary><div class="dive-body">
        <p>Ada fits her matter content to the microwave clues. For Earth, the last column shows what the Planck team inferred by fitting its sky maps. Each age and expansion rate in this table belongs to a reconstruction.</p>${fits}
        <p><b>What if Ada copies the textbook matter share?</b> Putting in ${sky.copied.share.toFixed(2)}% from the start shifts the predicted size of the sky’s hot patches. The acoustic scale misses by about ${Math.round(sky.copied.scalePull)} published error bars. Checking the corresponding CAMB angle against Planck’s own angle also gives about ${Math.round(Math.abs(sky.copied.anglePull))}. Fitting her own sky lets Ada test a different assumption.</p>
      </div></details>
      <details class="dive" id="level-202-receipts"><summary>What was corrected, and when did the two readers see it?</summary><div class="dive-body">
        <p>Chen, Huang and Wang published three compressed clues from Planck. At the published mean parameters, the earlier distance calculation gives an acoustic scale of ${sky.angularScale.old.toFixed(3)}. Using the authors’ distance and sound-horizon recipe gives ${sky.angularScale.matched.toFixed(3)}, beside their published ${sky.angularScale.earth.toFixed(3)}. The earlier sealed run had an inferred expansion rate of ${sky.previous.h0.toFixed(2)} and a band score of ${sky.previous.bands.toFixed(1)}.</p>
        <p>In the corrected 27 December 2026 experiment, Ada (observer 0) first had the frozen forecasts on page ${sky.receipts["0"][0]} and the public readings on page ${sky.receipts["0"][1]}. Bea (observer 3) saw them on pages ${sky.receipts["3"][0]} and ${sky.receipts["3"][1]}. They compared all 613 band powers and 13 galaxy ratios from their own books. The Earth surveys had already been published when we ran this replay.</p>
        <p><a href="data/matched-level202-observers.json">Both dated receipts</a> · <a href="data/matched-level202-paper.json">Matched-prior calculations</a> · <a href="data/fixed-screen-sky-scores.json">Earlier sealed fit</a> · <a href="data/neighbouring-screen-sky.json">Earlier three-level comparison</a> · <a href="https://arxiv.org/html/1808.05724">Published microwave priors</a> · <a href="https://arxiv.org/abs/2503.14738">DESI galaxy measurements</a></p>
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
        "Ada and Bea can agree on every click once the note has arrived. Forecasting the next click takes odds. OPH proves the square rule of quantum physics from three fair demands on the odds of every detector question. Whether detectors built by the sharing rule alone meet those demands is open, so the kit builds the rule in. <a href='#q-square'>See how the square rule follows.</a> The benches get different help. Particle detectors get the odds that Earth’s laboratories measured. Ada’s polarisation bench gets only the calibration of her filter, and the odds of 9 in 25 follow. At the two slits the computer rolls dice by the textbook rule. On the lamp bench we connect a payment reading to an electric field by hand. <a href='hydrogen-lines.html#retained-payment'>Swap the lamp connections.</a> <span class='kit-out'><b>Out of the kit:</b> the reset after a click, the table of detector yields, the brightness curve of a turning filter and the strength of the back-wall filter, which Ada and Bea set from their own counts, each on a test bench. <a href='#q-between'>See a filter in between</a>, <a href='#squares-from-yes-no'>squares from yes and no</a> or <a href='#new-filter-calibration'>Ada setting a filter</a>.</span>", "handed over, in three ways"],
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
