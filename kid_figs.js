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
  const wait = (a, b, m, radiation = rRad) => simpson(x => x / Math.sqrt(x ** 4 + m * x + radiation), a, b);
  const wholeHistory = wait(0, 1, mFull);
  const earthWait = (a, b) => wait(a, b, E.omegaM / E.omegaLambda, E.omegaR / E.omegaLambda);
  const earthHistory = earthWait(0, 1);

  function clock(n) {
    if (n === "earth") {
      const total = E.ageSeconds;
      return {train: total * earthWait(.5, .8) / earthHistory, test: total * earthWait(.8, 1) / earthHistory, age: total, model: true};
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
      <p class="kid-box"><b>Short answer.</b> Time two waits, draw a growth curve through them and run the curve backwards. Only the waits are measured.</p>
      <p class="kid-lead">Ada, the scientist at home 0, showed up late to her own universe, as humans did to ours. Her first clock reading falls at the moment when, in the lab’s growth curve, all distances were half of today’s. Two waits are timed from there: from half size to 80%, and from 80% to today. The colour of a distant light signal marks the three moments. The colour is what gets measured. In the scientist’s picture, light on its way stretches along with space, so its colour shows how far the growth has got: from half size to 80% the waves grow 1.6 times longer, and by today they have doubled. A companion at home 1, a nearby home, holds the stopwatch, and the sharing rule carries both readings to Ada as notes.</p>
      <p class="kid-lead">The first wait sets the pace of Einstein’s growth curve. The second wait is a check: the curve has to predict it. Nobody watched the stretch before the first reading. The curve fills it in.</p>
      <div data-kf="pick"></div>
      <figure class="kid-fig"><div data-kf="curve"></div>
      <div class="kid-keys"><span><i class="rule"></i>worked out with Einstein’s equations, never timed</span><span><i style="background:#5f7d95"></i>first wait, timed on the companion’s clock</span><span><i data-kf="key"></i>second wait, timed on the same clock</span></div></figure>
      <p class="kf-sum" data-kf="sum" aria-live="polite"></p>`;
    const part = name => host.querySelector(`[data-kf="${name}"]`);
    let redraw = () => {};
    const current = selection(host, () => redraw());
    const draw = w => {
      const n = current(), c = clock(n), u = unitOf(n), col = tone(n);
      const narrow = w < 520, h = narrow ? 324 : 374, L = 46, R = 14, T = 28, B = 76;
      const pw = w - L - R, ph = h - T - B;
      const total = c.age / u.div, first = c.train / u.div, second = c.test / u.div, early = total - first - second;
      const X = t => L + pw * t / total, Y = a => T + ph * (1 - a);
      const at = a => [X(total * (n === "earth" ? earthWait(0, a) / earthHistory : wait(0, a, mFull) / wholeHistory)), Y(a)];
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
      s += txt(w - R, h - 6, "time on the clock →", {anchor: "end", size: 11.5});
      return frame(w, h, s, `Size of the universe in the scientist’s growth curve, against her clock, for ${K.name(n)}. A stretch of ${fix(early, 2)} ${u.word} is worked out, then two waits of ${fix(first, 2)} and ${fix(second, 2)} ${u.word} are timed.`);
    };
    const redrawCurve = figure(part("curve"), draw);
    redraw = () => {
      const n = current(), c = clock(n), u = unitOf(n);
      part("pick").innerHTML = chooser(K.ALL, n);
      part("key").style.background = tone(n);
      const first = c.train / u.div, second = c.test / u.div, total = c.age / u.div;
      part("sum").innerHTML = `<b>${K.name(n)}:</b> ${fix(total - first - second, 2)} worked out + ${fix(first, 2)} timed + ${fix(second, 2)} timed = <b>${fix(total, K.kind(n) === "small" ? 2 : 3)} ${u.word}</b>.` +
        (c.model ? " For our universe all three pieces come from the model that fits the microwave sky. The colours of distant light drift far too slowly for a human lifetime, so nobody has timed these waits."
          : K.kind(n) === "small" ? " The curve has the same shape in every universe. The numbers on the clock are what changes." : " The same curve as in the baby universes, read in years.");
      redrawCurve();
    };
    redraw();
  }

  // ---- 2 · Gravity: dial in the invisible matter ----------------------------
  function brake() {
    const host = $("kid-brake");
    if (!host) return;
    host.innerHTML = `<h3 class="kid-h">How much unseen matter would Ada put in her forecast?</h3>
      <p class="kid-box"><b>Short answer.</b> About 6.3 times the matter her light meter found. Then 84.1% of the matter in her forecast is unseen.</p>
      <p class="kid-lead">Read Ada’s two clock intervals. In her model of a growing universe, matter slows the growth, and an energy of empty space, the cosmological constant, can speed it up. Changing their proportions changes the forecast for the second wait. Start with the amount of ordinary matter inferred from her gas meter, then try adding an unseen component to the model.</p>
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
        <small>For every 1 part of matter the light meter found, this forecast adds <b>${fix(hidden, 1)}</b> parts that no light meter sees. Share of the model’s matter assigned to the unseen component: <b>${fix(100 * hidden / k, 0)}%</b>.</small>`;
      const size = fix(Math.abs(gap), 2) + " " + r.u.word, verdict = part("verdict");
      const close = Math.abs(gap) / r.observed < .0012;
      verdict.className = "kf-verdict" + (close ? " hit" : "");
      verdict.innerHTML = close
        ? `<b>Match.</b> The forecast needs ${fix(k, 1)} times the matter the light meter found. Ada labels the extra column “dark” and enters <b>${fix(r.dark, 1)}% of the model’s matter</b>. Her stopwatch gets a vote on the forecast. It has yet to catch a particle. On Earth, the Planck team inferred 84.4% of matter in their cosmological fit to the microwave sky.`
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
      <p class="kid-lead">Every universe in this exhibit gets the same recipe, and in its scientist’s picture it cools as it grows. At a baby level she works out an age of a few hundred ticks at most, far too young to have cooled. Its scientist looks up at a sky that makes the core of the Sun feel like a fridge.</p>
      <div class="kf-two"><figure class="kid-fig"><div data-kf="tube"></div></figure>
      <div><h4 class="kf-h4">One level up, 1.41 times cooler</h4>
      <p class="kf-p">In the scientists’ pictures lengths double with every level, and the sky temperature they measure drops by the square root of two.</p>
      <ol class="kf-chain">${K.SMALL.map(n => `<li data-kid-level="${n}" tabindex="0" role="button" aria-label="Level ${n}. Select to explore this universe in the exhibits."${n === picked() ? ' class="is-picked"' : ""}><b>Level ${n}</b><span>${K.sci(M.byLevel[n].temperatureK, 3)} K</span></li>`).join("")}
      <li class="gap">194 more steps of ÷ 1.41</li><li class="big"><b>Level 202 OPH Universe</b><span>${fix(M.byLevel[202].temperatureK, 3)} K</span></li><li class="earth"><b>Our universe</b><span>${fix(E.temperatureK, 5)} ± ${E.temperatureErrorK} K</span></li></ol>
      <p class="kf-p">The match at Level 202 is built in: we chose the recipe so that it ends at 2.725 K there. Level 201 would sit at 3.85 K and Level 203 at 1.93 K.</p></div></div>
      <h4 class="kf-h4">How far has the old light been stretched?</h4>
      <p class="kf-p">Scientists think the light of the sky set out when a hot gas turned clear. In their picture space has stretched since then, and the light’s waves with it. Their recipe says the waves arrive about ${K.num(Math.round(stretch), 5)} times longer than they set out. Scientists quote the stretch minus one and call it the <b>redshift</b>: a stretch of ${K.num(Math.round(stretch), 5)} is a redshift of ${K.num(Math.round(stretch) - 1, 5)}. Longer waves are redder, hence the name.</p>
      <div data-kf="stretch"></div>
      <p class="kid-note">The baby skies are a scaled copy of ours, far outside anything a laboratory can reach. In their scientists’ picture, the gas was ${K.num(Math.round(stretch), 5)} times hotter still when the light set out, between ${K.sci(coolest * stretch, 2)} and ${K.sci(hottest * stretch, 2)} K. That is above ${K.sci(planckT, 3)} K, the temperature at which known physics stops giving answers. Physicists call it the Planck temperature, after Max Planck. The Planck satellite carries his name too and has nothing else to do with it. Our simulation applies the recipe there anyway.</p>`;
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
            return K.kind(n) === "small" ? {html: K.sci(t, 3) + " K", sub: "hotter than known physics can describe. No atoms exist there"}
              : {html: K.num(t, 4) + " K", sub: "about half as hot as the Sun’s surface. Atoms can hold on to their electrons"};
          }}
        ],
        who: ["The hot early sky, the recipe for how atoms form in the cooling gas, and the choice that Level 202 ends at 2.725 K.",
          "It carries the sky readings of the other homes to home 0. The last one, from home 48, arrives on page 8.",
          "Today’s sky temperature, from the readings of the glow. The stretch comes from the recipe, and the last column multiplies the two."],
        note: "The stretch is computed from a kit recipe for how atoms form in the cooling gas. The Level 202 run includes one more detail of that recipe, a particle with a tiny mass that the baby runs leave out. That moves its stretch by " + fix(Math.abs(z(K.SMALL[0]) - z(202)), 2) + "."
      });
    }
    const marks = [
      {v: E.temperatureK, label: "Our sky today · 2.725 K", colour: TONE.earth, bold: true, side: "u"},
      {v: 273.15, label: "Ice melts · 273 K"},
      {v: 5772, label: "Surface of the Sun · 5,772 K"},
      {v: 1.57e7, label: "Core of the Sun · 15.7 million K"},
      {v: 5.5e12, label: "Hottest matter made in a lab · 5 trillion K"},
      {v: planckT, label: "Known physics stops here · 1.4 × " + pow10(32) + " K"}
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
    host.innerHTML = `<h3 class="kid-h" id="s-rule">Which rule do the clicks follow?</h3>
      <p class="kid-box"><b>Short answer.</b> The square rule, in every universe. We built it in, so this test checks that ${shots} clicks are enough to tell it from its rivals.</p>
      <p class="kid-lead">Quantum mechanics says: add the two arrows, then <b>square</b>. That is the Born rule. This simulated detector uses the square rule. Each scientist ran the experiment a second time, with ${shots} fresh particles. This time the stripe was shifted by one pixel, so every rule had to forecast numbers that nobody had seen yet. Each scientist counted the hits in the brightest pixel. Three rules predict three different counts.</p>
      <figure class="kid-fig"><div data-kf="line"></div>
      <div class="kid-keys"><span><i></i>baby universes</span><span><i class="big"></i>Level 202 OPH Universe</span><span><i style="background:#dff1e4;border-radius:3px;width:22px"></i>counts that only the square rule survives</span></div></figure>
      <p class="kid-note">Marbles would put about ${fix(plain, 0)} particles into the brightest pixel, give or take about 7. A count of ${low} or more would turn up by luck in fewer than 1 run in 20, so it rules marbles out. The fourth-power rule wants about ${fix(rival, 0)}, give or take about 10, and a count of ${high} or less rules it out the same way. All six universes land in between. The spread among them is ordinary luck: the square rule sends one particle in three to the brightest pixel, and ${shots} such throws scatter by about nine hits.</p><p class="kid-note">The detectors of the baby universes are built with the square rule, so the test checks the plumbing: it shows that ${shots} clicks are enough to tell the square rule from its rivals. In our universe the same test runs on real detectors.</p>
      <aside class="kid-measure"><b>Our universe:</b> humans ran this kind of test with single photons and three slits. They looked for an extra stripe term present only with all three paths open. It was below one part in a hundred of the ordinary two-path interference in that apparatus. <a href="https://doi.org/10.1126/science.1190545">Sinha and colleagues, 2010 ↗</a></aside>
      ${alarms.length ? `<details class="dive"><summary>One alarm rang, and that is normal</summary><div class="dive-body"><p>Each universe also gets a stricter check: 42 pixel-by-pixel comparisons with the Born forecast, with an alarm set to ring by chance in at most 1 run out of 20. We ran it twelve times, on six universes with two ways of sharing out the launches. At ${alarms.map(K.name).join(" and ")} it rang once (odds of 1 in ${Math.round(1 / fit(alarms[0]).pValue)}). With twelve tries, the chance of at least one false alarm is as high as ${Math.round(100 * (1 - .95 ** 12))}%. The other eleven stayed quiet.</p></div></details>` : ""}`;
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
      s += txt(L + (w - L - R) / 2, h - 4, "hits in the brightest pixel, out of " + shots, {anchor: "middle", size: 11});
      return frame(w, h, s, "Hits in the brightest pixel for each universe: " + list.map(n => K.name(n) + " " + tests(n).quartic.observed).join(", ") + `. The square rule predicts ${fix(born, 0)}, marbles ${fix(plain, 0)}, the fourth-power rule ${fix(rival, 1)}.`);
    });
  }

  // ---- 5 · Constants: how many digits of 1/α? -------------------------------
  function alpha() {
    const host = $("kid-alpha"), A = window.OPH_ALPHA_CALIBRATION;
    if (!host || !A) return;
    const list = [...K.SMALL, 202], truth = A.earth.inverseAlpha;
    const bounds = n => A.byLevel[n].inverseAlphaBounds;
    // The control run of the data: the same dial at every level.
    const equal = list.map(n => A.byLevel[n].policies?.equal).filter(Boolean);
    const sameDial = equal.length === list.length && equal.every(e => e.bits === equal[0].bits && e.inverseAlphaBounds.join() === equal[0].inverseAlphaBounds.join())
      ? ` Hand every universe the same ${equal[0].bits}-digit dial and all six scientists read the same range, ${fix(equal[0].inverseAlphaBounds[0], 3)} to ${fix(equal[0].inverseAlphaBounds[1], 3)}.` : "";
    host.innerHTML = `<h3 class="kid-h">How sharp is each scientist’s 137?</h3>
      <p class="kid-box"><b>Short answer.</b> As sharp as her dial. A dial with more digits gives a narrower range. The size of her universe does not matter.</p>
      <p class="kid-lead">The number α (alpha) says how strongly light grabs an electric charge. Physicists usually quote one over alpha, written 1/α. Humans measure 137.035999177, and the detectors of every universe are built with that value. Each scientist measures it by comparing two electrical resistances. One belongs to empty space: a radio wave travelling through nothing meets ${fix(A.earth.vacuumOhms, 0)} ohms. The other comes from a chip cooled in a strong magnet, called a quantum Hall chip: ${K.num(A.earth.quantumHallOhms, 5)} ohms. Twice the second divided by the first is 1/α.</p>
      <figure class="kid-fig"><div data-kf="funnel"></div>
      <div class="kid-keys"><span><i style="border-radius:3px;width:22px"></i>where 1/α can be, according to this scientist</span><span><i class="rule" style="border-color:#ab5818"></i>what humans measure</span></div></figure>
      <p class="kid-note">Each dial has more binary digits than the one before, and each extra digit halves the leftover doubt. The dials have ${list.map(n => A.byLevel[n].bits).join(", ")} digits, so the narrowing shows what a finer instrument buys. A bigger universe does not earn a sharper answer.${sameDial} Every baby range starts at ${fix(bounds(K.SMALL[0])[0], 2)}. That is a coincidence of the number itself: each extra digit keeps one half of the range, and here it is the lower half every time.</p>`;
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
    host.innerHTML = `<h3 class="kid-h">Can two observers weigh a universe with four flashes?</h3>
      <p class="kid-box"><b>Short answer.</b> Yes. From four flashes Ada and Bea read back the matter share we typed into their growth curve. When we secretly changed it, they read the new value.</p>
      <p class="kid-lead">We gave the growth curve a share of matter. Can two scientists read that number back from four flashes? Ada and her partner Bea stand apart and point at the same flash. Each writes down an angle. Two angles and the gap between the two make a triangle, and the triangle gives the distance. The colour of the flash tells them how much the light was stretched. Their model reads that as space stretching while the light travelled. The flashes can all differ in brightness. Nobody needs to know it.</p>
      <p class="kid-lead">Ada and Bea write down directions and a colour for each flash. A triangle gives a distance, and the colour gives a redshift. Repeat at four distances and you can see how the two readings vary together. In the scientists’ textbook model (flat ΛCDM), matter slows the growth and a built-in push called the cosmological constant can speed it up. Change the mix and the predicted curve changes. Which curve fits the four flashes?</p>
      <figure class="kid-fig"><div data-kf="flashes"></div><figcaption>Ada is the scientist at home 0. Bea, her partner, is home 3, a second home that measures angles. On the holographic screen their two triangles touch. In the space they work out from their notes, they stand far apart and look at the same flashes.</figcaption></figure>
      <p class="kf-p"><b>From a triangle to an age.</b> Triangles give every distance as a multiple of the gap between the two. To learn the gap itself, Ada flashes a light at Bea and times the reply on her own clock. Half the echo time, multiplied by the speed of light, is the gap. With real distances and the growth curve, the age follows. That makes a second way to get the age, next to the two timed waits above.</p>
      <div data-kf="board"></div>
      <div class="kf-cards two">
        <article><h4>We changed the recipe behind their backs</h4><p>In a second run we built ${controlLevels.map(n => the(n)).join(" and ")} with <b>${pct(control[controlLevels[0]].preparedMatter).replace(".00", "")}</b> matter and told the scientists nothing. Their answer: <b>${[...new Set(controlLevels.map(n => pct(control[n].decodedMatter)))].join(" and ")}</b>, in both. So the number comes out of the flashes.</p></article>
        <article><h4>An echo that takes nine million years</h4><p>In the Level 202 OPH Universe the echo takes ${fix(echoYears / 1e6, 1)} million years on Ada’s clock. In the space Ada and Bea work out, that puts them ${baselineMly ? fix(baselineMly, 1) + " million light-years" : "millions of light-years"} apart. Humans cannot run this test. Our widest baseline for triangles is the Earth’s orbit, which reaches stars inside our own galaxy.</p></article>
      </div>
      <h3 class="kid-h">Does the Level 202 curve fit real galaxy maps?</h3>
      <p class="kid-box"><b>Short answer.</b> On the shape test, yes. The six DESI readings land about as close to the forecast as luck allows. Distances measured with a ruler are another matter.</p>
      <p class="kid-lead">A telescope in Arizona called DESI has mapped millions of galaxies in our universe. Galaxies bunch slightly at one favourite spacing. Scientists explain it as a leftover of sound waves in a hot early gas. Scientists measure how wide that spacing looks across the sky and how deep it looks along the line of sight. The ratio of the two needs no ruler. The Level 202 curve predicts that ratio at six distances.</p>
      <figure class="kid-fig"><div data-kf="shape"></div>
      <div class="kid-keys"><span><i class="earth"></i>DESI in our universe, with its error bar</span><span><i class="rule" style="border-color:#7157bf;border-top-style:solid"></i>forecast of the Level 202 OPH Universe</span></div>
      <figcaption data-kf="shape-note"></figcaption></figure>
      <h4 class="kf-h4" id="kid-desi-ruler" data-kf="ruler-head">Bring a ruler and the fit gets worse</h4>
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
      s += txt(cx, base + 40, "the gap between the two", {anchor: "middle", size: 11});
      s += txt(ax - 12, base - 6, "angle", {anchor: "end", size: 11}) + txt(bx + 12, base - 6, "angle", {size: 11});
      if (!narrow) {
        const x = ax - 46, o = {anchor: "end", size: 12};
        s += txt(x, heights[3] + 6, "farther away", {...o, size: 12.5, weight: 700, fill: INK}) + txt(x, heights[3] + 23, "thinner triangle", o) + txt(x, heights[3] + 39, "redder light", o);
        s += txt(x, heights[0] - 22, "closer", {...o, size: 12.5, weight: 700, fill: INK}) + txt(x, heights[0] - 5, "wider triangle", o) + txt(x, heights[0] + 11, "colour hardly changed", o);
      }
      return frame(w, h, s, "The scientist at home 0 and a partner at home 3 point at four flashes. A farther flash makes a thinner triangle and arrives with its light stretched more. The picture is a sketch and is not to scale.");
    });

    const ticks = (seconds, digits) => fix(seconds / K.TICK, digits);
    // The echo age when only the 1/64-tick display of the clock is read.
    const coarse = n => { const [c, d] = P.byLevel[n].echo.oneSixtyFourth.ageSeconds; return c ? "between " + ticks(c, 0) + " and " + ticks(d, 0) + " ticks" : "anything up to " + ticks(d, 0) + " ticks"; };
    K.board(part("board"), {
      columns: [
        {label: "Matter share in the scientists’ model", short: "Matter", hint: "from four triangles and four colours", cell: n => {
          if (n === "earth") return {html: fix(100 * P.earth.matterFraction, 1) + " ± " + fix(100 * P.earth.matterSigma, 1) + "%", sub: "from the microwave sky (Planck satellite)"};
          const [a, b] = P.byLevel[n].cosmologyFromFourSources;
          return {html: pct((a + b) / 2), sub: "between " + fix(100 * a, 4) + " and " + fix(100 * b, 4) + "%"};
        }},
        {label: "Age from one light echo", short: "Age", hint: "Ada flashes a light at Bea and times the reply on her own clock", cell: n => {
          if (n === "earth") return {html: fix(P.earth.ageGyr, 3) + " ± " + fix(P.earth.ageSigmaGyr, 3) + " billion years", sub: "from the microwave sky (Planck satellite)"};
          const e = P.byLevel[n].echo, [a, b] = e.quadratures.ageSeconds, [c, d] = e.oneSixtyFourth.ageSeconds;
          if (n === 202) return {html: fix(a / K.YEAR / 1e9, 4) + " to " + fix(b / K.YEAR / 1e9, 4) + " billion years", sub: "the two timed waits gave " + fix(M.byLevel[202].ageGyr, 4)};
          return {html: ticks(a, 3) + " to " + ticks(b, 3) + " ticks", sub: "the two timed waits gave " + ticks(M.byLevel[n].ageSeconds, 2)};
        }},
        {label: "How long the echo took", short: "Echo", hint: "there and back between Ada and Bea", cell: n => {
          if (n === "earth") return {html: "no echo", sub: "it would need a friend with a mirror in another galaxy"};
          const g = P.byLevel[n].echo.quadratures.gapTicks;
          return n === 202 ? {html: fix(g * K.TICK / K.YEAR / 1e6, 2) + " million years"} : {html: fix(g, 4) + " ticks", sub: "a fraction of one tick"};
        }}
      ],
      gap: "Same flashes, shrunk to each universe · 194 doublings separate Level 8 from Level 202",
      who: [`The flashes, a growth curve with ${pct(C.omegaMatter)} matter, light on straight paths through flat space, and angle meters, colour meters and clocks that we tuned in advance.`,
        "It delivers the notes to both scientists: each other’s angles, and the colour each flash set out with.",
        "The distance of each flash, the matter share and the age from one echo."],
      note: `<b>What the board shows.</b> Every scientist finds the same matter share, because the baby universes get the same arrangement of flashes, shrunk to their own size. The echo trial is an older run with its own clock settings, so compare its age only with runs that used the same settings. Each scientist measured ${P.byLevel[7].triangulatedSources} flashes. Four are enough for the matter share. In a baby universe the echo is over in a fraction of a tick. So Ada reads the two fine hands of her clock, which split a tick the way a stopwatch splits a second: to better than a ten-millionth of a tick. The plain display of the clock shows sixty-fourths of a tick, and an echo lasts only a few of those steps. At Level 4 it lasts less than one. The age then comes out rough: ${coarse(7)} at Level 7 and ${coarse(4)} at Level 4.`
    });

    const rows = P.desi202.shapeRatios.map(r => {
      const model = (r.predicted[0] + r.predicted[1]) / 2, sigma = (r.earthOneSigma[1] - r.earthOneSigma[0]) / 2;
      return {z: r.z, value: 100 * (r.earth / model - 1), err: 100 * sigma / model, pull: (r.earth - model) / sigma};
    });
    const lookback = z => E.ageGyr * (1 - earthWait(0, 1 / (1 + z)) / earthHistory);
    figure(part("shape"), w => {
      const narrow = w < 560, h = 250, L = 62, R = 14, T = 16, B = 54, top = 9;
      const X = i => L + (w - L - R) * (i + .5) / rows.length, Y = v => T + (h - T - B) * (1 - (v + top) / (2 * top));
      let s = txt(13, T + (h - T - B) / 2, "DESI against the forecast", {anchor: "middle", rotate: -90, size: 11.5});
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
    part("shape-note").innerHTML = `Zero means the galaxy map agrees with the forecast. ${inside} of the ${rows.length} error bars reach the purple line, and ${within2 === rows.length ? "all " + rows.length : within2} stay within two bar lengths. The score adds up the misses: for each reading, the gap between forecast and measurement in error bars, squared. Score: ${fix(P.desi202.shapeChiSquare, 1)}. For ${P.desi202.shapeDof} readings a score near ${P.desi202.shapeDof} is normal, and a much larger one would be a miss. A pass. <a href="${P.earth.desiSource}">DESI results ↗</a>`;

    const A = P.desi202.absoluteRuler;
    const pulls = A.prediction.map((p, i) => ({label: A.labels[i], z: A.redshifts[i], pull: -A.signedResidualSigma[i], pct: 100 * (A.observation[i] / p - 1)}));
    const ruler = A.rdragMpc, short = pulls.filter(p => p.pull < -1.4);
    const shortBy = [Math.min(...short.map(p => -p.pct)), Math.max(...short.map(p => -p.pct))].map(v => fix(v, 0));
    part("ruler-head").textContent = `With a ruler, some galaxy distances come out ${shortBy[0]} to ${shortBy[1]}% short`;
    part("ruler-lead").innerHTML = `The ratio above needed no ruler. A distance does. The Level 202 scientists work out the length of that favourite spacing from four measurements of their own: about ${Math.round(ruler * 3.2615638)} million light-years (${fix(ruler, 1)} megaparsecs: one megaparsec is 3.26 million light-years). With that ruler, thirteen DESI distances can be compared with the Level 202 curve one by one. <a href="#kid-ruler">How they get the ruler →</a>`;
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
    part("ruler-note").innerHTML = `<b>This galaxy test comes from an older run.</b> Its Level 202 forecast uses that run’s growth curve and sound ruler. Human scientists know the puzzle: with that recipe, their galaxy maps and their microwave sky disagree by about this much. Each dot is one DESI distance. The shaded band is one error bar wide on each side. ${short.length} of the thirteen sit more than 1.4 error bars on the short side. Those distances come out ${shortBy[0]} to ${shortBy[1]}% smaller in our universe than the Level 202 curve says. Score: ${fix(A.fixedRulerChiSquare, 1)}, where about ${A.fixedRulerDof} would be normal. These readings share part of their error, and the score counts that in. A ruler ${fix(100 * (1 / A.bestOneScale - 1), 1)}% longer would bring the score down to ${fix(A.oneScaleChiSquare, 1)}, which is normal. One idea is that dark energy changes over time. If that holds up, Level 202 is not the holographic screen of our universe.`;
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
    const listOf = a => a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : String(a[0]);
    const setWorst = Math.max(...bands.filter(b => !b.referenceOverride).map(b => Math.abs(b.residualSigma)));
    // Distance of each polarization reading from the Planck satellite's value, in its error bars.
    const gaps = Q.windows.map(r => Math.abs((r.measured - r.earth) / r.earthSigma));
    const outside = gaps.filter(g => g > 1), worstGap = Math.max(...gaps);
    // Two-sided tail of a bell curve (Abramowitz and Stegun 7.1.26), then the chance that any of the readings lands that far out.
    const tail = x => { const t = 1 / (1 + .3275911 * x / Math.SQRT2); return t * (.254829592 + t * (-.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x / 2); };
    const anyOut = 1 - (1 - tail(worstGap)) ** gaps.length;
    const often = anyOut > .4 ? "roughly every second time" : anyOut > .28 ? "roughly one time in three" : anyOut > .15 ? "roughly one time in five" : "less than one time in ten";
    const wiggleVerdict = !outside.length ? "All " + gaps.length + " dots sit inside." :
      (gaps.length - outside.length) + " of the " + gaps.length + " dots sit inside. " + (outside.length === 1 ? "The other is " : "The farthest is ") + fix(worstGap, 1) +
      " error bars out" + (anyOut > .15 ? ", which is ordinary luck: among " + gaps.length + " fair readings, one lands that far out " + often + "." : ".");
    // The hand-set sizes: what the sound recipe alone would give there, and how unusual its worst miss is.
    const keptMiss = kept.map(b => Math.abs(b.singleRemovalSigma)), worstKept = Math.max(...keptMiss), worstBand = kept[keptMiss.indexOf(worstKept)];
    const keptOdds = Math.round(1 / (1 - (1 - tail(worstKept)) ** bands.length) / 10) * 10;
    const keptVerdict = worstKept <= 2 ? "Misses of that size are ordinary luck."
      : "A miss of up to two error bars is ordinary luck. The miss of " + fix(worstKept, 1) + ", at patches about " + fix(360 / (worstBand.lo + worstBand.hi), 0) + "° across, is more than luck usually gives: among " + bands.length + " fair readings, one lands that far out about one time in " + keptOdds + ". At that size the recipe falls short.";
    host.innerHTML = `<h3 class="kid-h">Three harder tests of the old light</h3>
      <p class="kid-lead">A sky map holds more than temperatures. Scientists also check the pattern they trace to sound waves in a hot early gas, which way the light wiggles, and how much they think gravity bent it on the way. Orange marks our universe, as the Planck satellite measured it. Purple marks the Level 202 OPH Universe.</p>
      <p class="kid-note">The charts count a miss in <b>error bars</b>. An error bar is the plus-or-minus that comes with a measurement. A miss of one or two error bars is ordinary luck. A miss of five would be a real disagreement.</p>
      <div class="kf-tests">
      <article><h4>1 · Eight knobs come off the camera</h4>
        <p>Picture the sky camera with eleven knobs, one for each patch size. The camera test above typed in all eleven from Planck. This test comes from an older run with its own setup. Here one recipe for the sound waves in the hot early gas sets ${S.scalarSource.referencePowersRemoved} of them, and ${kept.length} stay hand-set. The purple curve is that recipe.</p>
        <figure class="kid-fig"><div data-kf="hill"></div><figcaption>Taller means the sky is patchier at that patch size. <b>✓</b> the sound recipe sets this size, and it lands ${setWorst <= 1 ? "within one error bar" : "within " + fix(setWorst, 1) + " error bars"} of the orange dot every time · <b>●</b> a hand-set knob stays. The purple curve is the recipe at all eleven sizes, so the chart also shows what the recipe alone would give at those ${kept.length} sizes: misses of ${listOf(kept.map(b => fix(Math.abs(b.singleRemovalSigma), 1)))} error bars. ${keptVerdict}</figcaption></figure></article>
      <article><h4>2 · Which way does the light wiggle?</h4>
        <p>Light can wiggle up and down or side to side. Physicists call the direction its <b>polarization</b>, and sunglasses that cut glare use it. The old light of the sky is slightly lined up, in a pattern tied to the hot and cold patches. The chart shows six readings of that pattern. Each purple dot shows how far the Level 202 reading lands from the Planck satellite’s value.</p>
        <figure class="kid-fig"><div data-kf="wiggle"></div><figcaption>The three dots on the left compare how the wiggle pattern lines up with the hot and cold patches. The three on the right measure the wiggle pattern alone. Wide, mid and fine are patch sizes, from large to small. Inside the shaded band means closer than the Planck satellite’s own error bar. ${wiggleVerdict} Before the survey each scientist tests her polarizing filter: she sets the filter with two test flashes and has to predict a third. ${pol.thirdChecksPassed === pol.skyPointings ? "Every forecast came out right" : K.num(pol.thirdChecksPassed, 7) + " of " + K.num(pol.skyPointings, 7) + " forecasts came out right"}, in ${levels}.</figcaption></figure></article>
      <article><h4>3 · How much did gravity bend it?</h4>
        <p>Scientists think matter between us and the old light works like a wobbly lens. From the bent shapes they work out that it shifts each patch of the sky by about ${fix(G.byLevel[202].deflectionRmsArcmin, 1)} arcminutes, a thirteenth of the full Moon’s width. Nine readings of the lens strength, from broad blobs on the left to fine ones on the right.</p>
        <figure class="kid-fig"><div data-kf="lens"></div><figcaption>Purple dashes: the Level 202 OPH Universe. Orange dots with error bars: the Planck satellite. Higher means a stronger lens. The height is a pure number, drawn ten million times enlarged. ${G.jointLensChi2 < 2 * G.lensBands.length ? "The purple marks sit close to the orange dots. " : ""}Score: ${fix(G.jointLensChi2, 1)}. The score adds up the squared misses, counted in error bars. A good match of ${G.lensBands.length} readings scores about ${G.lensBands.length}, and a bad one scores far more. The scientist reads the lens from the changed shapes of marks behind it. ${levels} get the same ${fix(G.byLevel[202].deflectionRmsArcmin, 2)} arcminutes.</figcaption></figure></article>
      </div>
      <p class="kid-note">The baby universes carry the same sky pattern as Level 202, shrunk to their size and heated to their temperature, so these three charts look the same at every level. All three tests lean on pieces we handed over: the sound recipe, the growth curve and instruments we tuned beforehand. The scientists did the reading. We wrote the rulebook. <a href="${S.earth.planckTable}">The Planck satellite’s measurements ↗</a> · <a href="${Q.earth.url}">its polarization data ↗</a> · <a href="${G.earth.url}">its lensing data ↗</a></p>`;
    const part = name => host.querySelector(`[data-kf="${name}"]`);
    figure(part("hill"), w => errorChart(w, bands.map(b => ({
      earth: b.earth, sigma: sigmaOf(b), model: b.theory, label: fix(360 / (b.lo + b.hi), 1) + "°",
      mark: b.referenceOverride ? "●" : "✓", markColour: b.referenceOverride ? GREY : TONE.big
    })), {curve: true, min: 0, max: 6400, h: 250, bottom: 62, thin: true, tick: v => K.num(v, 4), axis: "size of the patches on the sky",
      alt: "Eleven bands of sky patchiness. Planck values in our universe and the curve of the sound recipe: " + bands.map(b => Math.round(b.earth) + " against " + Math.round(b.theory)).join(", ") + "."}));
    const windows = Q.windows.map(r => ({earth: 0, sigma: 1, model: (r.measured - r.earth) / r.earthSigma, label: r.lo < 200 ? "wide" : r.lo < 350 ? "mid" : "fine"}));
    figure(part("wiggle"), w => errorChart(w, windows, {band: [-1, 1], min: -3, max: 3, tick: v => v ? signed(v, 0) : "0", axis: "gap to the Planck satellite’s value, in error bars", left: 34, bottom: 74,
      groups: [{from: 0, to: 2, label: "tied to hot and cold patches", short: "with hot and cold"}, {from: 3, to: 5, label: "the wiggle pattern alone", short: "wiggle alone"}],
      alt: "Six polarization readings of the Level 202 OPH Universe, as the gap to the Planck satellite’s value in error bars: " + windows.map(r => signed(r.model, 2)).join(", ") + "."}));
    figure(part("lens"), w => errorChart(w, G.lensBands.map(r => ({earth: r.earth * 1e7, sigma: r.earthSigma * 1e7, model: r.measured * 1e7})), {min: 0, max: 1.7, tick: v => fix(v, 1), axis: "broad blobs → fine blobs", left: 34,
      alt: "Nine lens readings. Planck in our universe against the Level 202 OPH Universe, times ten to the seven: " + G.lensBands.map(r => fix(r.earth * 1e7, 2) + " against " + fix(r.measured * 1e7, 2)).join(", ") + "."}));
  }

  // ---- 8 · Start: what has come out of the kit --------------------------------
  function swaps() {
    const host = $("kit-swaps");
    if (!host) return;
    // The cards of the benches stay open. The rest sit in a fold.
    const items = [
      ["The two numbers of the wave rule", "How a signal spreads from home to home was typed in as two numbers.", "Each door of a home offers to send back what came in, and doors that disagree even out. The numbers 2 and −1 follow.", "#s-less", "Try nine doors"],
      ["The reset after a click", "After the first filter the bench set the light afresh by hand, as the textbook says.", "The exit that caught the light passes it on to the next filter.", "#q-two-filters", "See two filters in a row"],
      ["A table of detector yields", "How many catches each of 36 signals gives was listed entry by entry.", "A referee says only “same” or “different”. Those answers and one measured count pin down all 36 yields.", "#squares-from-yes-no", "See four forecasts"],
      ["A brightness curve for a turning filter", "How bright each of six filter settings is was typed in.", "Two measured differences forecast the next ones, on the bench and on count rates from a laboratory on Earth.", "#two-readings", "See the forecasts"],
      ["Four typed-in odds for two clicks", "How often each pair of Bob’s two clicks turns up was typed in as four numbers.", "On the first detector we give each setting of four hidden knobs one turn. The rule then gives 1, 3, 3 and 9 pairs in 16, the odds that quantum physics gives for two fresh trials. The menu of knob settings is typed in.", "#bobs-next-ticket", "See Bob’s tickets"],
      ["The positron’s charge", "Typed in as one plus unit.", "Worked out from two measurements: an antihydrogen atom has no net charge, and the charge of its antiproton is known.", "#positron-charge", "See the sum"],
      ["Matter share in a flat expansion fit", "The original four-flash forecast supplied the matter share of the total cosmic density.", "The scientist and a partner measure the angles to four flashes and compare their colours.", "#kid-weigh", "See the four flashes"],
      ["Lamps of equal brightness", "Needed to judge a distance by how faint a lamp looks.", "A triangle gives the distance, whatever the brightness of the flash.", "#kid-weigh", "See the triangles"],
      ["A clock that ran steadily through two long waits", "Needed for the age.", "One late echo between the scientist and a partner, timed on the scientist’s own clock.", "#kid-weigh", "See the echo"],
      ["Expansion from a light echo", "The earlier sound-wave calculation supplied a present expansion rate.", "One timed echo between the scientist and a partner, and the angles of their triangles.", "#kid-ruler", "See the four measurements"],
      ["How much light and how many neutrinos", "Both were looked up before the universe could be weighed. Neutrinos are very light particles that fly through almost everything.", "Four measured distances pin down the matter. Both of these can stay unknown.", "#kid-weigh", "See the four flashes"],
      ["One signal colour through all of history", "A lamp that never changes its colour.", "Each flash reports the colour it sent. The receiver compares that with the colour that arrived.", "#kid-weigh", "See the four flashes"],
      ["A perfectly round mark behind a gravity lens", "Needed to see how gravity bends light.", "A mark of unknown shape, turned three times. The fourth view checks the forecast.", "#kid-sky-tests", "See the lens test"],
      ["A map of where gravity bends light", "Drawn separately from the matter.", "Worked out from the same clumps of matter that the scientists survey along the line of sight.", "#kid-sky-tests", "See the lens test"],
      ["Eight hand-set numbers for the pattern of the sky", "One for each patch size.", "One recipe for how sound travelled through the hot early gas.", "#kid-sky-tests", "See the eleven bands"],
      ["How much ordinary matter there is", "The sound-wave calculation looked it up in the kit, as the density figure 0.02237.", "A beam of light through a column of gas. Count what goes missing.", "#kid-ruler", "See the fog test"],
      ["How hot the sky is", "The sound-wave calculation looked the number up in the kit: 2.72548 K.", "The glow of the sky in one colour, counted on a calibrated detector.", "#kid-ruler", "See the four measurements"],
      ["The growth recipe inside the echo timer", "Needed to turn an echo into a distance.", "Four colours and one wait give the distance between the scientist and its partner, within narrow limits.", "#kid-gap", "See the gap between them"],
      ["Rings that are as deep as they are wide", "Assumed when reading the galaxy map.", "Width and depth are measured separately.", "#kid-bubble", "See the round-ring test"],
      ["A galaxy map that wraps around", "The far edge was joined to the near edge.", "A map with an open far edge. Extending it leaves every older note as it was.", "#kid-slice", "See behind the edge of the map"],
      ["Our matter recipe inside the forecast", "Needed to predict the next reading.", "The forecast is learned from the readings in the scientist’s own notebook.", "#kid-forecast", "See the promise"]
    ];
    const gravity = [
      ["The all-clear before a probe", "Ada was told when the travelling counter had left the bench.", "The home whose door sends the counter out signs for it. The slip reaches Ada by ordinary payments, and she sends her probe after reading it.", "#bet-bench", "See the bench"],
      ["The word that the bench had settled", "We declared the 58 homes settled before the experiment began.", "Ada collects 58 opening slips and 90 exit slips and works out herself that every home holds exactly one counter.", "#bet-open", "See what is handed over"],
      ["A timing table for every dial setting", "How long the echo takes was listed for each dial setting and each catch.", "Two test echoes and the measured share of catches forecast every average, sealed before the echo is sent.", "#bet-bench", "See Cal’s forecasts"],
      ["A fixed route and a table of distances", "A question travelled along eight assigned homes, and a table gave the distances.", "Every home passes the question on with its ordinary payments. Timed echoes give the ranges, and Ada’s list of residents grows on her own clock.", "#heard-from", "See the list grow"],
      ["The promise that a ball kept its volume", "In a model laboratory we promised that a ball held the same volume in every run.", "The inside is surveyed with light, and Ada picks the radius that holds the original volume. A set-up with hidden extra room is caught on the patch of Level 202.", "#bend-test", "See the rehearsal"],
      ["A practice run with the boxes open", "Before the payment ruler could forecast a distance, the surveyors ran it once with all three boxes open and learned its numbers.", "Each box finds its three neighbours from their payments. What the neighbours send while the boxes catch forecasts all 28 distances in three settings, on both holographic screens.", "#closed-gate-forecast", "See the forecasts"],
      ["A courier route for a signal", "A signal travelled with extra grants along a route that we picked.", "The sender gets one extra unit, and ordinary payments do the rest. The order of the first two receipts tells the receiver which of two homes sent it.", "#one-payment-signal", "Follow the unit"],
      ["Five flash marks", "To find the ten listening pairs, five homes wrote a mark into their first payment, and the pages copied it along.", "On a whole Level 1 sphere with two notebooks per home, the scientists trace five ordinary first payments back through the settled notebooks. All ten pairs turn up with no mark.", "#five-source-dimension", "See the five flashes"]
    ];
    const cardOf = ([what, before, after, link, word]) => `<article><h4>${what}</h4><p class="was"><span>Old way</span>${before}</p><p class="is"><span>New way</span>${after}</p><a href="${link}">${word} →</a></article>`;
    host.innerHTML = `<h2 class="kid-h">What has come out of the kit so far</h2>
      <p class="kid-lead">The plan is to take kit pieces away. Wherever a scientist used to look a number up in the kit, we give it an instrument and let it measure the number. Each card is one such swap, tested on one instrument. The first rows come from the gravity benches and the light benches. The fold holds the swaps in the model behind the beacons and the sky.</p>
      <p class="kid-lead">For each instrument below, the test is whether the supplied preparation produces informative readings. A second preparation or an inaccurate forecast can make the comparison fail.</p>
      <h3 class="kf-swap-h">From the gravity benches</h3>
      <div class="kf-swaps">${gravity.map(cardOf).join("")}</div>
      <h3 class="kf-swap-h">From the light benches</h3>
      <div class="kf-swaps">${items.slice(0, 5).map(cardOf).join("")}</div>
      <details class="dive" data-current><summary>More swaps</summary><div class="dive-body"><div class="kf-swaps">${items.slice(5).map(cardOf).join("")}</div></div></details>
      <p class="kid-note">Every swap leans on other pieces of the kit: flat expanding space, light that travels in straight lines, calibrated meters and clocks. How much the oldest light got stretched is computed from a recipe for how atoms form, and that recipe is in the kit too. The bench swaps lean on signals that carry a plus or a minus sign, on the detector that we mounted and on our list of the signals that count. The gravity bench leans on its lamp, its shutter, the couriers’ fares and the time slots for the probe.</p>`;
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
    const chip = (text, ok) => `<span class="kb-chip${ok ? "" : " miss"}">${text}</span>`;
    // A misfit score with its yardstick: about one point per reading is normal.
    const score = (value, readings) => "score " + fix(value, 1) + `<small>about ${readings} is normal for ${readings} readings</small>`;
    const rows = {current: [], forecasts: [], typed: [], kit: [], check: []};
    const add = (group, q, sub, mine, ours, how, link, miss) => rows[group].push({q, sub, mine, ours, how, link, miss});
    add("current", "Measured: sky temperature today", "A thermometer reading of the microwave glow, in kelvin. Her lab is built to our standards, so it matches ours.", fix(big.temperatureK, 5) + " K", fix(E.temperatureK, 5) + " ± " + E.temperatureErrorK + " K", gauge((big.temperatureK - E.temperatureK) / E.temperatureErrorK), "#sky");
    if (P) add("typed", "Matter fraction in the historical flat model", "Two sets of angles and four flash redshifts. A fit to those readings gives the matter share of the total density today.", fix(50 * (P.byLevel[202].cosmologyFromFourSources[0] + P.byLevel[202].cosmologyFromFourSources[1]), 2) + "%",
      fix(100 * P.earth.matterFraction, 1) + " ± " + fix(100 * P.earth.matterSigma, 1) + "%", gauge(((P.byLevel[202].cosmologyFromFourSources[0] + P.byLevel[202].cosmologyFromFourSources[1]) / 2 - P.earth.matterFraction) / P.earth.matterSigma), "#kid-weigh");
    if (P) add("current", "Concluded: how fast space grows", "No instrument reads this. Ada works it out from the fixed holographic screen and her matter. The Planck team works it out from a fit to the microwave sky.", fix(C.h0KmPerSecondPerMpc, 2) + " km/s per megaparsec", P.earth.h0KmSecMpc + " ± " + P.earth.h0SigmaKmSecMpc + " km/s per megaparsec", gauge((C.h0KmPerSecondPerMpc - P.earth.h0KmSecMpc) / P.earth.h0SigmaKmSecMpc), "#level-202");
    if (U) { const [lo, hi] = U.byLevel[202].baryonFromEightfold99;
      add("typed", "Amount of ordinary matter", "a density figure: 0.0224 stands for the weight of about one hydrogen atom in every four cubic metres of space. Measured back with a beam of light through gas", fix(lo, 6) + " to " + fix(hi, 6), U.earth.omegaB + " ± " + U.earth.omegaBSigma, gauge(((lo + hi) / 2 - U.earth.omegaB) / U.earth.omegaBSigma), "#kid-ruler"); }
    if (A) add("typed", "Strength of the electric force", "physicists write this number 1/α. Measured back on a very fine dial", fix(A.byLevel[202].inverseAlphaBounds[0], 4) + " to " + fix(A.byLevel[202].inverseAlphaBounds[1], 4), String(A.earth.inverseAlpha), chip("human value inside the range", true), "#kid-alpha");
    if (R) add("typed", "Speed of light", "measured back with a ruler and a timer", K.num(R.byLevel[202].fixedCell.fittedCInterval[0] / 1e3, 6) + " to " + K.num(R.byLevel[202].fixedCell.fittedCInterval[1] / 1e3, 6) + " km/s", K.num(R.cSI / 1e3, 9) + " km/s", chip("human value inside the range", true), "#constants");
    if (N) add("typed", "Strength of gravity", "the constant G, in m³ per kilogram per second squared. Measured back on a laboratory bench", K.sci(N.byLevel[202].bench.fixedCell.interval[0], 4) + " to " + K.sci(N.byLevel[202].bench.fixedCell.interval[1], 4), K.sci(N.earth.value, 5), chip("human value inside the range", true), "#constants");
    if (B) { const t = B.byLevel[202].policies.equal.tests.quartic;
      add("typed", "The rule for quantum chances", "chance = height of the wave, squared. Test: hits in the brightest strip, out of " + t.n + " shots", t.observed + ` hits<small>the rule expects ${Math.round(t.n * t.born)}, give or take ${Math.round(Math.sqrt(t.n * t.born * (1 - t.born)))}</small>`, "Three-slit laboratory test: a limit on extra three-path interference", chip("different tests", true), "#kid-slit-rule"); }
    add("current", "Concluded: age of the universe", "No clock reads this. Ada fits the waits between light signals with a growing space and winds the film back. The human value comes from the Planck team’s fit.", fix(big.ageGyr, 3) + " billion years", fix(E.ageGyr, 3) + " ± " + E.ageUncertaintyGyr + " billion years", gauge((big.ageGyr - E.ageGyr) / E.ageUncertaintyGyr), "#history");
    { const c = M.comparison;
      add("current", "Concluded: distance to the source of the oldest light", "How far away the region that sent the microwave glow is today, in each scientist’s model. Nobody can lay a ruler along it.", fix(c.sourceComovingDistanceGpc * GLY, 2) + " billion light-years", fix(c.planckComovingDistanceGpc * GLY, 2) + " ± " + fix(c.planckComovingDistanceErrorGpc * GLY, 2) + " billion light-years", gauge((c.sourceComovingDistanceGpc - c.planckComovingDistanceGpc) / c.planckComovingDistanceErrorGpc), "#match-test"); }
    if (S) {
      const f = S.massiveFollowup202, e = S.earth;
      add("kit", "How much the oldest light got stretched", "since the hot early fog cleared; worked out from a recipe for how atoms form", K.num(f.redshift + 1, 6) + " times", K.num(e.redshift[0] + 1, 6) + " ± " + e.redshift[1] + " times", gauge(f.residualSigma.redshift), "#kid-sky-thermo");
      add("kit", "Size of the ripples in the old glow", "sound waves in the hot early gas left ripples of one favourite size; this is its angle on the sky", fix(f.theta100 / 100 * 180 / Math.PI, 4) + "°", fix(e.theta100[0] / 100 * 180 / Math.PI, 4) + " ± " + fix(e.theta100[1] / 100 * 180 / Math.PI, 4) + "°", gauge(f.residualSigma.theta100), "#kid-sky-tests");
    }
    if (U) add("kit", "How far those sound waves travelled", "the “sound ruler”, worked out from four kit numbers that the scientists measured back", fix(U.earlyDragMpc * GLY, 1) + " million light-years", fix(U.earth.dragMpc * GLY, 1) + " ± " + fix(U.earth.dragSigmaMpc * GLY, 1) + " million light-years", gauge((U.earlyDragMpc - U.earth.dragMpc) / U.earth.dragSigmaMpc), "#kid-ruler");
    if (U && P) add("current", "Concluded: share of matter that is dark", "One meter weighs all matter and a second counts the atoms. What is left over, Ada books as dark matter. Her clock then checks the forecast.", fix(big.ordinaryComparison.darkOfMatterPercent, 1) + "%", fix(100 * (1 - U.earth.omegaB / (P.earth.matterFraction * (P.earth.h0KmSecMpc / 100) ** 2)), 1) + "% in Planck’s flat ΛCDM fit", chip("model-dependent", true), "#dark-matter");
    if (Q) { const worst = Math.max(...Q.windows.map(r => Math.abs(r.measured - r.earth) / r.earthSigma));
      add("kit", "Which way the old light wiggles", "light waves wiggle in a direction, called polarization. Six readings of it", "largest gap " + fix(worst, 1) + " error bars", "Planck satellite", chip("pass", true), "#kid-sky-tests"); }
    if (G) add("kit", "How gravity bent the old light", "clumps of matter act as weak lenses. Nine readings of that", score(G.jointLensChi2, G.lensBands.length), "Planck satellite", chip("pass", true), "#kid-sky-tests");
    if (P) {
      add("check", "Shape of the galaxy pattern", "six ratios of width to depth that need no ruler", score(P.desi202.shapeChiSquare, P.desi202.shapeDof), "DESI galaxy maps", chip("pass", true), "#kid-weigh");
      add("check", "Galaxy distances measured with the sound ruler", "thirteen distances", score(P.desi202.absoluteRuler.fixedRulerChiSquare, P.desi202.absoluteRuler.fixedRulerDof), "DESI galaxy maps", chip("miss · 1 to 4% apart", false), "#kid-desi-ruler", true);
    }
    if (D) {
      const ring = D.level202, own = ring.measuredTemplate, ours = D.ourUniverse, boot = ring.componentBootstrap.percentiles;
      // The same shape numbers as the board on the Expansion tab: depth over width, 1 is round.
      const geometry = (ring.geometryRatio[0] + ring.geometryRatio[1]) / 2;
      add("check", "Is a ring of galaxies as deep as it is wide?", "galaxies bunch on rings left by the early sound waves. Depth divided by width, where 1 is perfectly round",
        fix(D.byLevel[202].ratio, 3) + `<small>between ${fix(boot[1][2], 2)} and ${fix(boot[3][2], 2)}</small>`,
        fix(ours.ratio / geometry, 3) + `<small>between ${fix(ours.ratio68[0] / geometry, 2)} and ${fix(ours.ratio68[1] / geometry, 2)}, with the Level 202 curve for the distances</small>`,
        chip("round in both", true), "#kid-bubble");
      add("check", "How far away that ring is", "measured across the sky and along the line of sight, counted in lengths of the sound ruler. Two of the thirteen distances, measured by the scientists themselves", fix(own.predictedMean[0], 2) + " across, " + fix(own.predictedMean[1], 2) + " along", fix(ours.values[0], 2) + " ± " + fix(ours.marginalErrors[0], 2) + " across, " + fix(ours.values[1], 2) + " ± " + fix(ours.marginalErrors[1], 2) + " along", chip("miss · 2 to 3% apart", false), "#kid-bubble", true);
    }
    if (M.fixedSky) {
      const sky = M.fixedSky, bao = sky.bao;
      add("forecasts", "Patterns in the microwave sky", "The telescope measured temperature and polarization patterns at different angles. CAMB predicts those same patterns from the supplied expansion and early-universe model.", "χ² = " + fix(sky.highEll.chiSquared, 1), sky.highEll.bands + " correlated Planck bands", chip("visible disagreement", false), "#kid-sky-tests", true);
      const nearby = bao.rows[0];
      add("forecasts", "An example from the nearest DESI group", `At redshift ${nearby.z}, DESI combines the angular and line-of-sight spacing into one distance. Each column counts sound-ruler lengths.`, fix(nearby.predicted, 3), fix(nearby.observed, 3) + " ± " + fix(nearby.sigma, 3), gauge((nearby.predicted - nearby.observed) / nearby.sigma), "#area-galaxies");
      add("forecasts", "Galaxy spacing across and along the sky", "The same model predicts galaxy distances in units of the sound ruler. The score includes the survey’s correlations.", "χ² = " + fix(bao.chiSquared, 1), bao.rows.length + " DESI distance estimates", chip("visible disagreement", false), "#area-galaxies", true);
    }
    const firstResolved = K.SMALL.find(n => M.byLevel[n].ordinaryComparison.integer.excludesBaryonsOnly);
    const group = (key, title, text) => rows[key].length ? `<section class="kf-score-group ${key}"><header><h4>${title}</h4><p>${text}</p></header>
      <div class="kf-score-head" aria-hidden="true"><span>Reading or conclusion</span><span>Level 202 OPH Universe</span><span>Our universe</span><span>How far apart</span></div>
      ${rows[key].map(r => `<a class="kf-score-row${r.miss ? " miss" : ""}" href="${r.link}"><span class="q"><b>${r.q}</b>${r.sub ? `<small>${r.sub}</small>` : ""}</span><span class="v big"><i>Level 202</i>${r.mine}</span><span class="v earth"><i>Ours</i>${r.ours}</span><span class="g">${r.how}</span></a>`).join("")}</section>` : "";
    host.innerHTML = `<h2 class="kid-h">Level 202 beside Earth, line by line</h2>
      <p class="kid-box"><b>Short answer.</b> What Ada measures matches what we measure: her lab is built to our standards. What she concludes from it depends on her model, as ours does. With the matter share copied from our textbooks her age comes out 0.1 billion years above ours. <a href="#level-conclusions">With her own fit it lands within one error bar.</a></p>
      <p class="kid-lead">Start with what reached a detector. A thermometer reads the microwave glow. Clocks record intervals. To turn those readings into an age, a distance or a share of matter, a scientist has to choose a model. Each line below says which of the two it is.</p>
      ${group("current", "Measured and concluded on the fixed holographic screen", "The triangle size stays fixed. The first line is a reading. The others are conclusions that Ada draws with her model of a growing space, in the run with our textbooks’ matter share. The orange line marks the human value and the shaded band is its error bar.")}
      <p class="kid-note"><b>Could a tiny scientist tell?</b> Level ${firstResolved} is the first tested holographic screen where whole clock ticks distinguish the second wait from the atoms-only forecast. At Level 7 the fitted unseen share is ${fix(M.byLevel[7].ordinaryComparison.darkOfMatterPercent, 2)}% of all matter. What the clock measures is a wait that is too long for the atoms alone. That there is a new kind of matter is the conclusion, and no experiment on the holographic screen or on Earth has caught a piece of it. <a href="#kid-brake">Try the clock</a>.</p>
      ${group("forecasts", "The same model against the patterns we measure", "Here the measurements are Earth’s: the pattern of the microwave sky and the spacing of galaxies. The forecasts come from the run with our textbooks’ matter share. A larger score is a worse fit, and about one point per reading is normal. <a href='#level-conclusions'>With a sky-fitted matter share both scores drop.</a>")}
      <p class="kid-note">The gaps above are counted in the error bars of the Earth values. They belong to this one way of stocking Ada’s model with matter. <a href="#area-galaxies">Compare a forecast with galaxy measurements</a>.</p>
      <details class="dive"><summary>Earlier instrument tests and comparison data</summary><div class="dive-body">
        ${group("typed", "Calibrating the instruments", "These separate preparations supply reference values, optical channels or detector laws. Compare each instrument with its own stated target.")}
        ${group("kit", "What their model implies", "These results use the expansion and sound-wave models supplied for the corresponding archived runs.")}
        ${group("check", "What the galaxy survey reported", "The archived instruments made forecasts for galaxy spacing across the sky and along the line of sight. The comparison data come from DESI. Those instruments keep their original calibrations.")}
      </div></details>`;

  }

  // ---- 10 · Start: a row of jumps for a long page ------------------------------
  function jumps() {
    // The Start page is short since its long sections moved to pages of their own, so it needs no row of jumps.
    const first = null;
    if (!first || document.querySelector("#sketch .kf-jump")) return;
    const stops = [["inside-a-home", "Inside a home"], ["why-small", "What is a level?"], ["level-202", "Which level is ours?"], ["kid-words", "Word list"], ["quick-view", "Seven universes"], ["kid-questions", "Ten questions"], ["kid-patches", "Patch notes"], ["kid-rules", "Like the Game of Life?"],
      ["kid-score", "The score card"], ["tiny-press-office", "Ada’s press office"]].filter(([id]) => $(id));
    // The row follows the story, so the sections on sizes and levels come right after it.
    const story = $("kid-story"), words = first.previousElementSibling;
    const nav = `<nav class="kf-jump" aria-label="On this page"><span>On this page</span>${stops.map(([id, label]) => `<a href="#${id}">${label}</a>`).join("")}</nav>`;
    if (story) story.insertAdjacentHTML("afterend", nav);
    else (words && words.id === "kid-words" ? words : first).insertAdjacentHTML("beforebegin", nav);
  }

  // ---- 11 · Start: words you will meet -----------------------------------------
  function words() {
    const host = $("kid-words");
    if (!host) return;
    const blink = .1 / K.TICK;
    const list = [
      ["OPH", "Observer Patch Holography, the theory this site explores. In OPH a universe is the history its observers piece together from shared notes."],
      ["Holographic screen", "A ball covered in triangles, with one cell on each. The cells swap notes. Like a hologram it is a surface, and the observers on it read depth out of their notes: a map with three dimensions. This site tests how well that map fits."],
      ["Home", "One triangle of the holographic screen together with the cell that sits on it: the smallest spot where something can be written down. The triangle is the address, and its three sides lead to the three neighbours. The cell keeps the notebook and the clock and swaps pages through three doors. A home never moves."],
      ["Page", "A home’s notebook after one more swap with its three neighbours. Page 7 holds every note that could travel seven homes. Page numbers count swaps. They are no clock."],
      ["The repair law", "The one rule every cell follows. A home with two or more counters pays one to a neighbour, through the door its hand points at, and the hand moves on. The payer notes the payment, the receiver notes a receipt, the pages travel with the counter and no page is ever erased."],
      ["The sharing rule", "The repair law together with one habit of this site: at every turn each home also swaps pages with its three neighbours and keeps every original note once, so copies of the same original agree."],
      ["Cell", "The machine at a home, the processing unit of a holographic screen. OPH calls it an echosahedron. It keeps a notebook and a clock, has twelve ports and follows one fixed rule. It cannot think."],
      ["Port and gateway", "A cell has twelve ports, arranged like the corners of an icosahedron. A push on a port turns the inside of the cell. Three ports are gateways, the doors of a home: each faces one side of the triangle, and notes cross to a neighbour there."],
      ["Level", "How often the triangles of a holographic screen have been split into four, starting from 20. Level n has 20 × 4<sup>n</sup> cells, and no size in between exists. One level up means four times as many cells of the same size, so a holographic screen with twice the radius."],
      ["Bit and nat", "Two units for an amount of information. A bit is one yes or no. Physicists often count in nats: one bit is 0.693 nats."],
      ["Observer", "Anyone who keeps a notebook and compares notes with others. Every cell is one, and OPH calls a single cell a native observer. Ada is one too."],
      ["Scientist", "Ada and her friends Bea, Cal and Dee. They measure, compare notes and invent theories. We follow Ada at home 0, who has a telescope, a clock and the rest of her lab kit. Human-like means one thing here: measuring and reasoning the way a human scientist would. Each of them is a computation that runs on the holographic screen, and a holographic projection of the history recorded on its surface. In the baby universes one home plays one scientist. On the Level 202 holographic screen a scientist would be a pattern spread over a huge number of homes."],
      ["Companion and partner", "Two more homes with instruments. The companion at home 1 holds a stopwatch for the scientist. The partner at home 3 measures angles to the same flashes and sends the scientist’s light signal back. In the stories the partner is called Bea. Bea learns what Ada saw only when Ada’s note reaches her."],
      ["Beacon", "A marker that floats freely in Ada’s map. On the holographic screen it is a home: homes 1, 6, 7 and 12, and home 1 doubles as the companion. The beacons flash light at one another and time the echoes. Four beacons give six echo times. Ada turns them into six distances, and three surveys of them into her story of a growing space."],
      ["Horizon", "In the scientists’ model, the edge beyond which no news can ever reach an observer. In OPH the holographic screen plays that part. Scientists also work out how far they can see today, and in their model that distance is larger."],
      ["Late observer", "An observer who looks around long after the notes have spread. Humans are late observers of our universe."],
      ["Tick", `One step of the hand of a home’s clock. On this site one tick counts as one Planck time, ${K.sci(K.TICK, 3)} seconds. A blink of your eye then lasts about ${K.sci(blink, 1)} ticks.`],
      ["Planck", "Max Planck was a physicist. Planck time, Planck length and Planck area are tiny natural units built from the constants of nature. A Planck length is 1.6 × 10<sup>−35</sup> metres, and a Planck area is a square that long on each side. The Planck satellite is a space telescope that mapped the microwave glow of our sky. They share the name and nothing else."],
      ["Lab kit", "The instruments of a scientist’s laboratory: clocks, a ruler, light, detectors and a glowing sky, built to the same standards as ours. Like the cells and the repair law, the kit is one of the premises."],
      ["Sketch", "Our name for the simulation on this site: the repair law with the sharing habit, and a lab kit for every scientist."],
      ["Measured and concluded", "Measured is what an instrument read: a colour, a temperature, a clock reading, a click. Concluded is what scientists work out from readings with a model: an age, a distance, a share of dark matter. This site keeps the two apart."],
      ["Big Bang", "The first frame of the film you get when you run the scientists’ growing space backwards on one clock. It is a conclusion. No clock on the holographic screen shows it."],
      ["Inflation", "A burst of growth that scientists add to the first instant of their model, so that the two sides of the sky had time to agree. A conclusion as well."],
      ["Error bar", "How unsure a measurement is. 13.797 ± 0.023 means the true value probably lies within 0.023 of 13.797. Two results that differ by an error bar or two agree."],
      ["Score", "For a set of readings: how far each one sits from the forecast, counted in error bars, squared and added up. About one point per reading is normal. A much larger score is a miss. Where readings share part of their error, the score counts that in."],
      ["Kelvin (K)", "Degrees above absolute zero, the coldest temperature there is. 0 K is −273.15 °C."],
      ["Redshift", "A measurement: how much longer the waves of a known colour arrive than they were sent. Redshift 1 means twice as long, redshift 1,090 means 1,091 times as long. That space stretched the waves on their way is what scientists conclude from it."],
      ["Microwave sky", "A faint glow of microwaves that reaches us from every direction. Its temperature is measured: 2.725 K. That it is the oldest light there is, is what scientists conclude."],
      ["Sound ruler", "Measured: galaxies bunch slightly at one favourite spacing. Concluded: sound waves in a hot early gas travelled that far before the gas cleared, and the spacing is about 480 million light-years today. Scientists use it as a ruler."],
      ["DESI", "A telescope in Arizona that maps millions of galaxies."],
      ["Dark matter", "Matter that nobody has seen. Scientists add it to their model because galaxies turn faster, and bend light more, than the matter they can see allows. On the holographic screen there is none."],
      ["Dark energy", "An energy of empty space. Scientists add it to their model because far exploding stars look fainter than the model allows without it. They write it Λ. On the holographic screen there is none: its size plays that part."],
      ["ΛCDM", "The scientists’ standard model of the universe: a space that grows by Einstein’s equations and holds ordinary matter, cold dark matter (CDM), light and a cosmological constant (Λ)."],
      ["Standard Model", "The rule book of particle physics: which particles exist and how likely each outcome in a detector is."],
      ["Born rule", "The rule that turns a quantum wave into odds: take the height of the wave and square it."],
      ["Neutrino", "A very light particle that flies through almost everything."],
      ["Megaparsec", "A distance of 3.26 million light-years. Scientists use it for the gaps between galaxies."]
    ];
    host.innerHTML = `<details class="dive" data-current><summary>Stuck on a word? Open the word list</summary><div class="dive-body"><dl class="kf-words">${list.map(([w, t]) => `<div><dt>${w}</dt><dd>${t}</dd></div>`).join("")}</dl></div></details>`;
    const open = () => { if (location.hash === "#kid-words") host.querySelector("details").open = true; };
    window.addEventListener("hashchange", open);
    open();
  }

  // How long light from redshift z travelled, in billions of years, on the
  // curve of the kit.
  const lookbackGyr = z => E.ageGyr * (1 - earthWait(0, 1 / (1 + z)) / earthHistory);

  // The drawing helpers, for the exhibits in kid_maps.js.
  window.KidFig = {TONE, INK, MUTED, LINE, GREY, tone, picked, fix, signed, pow10, sciText, txt, seg, dot, path, frame, anchorFor,
    figure, niceStep, the, shortName, chooser, selection, lookbackGyr};

  const start = () => { for (const f of [ageHow, weigh, brake, thermometer, skyTests, slitRule, alpha, scoreCard, swaps, words, jumps]) { try { f(); } catch (error) { console.error(error); } } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
