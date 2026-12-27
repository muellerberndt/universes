"use strict";

// Galaxy maps on the Expansion page: the sound ruler measured two ways, the
// round-ring test and the slice behind the last page of the survey. Drawn
// with the helpers of kid_figs.js.
(() => {
  const K = window.Kid, F = window.KidFig, M = window.OPH_MATCH_HISTORY, E = window.OPH_OUR_UNIVERSE;
  if (!K || !F || !M || !E) return;
  const {TONE, INK, MUTED, GREY, tone, fix, txt, seg, dot, path, frame, figure, chooser, selection, the, lookbackGyr} = F;
  const $ = id => document.getElementById(id);
  const MPC = 3.0856775814913673e22, MLY = 3.2615638, PLANCK_LENGTH = 1.616255e-35;
  // Critical density for h = 1 in kg per cubic metre, and the mass of a hydrogen atom in kg.
  const RHO_CRIT_H2 = 1.87834e-26, M_HYDROGEN = 1.6735575e-27;
  const BLUE = "#2b6cb0";
  const mid = pair => (pair[0] + pair[1]) / 2;
  const whole = x => K.grouped(BigInt(Math.round(x)));
  const rect = (x, y, w, h, fill, o = {}) =>
    `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(0, w).toFixed(1)}" height="${h.toFixed(1)}" rx="${o.rx ?? 0}" fill="${fill}"${o.opacity ? ` opacity="${o.opacity}"` : ""}${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.width || 1}"` : ""}/>`;
  const shape = (points, o = {}) =>
    `<path d="${points.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("")}Z" fill="${o.fill || "none"}"${o.opacity ? ` fill-opacity="${o.opacity}"` : ""} stroke="${o.stroke || "none"}" stroke-width="${o.width || 1.5}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} stroke-linejoin="round"/>`;
  const ring = (cx, cy, rx, ry, o = {}) =>
    `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${o.fill || "none"}"${o.opacity ? ` opacity="${o.opacity}"` : ""} stroke="${o.stroke || "none"}" stroke-width="${o.width || 1.5}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}/>`;
  // A fixed scatter, so that a cartoon looks the same on every visit.
  const dice = seed => { let s = seed; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; };
  // Two lengths with one shared power of ten.
  const twoLengths = (a, b) => {
    const e = Math.floor(Math.log10(a)), f = 10 ** e;
    return `${fix(a / f, 2)} and ${fix(b / f, 2)} × 10<sup>${String(e).replace("-", "−")}</sup> m`;
  };

  // Rows of ranges on one shared axis. A row: {label, short, value, lo, hi,
  // outer: [a, b], built, colour, hollow, text}.
  function rangeRows(w, rows, o) {
    const narrow = w < 640, L = narrow ? 8 : (o.left || 280), R = narrow ? 10 : (o.right || 112), T = o.mark ? 34 : 14, rowH = narrow ? 48 : 36;
    const ya = T + rowH * rows.length, h = ya + (o.axis ? 40 : 24);
    const X = v => L + (w - L - R) * (v - o.min) / (o.max - o.min);
    let s = "";
    for (let v = o.min; v <= o.max + 1e-9; v += o.step)
      s += seg(X(v), T - 4, X(v), ya, {stroke: "#eef2f5"}) + txt(X(v), ya + 16, o.tick ? o.tick(v) : String(v), {anchor: "middle", size: 11});
    if (o.mark) s += seg(X(o.mark.value), T - 10, X(o.mark.value), ya, {stroke: o.mark.colour || GREY, width: 1.6, dash: "5 4"})
      + txt(X(o.mark.value), T - 16, o.mark.label, {anchor: "middle", size: 11.5, weight: 700, fill: o.mark.colour || MUTED});
    rows.forEach((r, i) => {
      const y = T + rowH * i + (narrow ? 32 : rowH / 2), colour = r.colour, ink = colour === GREY ? MUTED : colour;
      if (narrow) s += txt(L, y - 14, r.short || r.label, {size: 11.5, weight: 600, fill: INK, halo: true}) + txt(w - R, y - 14, r.text, {anchor: "end", size: 12, weight: 700, fill: ink});
      else s += txt(L - 14, y + 4, r.label, {anchor: "end", size: 12.5, weight: 500, fill: INK}) + txt(w - R + 12, y + 4, r.text, {size: 12.5, weight: 700, fill: ink});
      if (!narrow) s += seg(L, y, w - R, y, {stroke: "#f1f4f6"});
      if (r.outer) s += seg(X(r.outer[0]), y, X(r.outer[1]), y, {stroke: colour, width: 1.6});
      if (r.lo !== undefined) s += rect(X(r.lo), y - 5, X(r.hi) - X(r.lo), 10, colour, {rx: 5, opacity: .38});
      if (r.built !== undefined) s += seg(X(r.built), y - 9, X(r.built), y + 9, {stroke: INK, width: 2.2});
      s += r.hollow ? dot(X(r.value), y, 5.5, "#fff", {stroke: colour, width: 2.5}) : dot(X(r.value), y, 5.5, colour, {stroke: "#fff", width: 1.5});
    });
    s += seg(L, ya, w - R, ya, {stroke: GREY});
    if (o.axis) s += txt(L + (w - L - R) / 2, h - 6, o.axis, {anchor: "middle", size: 11});
    return frame(w, h, s, o.alt);
  }

  // ---- 1 · A ruler made of sound ---------------------------------------------
  function ruler() {
    const host = $("kid-ruler"), U = window.OPH_ACOUSTIC_RULER, P = window.OPH_PARALLAX_HISTORY;
    if (!host || !U) return;
    const big = U.byLevel[202], earth = U.earth, input = big.inputsAtReferenceScale;
    const late = U.lateAngularInference["85"].odd, q = late.lengthQuantilesMpc, early = U.earlyDragMpc;
    const fewer = big.changedPhysicalDragMetres / MPC;
    const favourite = P ? P.desi202.absoluteRuler.rdragMpc / P.desi202.absoluteRuler.bestOneScale : null;
    const mly = x => Math.round(x * MLY);
    const fixedRuler = U.desiFixedEarlyRuler;
    // Enough decimals to tell the two ends of a narrow range apart.
    const digits = (lo, hi) => hi - lo < 2e-6 ? 7 : 6;
    host.innerHTML = `<h2 class="kid-h">A ruler made of sound</h2>
      <p class="kid-lead">Astronomers picture the young universe as a glowing fog of light and atoms that sound could travel through. In that picture every lump sent out a ripple, like a stone dropped into a pond. For our universe they work out that the fog lasted about 380,000 years. Then it cleared, and the ripples stopped where they were.</p>
      <p class="kid-lead">In that picture, galaxies later formed a little more often on those frozen rings. Pick any galaxy and you find slightly more neighbours at one special spacing, which astronomers put at about ${mly(earth.dragMpc)} million light-years. Astronomers call it the sound ruler and measure the universe with it. The same sound waves left the strongest spots on the microwave sky, the ones about 0.8° across on the Sky tab. Astronomers place that glow much farther away than any galaxy map, so the ruler looks small there.</p>
      <figure class="kid-fig"><div data-kf="pond"></div><figcaption>A cartoon. In real maps the extra crowding on the ring is faint. Astronomers need millions of galaxies to see it.</figcaption></figure>
      <h3 class="kf-h4">Way 1 · Work it out from four measurements</h3>
      <p class="kf-p">In the recipe, how far a ripple gets depends on how fast sound runs through the fog and how long the fog lasts. Atoms make the fog heavy and slow the sound down. The recipe needs four numbers. The four cards come from an older run with its own settings. Its astronomers got light, angles and clock times, and worked out four numbers from them. The baby astronomers make the same four measurements in their own small universes.</p>
      <div class="km-four">
        <article><i>1</i><h4>How thinly the atoms are spread</h4><p>Fire light through a column of gas and count what goes missing.</p><strong>${input.baryon_density}</strong><small>a density figure that astronomers call Ω<sub>b</sub>h². In the astronomers’ model it means about one hydrogen atom’s worth of ordinary matter in every ${fix(1 / (input.baryon_density * RHO_CRIT_H2 / M_HYDROGEN), 0)} cubic metres of space today.</small></article>
        <article><i>2</i><h4>How hot the sky is</h4><p>Count the glow of the sky in one colour on a calibrated detector.</p><strong>${input.temperature} K</strong><small>K stands for kelvin, degrees above absolute zero</small></article>
        <article><i>3</i><h4>Matter fraction in this flat model</h4><p>Measure the directions and redshifts of four flashes, then fit an expansion curve.</p><strong>${fix(100 * input.matter_fraction, 2)}%</strong><small>of the total cosmic density today in this fitted model</small><a href="#kid-weigh">See the four flashes →</a></article>
        <article><i>4</i><h4>Expansion rate in her model</h4><p>Time one echo between two astronomers and use the angles of their triangles.</p><strong>${input.hubble_rate}</strong><small>kilometres per second for each megaparsec. A megaparsec is 3.26 million light-years. In her model a beacon that far away drifts off at ${input.hubble_rate} km/s, and one twice as far drifts twice as fast.</small></article>
        <article class="out"><h4>Out comes the ruler</h4><strong>${fix(early, 2)} megaparsecs</strong><small>${mly(early)} million light-years</small></article>
      </div>
      <h4 class="kf-h4">The fog test: counting atoms with a beam of light</h4>
      <p class="kf-p">In the hot fog the atoms have let go of their electrons, and loose electrons knock light out of a beam. The more gas in the way, the more light goes missing. This is an experiment only a simulation allows: we hand the astronomer a test column of that gas, which comes with the kit. She fires 100 billion particles of light through one layer of it, then through two layers, then through eight, and counts the ones that fail to arrive.</p>
      <div class="kf-panel" data-kf="fog-panel"><div data-kf="pick"></div>
        <figure class="kid-fig"><div data-kf="fog"></div></figure>
        <p class="kf-verdict" data-kf="fog-say" aria-live="polite"></p></div>
      <aside class="kid-measure"><b>Our universe:</b> nobody can fire a beam through the early fog of our universe. Humans read the figure from the microwave sky, the glow that the fog left behind. The pattern of its warm and cool spots depends on how many atoms there were: ${earth.omegaB} ± ${earth.omegaBSigma}. <a href="${earth.lengthSource}">Planck satellite results ↗</a></aside>
      <h3 class="kf-h4">Way 2 · Read it off a map</h3>
      <p class="kf-p">The astronomer holds maps of the matter around her, one for each layer of distance. The frozen rings leave a faint ripple in how the lumps are spaced on twelve of those maps. The astronomer sorts the lumps by size, from broad blotches to fine speckles. She learns the ripple from every second size and checks it on the sizes in between. A map holds only so many lumps, so this answer is blurrier than the first. We stamped the rings into those maps ourselves, with the ruler of Way 1. So the test is whether a reader of maps can get that length back.</p>
      <figure class="kid-fig"><div data-kf="line"></div><figcaption data-kf="line-note"></figcaption></figure>
      <aside class="kid-box"><h3>A blurry ruler hides a mismatch</h3>
        <p>DESI is a telescope survey that maps millions of galaxies. It measured thirteen distances in our universe, each counted in sound rulers. The Level 202 OPH Universe predicts all thirteen. With the sharp ruler of Way 1 its predictions miss. The score adds up the squared misses, counted in error bars, and comes to ${fix(fixedRuler.chiSquare, 1)}. For ${fixedRuler.dof} distances a score near ${fixedRuler.dof} is normal, and higher is worse. Luck alone gives a score this high about once in ${Math.round(1 / fixedRuler.gaussianTail / 10) * 10} tries. With the blurry ruler of Way 2 the same comparison passes: a gap of that size would turn up by luck about ${Math.round(10 * late.predictiveTail)} times in 10.</p>
        <p>The blur only hides the mismatch. ${favourite ? `The ruler that would fit DESI’s distances best is ${fix(favourite, 1)} megaparsecs. That lies inside the blur of Way 2 and well away from the sharp ${fix(early, 2)}. ` : ""}An astronomer with nothing but the maps could not tell the two apart. One who also makes the four measurements can. DESI published its distances before we ran these universes, so this is a check after the fact. <a href="#kid-weigh">See the thirteen distances →</a></p></aside>
      <div data-kf="board"></div>`;
    const part = name => host.querySelector(`[data-kf="${name}"]`);

    figure(part("pond"), w => {
      const narrow = w < 700, gap = 12, pw = narrow ? w : (w - 2 * gap) / 3, ph = narrow ? 176 : 214, h = narrow ? 3 * ph + 2 * gap : ph;
      const titles = ["1 · A lump sends out a ripple", "2 · The fog clears, the ripple stops", "3 · Galaxies crowd on the ring"];
      const backs = ["#fde6cf", "#f1f5f8", "#11263a"];
      let s = "";
      for (let i = 0; i < 3; i++) {
        const x0 = narrow ? 0 : i * (pw + gap), y0 = narrow ? i * (ph + gap) : 0, cx = x0 + pw / 2, cy = y0 + 36 + (ph - 68) / 2, r = Math.min(pw * .34, (ph - 68) / 2 - 4);
        s += rect(x0, y0, pw, ph, backs[i], {rx: 12}) + txt(x0 + 14, y0 + 23, titles[i], {size: 12.5, weight: 700, fill: i === 2 ? "#fff" : INK});
        if (i === 0) {
          for (const [f, o] of [[.3, .95], [.52, .6], [.74, .32]]) s += ring(cx, cy, r * f, r * f, {stroke: "#c2410c", width: 2.2, opacity: o});
          for (const a of [-.6, .55, 2.2, 3.7]) {
            const ux = Math.cos(a), uy = Math.sin(a), tip = r * 1.02, back = tip - 9;
            s += seg(cx + ux * r * .82, cy + uy * r * .82, cx + ux * back, cy + uy * back, {stroke: "#9a3412", width: 2, cap: true});
            s += `<path d="M${(cx + ux * tip).toFixed(1)} ${(cy + uy * tip).toFixed(1)}L${(cx + ux * back - uy * 4.5).toFixed(1)} ${(cy + uy * back + ux * 4.5).toFixed(1)}L${(cx + ux * back + uy * 4.5).toFixed(1)} ${(cy + uy * back - ux * 4.5).toFixed(1)}Z" fill="#9a3412"/>`;
          }
          s += dot(cx, cy, 6, "#9a3412") + txt(cx, y0 + ph - 12, "sound travels outward", {anchor: "middle", size: 11.5, fill: "#9a3412", weight: 600});
        } else if (i === 1) {
          s += ring(cx, cy, r, r, {stroke: "#5f7d95", width: 3}) + dot(cx, cy, 6, "#5f7d95");
          s += txt(cx, y0 + ph - 12, "a frozen ring", {anchor: "middle", size: 11.5, fill: "#3e586a", weight: 600});
        } else {
          const roll = dice(7);
          for (let k = 0; k < 64; k++) s += dot(x0 + 10 + roll() * (pw - 20), y0 + 34 + roll() * (ph - 70), 1.3 + roll() * 1.2, "#dfe9f2");
          for (let k = 0; k < 22; k++) { const a = roll() * 2 * Math.PI, d = r * (.95 + roll() * .1); s += dot(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.6 + roll() * 1.3, "#ffd27a"); }
          for (let k = 0; k < 6; k++) s += dot(cx + (roll() - .5) * 14, cy + (roll() - .5) * 14, 1.6 + roll() * 1.2, "#ffd27a");
          s += ring(cx, cy, r, r, {stroke: "#ffd27a", width: 1, dash: "3 5", opacity: .7});
          s += seg(cx, cy, cx + r, cy, {stroke: "#fff", width: 1.6}) + seg(cx, cy - 5, cx, cy + 5, {stroke: "#fff", width: 1.6}) + seg(cx + r, cy - 5, cx + r, cy + 5, {stroke: "#fff", width: 1.6});
          s += txt(cx, y0 + ph - 12, "one sound ruler: " + mly(earth.dragMpc) + " million light-years", {anchor: "middle", size: 11.5, fill: "#fff", weight: 600});
        }
      }
      return frame(w, h, s, "Three pictures of the astronomers’ story. A lump in the hot fog sends out a ripple of sound. The fog clears and the ripple stops as a ring. Later, galaxies sit slightly more often on that ring.");
    });

    // The fog test follows the level rail.
    const fogList = [...K.SMALL, 202];
    let redraw = () => {};
    const current = selection(part("fog-panel"), () => redraw());
    const shown = () => { const n = current(); return n === "earth" ? 202 : n; };
    const redrawFog = figure(part("fog"), w => {
      const n = shown(), a = U.byLevel[n], col = tone(n), narrow = w < 640;
      const L = narrow ? 2 : 86, R = narrow ? 2 : 250, rowH = narrow ? 62 : 46, T = 8, unit = (w - L - R) / 8, h = T + 3 * rowH + 4;
      let s = `<defs>${[1, 2, 8].map((j, i) => `<linearGradient id="km-fog-${n}-${i}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#e2a93b" stop-opacity="1"/><stop offset="1" stop-color="#e2a93b" stop-opacity="${Math.max(.06, 1 - a.lost[i] / a.trials[i]).toFixed(3)}"/></linearGradient>`).join("")}</defs>`;
      [1, 2, 8].forEach((j, i) => {
        const y = T + i * rowH + (narrow ? 34 : rowH / 2), lost = a.lost[i], share = lost / a.trials[i];
        const words = (j === 1 ? "1 layer" : j + " layers"), result = fix(100 * share, share < .01 ? 4 : 2) + "% lost";
        if (narrow) s += txt(L, y - 18, words, {size: 12, weight: 700, fill: INK}) + txt(w - R, y - 18, result + " · " + whole(lost), {anchor: "end", size: 11.5, weight: 600, fill: col});
        else s += txt(L - 12, y + 4, words, {anchor: "end", size: 12.5, weight: 700, fill: INK});
        s += rect(L, y - 11, j * unit, 22, "#e9f0f4", {rx: 6, stroke: "#cbd8e0"});
        s += rect(L + 2, y - 4, j * unit - 4, 8, `url(#km-fog-${n}-${i})`, {rx: 4});
        const roll = dice(31 + j);
        for (let k = 0; k < j * 7; k++) s += dot(L + 4 + roll() * (j * unit - 8), y - 8 + roll() * 16, 1.4, "#5f7d95");
        for (let k = 1; k < j; k++) s += seg(L + k * unit, y - 11, L + k * unit, y + 11, {stroke: "#cbd8e0"});
        if (!narrow) s += txt(L + j * unit + 12, y + 4, `${result}<tspan dx="8" style="font-size:11.5px;font-weight:400;fill:${MUTED}">${whole(lost)} missing</tspan>`, {size: 13, weight: 700, fill: col});
      });
      return frame(w, h, s, `The fog test in ${the(n)}: ` + [1, 2, 8].map((j, i) => `${j} layer${j > 1 ? "s" : ""} lose ${fix(100 * a.lost[i] / a.trials[i], 4)} percent of the beam`).join(", ") + ".");
    });
    redraw = () => {
      const n = shown(), a = U.byLevel[n], [lo, hi] = a.baryonFromEightfold99, one = a.lost[0] / a.trials[0], two = a.lost[1] / a.trials[1];
      part("pick").innerHTML = chooser(fogList, n);
      part("fog-say").innerHTML = (n === 202
        ? `<b>Level 202 OPH Universe:</b> the gas is thin. One layer stops 1 particle of light in ${whole(1 / one)}, which is why the counter needs 100 billion of them.`
        : `<b>${K.name(n)}:</b> one layer swallows ${fix(100 * one, 2)}% of the beam. Two layers swallow ${fix(100 * two, 2)}%, a little less than double, because the second layer only gets what the first let through.`)
        + ` From the eight-layer count alone the astronomer reads the density figure as <b>${fix(lo, digits(lo, hi))} to ${fix(hi, digits(lo, hi))}</b>. We had typed in ${input.baryon_density}.`
        + (a.changedBaryonInput ? ` In a second run we built this universe with ${fix(a.changedBaryonInput, 5)} and told nobody. The counter read ${fix(a.changedBaryonInput, 5)}.` : "")
        + ` The gas obeys a fog formula that we supplied, and the astronomer runs the same formula backwards. So the test shows how sharply a count pins the number down. It is a reading of our own input.`;
      redrawFog();
    };
    redraw();

    const rows = [
      {label: "Level 202 · worked out from four measurements", short: "Level 202 · worked out", value: early, colour: TONE.big, text: fix(early, 2)},
      {label: "Level 202 · read off twelve maps of matter", short: "Level 202 · read off maps", value: q[2], lo: q[1], hi: q[3], outer: [q[0], q[4]], colour: TONE.big, text: fix(q[2], 1) + " ± " + fix((q[3] - q[1]) / 2, 1)},
      {label: "Our universe · from the microwave sky", short: "Our universe · microwave sky", value: earth.dragMpc, lo: earth.dragMpc - earth.dragSigmaMpc, hi: earth.dragMpc + earth.dragSigmaMpc, colour: TONE.earth, text: earth.dragMpc + " ± " + earth.dragSigmaMpc},
      {label: "Control · a universe built with fewer atoms", short: "Control · fewer atoms", value: fewer, colour: GREY, text: fix(fewer, 2)}
    ];
    if (favourite) rows.push({label: "The ruler DESI’s thirteen distances would fit best", short: "DESI’s best-fitting ruler", value: favourite, colour: TONE.earth, hollow: true, text: fix(favourite, 1)});
    figure(part("line"), w => rangeRows(w, rows, {min: 145, max: 151, step: 1, left: 330, axis: "length of the sound ruler, in megaparsecs",
      alt: "Lengths of the sound ruler in megaparsecs. " + rows.map(r => r.label + ": " + r.text).join(". ") + "."}));
    part("line-note").innerHTML = `The bars are error bars. They show how unsure a measurement is: a thick bar holds the answer 68 times out of 100, the thin line 95 times. The two ways agree with each other and with the ruler humans get from the microwave sky. That last match is built in: the kit copies the model that best matches that sky. In the control run the astronomers read a density figure of ${fix(big.changedBaryonInput, 5)} instead of ${input.baryon_density}, and their ruler came out ${fix(100 * (fewer / early - 1), 1)}% longer.${favourite ? " The hollow circle belongs to DESI, a telescope survey of galaxies in our universe. The box below says what it means." : ""}`;

    K.board(part("board"), {
      columns: [
        {label: "Light lost in one layer of gas", short: "Fog test", hint: "out of 100 billion particles of light", cell: n => {
          if (n === "earth") return {html: "no beam", sub: "humans read the atoms off the microwave sky"};
          const a = U.byLevel[n], share = a.lost[0] / a.trials[0];
          return {html: fix(100 * share, share < .01 ? 4 : 2) + "%", sub: whole(a.lost[0]) + " went missing"};
        }},
        {label: "Density figure, read from eight layers", short: "Atoms", hint: "how thinly the atoms are spread, Ω<sub>b</sub>h²", cell: n => {
          if (n === "earth") return {html: earth.omegaB + " ± " + earth.omegaBSigma, sub: "Planck satellite"};
          const [lo, hi] = U.byLevel[n].baryonFromEightfold99;
          return {html: fix((lo + hi) / 2, 5), sub: "between " + fix(lo, digits(lo, hi)) + " and " + fix(hi, digits(lo, hi))};
        }},
        {label: "Length of the sound ruler", short: "Ruler", hint: "worked out from the four measurements", cell: n => {
          if (n === "earth") return {html: earth.dragMpc + " ± " + earth.dragSigmaMpc + " megaparsecs", sub: mly(earth.dragMpc) + " million light-years, from the Planck satellite’s map of the sky"};
          const metres = U.byLevel[n].physicalDragMetres, planck = metres / PLANCK_LENGTH;
          return n === 202 ? {html: fix(metres / MPC, 2) + " megaparsecs", sub: mly(metres / MPC) + " million light-years"}
            : {html: K.length(metres, 4), sub: fix(planck, planck < 10 ? 2 : 1) + " Planck lengths"};
        }},
        {label: "Rulers across the horizon", short: "Rulers across", hint: "edge to edge, in the astronomers’ model today", cell: n => {
          const metres = n === "earth" ? earth.dragMpc * MPC : U.byLevel[n].physicalDragMetres;
          return {html: fix(2 * K.radius(n) / metres, 1)};
        }}
      ],
      note: `The baby universes get the same recipe, shrunk. Read their rows as a scale model. A baby universe is far too hot and too small for real atoms, and its sound ruler is shorter than anything a galaxy could sit on: ${fix(U.byLevel[4].physicalDragMetres / PLANCK_LENGTH, 2)} Planck lengths at Level 4. A Planck length is 1.6 × 10<sup>−35</sup> metres, the shortest length that today’s physics can describe. A baby layer swallows ${fix(100 * U.byLevel[4].lost[0] / U.byLevel[4].trials[0], 2)}% of the beam and a Level 202 layer ${fix(100 * big.lost[0] / big.trials[0], 4)}%. That difference is our doing. Undiluted, the gas of a baby universe would let no light through, so we thinned its test column by a known factor. The astronomer puts the factor back when working out the density figure. About the same number of rulers fit across every universe, which is what a scaled copy looks like. The baby rows read ${fix(2 * K.radius(4) / U.byLevel[4].physicalDragMetres, 1)} where Level 202 reads ${fix(2 * K.radius(202) / big.physicalDragMetres, 1)}, because the baby universes use a slightly simplified copy of the recipe.`,
      who: ["The four numbers of our own universe, the recipe for the fog, which says how the gas lets go of the light as it cools, the test column of gas and the ring pattern stamped into the maps of matter.",
        "It delivers the readings of the other homes, among them the glow of the sky and the twelve maps of matter, to the astronomer at home 0.",
        "The density figure, from the missing light, and the length of the ruler, from the four measurements and the recipe."]
    });
  }

  // ---- 2 · Are the rings round? ------------------------------------------------
  function bubble() {
    const host = $("kid-bubble"), R = window.OPH_RADIAL_RULER;
    if (!host || !R) return;
    const big = R.level202, own = big.measuredTemplate, free = big.freeWave, boot = big.componentBootstrap.percentiles, ours = R.ourUniverse;
    const prep = R.changedPreparation, z = R.redshift;
    const geometry = mid(big.geometryRatio), earthShape = ours.ratio / geometry, earthShape68 = ours.ratio68.map(v => v / geometry);
    const d = [own.predictedMean[0] / ours.values[0] - 1, own.predictedMean[1] / ours.values[1] - 1];
    // The doubt of the Level 202 astronomers alone: the combined spread minus DESI's.
    const model = [[own.totalCov[0][0] - ours.covariance[0][0], own.totalCov[0][1] - ours.covariance[0][1]], [own.totalCov[1][0] - ours.covariance[1][0], own.totalCov[1][1] - ours.covariance[1][1]]];
    const exact = big.earlyCalibrated.prediction;
    const angle = v => fix(180 / Math.PI / v, 2) + "°";
    const cases = [
      ["Built round", "We left the rings alone.", [1, 1], prep.primary],
      ["Built 8% shallower", "Every ring squashed in depth.", [1, .92], prep["radial-change"]],
      ["Built 8% wider", "Every ring stretched across the sky.", [1.08, 1], prep["transverse-change"]]
    ];
    // Each departure from round is drawn three times too strong, so that the eye can see it.
    const strong = v => 1 + 3 * (v - 1);
    const drawing = (built, seen) => {
      const cx = 130, cy = 74, r = 48, base = 148;
      return `<svg viewBox="0 0 260 172" role="img" aria-label="A ring built with width ${built[0]} and depth ${built[1]} of a round one. The astronomers measured width ${seen[0]} and depth ${seen[1]}. The drawing exaggerates the difference three times.">
        ${ring(cx, cy, r, r, {fill: "#eef3f6", stroke: "#b9c7d1", width: 1})}
        ${ring(cx, cy, r * strong(seen[1]), r * strong(seen[0]), {stroke: BLUE, width: 4, opacity: .85})}
        ${ring(cx, cy, r * strong(built[1]), r * strong(built[0]), {stroke: INK, width: 1.4, dash: "4 4"})}
        ${seg(cx - r - 16, base + 12, cx + r + 16, base + 12, {stroke: GREY})}<path d="M${cx + r + 16} ${base + 12}l-6 -4v8z" fill="${GREY}"/>
        ${txt(cx, base + 3, "depth, along the line of sight", {anchor: "middle", size: 10.5})}
        ${txt(cx - r - 14, cy + 4, "width", {anchor: "end", size: 10.5})}</svg>`;
    };
    host.innerHTML = `<h2 class="kid-h">Are the rings round?</h2>
      <p class="kid-box"><b>Short answer.</b> Yes, as far as anyone can tell. Their size on the sky is another matter.</p>
      <p class="kid-lead">In the astronomers’ picture a frozen ripple is a hollow ball, as deep as it is wide. An astronomer cannot walk around it with a tape measure. She sees the width as an angle on the sky. She sees the depth as a change in colour, because light from the far side has been stretched a little more on its way. Turning an angle and a colour into two lengths takes a recipe for how space has grown. With the right recipe the ball comes out round. With a wrong one it comes out as an egg.</p>
      <figure class="kid-fig"><div data-kf="view" style="max-width:840px"></div><figcaption>A sketch, far from true scale. Humans call this the Alcock–Paczyński test, after the two astronomers who proposed it in 1979.</figcaption></figure>
      <h3 class="kf-h4">First, a test of the astronomers’ eyes</h3>
      <p class="kf-p">Two astronomers work together here: Ada at home 0 and Bea at home 3. On the holographic screen their triangles touch. In the space they work out from their notes they sit ${fix(mid(R.byLevel[202].mirrorMetresFine) / MPC * MLY, 1)} million light-years apart in the Level 202 OPH Universe. They share ${whole(R.byLevel[202].sampleCount)} readings from 128 thin slices of space, one behind the other. We built the galaxy pattern three times: once round, once with every ring 8% shallower, once with every ring 8% wider. We did not say which was which.</p>
      <div class="kf-tests km-shapes">${cases.map(([title, text, built, seen]) => `<article><h4>${title}</h4><p>${text} They measured width × ${fix(seen[0], 3)} and depth × ${fix(seen[1], 3)}.</p>${drawing(built, seen)}</article>`).join("")}</div>
      <div class="kid-keys"><span><i style="background:#eef3f6;border:1px solid #b9c7d1"></i>a perfectly round ring</span><span><i class="rule" style="border-color:#142d43"></i>what we built</span><span><i style="background:none;border:3px solid ${BLUE}"></i>what the astronomers measured</span><span>Every squash and stretch is drawn three times too strong, so that you can see it.</span></div>
      <h3 class="kf-h4">So, round or egg?</h3>
      <p class="kid-box"><b>Short answer.</b> Round. Every coloured bar includes 1, and both rings we built as eggs are caught.</p>
      <p class="kf-p">The chart shows depth divided by width. A perfect ball sits at 1. The astronomers read the ripple twice. Once they use our template, the recipe for what the ripple looks like. Once they have to find the ripple alone.</p>
      <figure class="kid-fig"><div data-kf="round"></div><figcaption>The bars are error bars: a thick bar holds the answer 68 times out of 100, the thin line 95 times. The reader without a template gets the blurrier answer. In the two control rows the black tick marks what we built and the grey dot what the astronomers read. For our universe we divided DESI’s two readings by each other and used the growth history of Level 202 to turn them into lengths. All three coloured bars include 1. Round, as far as anyone can tell.</figcaption></figure>
      <h3 class="kf-h4">Round, yes. The same size on the sky? Not quite.</h3>
      <div class="kf-two km-pair"><figure class="kid-fig"><div data-kf="pair"></div>
        <div class="kid-keys"><span><i class="earth"></i>DESI in our universe</span><span><i class="big"></i>what the Level 202 astronomers measured</span><span><i style="background:#4c3a9a;border-radius:0;transform:rotate(45deg);width:9px;height:9px"></i>the exact value of their universe</span><span><i class="rule"></i>same shape as DESI’s ring, any size</span></div>
        <figcaption>Both axes count sound rulers, so a point further right or further up is a ring that looks smaller. An oval is an error bar for two readings at once. The inner oval holds the answer 68 times out of 100. The outer one, drawn for DESI, holds it 95 times.</figcaption></figure>
      <div><p class="kf-p">DESI reads the ring in galaxies at one redshift. Astronomers work out that their light set out ${fix(lookbackGyr(z), 1)} billion years ago. It reports two numbers, and both count sound rulers. The first is the distance to those galaxies, counted in rulers: <b>${fix(ours.values[0], 2)} ± ${fix(ours.marginalErrors[0], 2)}</b>. The more rulers fit into the distance, the smaller one ruler looks on the sky. The second does the same job for depth: <b>${fix(ours.values[1], 2)} ± ${fix(ours.marginalErrors[1], 2)}</b>. The bigger it is, the smaller the change of colour from the near side of the ring to the far side. So a bigger number means a smaller-looking ring.</p>
        <p class="kf-p">The Level 202 astronomers measured the same two numbers on their own sky: <b>${fix(own.predictedMean[0], 2)} ± ${fix(Math.sqrt(model[0][0]), 2)}</b> and <b>${fix(own.predictedMean[1], 2)} ± ${fix(Math.sqrt(model[1][1]), 2)}</b>. Their ring looks ${fix(100 * d[0], 1)}% smaller across and ${fix(100 * d[1], 1)}% thinner in depth. In angles: one sound ruler covers ${angle(ours.values[0])} of our sky, about six full Moons side by side, and ${angle(own.predictedMean[0])} of theirs.</p>
        <p class="kf-p">A gap of this size would turn up by luck about once in ${Math.round(1 / own.predictiveTail / 10) * 10} tries. The purple dot sits close to the dashed line, so the shape agrees and the size is off. These two readings are two of DESI’s thirteen distances. So this is the mismatch from the box above, seen once more, this time on a ring that the astronomers measured themselves.</p>
        <p class="kf-p">Three things to keep in mind. The diamond marks the exact value of the Level 202 OPH Universe, ${fix(exact[0], 2)} and ${fix(exact[1], 2)}, which only its builders know. We placed the 128 slices at the distance of DESI’s ring on purpose. And DESI published its numbers before we ran this, so it is a check after the fact. <a href="${ours.source}">DESI results ↗</a></p></div></div>
      <div data-kf="board"></div>
      <details class="dive" id="kid-gap"><summary>How far apart are the two astronomers?</summary><div class="dive-body"><p class="kid-box"><b>Short answer.</b> At Level 202 one light echo puts Ada and Bea millions of light-years apart, in the space they work out. In the baby universes the gap comes out a small fraction of a Planck length.</p><div data-kf="gap-board"></div></div></details>`;
    const part = name => host.querySelector(`[data-kf="${name}"]`);

    figure(part("view"), w => {
      const narrow = w < 620, h = narrow ? 226 : 262, ex = narrow ? 22 : w * .1, cx = narrow ? w * .7 : w * .64, cy = h / 2 - 8, r = narrow ? 50 : 74;
      const tangent = Math.asin(r / (cx - ex)), reach = (cx - ex) * Math.cos(tangent) + r * .7;
      let s = `<defs><linearGradient id="km-view" x1="0" x2="1"><stop offset="0" stop-color="#f0a23b"/><stop offset="1" stop-color="#b3261e"/></linearGradient></defs>`;
      for (const sign of [1, -1]) s += seg(ex, cy, ex + Math.cos(tangent) * reach, cy - sign * Math.sin(tangent) * reach, {stroke: "#9fb3c2", width: 1.4, dash: "4 4"});
      s += ring(cx, cy, r, r, {stroke: "url(#km-view)", width: 5});
      const roll = dice(11);
      for (let k = 0; k < 26; k++) { const a = roll() * 2 * Math.PI, dd = r * (.93 + roll() * .14); s += dot(cx + Math.cos(a) * dd, cy + Math.sin(a) * dd, 2 + roll() * 1.4, "#31465a"); }
      s += dot(cx, cy, 3.5, "#31465a");
      // The two things an astronomer can read: an angle and a change of colour.
      const arcR = (cx - ex) * (narrow ? .36 : .4), ax = ex + arcR * Math.cos(tangent), ay = arcR * Math.sin(tangent);
      s += `<path d="M${ax.toFixed(1)} ${(cy - ay).toFixed(1)}A${arcR.toFixed(1)} ${arcR.toFixed(1)} 0 0 1 ${ax.toFixed(1)} ${(cy + ay).toFixed(1)}" fill="none" stroke="${INK}" stroke-width="2.2"/>`;
      s += txt(ax, cy - ay - 12, narrow ? "width: an angle" : "width: an angle on the sky", {anchor: "middle", size: 12, weight: 700, fill: INK, halo: true});
      const yb = cy + r + 20;
      s += seg(cx - r, yb, cx + r, yb, {stroke: INK, width: 2.2}) + seg(cx - r, yb - 6, cx - r, yb + 6, {stroke: INK, width: 2.2}) + seg(cx + r, yb - 6, cx + r, yb + 6, {stroke: INK, width: 2.2});
      s += txt(cx, yb + 19, narrow ? "depth: a change in colour" : "depth: the far side arrives a little redder", {anchor: narrow ? "end" : "middle", size: 12, weight: 700, fill: INK});
      s += txt(cx - r * .72, cy - r - 9, "near side", {anchor: "end", size: 11, fill: "#b9741a", weight: 600}) + txt(cx + r * .72, cy - r - 9, "far side", {size: 11, fill: "#b3261e", weight: 600});
      s += dot(ex, cy, 11, "#fff", {stroke: TONE.big, width: 3}) + dot(ex + 3, cy, 3.6, TONE.big);
      s += txt(Math.max(ex, 34), cy + 30, "astronomer", {anchor: "middle", size: 11.5, weight: 600, fill: TONE.big});
      return frame(w, h, s, "An astronomer looks at a ring of galaxies. The width of the ring shows as an angle on the sky. The depth shows as a change in the colour of the light between the near side and the far side.");
    });

    const rows = [
      {label: "Level 202 · ripple read with our template", short: "Level 202 · with template", value: own.medianRatio, lo: own.radialToTransverseRatio68[0], hi: own.radialToTransverseRatio68[1], colour: TONE.big,
        text: fix(own.radialToTransverseRatio68[0], 2) + " to " + fix(own.radialToTransverseRatio68[1], 2)},
      {label: "Level 202 · ripple read without a template", short: "Level 202 · no template", value: free.ratio, lo: boot[1][2], hi: boot[3][2], outer: [boot[0][2], boot[4][2]], colour: TONE.big,
        text: fix(boot[1][2], 2) + " to " + fix(boot[3][2], 2)},
      {label: "Our universe · DESI’s ring, with Level 202’s growth history", short: "Our universe · DESI", value: earthShape, lo: earthShape68[0], hi: earthShape68[1], colour: TONE.earth,
        text: fix(earthShape68[0], 2) + " to " + fix(earthShape68[1], 2)},
      {label: "Control · built 8% shallower", short: "Control · 8% shallower", value: prep["radial-change"][1] / prep["radial-change"][0], built: .92, colour: GREY, text: fix(prep["radial-change"][1] / prep["radial-change"][0], 3)},
      {label: "Control · built 8% wider", short: "Control · 8% wider", value: prep["transverse-change"][1] / prep["transverse-change"][0], built: 1 / 1.08, colour: GREY, text: fix(prep["transverse-change"][1] / prep["transverse-change"][0], 3)}
    ];
    figure(part("round"), w => rangeRows(w, rows, {min: .88, max: 1.12, step: .04, left: 384, tick: v => fix(v, 2), mark: {value: 1, label: "round", colour: INK},
      axis: "depth of the ripple divided by its width", alt: "Depth divided by width of the ripple. " + rows.map(r => r.label + ": " + r.text).join(". ") + ". A value of 1 is round."}));

    // Two readings measured together: an oval of doubt for each universe.
    figure(part("pair"), w => {
      const h = Math.round(Math.min(430, Math.max(310, w * .78))), L = 52, Rm = 14, T = 12, B = 46;
      const x0 = 16.8, x1 = 18.15, y0 = 18.35, y1 = 20.7;
      const X = v => L + (w - L - Rm) * (v - x0) / (x1 - x0), Y = v => T + (h - T - B) * (1 - (v - y0) / (y1 - y0));
      const oval = (c, cov, size) => {
        const a = Math.sqrt(cov[0][0]), b = cov[0][1] / a, dd = Math.sqrt(cov[1][1] - b * b), pts = [];
        for (let i = 0; i < 72; i++) { const t = i * Math.PI / 36; pts.push([X(c[0] + size * a * Math.cos(t)), Y(c[1] + size * (b * Math.cos(t) + dd * Math.sin(t)))]); }
        return pts;
      };
      let s = "";
      for (let v = 17; v <= 18.01; v += .5) s += seg(X(v), T, X(v), h - B, {stroke: "#eef2f5"}) + txt(X(v), h - B + 16, fix(v, 1), {anchor: "middle", size: 11});
      for (let v = 18.5; v <= 20.51; v += .5) s += seg(L, Y(v), w - Rm, Y(v), {stroke: "#eef2f5"}) + txt(L - 6, Y(v) + 4, fix(v, 1), {anchor: "end", size: 11});
      s += seg(L, h - B, w - Rm, h - B, {stroke: GREY}) + seg(L, T, L, h - B, {stroke: GREY});
      // Same shape as DESI's ring, any size.
      s += seg(X(x0), Y(x0 / ours.ratio), X(x1), Y(x1 / ours.ratio), {stroke: GREY, width: 1.5, dash: "5 4"});
      s += shape(oval(ours.values, ours.covariance, 2.486), {fill: TONE.earth, opacity: .1, stroke: TONE.earth, width: 1.2});
      s += shape(oval(ours.values, ours.covariance, 1.515), {fill: TONE.earth, opacity: .18, stroke: TONE.earth, width: 1.6});
      s += shape(oval(own.predictedMean, model, 1.515), {fill: TONE.big, opacity: .2, stroke: TONE.big, width: 1.6});
      s += dot(X(ours.values[0]), Y(ours.values[1]), 5.5, TONE.earth, {stroke: "#fff", width: 1.5}) + dot(X(own.predictedMean[0]), Y(own.predictedMean[1]), 5.5, TONE.big, {stroke: "#fff", width: 1.5});
      s += `<path d="M${X(exact[0]).toFixed(1)} ${(Y(exact[1]) - 6).toFixed(1)}l6 6l-6 6l-6 -6z" fill="#4c3a9a" stroke="#fff" stroke-width="1.3"/>`;
      // Labels sit just outside the ovals: below the lowest point of DESI's, above the highest point of Level 202's.
      const low = Math.sqrt(ours.covariance[1][1]), high = Math.sqrt(model[1][1]);
      s += txt(X(ours.values[0] - 2.486 * ours.covariance[0][1] / low), Y(ours.values[1] - 2.486 * low) + 17, "our universe (DESI)", {anchor: "middle", size: 12, weight: 700, fill: TONE.earth, halo: true});
      s += txt(X(own.predictedMean[0] + 1.515 * model[0][1] / high), Y(own.predictedMean[1] + 1.515 * high) - 9, "Level 202 OPH Universe", {anchor: "middle", size: 12, weight: 700, fill: TONE.big, halo: true});
      s += txt(L + (w - L - Rm) / 2, h - 8, w < 430 ? "across the sky, in sound rulers →" : "across the sky: sound rulers in the distance · more = smaller ring →", {anchor: "middle", size: 11.5});
      s += txt(13, T + (h - T - B) / 2, w < 430 ? "in depth, in sound rulers →" : "in depth: the same count · more = thinner ring →", {anchor: "middle", rotate: -90, size: 11.5});
      return frame(w, h, s, `Two readings of the ring. DESI in our universe: ${fix(ours.values[0], 2)} across and ${fix(ours.values[1], 2)} in depth. Level 202 OPH Universe: ${fix(own.predictedMean[0], 2)} and ${fix(own.predictedMean[1], 2)}.`);
    });

    const ticksOf = n => R.byLevel[n].observer0EchoTicks;
    K.board(part("board"), {
      columns: [
        {label: "Ripple spacing: width and depth", short: "Spacing", hint: "from crest to crest, read without a template", cell: n => {
          if (n === "earth") return {html: fix(ours.values[0], 2) + " ± " + fix(ours.marginalErrors[0], 2) + " and " + fix(ours.values[1], 2) + " ± " + fix(ours.marginalErrors[1], 2), sub: "DESI counts in sound rulers and reports no metres"};
          const [a, b] = R.byLevel[n].reconstructedWaveMetres;
          return n === 202 ? {html: fix(a / MPC, 1) + " and " + fix(b / MPC, 1) + " megaparsecs", sub: Math.round(a / MPC * MLY) + " and " + Math.round(b / MPC * MLY) + " million light-years"} : {html: twoLengths(a, b)};
        }},
        {label: "Depth divided by width", short: "Shape", hint: "1 is perfectly round", cell: n => n === "earth"
          ? {html: fix(earthShape, 3), sub: "error bar: " + fix(earthShape68[0], 2) + " to " + fix(earthShape68[1], 2) + ", with Level 202’s growth history for the distances"}
          : {html: fix(R.byLevel[n].ratio, 3), sub: "error bar: " + fix(boot[1][2], 2) + " to " + fix(boot[3][2], 2)}}
      ],
      gap: "Same pattern, shrunk to each universe · 194 doublings separate Level 8 from Level 202",
      note: `Every simulated universe returns the same shape, ${fix(R.byLevel[202].ratio, 3)}, and each error bar includes 1. Round. The baby universes carry the same prepared pattern at their own size, so read their rows as a scale model. The reader without a template measures from crest to crest of the ripple. That spacing is close to the sound ruler and defined differently, so the two lengths should not be compared digit for digit. The readings come from ideal counters on a finished patch of the holographic screen. They do not show galaxies forming.`,
      who: ["The pattern of matter in the slices, calibrated counters, the speed of light and light on straight paths through flat space.",
        "It delivers the readings to both astronomers, Ada at home 0 and Bea at home 3.",
        "The spacing of the ripple in width and in depth, and so its shape."]
    });
    K.board(part("gap-board"), {
      columns: [
        {label: "Gap between the two astronomers", short: "Gap", hint: "from one light echo", cell: n => {
          if (n === "earth") return {html: "no echo", sub: "it would need a friend with a mirror in another galaxy"};
          const [a, b] = R.byLevel[n].mirrorMetresFine;
          return n === 202 ? {html: fix((a + b) / 2 / MPC * MLY, 2) + " million light-years"}
            : {html: K.length((a + b) / 2, 4), sub: fix((a + b) / 2 / PLANCK_LENGTH, 3) + " Planck lengths"};
        }}
      ],
      gap: "Same echo, shrunk to each universe · 194 doublings separate Level 8 from Level 202",
      note: `One astronomer flashes a light, the other sends it back, and half the trip time gives the gap. In their picture space grew a little while the light was on its way, ${fix(100 * (R.byLevel[202].mirrorMetresFine[1] / R.byLevel[202].mirrorMetresFine[0] - 1), 3)}% in the Level 202 OPH Universe, so the gap is known to within that margin. The four colour readings of the echo tell them how much it grew, so they need no recipe for the growth. In the baby universes the two astronomers stand a small fraction of a Planck length apart, closer than any real length allows. Treat those rows as a scale model. At Level 4 the echo is back after ${fix(ticksOf(4), 3)} ticks, before the clock’s 1/64-tick display has moved once. That display alone gives only an upper limit, ${K.sci(R.byLevel[4].mirrorMetresCoarse[1], 3)} m. The number in the board comes from the clock’s two fine hands. <a href="#kid-weigh">The echo and its clock are on the Age &amp; size tab →</a>`
    });
  }

  // ---- 3 · What lies behind the last page of the map? --------------------------
  function slice() {
    const host = $("kid-slice"), C = window.OPH_LIGHT_CONE;
    if (!host || !C) return;
    const wrap = C.comparisons.periodic, open = C.comparisons.evolving, part60 = C.comparisons.partial, next = C.oneMoreSlice;
    const total = next.open.total, level = C.byLevel[202];
    const pct = (x, digits = 1) => fix(100 * x, digits) + "%";
    const depthGly = mid(level.farBoundarySeparationMetres) / MPC * MLY / 1e3;
    const openFit = C.surveyFits && C.surveyFits.desi, ringData = window.OPH_RADIAL_RULER;
    const ringOnOpenMap = openFit && ringData ? `<p class="kf-p">The open map also moves the ring of the section above a little. Read on the open map, its two numbers come out as ${fix(openFit.prediction[0], 2)} and ${fix(openFit.prediction[1], 2)}. The first map gave ${fix(ringData.level202.measuredTemplate.predictedMean[0], 2)} and ${fix(ringData.level202.measuredTemplate.predictedMean[1], 2)}, and DESI measured ${fix(openFit.observed[0], 2)} and ${fix(openFit.observed[1], 2)} in our universe. A gap of that size from DESI would turn up by luck about once in ${Math.round(1 / openFit.predictiveTail)} tries. For the first map it was once in ${Math.round(1 / ringData.level202.measuredTemplate.predictiveTail / 10) * 10}. The open map sits closer to DESI, and a mismatch remains.</p>` : "";
    host.innerHTML = `<h2 class="kid-h">What lies behind the edge of the map?</h2>
      <p class="kid-box"><b>Short answer.</b> Whatever we built there. The notes so far fit both endings we built, and one look past the edge shows the astronomers which one they live in.</p>
      <p class="kid-lead">The two astronomers have mapped 128 thin slices of space, one behind the other. Then they point the same instrument just past the last one. In many old video games a character who walks off the right edge of the screen comes back in on the left. Does a universe do that?</p>
      <div class="kf-panel" data-kf="worlds">
        <div class="kd-jumps" role="group" aria-label="Choose how the map continues"><button type="button" data-km-world="wrap" aria-pressed="true">A world that wraps around</button><button type="button" data-km-world="open" aria-pressed="false">An open world</button></div>
        <figure class="kid-fig"><div data-kf="stack"></div>
        <div class="kid-keys"><span><i style="background:#e4ecf1;border-radius:2px"></i>fewer galaxies than average</span><span><i style="background:#1d3d5c;border-radius:2px"></i>more</span><span>A cartoon of the readings, twelve per slice instead of ${whole(total)}.</span></div></figure>
        <p class="kf-verdict" data-kf="stack-say" aria-live="polite"></p></div>
      <p class="kf-p">We built both endings ourselves, so neither answer is a discovery: the first recipe copies slice 1 and the second draws fresh galaxies. The test shows one thing. Both endings fit everything the astronomers had written down: all ${whole(level.olderCountsPreserved)} readings of the first 128 slices and every earlier map stay as they were. So the notes so far leave the question open, and one look past the edge answers it.</p>
      <h3 class="kf-h4">Could they have guessed?</h3>
      <p class="kf-p">A hint was in the notes all along. Our first galaxy pattern came from a box that wraps around, a common shortcut in computer simulations, and a careful astronomer can catch that shortcut without looking past the edge. Compare two slices reading by reading and count how often both lie on the same side of average. Two slices that have nothing to do with each other, two strangers, agree half of the time.</p>
      <figure class="kid-fig"><div data-kf="tell"></div>
        <div class="kid-keys"><span><i style="background:#31465a"></i>the first map, from a box that wraps around</span><span><i style="background:#fff;border:2.5px solid #31465a"></i>the map rebuilt as an open world</span></div>
        <figcaption>Each dot is the share of readings that lie on the same side of average in two slices, out of ${whole(wrap.firstAndLast.total)}. The whiskers are error bars. In the first map the first and the last slice agree ${pct(wrap.firstAndLast.fraction)} of the time, well above the 50% of strangers: the last slice is the first one’s next-door neighbour, met the long way round. In the open map they agree ${pct(open.firstAndLast.fraction)} of the time.</figcaption></figure>${ringOnOpenMap}
      <details class="dive" id="kid-forecast"><summary>Can the astronomer forecast readings she has never seen?</summary><div class="dive-body">
      <p class="kid-box"><b>Short answer.</b> Yes. She promised that 9 answers out of 10 would land inside her ranges. On the first map ${pct(wrap.actualCoverage, 2)} did, ${whole(wrap.successful90PercentIntervals)} of ${whole(wrap.forecastTrials)}, and the other two maps score the same within luck.</p>
      <p class="kf-p">The far slice of the map makes a good exam. For some patterns on the sky the astronomer knows what the far slice reads: ${whole(wrap.firstAndLast.total)} readings. She studies how they follow from five other slices. Then she writes down a forecast for ${whole(wrap.forecastTrials)} readings she has never seen, each with a range and a promise: “9 out of 10 answers will land inside my range.” She signs the list and sends it off. Only then does her partner release the answers.</p>
      <figure class="kid-fig"><div data-kf="promise"></div></figure>
      <p class="kf-p">A forecaster that brags, with ranges too narrow, would score below 90. One that plays safe, with ranges too wide, would score above. Landing on 90 means it knows how much it does not know. With ${whole(wrap.forecastTrials)} forecasts, luck alone moves the score by about a third of a percent. The score comes out the same on all three maps, so it cannot tell a world that wraps around from an open one. It grades the forecaster. The forecaster got detector counts and labels from us. It did not get our recipe for the matter or the rule for the edge of the map.</p></div></details>
      <aside class="kid-measure"><b>Our universe:</b> humans have searched the microwave sky for a repeat, the same ring of hot and cold spots seen in two directions. The team of the Planck satellite found none. If our universe wraps around, the way round is longer than the stretch of space we can see. <a href="https://arxiv.org/abs/1502.01593">Planck satellite results on the shape of space ↗</a></aside>
      <div data-kf="board"></div>`;
    const part = name => host.querySelector(`[data-kf="${name}"]`);

    // A cartoon book: twelve readings per slice, next-door slices alike.
    const cells = 12, roll = dice(5), fresh = () => Array.from({length: cells}, () => roll());
    const blend = (a, b) => a.map((v, i) => .62 * v + .38 * b[i]);
    const first = fresh(), book = {1: first};
    for (let k = 2; k <= 4; k++) book[k] = blend(book[k - 1], fresh());
    book[128] = blend(first, fresh()); book[127] = blend(book[128], fresh()); book[126] = blend(book[127], fresh());
    const beyond = {wrap: first, open: blend(book[128], fresh()).map(v => Math.min(1, Math.max(0, v * 1.25 - .12)))};
    const tint = v => { const t = Math.min(1, Math.max(0, (v - .18) / .64)), c = (a, b) => Math.round(a + (b - a) * t); return `rgb(${c(228, 29)},${c(236, 61)},${c(241, 92)})`; };
    let world = "wrap";
    const redrawStack = figure(part("stack"), w => {
      const narrow = w < 620, list = narrow ? [1, 2, null, 127, 128] : [1, 2, 3, 4, null, 126, 127, 128];
      const T = 44, ch = 13, bw = narrow ? Math.min(40, (w - 30) / 7.2) : 54, gap = narrow ? 6 : 10, h = T + cells * ch + 40;
      const colour = world === "wrap" ? "#c2410c" : "#17803d";
      const span = (list.length + 1) * (bw + gap) + 26, x0 = Math.max(4, (w - span) / 2);
      let s = "", x = x0, xFirst = x0 + bw / 2;
      const column = (values, label, bold) => {
        values.forEach((v, i) => { s += rect(x, T + i * ch, bw, ch - 1.5, tint(v), {rx: 2}); });
        s += txt(x + bw / 2, T + cells * ch + 16, label, {anchor: "middle", size: 11.5, weight: bold ? 700 : 500, fill: bold ? colour : INK});
        x += bw + gap;
      };
      for (const k of list) {
        if (k === null) { s += txt(x + bw / 2, T + cells * ch / 2 + 5, "…", {anchor: "middle", size: 20, fill: GREY}) + txt(x + bw / 2, T + cells * ch + 16, "…", {anchor: "middle", size: 11.5}); x += bw + gap; }
        else column(book[k], narrow ? String(k) : "slice " + k);
      }
      x += 16;
      const xNew = x + bw / 2;
      s += rect(x - 4, T - 4, bw + 8, cells * ch + 6.5, "none", {rx: 6, stroke: colour, width: 2.5});
      column(beyond[world], "next", true);
      s += txt(xNew, T + cells * ch + 31, world === "wrap" ? "slice 1 again" : "fresh galaxies", {anchor: "middle", size: 11, fill: colour, weight: 600});
      // the comparison of the first slice with the next one
      s += path([[xFirst, T - 8], [xFirst, T - 20], [xNew, T - 20], [xNew, T - 8]], {stroke: colour, width: 1.8});
      s += txt((xFirst + xNew) / 2, T - 27, world === "wrap" ? (narrow ? "the same, reading for reading" : `the same, reading for reading: ${whole(total - next.repeat.mismatchesWithRepeatedFirst)} of ${whole(total)}`)
        : (narrow ? "every reading differs" : `every reading differs: ${whole(next.open.mismatchesWithRepeatedFirst)} of ${whole(total)}`), {anchor: "middle", size: 12, weight: 700, fill: colour});
      return frame(w, h, s, world === "wrap" ? `A stack of 128 slices and the next one. In the world that wraps around, the next slice repeats the first: ${total} of ${total} readings are the same.`
        : `A stack of 128 slices and the next one. In the open world the next slice is new: all ${total} readings differ from the first slice.`);
    });
    const tell = () => {
      for (const b of host.querySelectorAll("[data-km-world]")) b.setAttribute("aria-pressed", String(b.dataset.kmWorld === world));
      const say = part("stack-say");
      say.className = "kf-verdict";
      say.innerHTML = world === "wrap"
        ? `<b>A world that wraps around.</b> The next slice is slice 1 once more. All ${whole(total)} readings come back the same. The astronomers are looking at the same galaxies a second time.`
        : `<b>An open world.</b> Fresh galaxies. Not one of the ${whole(total)} readings repeats.`;
      redrawStack();
    };
    part("worlds").addEventListener("click", e => {
      const b = e.target.closest("[data-km-world]");
      if (!b) return;
      world = b.dataset.kmWorld;
      tell();
    });
    tell();

    figure(part("tell"), w => {
      const narrow = w < 620, L = narrow ? 8 : 230, Rm = 14, T = 30, rowH = narrow ? 56 : 44;
      const groups = [["Next-door slices", "neighboring"], ["Two slices far apart", "farApartInterior"], ["The first and the last slice", "firstAndLast"]];
      const ya = T + rowH * groups.length, h = ya + 38, lo = .45, hi = .72;
      const X = v => L + (w - L - Rm) * (v - lo) / (hi - lo);
      let s = "";
      for (let v = .45; v <= .701; v += .05) s += seg(X(v), T - 4, X(v), ya, {stroke: "#eef2f5"}) + txt(X(v), ya + 16, Math.round(100 * v) + "%", {anchor: "middle", size: 11});
      s += seg(X(.5), T - 10, X(.5), ya, {stroke: GREY, width: 1.6, dash: "5 4"}) + txt(X(.5), T - 15, "strangers", {anchor: "middle", size: 11.5, weight: 700});
      groups.forEach(([label, key], i) => {
        const y = T + rowH * i + (narrow ? 34 : rowH / 2);
        if (narrow) s += txt(L, y - 20, label, {size: 11.5, weight: 600, fill: INK, halo: true});
        else s += txt(L - 14, y + 4, label, {anchor: "end", size: 12.5, weight: key === "firstAndLast" ? 700 : 500, fill: INK});
        [[wrap[key], -7, false], [open[key], 7, true]].forEach(([r, dy, hollow]) => {
          s += seg(X(r.simultaneous99[0]), y + dy, X(r.simultaneous99[1]), y + dy, {stroke: "#31465a", width: 1.6});
          s += hollow ? dot(X(r.fraction), y + dy, 5, "#fff", {stroke: "#31465a", width: 2.5}) : dot(X(r.fraction), y + dy, 5.5, "#31465a", {stroke: "#fff", width: 1.5});
          s += txt(X(r.simultaneous99[1]) + 8, y + dy + 4, pct(r.fraction), {size: 11.5, weight: 700, fill: "#31465a"});
        });
      });
      s += seg(L, ya, w - Rm, ya, {stroke: GREY});
      s += txt(L + (w - L - Rm) / 2, h - 5, "readings on the same side of average in both slices", {anchor: "middle", size: 11});
      return frame(w, h, s, "Share of readings on the same side of average in two slices. " + groups.map(([label, key]) => `${label}: ${pct(wrap[key].fraction)} in the map that wraps around, ${pct(open[key].fraction)} in the open map`).join(". ") + ".");
    });

    figure(part("promise"), w => {
      const narrow = w < 620, books = [["The first map, which wraps around", wrap], ["The map rebuilt as an open world", open], ["An open map whose slices have less in common", part60]];
      const g = narrow ? 0 : 150, L = narrow ? 8 : g + 300, Rm = narrow ? 10 : 120, T = 30, rowH = narrow ? 50 : 40;
      const ya = T + rowH * books.length, h = Math.max(ya + 38, narrow ? 0 : 168), lo = 85, hi = 95;
      const X = v => L + (w - L - Rm) * (v - lo) / (hi - lo);
      let s = "";
      if (!narrow) {
        // one hundred promises, ninety kept
        for (let i = 0; i < 100; i++) s += rect(8 + (i % 10) * 13, 22 + Math.floor(i / 10) * 13, 11, 11, i < 90 ? "#2f8f83" : "#d5dee4", {rx: 2});
        s += txt(8, 16, "9 kept out of every 10", {size: 11.5, weight: 700, fill: INK});
      }
      for (let v = lo; v <= hi; v += narrow ? 5 : 1) s += seg(X(v), T - 4, X(v), ya, {stroke: "#eef2f5"}) + txt(X(v), ya + 16, v + "%", {anchor: "middle", size: 11});
      s += seg(X(90), T - 10, X(90), ya, {stroke: "#2f8f83", width: 2, dash: "5 4"}) + txt(X(90), T - 15, "the promise", {anchor: "middle", size: 11.5, weight: 700, fill: "#1f6f65"});
      books.forEach(([label, r], i) => {
        const y = T + rowH * i + (narrow ? 32 : rowH / 2), text = `${whole(r.successful90PercentIntervals)} of ${whole(r.forecastTrials)}`;
        if (narrow) s += txt(L, y - 14, label, {size: 11.5, weight: 600, fill: INK, halo: true}) + txt(w - Rm, y - 14, pct(r.actualCoverage, 2), {anchor: "end", size: 12, weight: 700, fill: "#31465a"});
        else s += txt(L - 14, y + 4, label, {anchor: "end", size: 12.5, weight: 500, fill: INK}) + txt(w - Rm + 12, y - 2, pct(r.actualCoverage, 2), {size: 12.5, weight: 700, fill: "#31465a"}) + txt(w - Rm + 12, y + 12, text, {size: 10.5});
        s += seg(L, y, w - Rm, y, {stroke: "#f1f4f6"}) + dot(X(100 * r.actualCoverage), y, 6, "#31465a", {stroke: "#fff", width: 1.5});
      });
      s += seg(L, ya, w - Rm, ya, {stroke: GREY});
      s += txt(L + (w - L - Rm) / 2, ya + 33, "answers inside the promised range", {anchor: "middle", size: 11});
      return frame(w, h, s, "Share of answers inside the promised 90 percent range. " + books.map(([label, r]) => `${label}: ${r.successful90PercentIntervals} of ${r.forecastTrials}, ${pct(r.actualCoverage, 2)}`).join(". ") + ".");
    });

    const U = window.OPH_ACOUSTIC_RULER;
    K.board(part("board"), {
      columns: [
        {label: "Depth of the map", short: "Depth", hint: "from the first slice to the new one", cell: n => {
          if (n === "earth") return {html: "about " + fix(lookbackGyr(2.33), 0) + " billion years of light travel", sub: "in the astronomers’ model, for DESI’s deepest slice of our universe"};
          const metres = mid(C.byLevel[n].farBoundarySeparationMetres);
          return n === 202 ? {html: fix(depthGly, 2) + " billion light-years", sub: "the new slice’s light arrives stretched × " + fix(1 + C.byLevel[n].recordedNewEdgeRedshift, 3)} : {html: K.length(metres, 4)};
        }},
        {label: "Sound ruler read off this map", short: "Ruler", hint: "width and depth, open world", cell: n => {
          if (n === "earth") return U ? {html: U.earth.dragMpc + " ± " + U.earth.dragSigmaMpc + " megaparsecs", sub: "from the microwave sky"} : null;
          const a = C.byLevel[n].transverseMetres, b = C.byLevel[n].radialMetres;
          return n === 202 ? {html: fix(a[2] / MPC, 1) + " and " + fix(b[2] / MPC, 1) + " megaparsecs", sub: "error bars: " + fix(a[1] / MPC, 1) + " to " + fix(a[3] / MPC, 1) + " and " + fix(b[1] / MPC, 1) + " to " + fix(b[3] / MPC, 1)} : {html: twoLengths(a[2], b[2])};
        }},
        {label: "Does the next slice repeat the first?", short: "Repeat?", hint: "readings that come back the same", cell: n => n === "earth"
          ? {html: "no repeat seen", sub: "in the microwave sky, as far as humans can look"}
          : {html: "our choice", sub: `${whole(total - next.repeat.mismatchesWithRepeatedFirst)} of ${whole(total)} in the world that wraps around, ${whole(total - next.open.mismatchesWithRepeatedFirst)} in the open one`}}
      ],
      gap: "Same slices, shrunk to each universe · 194 doublings separate Level 8 from Level 202",
      note: "Whether a map repeats is our choice in every simulated universe, and one look past the edge shows which choice we made. In our universe nobody has seen a repeat. The baby universes carry the same readings at their own size. Whether the sharing rule makes galaxies and their gravity without our help is an open question.",
      who: ["How light travels, the calibrated counters, the pattern of matter in every slice, whether the map repeats, and the forecaster’s method.",
        "It delivers the readings to both astronomers. When the new slice arrives, every earlier note stays as it was.",
        "The depth of the map, the sound ruler in width and depth, and whether the next slice repeats the first."]
    });
  }

  // ---- A row of jumps for the Expansion page -----------------------------------
  function jumps() {
    const panel = $("growth"), first = $("expanding-maps");
    if (!panel || !first || panel.querySelector(".kf-jump")) return;
    const stops = [["expanding-maps", "Four beacons"], ["kid-ruler", "A ruler made of sound"], ["kid-bubble", "Are the rings round?"], ["kid-slice", "Behind the edge of the map"]].filter(([id]) => $(id) && $(id).children.length);
    if (stops.length < 2) return;
    first.insertAdjacentHTML("beforebegin", `<nav class="kf-jump" aria-label="On this page"><span>On this page</span>${stops.map(([id, label]) => `<a href="#${id}">${label}</a>`).join("")}</nav>`);
  }

  const start = () => { for (const f of [ruler, bubble, slice, jumps]) { try { f(); } catch (error) { console.error(error); } } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
