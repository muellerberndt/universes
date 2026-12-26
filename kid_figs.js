"use strict";

// Pictures and playthings for the all-levels comparisons. A figure measures
// its own width and draws in real pixels, so the lettering stays readable on
// a phone. Baby universes follow the level rail; a click on one of them in any
// exhibit changes every exhibit.
(() => {
  const K = window.Kid, M = window.OPH_MATCH_HISTORY, E = window.OPH_OUR_UNIVERSE;
  if (!K || !M || !E) return;
  const $ = id => document.getElementById(id);
  const TONE = {small: "#087c72", big: "#7157bf", earth: "#ab5818"};
  const INK = "#142d43", MUTED = "#506579", LINE = "#d7e1e7", GREY = "#8ea1b1";
  const tone = n => TONE[K.kind(n)];
  const picked = () => Number(window.ophTestedLevel) || 7;
  const fix = (x, d) => Number(x).toFixed(d);
  const signed = (x, d) => (x < 0 ? "−" : "+") + Math.abs(x).toFixed(d);
  const SUP = {"0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻"};
  const pow10 = e => "10" + String(e).split("").map(c => SUP[c]).join("");
  // Plain-text scientific notation for labels inside a drawing.
  const sciText = (x, digits = 3) => {
    const [m, e] = Number(x).toExponential(digits - 1).split("e");
    return `${m} × ${pow10(Number(e))}`;
  };

  // ---- drawing helpers ----------------------------------------------------
  const txt = (x, y, s, o = {}) =>
    `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}"${o.anchor ? ` text-anchor="${o.anchor}"` : ""}${o.rotate ? ` transform="rotate(${o.rotate} ${x.toFixed(1)} ${y.toFixed(1)})"` : ""} style="font-size:${o.size || 12}px;font-weight:${o.weight || 400};fill:${o.fill || MUTED}${o.halo ? ";paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round" : ""}">${s}</text>`;
  const seg = (x1, y1, x2, y2, o = {}) =>
    `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${o.stroke || LINE}" stroke-width="${o.width || 1}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}${o.cap ? ' stroke-linecap="round"' : ""}/>`;
  const dot = (x, y, r, fill, o = {}) =>
    `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.width || 2}"` : ""}/>`;
  const path = (points, o = {}) =>
    `<path d="${points.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("")}" fill="none" stroke="${o.stroke || INK}" stroke-width="${o.width || 2}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} stroke-linecap="round" stroke-linejoin="round"/>`;
  const frame = (w, h, body, label) =>
    `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">${body}</svg>`;
  // Text that would run off an edge is anchored to that edge.
  const anchorFor = (x, w, margin = 90) => x < margin ? "start" : x > w - margin ? "end" : "middle";

  function figure(host, draw) {
    if (!host) return () => {};
    let last = 0;
    const render = () => {
      const w = Math.round(host.clientWidth);
      if (!w) return;
      last = w;
      host.innerHTML = draw(Math.max(280, w));
    };
    new ResizeObserver(() => {
      const w = Math.round(host.clientWidth);
      if (w && Math.abs(w - last) > 3) render();
    }).observe(host);
    render();
    return render;
  }

  // Steps for an axis: 1, 2 or 5 times a power of ten.
  function niceStep(span, target = 5) {
    const raw = span / target, base = 10 ** Math.floor(Math.log10(raw));
    return [1, 2, 5, 10].map(m => m * base).find(s => s >= raw);
  }

  const the = n => n === 202 ? "the Level 202 OPH Universe" : n === "earth" ? "our universe" : "Level " + n;
  const shortName = n => n === "earth" ? "Our universe" : n === 202 ? "Level 202" : "Level " + n;
  function chooser(list, current) {
    return '<div class="kd-jumps kf-pick" role="group" aria-label="Choose a universe">' + list.map(n =>
      `<button type="button" class="kf-u-${K.kind(n)}" data-kf-u="${n}" aria-pressed="${String(n) === String(current)}">${shortName(n)}</button>`).join("") + "</div>";
  }
  // Keeps the universe an exhibit shows. Level 202 and our universe are local
  // choices; a baby universe is the choice of the whole page.
  function selection(host, redraw) {
    let big = null;
    host.addEventListener("click", e => {
      const b = e.target.closest("[data-kf-u]");
      if (!b) return;
      const v = b.dataset.kfU;
      if (v === "202" || v === "earth") { big = v === "202" ? 202 : "earth"; redraw(); }
      else { big = null; K.pick(Number(v)); redraw(); }
    });
    window.addEventListener("oph:level", () => { big = null; setTimeout(redraw, 0); });
    return () => big ?? picked();
  }

  // ---- the clock forecast of the sketch ------------------------------------
  const C = M.calibration;
  const mFull = C.omegaMatter / C.omegaVacuum, rRad = C.omegaRadiation / C.omegaVacuum;
  function simpson(f, a, b, n = 240) {
    const h = (b - a) / n;
    let s = f(a) + f(b);
    for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
    return s * h / 3;
  }
  // Time for distances to grow from a to b of today's size, for matter-to-vacuum
  // ratio m. The unit cancels in every ratio. Same integrand as the forecast in
  // the data files.
  const wait = (a, b, m) => simpson(x => x / Math.sqrt(x ** 4 + m * x + rRad), a, b);
  const wholeHistory = wait(0, 1, mFull);

  function clock(n) {
    if (n === "earth") {
      const total = E.ageSeconds;
      return {train: total * wait(.5, .8, mFull) / wholeHistory, test: total * wait(.8, 1, mFull) / wholeHistory, age: total, model: true};
    }
    const f = M.byLevel[n].ordinaryComparison.fractional;
    return {train: f.trainingGapTicks * K.TICK, test: f.observedGapTicks * K.TICK, age: M.byLevel[n].ageSeconds};
  }
  const unitOf = n => K.kind(n) === "small"
    ? {div: K.TICK, word: "ticks", short: "ticks"}
    : {div: K.YEAR * 1e9, word: "billion years", short: "bn yr"};

  // ---- 1 · Age: the curve behind the age ------------------------------------
  function ageHow() {
    const host = $("kid-age-how");
    if (!host) return;
    host.innerHTML = `<h3 class="kid-h">How do you get an age from a clock that started late?</h3>
      <p class="kid-lead">The astronomer showed up late to its own universe. Its clock starts when distances were half of today’s. From there it times two waits. The stretch before that, nobody watched. Einstein’s equations fill it in.</p>
      <div data-kf="pick"></div>
      <figure class="kid-fig"><div data-kf="curve"></div>
      <div class="kid-keys"><span><i class="rule"></i>worked out with Einstein’s equations, never timed</span><span><i style="background:#5f7d95"></i>first wait, timed on the clock</span><span><i data-kf="key"></i>second wait, timed on the clock</span></div></figure>
      <p class="kf-sum" data-kf="sum" aria-live="polite"></p>`;
    const part = name => host.querySelector(`[data-kf="${name}"]`);
    let redraw = () => {};
    const current = selection(host, () => redraw());
    const draw = w => {
      const n = current(), c = clock(n), u = unitOf(n), col = tone(n);
      const narrow = w < 520, h = narrow ? 310 : 360, L = 46, R = 14, T = 28, B = 62;
      const pw = w - L - R, ph = h - T - B;
      const total = c.age / u.div, first = c.train / u.div, second = c.test / u.div, early = total - first - second;
      const X = t => L + pw * t / total, Y = a => T + ph * (1 - a);
      const at = a => [X(total * wait(0, a, mFull) / wholeHistory), Y(a)];
      const piece = (a, b) => { const p = []; for (let i = 0; i <= 40; i++) p.push(at(a + (b - a) * i / 40)); return p; };
      let s = "";
      for (const [a, label] of [[0, "0"], [.5, "50%"], [.8, "80%"], [1, "100%"]]) {
        s += seg(L, Y(a), w - R, Y(a), {stroke: a ? "#e6edf1" : GREY}) + txt(L - 6, Y(a) + 4, label, {anchor: "end", size: 11.5});
      }
      s += txt(13, T + ph / 2, "size of the universe", {anchor: "middle", rotate: -90, size: 11.5});
      const gates = [[early, .5], [early + first, .8], [total, 1]];
      for (const [t, a] of gates) s += seg(X(t), Y(a), X(t), Y(0), {stroke: "#c9d5dd", dash: "3 3"});
      s += path(piece(0, .5), {stroke: GREY, width: 3, dash: "2 7"});
      s += path(piece(.5, .8), {stroke: "#5f7d95", width: 4.5});
      s += path(piece(.8, 1), {stroke: col, width: 4.5});
      s += dot(X(early), Y(.5), 5.5, "#fff", {stroke: "#5f7d95", width: 2.5}) + dot(X(early + first), Y(.8), 5.5, "#fff", {stroke: col, width: 2.5}) + dot(X(total), Y(1), 6.5, col);
      s += txt(X(early) + 9, Y(.5) + 16, "clock starts", {size: 11.5, fill: "#5f7d95", weight: 600});
      s += txt(X(total) + 6, Y(1) - 12, "today", {anchor: "end", size: 12, fill: col, weight: 700});
      s += txt(X(early * .3), Y(.07), narrow ? "the start" : "the start nobody saw", {size: 11.5, halo: true});
      const spans = [[0, early, "worked out", GREY], [early, early + first, "timed", "#5f7d95"], [early + first, total, "timed", col]];
      for (const [a, b, word, colour] of spans) {
        const y = Y(0) + 12, mid = (X(a) + X(b)) / 2;
        s += seg(X(a) + 2, y, X(b) - 2, y, {stroke: colour, width: 3, cap: true});
        s += txt(mid, y + 17, fix(b - a, 2) + (narrow ? "" : " " + u.short), {anchor: "middle", size: 12.5, weight: 700, fill: INK});
        s += txt(mid, y + 32, word, {anchor: "middle", size: 11});
      }
      return frame(w, h, s, `Size of the universe against time for ${K.name(n)}. A stretch of ${fix(early, 2)} ${u.word} is worked out, then two waits of ${fix(first, 2)} and ${fix(second, 2)} ${u.word} are timed.`);
    };
    const redrawCurve = figure(part("curve"), draw);
    redraw = () => {
      const n = current(), c = clock(n), u = unitOf(n);
      part("pick").innerHTML = chooser(K.ALL, n);
      part("key").style.background = tone(n);
      const first = c.train / u.div, second = c.test / u.div, total = c.age / u.div;
      part("sum").innerHTML = `<b>${K.name(n)}:</b> ${fix(total - first - second, 2)} worked out + ${fix(first, 2)} timed + ${fix(second, 2)} timed = <b>${fix(total, K.kind(n) === "small" ? 2 : 3)} ${u.word}</b>.` +
        (c.model ? " For our universe all three pieces come from the model that fits the microwave sky. The colours of distant light drift far too slowly for a human lifetime, so nobody has timed these waits."
          : K.kind(n) === "small" ? " The curve has the same shape in every universe. Only the numbers on the clock change." : " The same curve as in the baby universes, read in years.");
      redrawCurve();
    };
    redraw();
  }

  // ---- 2 · Gravity: dial in the invisible matter ----------------------------
  function brake() {
    const host = $("kid-brake");
    if (!host) return;
    host.innerHTML = `<h3 class="kid-h">Your turn: add invisible matter until the forecast hits the clock</h3>
      <p class="kid-lead">Matter pulls on everything and slows the growth of space, so each later stretch takes longer. Dark energy does the opposite. The more matter Einstein’s forecast contains, the longer the last stretch should take compared with the first. Start with the matter the light meter found and add more.</p>
      <div class="kf-panel">
        <div data-kf="pick"></div>
        <figure class="kid-fig"><div data-kf="line"></div></figure>
        <label class="kf-slide"><span>Matter in the forecast</span><input type="range" min="1" max="12" step="0.1" value="1" aria-label="Matter in Einstein’s forecast, as a multiple of the matter the light meter found"><output></output></label>
        <div class="kd-jumps"><button type="button" data-kf-k="1">Only the matter I can see</button><button type="button" data-kf-k="best">Jump to the best match</button></div>
        <div class="kf-mix" data-kf="mix"></div>
        <p class="kf-verdict" data-kf="verdict" aria-live="polite"></p>
      </div>`;
    const part = name => host.querySelector(`[data-kf="${name}"]`);
    const slider = host.querySelector("input"), out = host.querySelector("output");
    let k = 1, redraw = () => {};
    const current = selection(host, () => redraw());
    const record = n => {
      const o = M.byLevel[n].ordinaryComparison, f = o.fractional, u = unitOf(n);
      const visible = mFull * (1 - o.darkOfMatterPercent / 100), scale = K.TICK / u.div;
      const forecast = x => f.trainingGapTicks * scale * wait(.8, 1, x * visible) / wait(.5, .8, x * visible);
      const observed = f.observedGapTicks * scale;
      let lo = 1, hi = 12;
      for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (forecast(mid) < observed) lo = mid; else hi = mid; }
      return {forecast, observed, best: (lo + hi) / 2, dark: o.darkOfMatterPercent, u, first: f.trainingGapTicks * scale};
    };
    const draw = w => {
      const n = current(), r = record(n), col = tone(n), now = r.forecast(k);
      const h = 162, L = 18, R = 18, y = 78;
      const low = r.first * .5, high = r.first * .69;
      const X = v => L + (w - L - R) * (v - low) / (high - low);
      let s = seg(L, y, w - R, y, {stroke: GREY, width: 2});
      const step = niceStep(high - low, w < 520 ? 4 : 7), digits = step < 1 ? (step < .1 ? 2 : 1) : 0;
      for (let v = Math.ceil(low / step) * step; v <= high + 1e-9; v += step)
        s += seg(X(v), y - 5, X(v), y + 5, {stroke: GREY}) + txt(X(v), y + 21, fix(v, digits), {anchor: "middle", size: 11.5});
      s += txt(w - R, h - 4, "length of the last stretch, in " + r.u.word, {anchor: "end", size: 11.5});
      const xo = X(r.observed), xf = X(now);
      s += seg(xo, y - 34, xo, y + 6, {stroke: col, width: 3});
      s += `<path d="M${xo.toFixed(1)} ${y - 34}h${xo > w - 150 ? -16 : 16}l${xo > w - 150 ? 5 : -5} 6l${xo > w - 150 ? -5 : 5} 6h${xo > w - 150 ? 16 : -16}z" fill="${col}"/>`;
      s += txt(xo, y - 44, "the clock: " + fix(r.observed, 2), {anchor: anchorFor(xo, w, 70), size: 13, weight: 700, fill: col});
      if (Math.abs(xf - xo) > 6) s += seg(Math.min(xf, xo), y - 12, Math.max(xf, xo), y - 12, {stroke: "#c2410c", width: 2, dash: "4 3"});
      s += dot(xf, y, 9, "#fff", {stroke: INK, width: 3}) + dot(xf, y, 3.5, INK);
      s += txt(xf, y + 58, "Einstein’s forecast: " + fix(now, 2), {anchor: anchorFor(xf, w, 96), size: 13, weight: 700, fill: INK});
      s += seg(xf, y + 12, xf, y + 44, {stroke: INK, width: 1.5});
      return frame(w, h, s, `Number line. The clock reads ${fix(r.observed, 2)} ${r.u.word}. Einstein’s forecast with ${fix(k, 1)} times the visible matter reads ${fix(now, 2)}.`);
    };
    const redrawLine = figure(part("line"), draw);
    redraw = () => {
      const n = current(), r = record(n), now = r.forecast(k), gap = now - r.observed;
      part("pick").innerHTML = chooser([...K.SMALL, 202], n);
      slider.value = k;
      out.textContent = "× " + fix(k, 1);
      const hidden = Math.max(0, k - 1);
      part("mix").innerHTML = `<div class="kf-mixbar"><span class="see" style="flex:1 1 0">visible</span>${hidden > .04 ? `<span class="dark" style="flex:${hidden.toFixed(2)} 1 0">invisible</span>` : ""}<i style="flex:${(12 - k).toFixed(2)} 1 0"></i></div>
        <small>For every 1 part of matter the light meter found, this forecast adds <b>${fix(hidden, 1)}</b> parts that no light meter sees. Invisible share of all matter: <b>${fix(100 * hidden / k, 0)}%</b>.</small>`;
      const size = fix(Math.abs(gap), 2) + " " + r.u.word, verdict = part("verdict");
      const close = Math.abs(gap) / r.observed < .0012;
      verdict.className = "kf-verdict" + (close ? " hit" : "");
      verdict.innerHTML = close
        ? `<b>Match.</b> The forecast needs ${fix(k, 1)} times the matter the light meter found. Of every ${fix(k, 1)} parts, ${fix(k - 1, 1)} are invisible. The astronomer’s own fit in ${the(n)}: <b>${fix(r.dark, 1)}% of all matter is dark</b>. Humans get 84.4% for our universe.`
        : gap < 0
          ? (k < 1.05 ? "With only the matter the light meter found, the" : "Closer. The") + ` forecast says the last stretch takes ${fix(now, 2)} ${r.u.word}. The clock took ${fix(r.observed, 2)}. The forecast is <b>${size} early</b>. Add matter.`
          : `Too much. The forecast says ${fix(now, 2)} ${r.u.word}, which is <b>${size} late</b>. Take some matter out.`;
      redrawLine();
    };
    slider.addEventListener("input", () => { k = Number(slider.value); redraw(); });
    host.addEventListener("click", e => {
      const b = e.target.closest("[data-kf-k]");
      if (!b) return;
      k = b.dataset.kfK === "best" ? Math.round(record(current()).best * 10) / 10 : 1;
      redraw();
    });
    redraw();
  }

  // ---- 3 · Sky: a thermometer for every sky ---------------------------------
  function thermometer() {
    const host = $("kid-sky-thermo");
    if (!host) return;
    const stretch = 1 + C.emissionRedshift, planckT = 1.416784e32;
    const small = K.SMALL.map(n => M.byLevel[n].temperatureK);
    const hottest = Math.max(...small), coolest = Math.min(...small);
    host.innerHTML = `<h3 class="kid-h">How hot is each sky?</h3>
      <p class="kid-lead">Every universe in this exhibit starts with the same recipe and cools as it grows. A baby universe has had only a few ticks to cool. Its astronomer looks up at a sky that makes the core of the Sun feel like a fridge.</p>
      <div class="kf-two"><figure class="kid-fig"><div data-kf="tube"></div></figure>
      <div><h4 class="kf-h4">One level up, 1.41 times cooler</h4>
      <p class="kf-p">Lengths double with every level and the sky temperature drops by the square root of two.</p>
      <ol class="kf-chain">${K.SMALL.map(n => `<li data-kid-level="${n}" tabindex="0" role="button" aria-label="Level ${n}. Select to explore this universe in the exhibits."${n === picked() ? ' class="is-picked"' : ""}><b>Level ${n}</b><span>${K.sci(M.byLevel[n].temperatureK, 3)} K</span></li>`).join("")}
      <li class="gap">194 more steps of ÷ 1.41</li><li class="big"><b>Level 202 OPH Universe</b><span>${fix(M.byLevel[202].temperatureK, 3)} K</span></li><li class="earth"><b>Our universe</b><span>${fix(E.temperatureK, 5)} ± ${E.temperatureErrorK} K</span></li></ol>
      <p class="kf-p">The match at Level 202 is built in: we chose the recipe so that it ends at 2.725 K there. Level 201 would sit at 3.85 K and Level 203 at 1.93 K.</p></div></div>
      <h4 class="kf-h4">How far has the old light been stretched?</h4>
      <p class="kf-p">The light of the sky set out when the hot gas turned clear. Space has stretched since then, and the waves of the light with it. Astronomers call the amount of stretching the redshift.</p>
      <div data-kf="stretch"></div>
      <p class="kid-note">The baby skies are a scaled copy of ours, far outside anything a laboratory can reach. When their light set out, the gas was ${K.num(Math.round(stretch), 5)} times hotter still, between ${K.sci(coolest * stretch, 2)} and ${K.sci(hottest * stretch, 2)} K. That is above the Planck temperature of ${K.sci(planckT, 3)} K, where known physics stops giving answers. The sketch applies the recipe there anyway.</p>`;
    const S = window.OPH_ACOUSTIC_SOURCE;
    if (S) {
      const z = n => n === "earth" ? S.earth.redshift[0] : n === 202 ? S.massiveFollowup202.redshift : S.byLevel[n].redshift;
      K.board(host.querySelector('[data-kf="stretch"]'), {
        columns: [
          {label: "Sky temperature today", short: "Today", cell: n => n === "earth"
            ? {html: fix(E.temperatureK, 5) + " ± " + E.temperatureErrorK + " K", sub: "measured by satellite"}
            : n === 202 ? {html: fix(M.byLevel[n].temperatureK, 5) + " K"} : {html: K.sci(M.byLevel[n].temperatureK, 4) + " K"}},
          {label: "Stretch of the old light", short: "Stretch", hint: "how many times longer its waves arrive", cell: n => n === "earth"
            ? {html: "× " + K.num(1 + z(n), 7) + " ± " + S.earth.redshift[1], sub: "redshift " + z(n) + ", from the Planck satellite’s fit"}
            : {html: "× " + K.num(1 + z(n), 7), sub: "redshift " + fix(z(n), 4)}},
          {label: "Temperature when the light set out", short: "Back then", hint: "today’s temperature times the stretch", cell: n => {
            const t = K.temperature(n) * (1 + z(n));
            return K.kind(n) === "small" ? {html: K.sci(t, 3) + " K", sub: "above the Planck temperature. No atoms exist there"}
              : {html: K.num(t, 4) + " K", sub: "about half as hot as the Sun’s surface. Atoms can hold on to their electrons"};
          }}
        ],
        note: "The stretch is computed from a kit recipe for how atoms form in the cooling gas. Levels 4 to 8 use the recipe with massless neutrinos. The Level 202 OPH Universe was also run with one neutrino that has a tiny mass, as the Planck team assumes, and that moves the redshift by 0.05."
      });
    }
    const marks = [
      {v: E.temperatureK, label: "Our sky today · 2.725 K", colour: TONE.earth, bold: true, side: "u"},
      {v: 273.15, label: "Ice melts · 273 K"},
      {v: 5772, label: "Surface of the Sun · 5,772 K"},
      {v: 1.57e7, label: "Core of the Sun · 15.7 million K"},
      {v: 5.5e12, label: "Hottest matter made in a lab · 5 trillion K"},
      {v: planckT, label: "Planck temperature · 1.4 × " + pow10(32) + " K"}
    ];
    figure(host.querySelector('[data-kf="tube"]'), w => {
      const h = 560, T = 22, B = 26, top = 34, x0 = 46;
      const Y = v => T + (h - T - B) * (1 - Math.log10(v) / top);
      let s = `<rect x="${x0 - 7}" y="${T}" width="14" height="${h - T - B}" rx="7" fill="#eef3f6" stroke="${LINE}"/>`;
      s += `<defs><linearGradient id="kf-heat" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#4f8fd8"/><stop offset=".25" stop-color="#e0b43c"/><stop offset=".6" stop-color="#e2682c"/><stop offset="1" stop-color="#a1182b"/></linearGradient></defs>`;
      s += `<rect x="${x0 - 4}" y="${Y(hottest * stretch).toFixed(1)}" width="8" height="${(h - B - Y(hottest * stretch)).toFixed(1)}" rx="4" fill="url(#kf-heat)"/>`;
      s += `<circle cx="${x0}" cy="${h - B + 4}" r="11" fill="#4f8fd8"/>`;
      for (let e = 0; e <= 33; e += 3) s += seg(x0 - 13, Y(10 ** e), x0 - 7, Y(10 ** e), {stroke: GREY}) + txt(x0 - 16, Y(10 ** e) + 4, e ? pow10(e) : "1 K", {anchor: "end", size: 11.5});
      const items = [...marks.map(m => ({...m, y: Y(m.v)})),
        {y: Y(Math.sqrt(hottest * coolest)), label: "Baby skies today · about " + pow10(30) + " K", colour: TONE.small, bold: true, band: [Y(hottest), Y(coolest)]},
        {y: Y(Math.sqrt(hottest * coolest) * stretch), label: "Baby skies when their light set out", colour: "#a1182b", band: [Y(hottest * stretch), Y(coolest * stretch)]},
        {y: Y(M.byLevel[202].temperatureK) - .1, label: "Level 202 OPH Universe · 2.725 K", colour: TONE.big, bold: true}];
      items.sort((a, b) => a.y - b.y);
      // Labels keep their order and move apart until none overlap.
      const gap = 19;
      const place = items.map(i => i.y);
      for (let i = 1; i < place.length; i++) place[i] = Math.max(place[i], place[i - 1] + gap);
      const overflow = place[place.length - 1] - (h - 8);
      if (overflow > 0) for (let i = place.length - 1; i >= 0; i--) { place[i] = Math.min(place[i], (i === place.length - 1 ? h - 8 : place[i + 1] - gap)); }
      items.forEach((item, i) => {
        const colour = item.colour || MUTED, lx = x0 + 34;
        if (item.band) s += seg(x0 + 11, item.band[0], x0 + 11, item.band[1], {stroke: colour, width: 5, cap: true});
        else s += dot(x0, item.y, 4, "#fff", {stroke: colour, width: 2});
        s += path([[x0 + (item.band ? 15 : 6), item.y], [x0 + 24, item.y], [lx - 4, place[i] - 4]], {stroke: colour, width: 1});
        s += txt(lx, place[i], item.label, {size: w < 380 ? 11 : 12.5, weight: item.bold ? 700 : 400, fill: item.colour || INK});
      });
      return frame(w, h, s, "A thermometer from 1 kelvin to 10 to the 34 kelvin. Our sky and the Level 202 OPH Universe sit at 2.725 kelvin. The baby universes sit near 10 to the 30 kelvin.");
    });
  }

  // ---- 4 · Two slits: which rule do the dots follow? -------------------------
  function slitRule() {
    const host = $("kid-slit-rule"), B = window.OPH_BORN_SLITS;
    if (!host || !B) return;
    const list = [...K.SMALL, 202];
    const tests = n => B.byLevel[n].policies.equal.tests;
    const fit = n => B.byLevel[n].policies.equal.bornFit;
    const shots = tests(7).quartic.n, born = shots * tests(7).quartic.born, rival = shots * tests(7).quartic.rival, plain = shots * tests(7).mixture.rival;
    const low = tests(7).mixture.criticalMin, high = tests(7).quartic.criticalMax;
    const alarms = list.filter(n => fit(n).reject);
    host.innerHTML = `<h3 class="kid-h">Which rule do the clicks follow?</h3>
      <p class="kid-lead">Quantum mechanics says: add the two waves, then <b>square</b>. That is the Born rule. We let every astronomer fire ${shots} particles and count the hits in the brightest strip of the detector. Three rules predict three different counts.</p>
      <figure class="kid-fig"><div data-kf="line"></div>
      <div class="kid-keys"><span><i></i>baby universes</span><span><i class="big"></i>Level 202 OPH Universe</span><span><i style="background:#dff1e4;border-radius:3px;width:22px"></i>counts that only the square rule survives</span></div></figure>
      <p class="kid-note">A count of ${low} or more rules out marbles. A count of ${high} or less rules out the fourth-power rule. All six universes land in between. The spread among them is ordinary luck: ${shots} throws of a three-way die scatter by about nine hits.</p>
      <aside class="kid-measure"><b>Our universe:</b> humans ran this kind of test with single photons and three slits. Any departure from the square rule came out smaller than one part in a hundred of the ordinary interference. <a href="https://doi.org/10.1126/science.1190545">Sinha and colleagues, 2010 ↗</a></aside>
      ${alarms.length ? `<aside class="kid-box"><h3>One alarm rang, and that is normal</h3><p>Each universe also gets a stricter check: 42 strip-by-strip comparisons with the Born forecast, with an alarm set to ring by chance in at most 1 run out of 20. We ran it twelve times, on six universes with two ways of sharing out the launches. At ${alarms.map(K.name).join(" and ")} it rang once (odds of 1 in ${Math.round(1 / fit(alarms[0]).pValue)}). With twelve tries, the chance of at least one false alarm is as high as ${Math.round(100 * (1 - .95 ** 12))}%. The other eleven stayed quiet.</p></aside>` : ""}`;
    figure(host.querySelector('[data-kf="line"]'), w => {
      const narrow = w < 560, L = narrow ? 52 : 178, R = 16, T = 64, rowH = 30, h = T + rowH * list.length + 48;
      const lo = 50, hi = 185, X = v => L + (w - L - R) * (v - lo) / (hi - lo);
      const ya = T + rowH * list.length + 4;
      let s = `<rect x="${X(low).toFixed(1)}" y="${T - 8}" width="${(X(high) - X(low)).toFixed(1)}" height="${ya - T + 8}" fill="#dff1e4"/>`;
      const rules = [[plain, narrow ? "marbles" : "no waves, like marbles", "#8a5a12"], [born, narrow ? "square" : "the square (Born)", "#0b6b2b"], [rival, narrow ? "4th power" : "fourth power", "#8a1c3a"]];
      for (const [v, label, colour] of rules) {
        s += seg(X(v), T - 14, X(v), ya, {stroke: colour, width: 2, dash: "5 4"});
        s += txt(X(v), T - 36, label, {anchor: "middle", size: narrow ? 11 : 12.5, weight: 700, fill: colour});
        s += txt(X(v), T - 21, fix(v, Math.abs(v - Math.round(v)) < 1e-6 ? 0 : 1) + " hits", {anchor: "middle", size: 11, fill: colour});
      }
      list.forEach((n, i) => {
        const y = T + rowH * i + rowH / 2, v = tests(n).quartic.observed, colour = tone(n);
        s += seg(L, y, w - R, y, {stroke: "#eef2f5"});
        s += txt(L - 8, y + 4, narrow ? (n === 202 ? "L202" : "L" + n) : K.name(n), {anchor: "end", size: 12, weight: n === 202 ? 700 : 500, fill: n === 202 ? TONE.big : INK});
        s += dot(X(v), y, 7, colour, {stroke: "#fff", width: 1.5}) + txt(X(v) + 13, y + 4, String(v), {size: 12.5, weight: 700, fill: colour, halo: true});
      });
      s += seg(L, ya, w - R, ya, {stroke: GREY});
      for (let v = 60; v <= 180; v += 20) s += seg(X(v), ya, X(v), ya + 5, {stroke: GREY}) + txt(X(v), ya + 18, String(v), {anchor: "middle", size: 11});
      s += txt(L + (w - L - R) / 2, h - 4, "hits in the brightest strip, out of " + shots, {anchor: "middle", size: 11});
      return frame(w, h, s, "Hits in the brightest strip for each universe: " + list.map(n => K.name(n) + " " + tests(n).quartic.observed).join(", ") + `. The square rule predicts ${fix(born, 0)}, marbles ${fix(plain, 0)}, the fourth-power rule ${fix(rival, 1)}.`);
    });
  }

  // ---- 5 · Constants: how many digits of 1/α? -------------------------------
  function alpha() {
    const host = $("kid-alpha"), A = window.OPH_ALPHA_CALIBRATION;
    if (!host || !A) return;
    const list = [...K.SMALL, 202], truth = A.earth.inverseAlpha;
    const bounds = n => A.byLevel[n].inverseAlphaBounds;
    host.innerHTML = `<h3 class="kid-h">How sharp is each astronomer’s 137?</h3>
      <p class="kid-lead">The number 1/α says how strongly light grabs an electric charge. Humans measure 137.035999177. We built that value into the detectors of every universe. Each astronomer reads it back by comparing two resistances: empty space against a radio wave (${fix(A.earth.vacuumOhms, 0)} ohms) and a quantum Hall chip (${K.num(A.earth.quantumHallOhms, 5)} ohms). Twice the second divided by the first is 1/α.</p>
      <figure class="kid-fig"><div data-kf="funnel"></div>
      <div class="kid-keys"><span><i style="border-radius:3px;width:22px"></i>where 1/α can be, according to this astronomer</span><span><i class="rule" style="border-color:#ab5818"></i>what humans measure</span></div></figure>
      <p class="kid-note">Each dial has one more binary digit than the one before, and each extra digit halves the leftover doubt. We chose the dial sizes: ${list.map(n => A.byLevel[n].bits).join(", ")} digits. So the narrowing shows what a finer instrument buys. The size of the universe plays no part in it.</p>`;
    figure(host.querySelector('[data-kf="funnel"]'), w => {
      const narrow = w < 560, L = narrow ? 44 : 178, R = 18, T = 30, rowH = 30;
      const h1 = T + rowH * list.length + 30, zoomTop = h1 + 54, h = zoomTop + 92;
      const lo = 136, hi = 147, X = v => L + (w - L - R) * (v - lo) / (hi - lo);
      let s = seg(X(truth), T - 12, X(truth), h1 - 26, {stroke: TONE.earth, width: 2, dash: "5 4"});
      s += txt(X(truth) + 6, T - 14, "137.036", {size: 12, weight: 700, fill: TONE.earth});
      list.forEach((n, i) => {
        const y = T + rowH * i + rowH / 2, [a, b] = bounds(n), colour = tone(n);
        s += txt(L - 8, y + 4, narrow ? (n === 202 ? "L202" : "L" + n) : K.name(n), {anchor: "end", size: 12, weight: n === 202 ? 700 : 500, fill: n === 202 ? TONE.big : INK});
        s += `<rect x="${X(a).toFixed(1)}" y="${y - 8}" width="${Math.max(3, X(b) - X(a)).toFixed(1)}" height="16" rx="4" fill="${colour}" opacity="${n === 202 ? 1 : .82}"/>`;
        const label = n === 202 ? "± " + fix((b - a) / 2, 4) : fix(a, 2) + " to " + fix(b, 2);
        const outside = X(b) + 12 + label.length * 6.6 < w - R;
        s += txt(outside ? X(b) + 8 : X(b) - 8, y + 4, label, {anchor: outside ? "start" : "end", size: 12, weight: 600, fill: outside ? colour : "#fff"});
      });
      const ya = h1 - 26;
      s += seg(L, ya, w - R, ya, {stroke: GREY});
      for (let v = 136; v <= 147; v += narrow ? 2 : 1) s += seg(X(v), ya, X(v), ya + 5, {stroke: GREY}) + txt(X(v), ya + 18, String(v), {anchor: "middle", size: 11});
      // The magnifier: Level 202 against the human value.
      const [a2, b2] = bounds(202), zl = 137.0346, zh = 137.0380, Z = v => L + (w - L - R) * (v - zl) / (zh - zl), yz = zoomTop + 34;
      s += `<path d="M${X(truth).toFixed(1)} ${ya + 22}L${L} ${zoomTop - 4}H${w - R}Z" fill="#f4f1fb"/>`;
      s += txt(L, zoomTop - 12, narrow ? "zoom in 3,000 times" : "zoom in about 3,000 times on the Level 202 OPH Universe", {size: 12, weight: 700, fill: TONE.big});
      s += `<rect x="${L}" y="${zoomTop - 2}" width="${w - L - R}" height="74" rx="8" fill="#f4f1fb"/>`;
      s += `<rect x="${Z(a2).toFixed(1)}" y="${yz - 9}" width="${(Z(b2) - Z(a2)).toFixed(1)}" height="18" rx="5" fill="${TONE.big}"/>`;
      s += seg(Z(truth), zoomTop + 4, Z(truth), yz + 20, {stroke: TONE.earth, width: 2.5});
      s += dot(Z(truth), yz, 5, "#fff", {stroke: TONE.earth, width: 2.5});
      s += txt(Z(truth), zoomTop + 68, narrow ? "humans: 137.035999" : "humans: 137.035999177 ± 0.000000021", {anchor: "middle", size: 11.5, weight: 700, fill: TONE.earth});
      s += txt(Z(a2), yz - 14, fix(a2, 4), {anchor: "middle", size: 11, fill: TONE.big}) + txt(Z(b2), yz - 14, fix(b2, 4), {anchor: "middle", size: 11, fill: TONE.big});
      return frame(w, h, s, "Ranges for one over alpha. " + list.map(n => K.name(n) + ": " + fix(bounds(n)[0], n === 202 ? 4 : 2) + " to " + fix(bounds(n)[1], n === 202 ? 4 : 2)).join(". ") + ". Humans measure 137.035999177.");
    });
  }

  // ---- 6 · Age: weigh the universe with four flashes -------------------------
  function weigh() {
    const host = $("kid-weigh"), P = window.OPH_PARALLAX_HISTORY;
    if (!host || !P) return;
    const pct = x => fix(100 * x, 2) + "%";
    const control = P.changedMatter, controlLevels = Object.keys(control).map(Number);
    const stretches = P.finiteDepthControl.map(r => 1 + r.z);
    const baselineMly = P.transverseDistanceBounds202 ? P.transverseDistanceBounds202.echoBaselineLowerMpc * 3.2615638 : null;
    const echoYears = P.byLevel[202].echo.quadratures.gapTicks * K.TICK / K.YEAR;
    host.innerHTML = `<h3 class="kid-h">Can two astronomers weigh a universe with four flashes?</h3>
      <p class="kid-lead">Two astronomers stand apart and point at the same flash. Each writes down an angle. Two angles and the gap between the astronomers make a triangle, and the triangle gives the distance. The colour of the flash tells them how much space stretched while the light was on its way. Four flashes at four distances show how hard matter brakes the expansion. The flashes can all differ in brightness. Nobody needs to know it.</p>
      <figure class="kid-fig"><div data-kf="flashes"></div></figure>
      <div data-kf="board"></div>
      <div class="kf-cards">
        <article><h4>We changed the recipe behind their backs</h4><p>In a second run we built ${controlLevels.map(n => K.name(n)).join(" and ")} with <b>${pct(control[controlLevels[0]].preparedMatter).replace(".00", "")}</b> matter and told the astronomers nothing. Their answer: <b>${[...new Set(controlLevels.map(n => pct(control[n].decodedMatter)))].join(" and ")}</b>, in both. So the number comes out of the flashes.</p></article>
        <article><h4>One echo sets the clock</h4><p>Triangles give distances in units of the gap between the astronomers. To turn them into seconds, one astronomer flashes a light at the other and times the reply. In the Level 202 OPH Universe the two stand ${baselineMly ? fix(baselineMly, 1) + " million light-years" : "millions of light-years"} apart, and the echo takes ${fix(echoYears / 1e6, 1)} million years. Humans cannot run this test. Our usual baseline for triangles is the Earth’s orbit, which reaches stars inside our own galaxy.</p></article>
        <article><h4>What the astronomers still get from us</h4><p>The flashes themselves, light that travels in straight lines through flat expanding space, and angle meters that come calibrated. Matter’s share used to be typed into the kit. For this instrument it is a measurement.</p></article>
      </div>
      <h3 class="kid-h">Does the Level 202 curve fit real galaxy maps?</h3>
      <p class="kid-lead">A telescope in Arizona called DESI has mapped millions of galaxies in our universe. Galaxies bunch slightly at one favourite spacing, a leftover of sound waves in the hot early gas. Astronomers measure how wide that spacing looks across the sky and how deep it looks along the line of sight. The ratio of the two needs no ruler. The Level 202 curve predicts that ratio at six distances.</p>
      <figure class="kid-fig"><div data-kf="shape"></div>
      <div class="kid-keys"><span><i class="earth"></i>DESI in our universe, with its error bar</span><span><i class="rule" style="border-color:#7157bf;border-top-style:solid"></i>forecast of the Level 202 OPH Universe</span></div>
      <figcaption data-kf="shape-note"></figcaption></figure>
      <h4 class="kf-h4">Bring a ruler and the fit gets worse</h4>
      <p class="kf-p" data-kf="ruler-lead"></p>
      <figure class="kid-fig"><div data-kf="ruler"></div><figcaption data-kf="ruler-note"></figcaption></figure>`;
    const part = name => host.querySelector(`[data-kf="${name}"]`);

    figure(part("flashes"), w => {
      const narrow = w < 560, h = narrow ? 270 : 300, base = h - 52, cx = w * (narrow ? .36 : .42), half = narrow ? 46 : 70;
      const ax = cx - half, bx = cx + half, colours = ["#e9b949", "#f08c3a", "#e0533d", "#a3272f"];
      const heights = [.26, .5, .74, .98].map(f => base - (base - 26) * f);
      let s = "";
      heights.forEach((y, i) => {
        s += seg(ax, base, cx, y, {stroke: colours[i], width: 1.6}) + seg(bx, base, cx, y, {stroke: colours[i], width: 1.6});
      });
      heights.forEach((y, i) => {
        s += `<path d="M${cx} ${y - 9}l2.6 6.4 6.9.5-5.3 4.4 1.7 6.7-5.9-3.7-5.9 3.7 1.7-6.7-5.3-4.4 6.9-.5z" fill="${colours[i]}" stroke="#fff" stroke-width="1"/>`;
        s += seg(cx + 13, y, bx + 14, y, {stroke: colours[i], dash: "1 4"});
        s += txt(bx + 20, y + 4, (narrow ? "light stretched × " : "flash " + (i + 1) + " · its light arrives stretched × ") + fix(stretches[i], stretches[i] < 10 ? 2 : 1), {size: 12, fill: colours[i], weight: 600, halo: true});
      });
      s += seg(ax, base, bx, base, {stroke: INK, width: 2.5});
      s += `<path d="M${ax + 16} ${base}A16 16 0 0 0 ${(ax + 9).toFixed(1)} ${base - 14}" fill="none" stroke="${INK}" stroke-width="1.5"/><path d="M${bx - 16} ${base}A16 16 0 0 1 ${(bx - 9).toFixed(1)} ${base - 14}" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
      s += dot(ax, base, 7, TONE.big) + dot(bx, base, 7, TONE.big);
      s += txt(ax, base + 22, "home 0", {anchor: "middle", size: 12, weight: 700, fill: INK}) + txt(bx, base + 22, "home 3", {anchor: "middle", size: 12, weight: 700, fill: INK});
      s += txt(cx, base + 40, "the gap between the two astronomers", {anchor: "middle", size: 11});
      s += txt(ax - 12, base - 6, "angle", {anchor: "end", size: 11}) + txt(bx + 12, base - 6, "angle", {size: 11});
      if (!narrow) {
        const x = ax - 46, o = {anchor: "end", size: 12};
        s += txt(x, heights[3] + 6, "farther away", {...o, size: 12.5, weight: 700, fill: INK}) + txt(x, heights[3] + 23, "thinner triangle", o) + txt(x, heights[3] + 39, "redder light", o);
        s += txt(x, heights[0] - 22, "closer", {...o, size: 12.5, weight: 700, fill: INK}) + txt(x, heights[0] - 5, "wider triangle", o) + txt(x, heights[0] + 11, "colour hardly changed", o);
      }
      return frame(w, h, s, "Two astronomers at home 0 and home 3 point at four flashes. A farther flash makes a thinner triangle and arrives with its light stretched more. The picture is a sketch and is not to scale.");
    });

    const ticks = (seconds, digits) => fix(seconds / K.TICK, digits);
    K.board(part("board"), {
      columns: [
        {label: "Matter’s share of everything", short: "Matter", hint: "from four triangles and four colours", cell: n => {
          if (n === "earth") return {html: fix(100 * P.earth.matterFraction, 1) + " ± " + fix(100 * P.earth.matterSigma, 1) + "%", sub: "from the microwave sky (Planck satellite)"};
          const [a, b] = P.byLevel[n].cosmologyFromFourSources;
          return {html: pct((a + b) / 2), sub: "between " + fix(100 * a, 4) + " and " + fix(100 * b, 4) + "%"};
        }},
        {label: "Age from one light echo", short: "Age", hint: "home 0 flashes at home 3 and times the reply", cell: n => {
          if (n === "earth") return {html: fix(P.earth.ageGyr, 3) + " ± " + fix(P.earth.ageSigmaGyr, 3) + " billion years", sub: "from the microwave sky (Planck satellite)"};
          const e = P.byLevel[n].echo, [a, b] = e.quadratures.ageSeconds, [c, d] = e.oneSixtyFourth.ageSeconds;
          if (n === 202) return {html: fix(a / K.YEAR / 1e9, 4) + " to " + fix(b / K.YEAR / 1e9, 4) + " billion years", sub: "the coarse display gives the same range"};
          return {html: ticks(a, 3) + " to " + ticks(b, 3) + " ticks", sub: "with the clock’s two fine hands. The 1/64-tick display alone: " + (c ? ticks(c, 0) + " to " + ticks(d, 0) + " ticks" : "anything up to " + ticks(d, 0) + " ticks")};
        }},
        {label: "How long the echo took", short: "Echo", hint: "there and back between the two astronomers", cell: n => {
          if (n === "earth") return {html: "no echo", sub: "it would need a friend with a mirror in another galaxy"};
          const g = P.byLevel[n].echo.quadratures.gapTicks;
          return n === 202 ? {html: fix(g * K.TICK / K.YEAR / 1e6, 2) + " million years"} : {html: fix(g, 4) + " ticks", sub: g < 1 / 64 ? "shorter than one step of the 1/64-tick display" : ""};
        }}
      ],
      gap: "Same flashes, shrunk to each universe · 194 doublings separate Level 8 from Level 202",
      note: `Each astronomer triangulated ${P.byLevel[7].triangulatedSources} flashes and received ${P.byLevel[7].receivedPackets} signed messages. Four of the flashes are enough for the matter share. The baby universes get the same arrangement of flashes at their own size, so they return the same share. Their ages differ because their clocks and distances do.`
    });

    const rows = P.desi202.shapeRatios.map(r => {
      const model = (r.predicted[0] + r.predicted[1]) / 2, sigma = (r.earthOneSigma[1] - r.earthOneSigma[0]) / 2;
      return {z: r.z, value: 100 * (r.earth / model - 1), err: 100 * sigma / model, pull: (r.earth - model) / sigma};
    });
    const lookback = z => E.ageGyr * (1 - wait(0, 1 / (1 + z), mFull) / wholeHistory);
    figure(part("shape"), w => {
      const narrow = w < 560, h = 250, L = 48, R = 14, T = 16, B = 54, top = 9;
      const X = i => L + (w - L - R) * (i + .5) / rows.length, Y = v => T + (h - T - B) * (1 - (v + top) / (2 * top));
      let s = "";
      for (const v of [-8, -4, 4, 8]) s += seg(L, Y(v), w - R, Y(v), {stroke: "#eef2f5"}) + txt(L - 6, Y(v) + 4, signed(v, 0) + "%", {anchor: "end", size: 11});
      s += seg(L, Y(0), w - R, Y(0), {stroke: TONE.big, width: 2.5}) + txt(L - 6, Y(0) + 4, "0", {anchor: "end", size: 11, weight: 700, fill: TONE.big});
      rows.forEach((r, i) => {
        const x = X(i);
        s += seg(x, Y(r.value - r.err), x, Y(r.value + r.err), {stroke: TONE.earth, width: 2.5});
        s += seg(x - 6, Y(r.value - r.err), x + 6, Y(r.value - r.err), {stroke: TONE.earth, width: 2.5}) + seg(x - 6, Y(r.value + r.err), x + 6, Y(r.value + r.err), {stroke: TONE.earth, width: 2.5});
        s += dot(x, Y(r.value), 5.5, TONE.earth, {stroke: "#fff", width: 1.5});
        s += txt(x, h - B + 20, fix(lookback(r.z), 1), {anchor: "middle", size: 12, weight: 700, fill: INK});
      });
      s += txt(L + (w - L - R) / 2, h - 8, narrow ? "billion years the light travelled" : "how long the galaxies’ light travelled to us, in billions of years", {anchor: "middle", size: 11.5});
      return frame(w, h, s, "Six DESI measurements as a percentage above or below the forecast of the Level 202 OPH Universe: " + rows.map(r => signed(r.value, 1) + " percent, error bar " + fix(r.err, 1)).join("; ") + ".");
    });
    const inside = rows.filter(r => Math.abs(r.pull) <= 1).length, within2 = rows.filter(r => Math.abs(r.pull) <= 2).length;
    part("shape-note").innerHTML = `Zero means the galaxy map agrees with the forecast. ${inside} of the ${rows.length} error bars reach the purple line, and ${within2 === rows.length ? "all " + rows.length : within2} stay within two bar lengths. Score: ${fix(P.desi202.shapeChiSquare, 1)}, where ${P.desi202.shapeDof} is typical for ${P.desi202.shapeDof} fair measurements. A pass. <a href="${P.earth.desiSource}">DESI results ↗</a>`;

    const A = P.desi202.absoluteRuler;
    const pulls = A.prediction.map((p, i) => ({label: A.labels[i], z: A.redshifts[i], pull: -A.signedResidualSigma[i], pct: 100 * (A.observation[i] / p - 1)}));
    const ruler = A.rdragMpc, short = pulls.filter(p => p.pull < -1.4);
    part("ruler-lead").innerHTML = `The Level 202 astronomers work out the length of that favourite spacing from four measurements of their own: ${fix(ruler, 1)} megaparsecs, about ${Math.round(ruler * 3.2615638)} million light-years. With a ruler, DESI’s thirteen distances can be compared one by one. <a href="#kid-ruler">How they get the ruler →</a>`;
    figure(part("ruler"), w => {
      const h = 148, L = 16, R = 16, y = 62, X = v => L + (w - L - R) * (v + 3.2) / 6.4;
      let s = `<rect x="${X(-1).toFixed(1)}" y="${y - 34}" width="${(X(1) - X(-1)).toFixed(1)}" height="68" fill="#f1eefb"/>`;
      s += seg(L, y, w - R, y, {stroke: GREY}) + seg(X(0), y - 40, X(0), y + 40, {stroke: TONE.big, width: 2.5});
      for (let v = -3; v <= 3; v++) s += seg(X(v), y + 34, X(v), y + 39, {stroke: GREY}) + txt(X(v), y + 53, v ? signed(v, 0) : "0", {anchor: "middle", size: 11});
      // Dots that would overlap are stacked.
      const stacks = {};
      [...pulls].sort((a, b) => a.pull - b.pull).forEach(p => {
        const key = Math.round(X(p.pull) / 13), level = stacks[key] = (stacks[key] || 0) + 1;
        const dy = (level % 2 ? 1 : -1) * Math.floor(level / 2) * 13;
        s += dot(X(p.pull), y + dy, 6, TONE.earth, {stroke: "#fff", width: 1.5});
      });
      s += txt(X(-3.2) + 2, y - 44, "shorter than the forecast", {size: 11.5, fill: TONE.earth, weight: 600});
      s += txt(X(3.2) - 2, y - 44, "longer", {anchor: "end", size: 11.5, fill: TONE.earth, weight: 600});
      s += txt(w / 2, h - 4, "distance from the forecast, in error bars", {anchor: "middle", size: 11});
      return frame(w, h, s, "Thirteen DESI distances against the forecast of the Level 202 OPH Universe, in error bars: " + pulls.map(p => signed(p.pull, 1)).join(", ") + ".");
    });
    part("ruler-note").innerHTML = `Each dot is one DESI distance. The shaded band is one error bar wide on each side. ${short.length} of the thirteen sit more than 1.4 error bars on the short side. Those measurements come out ${fix(Math.min(...short.map(p => -p.pct)), 0)} to ${fix(Math.max(...short.map(p => -p.pct)), 0)}% smaller in our universe than the Level 202 curve says. Score: ${fix(A.fixedRulerChiSquare, 1)}, where ${A.fixedRulerDof} is typical. A ruler ${fix(100 * (1 / A.bestOneScale - 1), 1)}% longer would bring it to ${fix(A.oneScaleChiSquare, 1)} for ${A.oneScaleDof}. <b>This is a place where the Level 202 OPH Universe and ours differ.</b> Human astronomers know the puzzle: inside the standard model, their galaxy maps and their microwave sky disagree by about this much. One idea is that dark energy changes over time. If that holds up, the kit we handed over is missing a piece.`;
  }

  // ---- 7 · Sky: three more tests of the old light -----------------------------
  // Earth points with error bars against marks of the Level 202 OPH Universe.
  function errorChart(w, rows, o) {
    const narrow = w < 420, h = o.h || 230, L = o.left || 50, R = 12, T = 14, B = o.bottom || 46;
    const values = rows.flatMap(r => [r.earth - r.sigma, r.earth + r.sigma, r.model]);
    let lo = o.min ?? Math.min(...values), hi = o.max ?? Math.max(...values);
    if (o.min === undefined) { const pad = (hi - lo) * .1; lo -= pad; hi += pad; }
    const X = i => L + (w - L - R) * (i + .5) / rows.length, Y = v => T + (h - T - B) * (1 - (v - lo) / (hi - lo));
    const step = niceStep(hi - lo, 4);
    let s = "";
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step)
      s += seg(L, Y(v), w - R, Y(v), {stroke: Math.abs(v) < 1e-9 ? GREY : "#eef2f5"}) + txt(L - 6, Y(v) + 4, o.tick ? o.tick(v) : fix(v, step < 1 ? 1 : 0), {anchor: "end", size: 11});
    if (o.band) s += `<rect x="${L}" y="${Y(o.band[1]).toFixed(1)}" width="${w - L - R}" height="${(Y(o.band[0]) - Y(o.band[1])).toFixed(1)}" fill="#fbf1e4"/>` + seg(L, Y(0), w - R, Y(0), {stroke: TONE.earth, width: 1.5});
    if (o.curve) s += path(rows.map((r, i) => [X(i), Y(r.model)]), {stroke: TONE.big, width: 2.5});
    rows.forEach((r, i) => {
      const x = X(i);
      if (!o.band) {
        s += seg(x, Y(r.earth - r.sigma), x, Y(r.earth + r.sigma), {stroke: TONE.earth, width: 2.2});
        s += dot(x, Y(r.earth), 4.5, TONE.earth, {stroke: "#fff", width: 1.2});
      }
      if (!o.curve) s += o.band ? dot(x, Y(r.model), 5.5, TONE.big, {stroke: "#fff", width: 1.5}) : seg(x - 9, Y(r.model), x + 9, Y(r.model), {stroke: TONE.big, width: 3.2, cap: true});
      if (r.mark) s += txt(x, h - B + 30, r.mark, {anchor: "middle", size: 13, fill: r.markColour || MUTED, weight: 700});
      if (r.label && !(narrow && o.thin && i % 2)) s += txt(x, h - B + 15, r.label, {anchor: "middle", size: 10.5});
    });
    for (const g of o.groups || []) {
      const y = h - B + 26;
      s += seg(X(g.from) - 16, y, X(g.to) + 16, y, {stroke: GREY, width: 1.5});
      s += txt((X(g.from) + X(g.to)) / 2, y + 15, narrow && g.short ? g.short : g.label, {anchor: "middle", size: 11, weight: 600, fill: INK});
    }
    if (o.axis) s += txt(L + (w - L - R) / 2, h - 4, o.axis, {anchor: "middle", size: 11});
    return frame(w, h, s, o.alt);
  }

  function skyTests() {
    const host = $("kid-sky-tests"), S = window.OPH_ACOUSTIC_SOURCE, Q = window.OPH_POLARIMETER, G = window.OPH_LENS_SURVEY;
    if (!host || !S || !Q || !G) return;
    const bands = S.scalarSource.bandRows, kept = bands.filter(b => b.referenceOverride);
    const sigmaOf = b => b.referenceOverride ? Math.abs((b.theory - b.earth) / b.singleRemovalSigma) : Math.abs((b.theory - b.earth) / b.residualSigma);
    const levels = "Levels " + K.SMALL.join(", ") + " and 202";
    const pol = Q.byLevel[202];
    host.innerHTML = `<h3 class="kid-h">Three harder tests of the old light</h3>
      <p class="kid-lead">A sky map holds more than temperatures. Astronomers also check how the hot gas rang like a bell, which way the light wiggles, and how gravity bent it on the way. Orange marks our universe, purple the Level 202 OPH Universe.</p>
      <div class="kf-tests">
      <article><h4>1 · Eight knobs come off the camera</h4>
        <p>The sky camera used to have eleven knobs, one for each size of patch, and we set every one by hand. A single recipe for how sound travelled through the hot early gas replaces ${S.scalarSource.referencePowersRemoved} of them. The purple curve is that recipe.</p>
        <figure class="kid-fig"><div data-kf="hill"></div><figcaption>Taller means the sky is patchier at that patch size. <b>✓</b> the sound recipe sets this band · <b>●</b> a hand-set knob remains. At those ${kept.length} bands the recipe alone misses by ${kept.map(b => fix(Math.abs(b.singleRemovalSigma), 1)).join(", ")} error bars.</figcaption></figure></article>
      <article><h4>2 · Which way does the light wiggle?</h4>
        <p>Light can wiggle up and down or side to side. Sunglasses that cut glare use this. The old light of the sky is slightly lined up, in a pattern tied to the hot and cold patches. Six readings of that pattern, each shown as its distance from the Planck satellite’s value.</p>
        <figure class="kid-fig"><div data-kf="wiggle"></div><figcaption>Inside the shaded band means closer than Planck’s own error bar. The astronomer first learns its filter from two flashes and predicts a third: ${K.num(pol.thirdChecksPassed, 7)} of ${K.num(pol.skyPointings, 7)} forecasts right, in ${levels}.</figcaption></figure></article>
      <article><h4>3 · How much did gravity bend it?</h4>
        <p>Matter between us and the old light works like a wobbly lens. It shifts each patch of the sky by about ${fix(G.byLevel[202].deflectionRmsArcmin, 1)} arcminutes, a thirteenth of the full Moon’s width. Nine readings of the lens strength, from broad blobs on the left to fine ones on the right.</p>
        <figure class="kid-fig"><div data-kf="lens"></div><figcaption>Higher means a stronger lens. Score: ${fix(G.jointLensChi2, 1)}, where ${G.lensBands.length} is typical for ${G.lensBands.length} fair measurements. The astronomer reads the lens from the changed shapes of marks behind it. ${levels} get the same ${fix(G.byLevel[202].deflectionRmsArcmin, 2)} arcminutes.</figcaption></figure></article>
      </div>
      <p class="kid-note">The baby universes carry the same sky pattern as Level 202, shrunk to their size and heated to their temperature, so these three charts look the same at every level. All three tests lean on kit pieces: the sound recipe, the expansion curve and calibrated instruments. <a href="${S.earth.planckTable}">Planck measurements ↗</a> · <a href="${Q.earth.url}">polarization ↗</a> · <a href="${G.earth.url}">lensing ↗</a></p>`;
    const part = name => host.querySelector(`[data-kf="${name}"]`);
    figure(part("hill"), w => errorChart(w, bands.map(b => ({
      earth: b.earth, sigma: sigmaOf(b), model: b.theory, label: fix(360 / (b.lo + b.hi), 1) + "°",
      mark: b.referenceOverride ? "●" : "✓", markColour: b.referenceOverride ? GREY : TONE.big
    })), {curve: true, min: 0, max: 6400, h: 250, bottom: 62, thin: true, tick: v => K.num(v, 4), axis: "size of the patches on the sky",
      alt: "Eleven bands of sky patchiness. Planck values in our universe and the curve of the sound recipe: " + bands.map(b => Math.round(b.earth) + " against " + Math.round(b.theory)).join(", ") + "."}));
    const windows = Q.windows.map(r => ({earth: 0, sigma: 1, model: (r.measured - r.earth) / r.earthSigma, label: r.lo < 200 ? "wide" : r.lo < 350 ? "mid" : "fine"}));
    figure(part("wiggle"), w => errorChart(w, windows, {band: [-1, 1], min: -3, max: 3, tick: v => v ? signed(v, 0) : "0", axis: "distance from Planck’s value, in error bars", left: 34, bottom: 74,
      groups: [{from: 0, to: 2, label: "tied to hot and cold patches", short: "with hot and cold"}, {from: 3, to: 5, label: "the wiggle pattern alone", short: "wiggle alone"}],
      alt: "Six polarization readings of the Level 202 OPH Universe, as distance from Planck’s value in error bars: " + windows.map(r => signed(r.model, 2)).join(", ") + "."}));
    figure(part("lens"), w => errorChart(w, G.lensBands.map(r => ({earth: r.earth * 1e7, sigma: r.earthSigma * 1e7, model: r.measured * 1e7})), {min: 0, max: 1.7, tick: v => fix(v, 1), axis: "broad blobs → fine blobs", left: 34,
      alt: "Nine lens readings. Planck in our universe against the Level 202 OPH Universe, times ten to the seven: " + G.lensBands.map(r => fix(r.earth * 1e7, 2) + " against " + fix(r.measured * 1e7, 2)).join(", ") + "."}));
  }

  // ---- 8 · Start: what has come out of the kit --------------------------------
  function swaps() {
    const host = $("kit-swaps");
    if (!host) return;
    const items = [
      ["How much matter there is", "typed in as 31.53%", "Two astronomers triangulate four flashes and compare their colours.", "#kid-weigh", "See the four flashes"],
      ["How much light and how many neutrinos", "typed in for the weighing", "Four measured distances pin down the matter while both of these stay unknown.", "#kid-weigh", "See the four flashes"],
      ["Lamps of equal brightness", "needed to judge distance", "A triangle gives the distance, whatever the brightness of the flash.", "#kid-weigh", "See the triangles"],
      ["One signal colour through all of history", "a lamp that never changes its colour", "Each flash reports the colour it sent. The receiver compares that with the colour that arrived.", "#kid-weigh", "See the four flashes"],
      ["A clock that ran steadily through two long waits", "needed for the age", "One late echo between two astronomers, timed on the first astronomer’s own clock.", "#kid-weigh", "See the echo"],
      ["A perfectly round mark behind the lens", "needed to see how gravity bends light", "A mark of unknown shape, turned three times. The fourth view checks the forecast.", "#kid-sky-tests", "See the lens test"],
      ["A lens map drawn on its own", "separate from the matter", "The lens is computed from the same clumps of matter the astronomers survey along the line of sight.", "#kid-sky-tests", "See the lens test"],
      ["Eight hand-set knobs on the sky camera", "one per patch size", "One recipe for how sound travelled through the hot early gas.", "#kid-sky-tests", "See the eleven bands"],
      ["How many atoms there are", "typed into the sound recipe as 0.02237", "A beam of light through a column of gas. Count what goes missing.", "#kid-ruler", "See the fog test"],
      ["How hot the sky is", "typed into the sound recipe as 2.72548 K", "The glow of the sky in one colour, counted on a calibrated detector.", "#kid-ruler", "See the four measurements"],
      ["How fast space grows today", "typed into the sound recipe as 67.36", "One timed echo between two astronomers and the angles of their triangles.", "#kid-ruler", "See the four measurements"],
      ["The expansion recipe inside the echo ranger", "needed to turn an echo into a distance", "Four colours and one wait bracket the distance between the two astronomers.", "#kid-bubble", "See the gap between them"],
      ["Rings that are as deep as they are wide", "assumed by the reader of the galaxy map", "Width and depth are measured separately.", "#kid-bubble", "See the round-ring test"],
      ["A galaxy map that wraps around", "the far edge was joined to the near edge", "An open continuation that leaves every older record as it was.", "#kid-slice", "See behind the last page"],
      ["Our matter recipe inside the forecaster", "needed to predict a reading", "The forecaster learns from the readings in its own notebook.", "#kid-slice", "See the promise"]
    ];
    host.innerHTML = `<h2 class="kid-h">What has come out of the kit so far</h2>
      <p class="kid-lead">The plan is to take kit pieces away and see whether the astronomers can replace them with a measurement of their own. Each card is one such swap, tested on one instrument.</p>
      <div class="kf-swaps">${items.map(([what, before, after, link, word]) => `<article><h4>${what}</h4><p class="was"><span>Before</span>${before}</p><p class="is"><span>Swapped for</span>${after}</p><a href="${link}">${word} →</a></article>`).join("")}</div>
      <p class="kid-note">The swaps are alternatives for one instrument at a time, so the cards do not add up to a smaller kit. Most of them read back a number that we typed in, with an instrument instead of a lookup. Every one of them leans on pieces that remain: flat expanding space, light that travels in straight lines, calibrated meters and clocks. The redshift at which the old light set out is computed from a recipe for how atoms form, and that recipe is in the kit too.</p>`;
  }

  // ---- 9 · Start: Level 202 against our universe ------------------------------
  function scoreCard() {
    const host = $("kid-score");
    if (!host) return;
    const P = window.OPH_PARALLAX_HISTORY, S = window.OPH_ACOUSTIC_SOURCE, Q = window.OPH_POLARIMETER, G = window.OPH_LENS_SURVEY,
      A = window.OPH_ALPHA_CALIBRATION, B = window.OPH_BORN_SLITS, R = window.OPH_SI_RULER, N = window.OPH_SI_GRAVITY, U = window.OPH_ACOUSTIC_RULER, D = window.OPH_RADIAL_RULER;
    const big = M.byLevel[202], GLY = 3.2615638;
    // A dot on a track of error bars. The shaded band is one error bar each way.
    const gauge = pull => {
      const x = 66 + 22 * Math.max(-2.9, Math.min(2.9, pull));
      return `<svg class="kf-gauge" viewBox="0 0 132 22" width="132" height="22" role="img" aria-label="${Math.abs(pull).toFixed(2)} error bars ${pull < 0 ? "below" : "above"} the human value">
        <rect x="44" y="4" width="44" height="14" rx="3" fill="#fbead6"/><line x1="2" y1="11" x2="130" y2="11" stroke="#c9d5dd"/>
        <line x1="66" y1="2" x2="66" y2="20" stroke="${TONE.earth}" stroke-width="2"/><circle cx="${x.toFixed(1)}" cy="11" r="5" fill="${TONE.big}" stroke="#fff" stroke-width="1.5"/></svg>
        <small>${Math.abs(pull) < .005 ? "the same" : Math.abs(pull).toFixed(2) + " error bars apart"}</small>`;
    };
    const chip = (text, ok) => `<span class="kb-chip${ok ? "" : " no"}">${text}</span>`;
    const rows = {typed: [], kit: [], check: []};
    const add = (group, q, sub, mine, ours, how, link) => rows[group].push({q, sub, mine, ours, how, link});
    add("typed", "Sky temperature today", "", fix(big.temperatureK, 5) + " K", fix(E.temperatureK, 5) + " ± " + E.temperatureErrorK + " K", gauge((big.temperatureK - E.temperatureK) / E.temperatureErrorK), "#sky");
    if (P) add("typed", "Matter’s share of everything", "the astronomers read it back from four flashes", fix(50 * (P.byLevel[202].cosmologyFromFourSources[0] + P.byLevel[202].cosmologyFromFourSources[1]), 2) + "%",
      fix(100 * P.earth.matterFraction, 1) + " ± " + fix(100 * P.earth.matterSigma, 1) + "%", gauge(((P.byLevel[202].cosmologyFromFourSources[0] + P.byLevel[202].cosmologyFromFourSources[1]) / 2 - P.earth.matterFraction) / P.earth.matterSigma), "#kid-weigh");
    if (P) add("typed", "How fast space grows today", "we chose the size of a triangle to hit this", C.h0KmPerSecondPerMpc + " km/s per megaparsec", P.earth.h0KmSecMpc + " ± " + P.earth.h0SigmaKmSecMpc + " km/s per megaparsec", gauge((C.h0KmPerSecondPerMpc - P.earth.h0KmSecMpc) / P.earth.h0SigmaKmSecMpc), "#level-202");
    if (U) { const [lo, hi] = U.byLevel[202].baryonFromEightfold99;
      add("typed", "Number of atoms", "read back with a beam of light through gas", fix(lo, 6) + " to " + fix(hi, 6), U.earth.omegaB + " ± " + U.earth.omegaBSigma, gauge(((lo + hi) / 2 - U.earth.omegaB) / U.earth.omegaBSigma), "#kid-ruler"); }
    if (A) add("typed", "1/α, the strength of electric forces", "read back on a 24-digit dial", fix(A.byLevel[202].inverseAlphaBounds[0], 4) + " to " + fix(A.byLevel[202].inverseAlphaBounds[1], 4), String(A.earth.inverseAlpha), chip("human value inside the range", true), "#kid-alpha");
    if (R) add("typed", "Speed of light", "read back with a ruler and a timer", K.num(R.byLevel[202].fixedCell.fittedCInterval[0] / 1e3, 6) + " to " + K.num(R.byLevel[202].fixedCell.fittedCInterval[1] / 1e3, 6) + " km/s", K.num(R.cSI / 1e3, 9) + " km/s", chip("human value inside the range", true), "#constants");
    if (N) add("typed", "Strength of gravity, G", "read back on a laboratory bench", K.sci(N.byLevel[202].bench.fixedCell.interval[0], 4) + " to " + K.sci(N.byLevel[202].bench.fixedCell.interval[1], 4), K.sci(N.earth.value, 5), chip("human value inside the range", true), "#constants");
    if (B) add("typed", "The rule for quantum clicks", "hits in the brightest strip, out of 384", B.byLevel[202].policies.equal.tests.quartic.observed + " hits, where the square rule expects 128 ± 9", "the square rule holds to 1 part in 100", chip("square rule in both", true), "#kid-slit-rule");
    if (S) {
      const f = S.massiveFollowup202, e = S.earth;
      add("kit", "Age", "", fix(f.ageGyr, 4) + " billion years", fix(e.ageGyr[0], 3) + " ± " + e.ageGyr[1] + " billion years", gauge(f.residualSigma.ageGyr), "#history");
      add("kit", "Stretch of the old light", "the redshift at which the sky turned clear", fix(f.redshift, 2), e.redshift[0] + " ± " + e.redshift[1], gauge(f.residualSigma.redshift), "#kid-sky-thermo");
      add("kit", "Distance to where the old light set out", "", fix(f.distanceGpc * GLY, 2) + " billion light-years", fix(e.distanceGpc[0] * GLY, 2) + " ± " + fix(e.distanceGpc[1] * GLY, 2) + " billion light-years", gauge(f.residualSigma.distanceGpc), "#history");
      add("kit", "Size of the sound ripples on the sky", "the angle astronomers call θ", fix(f.theta100 / 100 * 180 / Math.PI, 4) + "°", fix(e.theta100[0] / 100 * 180 / Math.PI, 4) + " ± " + fix(e.theta100[1] / 100 * 180 / Math.PI, 4) + "°", gauge(f.residualSigma.theta100), "#kid-sky-tests");
    }
    if (U) add("kit", "Length of the sound ruler", "worked out from four numbers the astronomers measured", fix(U.earlyDragMpc * GLY, 1) + " million light-years", fix(U.earth.dragMpc * GLY, 1) + " ± " + fix(U.earth.dragSigmaMpc * GLY, 1) + " million light-years", gauge((U.earlyDragMpc - U.earth.dragMpc) / U.earth.dragSigmaMpc), "#kid-ruler");
    add("kit", "Dark share of all matter", "from the light meter and the clock", fix(big.ordinaryComparison.darkOfMatterPercent, 1) + "%", "84.4% in the Planck fit", chip("the same", true), "#gravity");
    if (Q) { const worst = Math.max(...Q.windows.map(r => Math.abs(r.measured - r.earth) / r.earthSigma));
      add("kit", "Which way the old light wiggles", "six readings of the sky’s polarization", "largest gap " + fix(worst, 1) + " error bars", "Planck satellite", chip("pass", true), "#kid-sky-tests"); }
    if (G) add("kit", "How gravity bent the old light", "nine readings of the lens", "score " + fix(G.jointLensChi2, 1) + ", where " + G.lensBands.length + " is typical", "Planck satellite", chip("pass", true), "#kid-sky-tests");
    if (P) {
      add("check", "Shape of the galaxy pattern", "six ratios that need no ruler", "score " + fix(P.desi202.shapeChiSquare, 1) + ", where " + P.desi202.shapeDof + " is typical", "DESI galaxy maps", chip("pass", true), "#kid-weigh");
      add("check", "Galaxy distances measured with the sound ruler", "thirteen distances", "score " + fix(P.desi202.absoluteRuler.fixedRulerChiSquare, 1) + ", where " + P.desi202.absoluteRuler.fixedRulerDof + " is typical", "DESI galaxy maps", chip("differs by 1 to 4%", false), "#kid-weigh");
    }
    if (D) {
      const own = D.level202.measuredTemplate, ours = D.ourUniverse;
      add("check", "Is the galaxy ring round?", "depth against width at one distance", fix(own.observableRatio68WithGeometryEnvelope[0], 3) + " to " + fix(own.observableRatio68WithGeometryEnvelope[1], 3), fix(ours.ratio68[0], 3) + " to " + fix(ours.ratio68[1], 3), chip("ranges overlap", true), "#kid-bubble");
      add("check", "Size of that ring on the sky", "two of the thirteen distances, measured by the astronomers themselves", fix(own.predictedMean[0], 2) + " and " + fix(own.predictedMean[1], 2), fix(ours.values[0], 2) + " ± " + fix(ours.marginalErrors[0], 2) + " and " + fix(ours.values[1], 2) + " ± " + fix(ours.marginalErrors[1], 2), chip("differs by 2 to 3%", false), "#kid-bubble");
    }
    const group = (key, title, text) => rows[key].length ? `<section class="kf-score-group ${key}"><header><h4>${title}</h4><p>${text}</p></header>
      <div class="kf-score-head" aria-hidden="true"><span>Measurement</span><span>Level 202 OPH Universe</span><span>Our universe</span><span>How far apart</span></div>
      ${rows[key].map(r => `<a class="kf-score-row" href="${r.link}"><span class="q"><b>${r.q}</b>${r.sub ? `<small>${r.sub}</small>` : ""}</span><span class="v big"><i>Level 202</i>${r.mine}</span><span class="v earth"><i>Ours</i>${r.ours}</span><span class="g">${r.how}</span></a>`).join("")}</section>` : "";
    host.innerHTML = `<h2 class="kid-h">Level 202 against our universe: the score card</h2>
      <p class="kid-lead">If our universe runs on a Level 202 screen, an astronomer there should measure what we measure. Here is the list so far. It is sorted by where the Level 202 number comes from, because a match that we typed in proves little.</p>
      ${group("typed", "We typed these in", "These numbers are in the kit. A match shows only that the astronomers can read them back with their own instruments.")}
      ${group("kit", "These follow from the kit", "Nobody typed these in. They come out when the astronomers measure and calculate with the kit. The kit copies the Planck satellite’s best fit, so a match with Planck shows that the pieces fit together.")}
      ${group("check", "Checked against data the kit never saw", "The DESI galaxy maps came out years after the Planck fit that the kit copies. These are the fair tests. We ran them after DESI published, so they are checks after the fact.")}
      <p class="kid-note">The shaded band of a gauge is one error bar of the human measurement on each side. A purple dot inside the band is closer than humans can measure. Each time a kit piece is replaced by a measurement, a row moves towards the last group. <a href="#kit-swaps">See what has come out of the kit.</a></p>`;
  }

  // ---- 10 · Start: a row of jumps for a long page ------------------------------
  function jumps() {
    const first = $("quick-view");
    if (!first || document.querySelector(".kf-jump")) return;
    const stops = [["quick-view", "Seven universes"], ["kid-questions", "Ten questions"], ["why-small", "Why baby universes?"], ["level-202", "Why Level 202?"],
      ["kid-score", "The score card"], ["kit", "What we handed over"], ["kit-swaps", "What has come out"], ["kid-words", "Words"]].filter(([id]) => $(id));
    first.insertAdjacentHTML("beforebegin", `<nav class="kf-jump" aria-label="On this page"><span>On this page</span>${stops.map(([id, label]) => `<a href="#${id}">${label}</a>`).join("")}</nav>`);
  }

  // ---- 11 · Start: words you will meet -----------------------------------------
  function words() {
    const host = $("kid-words");
    if (!host) return;
    const blink = .1 / K.TICK;
    const list = [
      ["Holographic screen", "A sphere covered in triangles. Everything that happens in a universe is written on it, the way a flat hologram holds a picture with depth."],
      ["Home", "One triangle of the screen. It keeps a notebook and swaps pages with its three neighbours."],
      ["Level", "How finely the sphere is cut into triangles. One level up means four times as many triangles and a universe twice as wide."],
      ["Observer", "Anyone who keeps records and compares them with others. On this site it is usually an astronomer at home 0."],
      ["Late observer", "An observer who looks at a screen that has finished repairing. Humans are late observers of our universe."],
      ["Tick", `One step of an observer’s clock. We set it to one Planck time, ${K.sci(K.TICK, 3)} seconds. A blink of your eye lasts about ${K.sci(blink, 1)} ticks.`],
      ["The kit", "The physics we hand the astronomers so that they can do astronomy at all: Einstein’s expanding space, a hot early sky, quantum detectors and clocks."],
      ["Error bar", "How unsure a measurement is. Two results that differ by an error bar or two agree."],
      ["Redshift", "How much the waves of light were stretched on their way. Redshift 1 means twice as long, redshift 1,090 means 1,091 times as long."],
      ["Dark matter", "Matter that light passes straight through. Astronomers infer it from its gravity."],
      ["Dark energy", "Whatever makes the growth of space speed up. In the standard recipe it is written Λ."],
      ["ΛCDM", "The standard recipe for our universe: ordinary matter, cold dark matter (CDM) and dark energy (Λ), in Einstein’s expanding space."],
      ["Born rule", "The rule that turns a quantum wave into odds: take the height of the wave and square it."],
      ["Megaparsec", "A distance of 3.26 million light-years. Astronomers use it for the gaps between galaxies."]
    ];
    host.innerHTML = `<details class="dive" data-current><summary>Words you will meet</summary><div class="dive-body"><dl class="kf-words">${list.map(([w, t]) => `<div><dt>${w}</dt><dd>${t}</dd></div>`).join("")}</dl></div></details>`;    const open = () => { if (location.hash === "#kid-words") host.querySelector("details").open = true; };
    window.addEventListener("hashchange", open);
    open();
  }

  // How long light from redshift z travelled, in billions of years, on the
  // curve of the kit.
  const lookbackGyr = z => E.ageGyr * (1 - wait(0, 1 / (1 + z), mFull) / wholeHistory);

  // The drawing helpers, for the exhibits in kid_maps.js.
  window.KidFig = {TONE, INK, MUTED, LINE, GREY, tone, picked, fix, signed, pow10, sciText, txt, seg, dot, path, frame, anchorFor,
    figure, niceStep, the, shortName, chooser, selection, lookbackGyr};

  const start = () => { for (const f of [ageHow, weigh, brake, thermometer, skyTests, slitRule, alpha, scoreCard, swaps, words, jumps]) { try { f(); } catch (error) { console.error(error); } } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
