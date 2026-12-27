"use strict";

// Two slits: the same plate in two universes, a six-pixel camera for every
// universe, why stripes appear, and a choice made after the dots are in.
(() => {
  const K = window.Kid, F = window.KidFig, A = window.OPH_BORN_SLITS, R = window.OPH_SLIT_RECORDS, PHOTOS = window.OPH_SLIT_PLATES || [];
  const $ = id => document.getElementById(id);
  if (!K || !F || !A) return;
  const {txt, seg, dot, frame, figure, INK, MUTED} = F;
  const TEAL = "#087c72", PURPLE = "#7157bf", EARTH = "#ab5818", BLUE = "#1d5fa8", ROSE = "#b3476f";
  const nice = n => n.toLocaleString("en-US");
  const LEVELS = [...K.SMALL, 202];
  // The six pixels cover one stripe. Shown from the dark pixel on the left
  // through the brightest pixel to the last dim one.
  const ORDER = [3, 4, 5, 0, 1, 2];

  // Measured on the published 6,235-electron photograph by tools/measure_slit_plate.py:
  // the picture's scale (stripe spacing and middle, in pixels of a 480-pixel-wide
  // frame), its spread from top to bottom, the share of its brightness that lies
  // evenly over the whole plate, and its brightness per 5-pixel column in parts
  // per 10,000 of the whole picture.
  const PLATE = {width: 480, height: 217, spacing: 87.55, centre: 239.1, rowMiddle: 108, rowSpread: 50, even: 0.281,
    profile: [56, 56, 51, 54, 48, 73, 50, 73, 109, 115, 120, 125, 129, 128, 142, 156, 121, 135, 99, 106, 76, 85, 74, 84, 114, 128, 122, 152, 162, 172, 180, 172, 169, 184, 145, 141, 132, 112, 91, 103, 90, 104, 120, 140, 162, 167, 170, 189, 181, 173, 158, 151, 115, 110, 104, 83, 81, 75, 78, 111, 111, 110, 139, 160, 159, 150, 156, 152, 138, 96, 74, 71, 59, 49, 43, 58, 66, 50, 83, 78, 101, 85, 84, 83, 79, 63, 75, 64, 60, 48, 31, 27, 25, 19, 18, 27]};
  // Published for the apparatus (Bach et al. 2013): slits 62 nm wide and
  // 272 nm apart, stripe contrast on the camera 0.477, and the five exposures.
  const WIDTH_OVER_SEPARATION = 62 / 272, CONTRAST = 0.477, STAGES = [2, 7, 209, 1004, 6235], SEED = 202;
  const sinc = x => x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
  // Chance of a dot at a place on the plate, u counted in stripes from the middle:
  // two arrows added and squared, under the broad hump of a single slit.
  const rule = u => sinc(WIDTH_OVER_SEPARATION * u) ** 2 * (1 + CONTRAST * Math.cos(2 * Math.PI * u));
  function generator(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  // One little-endian coordinate pair per dated hit, in exposure order.
  function electrons() {
    const plate = window.OPH_OPTICAL_APPOINTMENTS.finePlates["two-open"];
    const rows = plate.rows.filter(row => row.exposure).sort((a, b) => a.exposure - b.exposure);
    const hits = new Float32Array(2 * STAGES[STAGES.length - 1]);
    let index = 0;
    for (const row of rows) {
      const bytes = Uint8Array.from(atob(row.xyFloat32LE), ch => ch.charCodeAt(0));
      const view = new DataView(bytes.buffer);
      for (let j = 0; j < bytes.length; j += 4) hits[index++] = view.getFloat32(j, true);
      if (index !== 2 * row.exposure) throw Error("Incomplete camera exposure");
    }
    if (index !== hits.length) throw Error("Missing camera exposure");
    return hits;
  }
  const bank = (n, setting, phase = 0) => {
    const row = A.byLevel[n].policies.equal.rows.find(r => r.setting === setting && r.phase === phase), cells = Array(7).fill(0);
    for (const digit of row.encodedClicks) cells[Number(digit)]++;
    return cells;
  };

  // ---- 1 · The same plate in two universes ---------------------------------------
  function plates() {
    const host = $("kid-slits");
    if (!host) return;
    const shots = electrons(), total = STAGES[STAGES.length - 1];
    let count = total, timer = 0, started = 0;
    host.innerHTML = `
      <nav class="kf-jump" aria-label="On this page"><span>On this page</span><a href="#s-plate">The plate</a><a href="#s-six">Six pixels</a><a href="#s-why">Why stripes?</a><a href="#s-which">Which slit?</a><a href="#s-later">A later choice</a><a href="#s-rule">Which rule?</a></nav>
      <h3 class="kid-h" id="s-plate">Two plates, 6,235 electrons each</h3>
      <p class="kid-lead">In 2013 Roger Bach and colleagues fired electrons one at a time at a wall with two slits, each 62 nanometres wide. A camera behind the wall recorded where every electron landed. We give the scientists of the Level 202 OPH Universe the same gun, the same slits and the same camera. Press play and watch both plates fill.</p>
      <div class="ksl-plates">
        <figure class="ksl-big"><h4>Level 202 OPH Universe</h4><div class="ksl-frame"><canvas class="kid-canvas" width="960" height="434" role="img"></canvas></div><figcaption data-out="big"></figcaption></figure>
        <figure class="ksl-earth"><h4>Our universe</h4><div class="ksl-frame"><img alt="" hidden><span>The first photograph shows 2 electrons</span></div><figcaption data-out="earth"></figcaption></figure>
      </div>
      <div class="anim-controls ksl-controls"><button type="button" data-ksl="play" aria-pressed="false">Play</button>
        <div class="kd-jumps" role="group" aria-label="Number of electrons">${STAGES.map((n, i) => `<button type="button" data-ksl-stage="${i}" aria-pressed="false">${nice(n)}</button>`).join("")}</div><span>electrons</span></div>
      <p class="kid-note">Our universe: five photographs from the experiment, after 2, 7, 209, 1,004 and 6,235 electrons. Level 202 OPH Universe: five exposures copied from the camera at home 12 to observers at homes 0 and 3. Each electron arrives as one dot. No single dot shows a stripe. The stripes are a property of the heap.</p>
      <h4 class="kq-h">Count the dots, column by column</h4>
      <p class="kf-p">Eyes are easy to fool, so count. Cut both plates into 96 narrow columns and add up what landed in each.</p>
      <figure class="kid-fig"><div data-fig="profile"></div>
        <div class="kid-keys"><span><i class="big" style="border-radius:2px"></i>Level 202 OPH Universe, 6,235 dots</span><span><i class="earth" style="width:18px;height:3px;border-radius:2px"></i>our universe, brightness of the photograph</span><span><i class="rule"></i>the forecast: add two arrows, then square, seen through the real camera</span></div></figure>
      <p class="kq-take">Five and a half stripes at the same spacing, with the same washed-out contrast and the same sprinkle of stray dots between them. The purple columns scatter around the dashed forecast because 6,235 electrons are a finite sample. The photograph scatters a little more and leans to one side, as real beams and cameras do.</p>
      <aside class="kid-box"><h3>What is drawn here and what is in the archive</h3>
        <p>The animation reads each dot from the Level 202 camera notebook. The rule in the kit says where a dot is likely: add the two arrows, then square. We typed in the laboratory of the real experiment: slits 62 nanometres wide and 272 apart, and a camera with the flaws of the real one. The experimenters published one flaw: their stripes are blurred to a contrast of 48%. We measured three more things on their last photograph: how many pixels one stripe covers, how far the beam spreads from top to bottom, and that about ${Math.round(100 * PLATE.even)} dots in 100 land at random spots, stripes or no stripes. Our computer’s dice start from a fixed number, called a seed, so every replay gives the same launches. Two observers received identical copies of the five exposures.</p>
        <p>The rule supplies the rest: stripes at equal distances, their heights under one broad hump, and a plate that fills one dot at a time. Which electron lands where is luck. One difference can be measured. From the middle, count two stripe spacings to either side. The kit puts half the dots on each side, and the notebook holds 2,578 on the left and 2,567 on the right. The Earth photograph has 55.5% of its brightness on the left. That lean belongs to the laboratory: a beam that points a little off centre, or a camera that is a little uneven, would do it. We typed in a gun that points dead centre, so our plate leans only by luck. The quantum rule is the same on both plates. One caution: the photograph shows light on a camera, and its brightness need not match the number of electrons exactly.</p>
        <p><a href="data/optical-appointments.js">Read both copies of the camera notebook</a> or <a href="data/fine-camera.png">compare the stripe profiles with interference switched off</a>. The OPH archive also holds a coarser version of this experiment, recorded on all six holographic screens and passed from notebook to notebook by the sharing rule. It comes next. <a href="https://iopscience.iop.org/article/10.1088/1367-2630/15/3/033018">Bach, Pope, Liou and Batelaan, “Controlled double-slit electron diffraction” ↗</a> · photographs from their figure 3, <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>, cropped and resized.</p></aside>`;
    const canvas = host.querySelector("canvas"), ctx = canvas.getContext("2d"), photo = host.querySelector(".ksl-earth img"), hint = host.querySelector(".ksl-earth span");
    const out = key => host.querySelector(`[data-out="${key}"]`), play = host.querySelector('[data-ksl="play"]');
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let shownPhoto = -2;
    // One electron on the camera: a soft blob. Blobs that overlap add up, as light does.
    const blob = document.createElement("canvas"), glow = generator(SEED + 1), bright = Float32Array.from({length: total}, () => .38 + .47 * glow());
    blob.width = blob.height = 12;
    {
      const b = blob.getContext("2d"), g = b.createRadialGradient(6, 6, 0, 6, 6, 6);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.3, "rgba(255,255,255,.62)"); g.addColorStop(.62, "rgba(255,255,255,.1)"); g.addColorStop(1, "rgba(255,255,255,0)");
      b.fillStyle = g; b.fillRect(0, 0, 12, 12);
    }
    function render() {
      const k = canvas.width / PLATE.width;
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      ctx.fillStyle = "#020203";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < count; i++) { ctx.globalAlpha = bright[i]; ctx.drawImage(blob, shots[2 * i] * k - 6, shots[2 * i + 1] * k - 6); }
      ctx.globalAlpha = 1;
      canvas.setAttribute("aria-label", `Simulated detector plate of the Level 202 OPH Universe after ${nice(count)} electrons.` + (count > 900 ? " The dots gather in vertical stripes." : ""));
      out("big").textContent = nice(count) + (count === 1 ? " electron" : " electrons") + " · read from the Level 202 notebook";
      const stage = STAGES.reduce((last, n, i) => n <= count ? i : last, -1);
      if (stage !== shownPhoto) {
        shownPhoto = stage;
        photo.hidden = stage < 0; hint.hidden = stage >= 0;
        if (stage >= 0 && PHOTOS[stage]) {
          photo.src = PHOTOS[stage];
          photo.alt = `Photograph of the detector after ${nice(STAGES[stage])} electrons` + (stage > 2 ? ", with vertical stripes." : ".");
        }
        out("earth").textContent = stage < 0 ? "no photograph before the second electron" : nice(STAGES[stage]) + " electrons · photograph";
      }
      host.querySelectorAll("[data-ksl-stage]").forEach(b => b.setAttribute("aria-pressed", String(STAGES[Number(b.dataset.kslStage)] === count)));
    }
    function stop() {
      cancelAnimationFrame(timer); clearInterval(timer); timer = 0;
      play.textContent = "Play"; play.setAttribute("aria-pressed", "false");
    }
    function frameStep(now) {
      if (document.hidden || host.closest("[hidden]")) { stop(); return; }
      const t = Math.min(1, (now - started) / 10000);
      count = t < .03 ? 0 : Math.round(Math.exp(t * Math.log(total)));
      render();
      if (t < 1) timer = requestAnimationFrame(frameStep); else stop();
    }
    host.addEventListener("click", e => {
      const stage = e.target.closest("[data-ksl-stage]");
      if (stage) { stop(); count = STAGES[Number(stage.dataset.kslStage)]; render(); return; }
      if (!e.target.closest('[data-ksl="play"]')) return;
      if (timer) { stop(); return; }
      play.textContent = "Pause"; play.setAttribute("aria-pressed", "true");
      if (reduced.matches) {
        let i = 0;
        count = STAGES[0]; render();
        timer = setInterval(() => { i++; count = STAGES[i]; render(); if (i === STAGES.length - 1) stop(); }, 1300);
      } else { started = performance.now(); timer = requestAnimationFrame(frameStep); }
    });
    window.addEventListener("oph:tab", () => { if (timer) stop(); });
    render();

    figure(host.querySelector('[data-fig="profile"]'), w => {
      const narrow = w < 560, h = narrow ? 210 : 250, L = narrow ? 34 : 46, Rm = 8, T = 14, Bm = 36, bins = PLATE.profile.length;
      const mine = Array(bins).fill(0);
      for (let i = 0; i < total; i++) mine[Math.min(bins - 1, Math.floor(shots[2 * i] / 5))] += 10000 / total;
      const model = Array.from({length: bins}, (_, b) => rule((5 * b + 2.5 - PLATE.centre) / PLATE.spacing));
      const sum = model.reduce((a, b) => a + b, 0), ideal = model.map(v => 10000 * (PLATE.even / bins + (1 - PLATE.even) * v / sum));
      const top = 250, X = b => L + (w - L - Rm) * b / bins, Y = v => T + (h - T - Bm) * (1 - Math.max(0, v) / top);
      let s = "";
      for (const v of [0, 100, 200]) s += seg(L, Y(v), w - Rm, Y(v), {stroke: v ? "#eef2f5" : "#8ea1b1"}) + txt(L - 6, Y(v) + 4, v / 100 + "%", {anchor: "end", size: 11});
      const bar = (w - L - Rm) / bins;
      mine.forEach((v, b) => { s += `<rect x="${(X(b) + .5).toFixed(1)}" y="${Y(v).toFixed(1)}" width="${Math.max(1, bar - 1).toFixed(1)}" height="${(Y(0) - Y(v)).toFixed(1)}" fill="${PURPLE}" opacity=".55"/>`; });
      const line = (values, o) => `<path d="${values.map((v, b) => (b ? "L" : "M") + (X(b) + bar / 2).toFixed(1) + " " + Y(v).toFixed(1)).join("")}" fill="none" stroke="${o.stroke}" stroke-width="${o.width}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} stroke-linejoin="round"/>`;
      s += line(PLATE.profile, {stroke: EARTH, width: 2.4}) + line(ideal, {stroke: INK, width: 1.6, dash: "5 4"});
      s += txt(L + (w - L - Rm) / 2, h - 6, "Position across the plate, left to right", {anchor: "middle", size: 12, fill: INK});
      s += txt(narrow ? L + 2 : 12, narrow ? T + 8 : h / 2, narrow ? "share of all electrons per column" : "Share of all electrons per column", narrow ? {size: 10.5} : {anchor: "middle", size: 11.5, rotate: -90});
      return frame(w, h, s, "Electrons per column across the plate. The simulated Level 202 plate and the brightness of the photograph both follow the same forecast curve with five and a half stripes.");
    });
  }

  // ---- 2 · Six pixels for every universe -------------------------------------------
  // The photograph through the same six pixels: mean brightness of the middle stripe
  // in six equal slices, from the dark gap on its left to the dim slice on its right.
  function photoPixels() {
    const start = PLATE.centre - PLATE.spacing * 7 / 12, wide = PLATE.spacing / 6, column = PLATE.width / PLATE.profile.length;
    return Array.from({length: 6}, (_, j) => {
      const from = start + j * wide, to = from + wide;
      let sum = 0;
      for (let b = Math.floor(from / column); b * column < to; b++) sum += PLATE.profile[b] * (Math.min(to, (b + 1) * column) - Math.max(from, b * column));
      return sum / wide;
    });
  }
  function six() {
    const host = $("slit-comparison");
    if (!host) return;
    const big = bank(202, "coherent"), oneA = bank(202, "oneA"), oneB = bank(202, "oneB");
    const real = photoPixels(), realTop = Math.max(...real), realShare = real.map(v => Math.round(100 * v / realTop));
    host.innerHTML = `<h3 class="kid-h" id="s-six">A baby universe gets six pixels</h3>
      <p class="kid-lead">A baby universe is far smaller than an atom, so no electron gun fits inside. Its scientist gets a perfect miniature of the experiment: a steady beam and a camera with six large pixels. Together the six pixels cover one bright stripe and the dark gap beside it. Every universe fires 384 particles. This run is in the OPH archive for all six holographic screens.</p>
      <div data-part="strip"></div>
      <p class="kq-take"><b>Every universe photographs the same stripe.</b> One pixel is brightest, its neighbours are dimmer, and one pixel stays black. In all six universes the black pixel caught 0 of 384 particles.</p>
      <p class="kq-take"><b>Now close one slit.</b> The black pixel lights up. In the Level 202 OPH Universe it catches ${oneA[3]} particles with only slit A open and ${oneB[3]} with only slit B open. With both slits open it catches none. Two open doors let fewer through than one. That is the whole puzzle of the two slits.</p>
      <p class="kq-take"><b>Why is the real gap grey?</b> No real beam is perfectly steady and no real camera is perfectly sharp, so some electrons land in the gap. Give the Level 202 scientists that same blurry camera and they get the plate at the top of this page, grey gaps included.</p>`;
    const pixels = (values, label) => {
      const top = Math.max(...values);
      return `<div class="ksl-six" role="img" aria-label="${label}">${values.map(value => {
        const v = Math.round(255 * (Math.max(0, value) / top) ** .8);
        return `<i style="background:rgb(${v},${v},${v})"></i>`;
      }).join("")}</div>`;
    };
    const numbers = values => `<div class="ksl-nums">${values.map(v => `<span>${v}</span>`).join("")}</div>`;
    const seen = n => ORDER.map(c => bank(n, "coherent")[c]);
    K.strip(host.querySelector('[data-part="strip"]'), {
      picture: (n, large) => n === "earth"
        ? pixels(real, `The photograph of the real plate through six pixels, as percent of the brightest: ${realShare.join(", ")}`) + numbers(realShare)
        : pixels(seen(n), `Six detector pixels with ${seen(n).join(", ")} hits`) + (large ? numbers(seen(n)) : ""),
      value: n => n === "earth" ? "Grey in the dark pixel" : bank(n, "coherent")[3] + " in the black pixel",
      caption: n => n === "earth" ? `The middle stripe of the real photograph, cut into the same six pixels. The numbers give the brightness of each pixel, in percent of the brightest.` : bank(n, "coherent")[0] + " in the brightest. The rule says 128.",
      note: `Hits per pixel in the Level 202 OPH Universe, from left to right: ${ORDER.map(c => big[c]).join(", ")}. The rule in the kit forecasts 0, 32, 96, 128, 96 and 32. The scatter around those numbers is the luck of 384 throws.`});
  }

  // ---- 3 · Why stripes: add the arrows, then square -----------------------------
  function why() {
    const host = $("kid-slit-why");
    if (!host) return;
    let u = 0, marked = false;
    host.innerHTML = `<h3 class="kid-h" id="s-why">Why stripes? Add the arrows, then square</h3>
      <p class="kid-lead">Remember Ada’s forecast arrow from <a href="#q-arrow">Quantum clicks</a>? Here it does more work. The line “a dot at this spot” can come about in two ways: through slit A or through slit B. Each way gets an arrow of the same length. An arrow turns as its route gets longer. The stretch of route that gives one full turn is called the <b>wavelength</b>. For the electrons above it is a twentieth of a nanometre. The two routes to a spot differ in length, so the two arrows arrive at different angles. Move the spot and watch them.</p>
      <div class="kf-panel ksl-why">
        <div class="kid-fig" data-fig="arrows"></div>
        <div class="ksl-why-controls"><label>Move the spot along the plate <input type="range" min="-150" max="150" value="0" step="1" data-ksl="spot"></label>
          <button type="button" class="kq-btn" data-ksl="mark" aria-pressed="false">Leave a mark at the slits</button></div>
        <p class="kq-score" aria-live="polite" data-out="why"></p>
      </div>
      <p class="kf-p"><b>No mark: the two ways end in the same outcome.</b> Whichever way it came about, all there is at the end is the line “a dot at this spot”. Then the rule is to add the arrows tip to tail and square the sum. Where the arrows line up, the sum is twice as long and the chance is four times that of a single slit. Where they point in opposite directions, the sum is zero. Nothing lands there, although either slit alone would send particles to that spot.</p>
      <p class="kf-p"><b>A mark: the two ways end in different outcomes.</b> The mark sits in a small memory beside the slits. One way ends with “dot here, memory set to A”, the other with “dot here, memory set to B”. The two can be told apart, so the forecast counts them as two outcomes and adds their chances: 1 + 1 everywhere. The stripes are gone. Nobody has to read the mark. It is enough that it is there to be read.</p>

      <h3 class="kid-h" id="s-which">So which slit did the particle go through?</h3>
      <p class="kid-box"><b>Short answer.</b> No notebook says, because nobody asked. Without a mark, the question has no recorded answer.</p>
      <div class="kq-tell">
        <article class="spooky"><h5>The spooky telling</h5>
          <p>Picture the particle as a tiny ball. A ball goes through one slit. Then how does it know that the other slit is open, and stay away from the dark stripes?</p>
          <p>Or picture a wave that goes through both slits. Then why does it arrive as one dot? And why do the stripes vanish as soon as somebody finds out which slit it took, as if the particle knew it was being watched?</p></article>
        <article class="oph"><h5>The notebook telling</h5>
          <p><b>The dots are the facts.</b> Each dot is a line in Ada’s notebook, and Bea can copy it. Nothing else is on record.</p>
          <p><b>“Which slit?” is a question nobody asked.</b> No notebook holds a line about it, so it has no answer, like the unasked questions of the <a href="#q-pair">far-apart pair</a>.</p>
          <p><b>The arrows are a forecast.</b> They are Ada’s bookkeeping for the next dot. No ball splits in two and no wave fills the room. Two ways to the same outcome: add the arrows.</p>
          <p><b>Watching means marking.</b> A detector at a slit leaves a mark in a small memory. From then on the two ways end in different outcomes, and their arrows are kept apart. It makes no difference whether anyone reads the mark, and nobody’s mind is involved.</p></article>
      </div>
      <p class="kf-p">The scientists on the holographic screen would find the plate as baffling as we do, for as long as they insist on asking where the particle was. Their notebooks never say.</p>`;
    const render = figure(host.querySelector('[data-fig="arrows"]'), w => {
      const narrow = w < 640, leftW = narrow ? w : w * .56, h = narrow ? 474 : 250, top = 14, plateH = 210;
      const cy = top + plateH / 2, wallX = narrow ? 86 : 110, plateX = leftW - (narrow ? 86 : 110), scale = plateH / 3.2;
      const sy = cy - u * scale, ya = cy - 24, yb = cy + 24;
      const phase = 2 * Math.PI * u, chance = marked ? 2 : 2 + 2 * Math.cos(phase);
      let s = "";
      // source, wall with two slits, plate
      s += dot(18, cy, 7, "#d38846") + txt(18, cy + 24, "source", {anchor: "middle", size: 11});
      s += seg(26, cy, wallX - 4, ya, {stroke: "#c9d6de", dash: "3 5"}) + seg(26, cy, wallX - 4, yb, {stroke: "#c9d6de", dash: "3 5"});
      for (const [y0, y1] of [[top, ya - 7], [ya + 7, yb - 7], [yb + 7, top + plateH]]) s += seg(wallX, y0, wallX, y1, {stroke: INK, width: 5});
      s += txt(wallX - 10, ya + 4, "A", {anchor: "end", size: 13, weight: 700, fill: TEAL}) + txt(wallX - 10, yb + 4, "B", {anchor: "end", size: 13, weight: 700, fill: PURPLE});
      // chance along the plate, drawn sideways
      let curve = `M${plateX + 6} ${top}`;
      for (let y = top; y <= top + plateH; y += 2) {
        const v = (cy - y) / scale, c = marked ? 2 : 2 + 2 * Math.cos(2 * Math.PI * v);
        curve += `L${(plateX + 6 + c * (narrow ? 13 : 17)).toFixed(1)} ${y}`;
      }
      s += `<path d="${curve}L${plateX + 6} ${top + plateH}Z" fill="#e4e9ee"/>` + seg(plateX, top, plateX, top + plateH, {stroke: INK, width: 3});
      s += txt(plateX + 8, top + plateH + 16, narrow ? "chance" : "chance of a dot", {size: 11}) + txt(plateX - 6, top + plateH + 16, "plate", {anchor: "end", size: 11}) + txt(wallX, top + plateH + 16, narrow ? "wall" : "wall with two slits", {anchor: "middle", size: 11});
      s += seg(wallX + 3, ya, plateX, sy, {stroke: TEAL, width: 2.2}) + seg(wallX + 3, yb, plateX, sy, {stroke: PURPLE, width: 2.2});
      s += dot(plateX, sy, 7, "#d38846", {stroke: "#fff", width: 2});
      if (marked) s += `<rect x="${wallX + 6}" y="${ya - 8}" width="16" height="16" rx="3" fill="${TEAL}"/><rect x="${wallX + 6}" y="${yb - 8}" width="16" height="16" rx="3" fill="${PURPLE}"/>` +
        txt(wallX + 14, ya + 4, "A", {anchor: "middle", size: 10, weight: 700, fill: "#fff"}) + txt(wallX + 14, yb + 4, "B", {anchor: "middle", size: 10, weight: 700, fill: "#fff"});
      // the arrows
      const ox = narrow ? w / 2 - 50 : leftW + (w - leftW) / 2 - 40, oy = narrow ? 345 : cy - 6, len = 52;
      const arrow = (x0, y0, angle, tone, width) => {
        const x1 = x0 + len * Math.cos(angle), y1 = y0 - len * Math.sin(angle), hx = 9 * Math.cos(angle), hy = -9 * Math.sin(angle);
        return seg(x0, y0, x1, y1, {stroke: tone, width, cap: true}) +
          `<path d="M${(x1 - hx - hy * .5).toFixed(1)} ${(y1 - hy + hx * .5).toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}L${(x1 - hx + hy * .5).toFixed(1)} ${(y1 - hy - hx * .5).toFixed(1)}" fill="none" stroke="${tone}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
      };
      const head = narrow ? 262 : top + 8;
      s += txt(ox + 40, head, marked ? "Two different outcomes: keep the arrows apart" : "Same outcome: add the arrows tip to tail", {anchor: "middle", size: 12.5, weight: 680, fill: INK});
      if (marked) {
        s += arrow(ox - 62, oy, 0, TEAL, 4) + arrow(ox + 62, oy, phase, PURPLE, 4) + dot(ox - 62, oy, 3.5, INK) + dot(ox + 62, oy, 3.5, INK);
      } else {
        const tx = ox + len * (1 + Math.cos(phase)), ty = oy - len * Math.sin(phase);
        s += arrow(ox, oy, 0, TEAL, 4) + arrow(ox + len, oy, phase, PURPLE, 4);
        if (Math.hypot(tx - ox, ty - oy) > 6) s += seg(ox, oy + 3, tx, ty + 3, {stroke: INK, width: 2, dash: "2 4"});
        if (Math.hypot(tx - ox, ty - oy) > 30 && Math.abs(Math.sin(phase)) > .25) s += txt((ox + tx) / 2 - 8, (oy + ty) / 2 + (Math.sin(phase) > 0 ? -6 : 14), "sum", {anchor: "end", size: 10.5});
        s += dot(ox, oy, 3.5, INK) + dot(tx, ty, 4.5, INK, {stroke: "#fff", width: 1.5});
      }
      const turned = Math.round(360 * Math.min(((u % 1) + 1) % 1, 1 - ((u % 1) + 1) % 1));
      s += txt(ox + 40, head + 17, marked ? "square each arrow alone: 1 + 1 = 2 at every spot" : `arrow A drawn flat · arrow B turned by ${turned}°`, {anchor: "middle", size: 11});
      // the chance bar
      const bx = narrow ? 24 : leftW + 14, bw = narrow ? w - 48 : w - leftW - 28, by = narrow ? h - 44 : h - 44;
      s += `<rect x="${bx}" y="${by}" width="${bw}" height="12" rx="4" fill="#e9eef2"/><rect x="${bx}" y="${by}" width="${(bw * chance / 4).toFixed(1)}" height="12" rx="4" fill="#d38846"/>`;
      for (const [v, label] of [[0, "0"], [1, "one slit"], [2, "2"], [4, "4"]]) s += seg(bx + bw * v / 4, by - 3, bx + bw * v / 4, by + 15, {stroke: "#8ea1b1"}) + txt(bx + bw * v / 4, by + 28, label, {anchor: v === 0 ? "start" : v === 4 ? "end" : "middle", size: 11});
      s += txt(bx, by - 8, "Chance of a dot at the spot: " + chance.toFixed(1) + " times one slit alone", {size: 12, weight: 650, fill: INK});
      return frame(w, h, s, `Two routes from slits A and B to a spot on the plate, and their two arrows. ${marked ? "With a mark at the slits the arrows are kept apart and the chance is 2 everywhere." : "Added tip to tail and squared, they give a chance of " + chance.toFixed(1) + " times that of one slit."}`);
    });
    const say = host.querySelector('[data-out="why"]');
    function update() {
      const turn = ((u % 1) + 1) % 1, chance = 2 + 2 * Math.cos(2 * Math.PI * u);
      say.innerHTML = marked ? "<b>With a mark, the spot makes no difference.</b> The chance is 2 everywhere: one for each slit. No stripes."
        : chance > 3.9 ? "<b>Bright stripe.</b> The two routes differ by a whole number of wavelengths. The arrows line up, and 2 × 2 = 4."
        : chance < .1 ? "<b>Dark gap.</b> One route is half a wavelength longer than the other. The arrows point in opposite directions and cancel. No particle lands here."
        : `<b>In between.</b> The route through B is turned by ${Math.round(360 * Math.min(turn, 1 - turn))}° against the route through A. The summed arrow squared gives ${chance.toFixed(1)}.`;
      render();
    }
    host.querySelector('[data-ksl="spot"]').addEventListener("input", e => { u = Number(e.target.value) / 100; update(); });
    host.querySelector('[data-ksl="mark"]').addEventListener("click", e => {
      marked = !marked;
      e.currentTarget.setAttribute("aria-pressed", String(marked));
      e.currentTarget.textContent = marked ? "Remove the mark" : "Leave a mark at the slits";
      update();
    });
    update();
  }

  // ---- 4 · A choice made after the dots are in ---------------------------------------
  function later() {
    const host = $("kid-slit-later");
    if (!host || !R) return;
    let level = 202, copy = false;
    host.innerHTML = `<h3 class="kid-h" id="s-later">Can a later choice bring the stripes back?</h3>
      <p class="kid-box"><b>Short answer.</b> A later question can make stripes appear when old dots are sorted by its answers. No dot moves, and once the slit is written in a notebook, nothing brings the stripes back.</p>
      <p class="kid-lead">Here is a stranger version, and the notebooks take it in their stride. Every launch leaves a mark at the slits. The mark sits in a small memory, one memory per particle, and nobody reads it. So no notebook holds a line about the slit. Ada’s six pixels fill evenly, without stripes. Ada seals her notebook. Only then does Bea decide which question to put to the memories.</p>
      <div class="ksl-ask">
        <div><b>Question 1: “Which slit?”</b><span>The memory answers A or B.</span></div>
        <div><b>Question 2: “+ or −?”</b><span>A different question to the same memory, as “slanted?” is a different question from “H or V?” in <a href="#q-order">Quantum clicks</a>. The answer + stands for “A and B, added” and the answer − for “A and B, subtracted”. Both treat the slits alike, so the answer says nothing about the slit.</span></div>
        <p>A memory that nobody has read can be asked either question, and it answers one of the two. Answering one wipes the answer to the other, as it did for Ada’s particle of light.</p>
      </div>
      <p class="kf-p">For this run we chose a budget that grows with the universe: ${R.byLevel[4].launches} particles at Level 4, twice as many with each level, and ${R.byLevel[202].launches} in the Level 202 OPH Universe. A dozen dots cannot show a pattern. Pick Level 7 or larger to see one.</p>
      <div class="kd-jumps ksl-level" role="group" aria-label="Choose a universe"><span>Notebooks from</span>${LEVELS.map(n => `<button type="button" data-ksl-level="${n}" aria-pressed="${n === level}">${n === 202 ? "Level 202 OPH Universe" : "Level " + n}</button>`).join("")}</div>
      <div data-part="later"></div>
      <p class="kq-take"><b>No dot moved.</b> Ada’s list was sealed before Bea chose her question. Bea’s question decides how the old dots can be sorted, and the sorting needs both notebooks side by side. Sorted by “+ or −”, the even heap splits into two striped heaps. The bright pixels of one are the dark pixels of the other, so together they are as even as before.</p>
      <p class="kq-take"><b>Why does question 2 show stripes?</b> Take the dots whose memory answered +. For each of them, the way through A and the way through B end in the same outcome: “dot here, memory says +”. Same outcome, so the arrows add, as they did without any mark. For the answer −, “subtracted” means that one of the two arrows is flipped before adding. Where the + arrows cancel, these line up. So the − heap is bright where the + heap is dark.</p>
      <p class="kq-take"><b>A line in a notebook stays.</b> So far the mark was a memory that nobody had read, and such a memory can still be asked either question. Press the button under Ada’s dots to add a permanent copy: every which-slit answer is then read and written into a notebook before Bea chooses. Now it is a line, and lines keep. Bea can still ask question 2, but sorting by its answers gives two even heaps, and no later question brings the stripes back. The past is safe. What a later choice can change is which patterns show up when notebooks are compared.</p>
      <details class="dive" data-current id="three-witnesses"><summary>What if three friends keep the path marks?</summary><div class="dive-body">
        <p>Ada’s detector has two exits, + and −. She seals her result first. Three friends then each ask a mark for a + or − sign. When their notes meet, they sort Ada’s old results into two piles. An even number of minus signs goes in one pile and an odd number in the other.</p>
        <div class="kv-tablewrap"><table class="kv-table"><thead><tr><th scope="col">What the friends kept</th><th scope="col">Even pile</th><th scope="col">Odd pile</th></tr></thead><tbody>
          <tr><th scope="row">Three marks still able to interfere</th><td>Ada always read +</td><td>Ada always read −</td></tr>
          <tr><th scope="row">One friend had already filed the slit identity</th><td>Half +, half −</td><td>Half +, half −</td></tr>
        </tbody></table></div>
        <p><b>Whole Level 4 and a Level 202 patch.</b> Both gave this result on the balanced setup with the two paths in step. In both experiments Ada’s own unsorted book had equal chances at the exits before any friend chose a question. She could see the pattern only after the three replies arrived.</p>
        <p class="kid-note"><b>Built into the apparatus.</b> We prepared the light and its marks, supplied the rules for combining the paths and counted each permitted detector slot equally. The homes used payments to share and compare their signed records. The Earth experiment below tested a related choice with a partner photon.</p>
      </div></details>
      <aside class="kid-measure"><b>Our universe:</b> Stephen Walborn and colleagues did this with pairs of photons in 2002. Marks at the slits wiped out the stripes. Sorting the hits by a measurement on the partner photon, even a later one, brought stripes and anti-stripes back. <a href="https://doi.org/10.1103/PhysRevA.65.033818">Double-slit quantum eraser ↗</a> · <a href="https://en.wikipedia.org/wiki/Quantum_eraser_experiment">Wikipedia ↗</a> · <a href="https://www.youtube.com/watch?v=8ORLN_KwAgs">PBS Space Time, 15 minutes ↗</a> (the title says the past is rewritten; the video explains why nothing travels back)</aside>
      <p class="kid-note">What we typed in: the slits, the marks and their memories, both of Bea’s questions and the square rule. The sharing rule carried Ada’s sealed list to Bea and the answers back. <a href="data/slit_records.js">Every dot and every answer ↗</a></p>`;
    const part = host.querySelector('[data-part="later"]');
    const chart = (cells, tone, top) => `<div class="ksl-bars" style="--tone:${tone}" role="img" aria-label="Hits per pixel: ${ORDER.map(c => cells[c]).join(", ")}">${ORDER.map(c => `<i style="--h:${(100 * cells[c] / top).toFixed(1)}%"><b>${cells[c]}</b></i>`).join("")}</div>`;
    function render() {
      const run = R.byLevel[level], path = run.arms[copy ? "pathWithCopy" : "path"].counts, phase = run.arms[copy ? "phaseWithCopy" : "phase"].counts;
      const top = Math.max(...path.A, ...path.B, ...phase["+"], ...phase["-"], 1), topAll = Math.max(...run.screenCounts, 1);
      const few = run.launches < 96;
      host.querySelectorAll("[data-ksl-level]").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.kslLevel) === level)));
      part.innerHTML = `<div class="ksl-later">
        <div class="ksl-l-top"><h5>Ada’s notebook, sealed</h5><p>${nice(run.launches)} dots on six pixels, with a mark left at the slits. ${few ? "Too few dots to show a pattern of any kind." : "No stripes. The uneven heights are luck."}</p>${chart(run.screenCounts, "#8ea1b1", topAll)}
          <button type="button" class="kq-btn" data-ksl="copy" aria-pressed="${copy}">${copy ? "Remove the permanent copy" : "Add a permanent copy of the which-slit answer"}</button></div>
        <div class="ksl-l-arm"><h5>Bea asks question 1: which slit?</h5><div class="ksl-l-two"><div><span>answer A</span>${chart(path.A, TEAL, top)}</div><div><span>answer B</span>${chart(path.B, PURPLE, top)}</div></div><p>${few ? "Ada’s dots, sorted by slit." : "Two even heaps. Ada’s dots, sorted by slit."}</p></div>
        <div class="ksl-l-arm"><h5>Bea asks question 2 instead: + or −?</h5><div class="ksl-l-two"><div><span>answer +</span>${chart(phase["+"], BLUE, top)}</div><div><span>answer −</span>${chart(phase["-"], ROSE, top)}</div></div><p>${few ? "Ada’s dots, sorted by + and −." : copy ? "Two even heaps. The permanent copy keeps the stripes away." : "Two striped heaps. Each fills the gaps of the other."}</p></div>
      </div>
      <p class="kid-note">Each chart shows six pixels, from the dark pixel of the first experiment on the left to its brightest in the middle. The numbers count dots.${few ? "" : ` Without stripes, each pixel of Ada’s chart should catch about ${Math.round(run.launches / 6)} dots, give or take about ${Math.round(Math.sqrt(run.launches * 5 / 36))}. How far a pixel strays is luck, and a new run would put the bump somewhere else. Stripes keep a fixed order: dark, dim, bright, dim.`}${few ? ` <b>We gave this baby universe only ${run.launches} particles.</b> Heaps that small look uneven by luck alone. Pick Level 7, Level 8 or the Level 202 OPH Universe to see the pattern.` : ""}</p>`;
    }
    host.addEventListener("click", e => {
      const pick = e.target.closest("[data-ksl-level]");
      if (pick) { level = Number(pick.dataset.kslLevel); render(); return; }
      if (e.target.closest('[data-ksl="copy"]')) { copy = !copy; render(); host.querySelector('[data-ksl="copy"]').focus(); }
    });
    render();
  }

  plates();
  six();
  why();
  later();
})();
