// Additions to the shared-history page: the group chat, the page explorer
// and the two maps. Reads data/six-lamp-pages.json and changes no data.
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const $ = id => document.getElementById(id);
  const INK = '#16333c', TEAL = '#006e65', GREEN = '#2f8f72', BLUE = '#3d74ad', RED = '#c8431b';
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const num = n => n.toLocaleString('en-US');
  function svgEl(parent, name, attrs = {}, text = '') {
    const node = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }
  function htmlEl(parent, name, attrs = {}, text = '') {
    const node = document.createElement(name);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }
  function lampName(key) {
    const bits = [];
    for (let b = 0; b < 6; b++) if (key >> b & 1) bits.push(b + 1);
    if (bits.length === 1) return 'lamp ' + bits[0];
    return 'lamps ' + bits.slice(0, -1).join(', ') + ' and ' + bits[bits.length - 1];
  }
  function owners(names, one, many) {
    const list = names.map(n => n + '’s');
    const joined = list.length === 1 ? list[0] : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
    return joined + ' ' + (names.length === 1 ? one : many);
  }

  /* ---------- 1. Four phones, one web of replies (a cartoon) ---------- */
  function chat() {
    const box = $('phones'), web = $('chat-web'), out = $('chat-verdict');
    if (!box || !web || !out) return;
    const MSG = {
      1: {by: 'Ada', text: 'Pizza tonight?', tag: 'Pizza?', seen: []},
      2: {by: 'Cal', text: 'Look, a frog!', tag: 'Frog!', seen: []},
      3: {by: 'Bea', text: 'Yes! Pizza.', tag: 'Yes!', seen: [1]},
      4: {by: 'Ada', text: 'Cal, why a frog?', tag: 'Why a frog?', seen: [1, 2]},
      5: {by: 'Cal', text: 'It sat on my pizza box.', tag: 'Pizza box', seen: [1, 2, 3]},
      6: {by: 'Bea', text: 'Bring the frog.', tag: 'Bring it', seen: [1, 2, 3, 4]}
    };
    const IDS = [1, 2, 3, 4, 5, 6];
    const before = (a, b) => MSG[b].seen.includes(a);
    const orders = {Ada: [1, 2, 4, 3, 5, 6], Bea: [1, 3, 2, 4, 6, 5], Cal: [2, 1, 3, 5, 4, 6], Dee: [1, 2, 3, 4, 5, 6]};
    const roles = {Ada: 'writes as Ada', Bea: 'writes as Bea', Cal: 'writes as Cal', Dee: 'only reads along'};
    const POS = {2: [70, 40], 1: [330, 40], 4: [215, 130], 3: [425, 130], 6: [285, 215], 5: [190, 310]};
    const TINT = {Ada: '#dcebf7', Bea: '#fbe6d2', Cal: '#e0f0d6'};
    const covers = [];
    for (const b of IDS) for (const a of MSG[b].seen) if (!MSG[b].seen.some(c => c !== a && before(a, c))) covers.push([a, b]);
    let picks = [];
    const half = id => [(MSG[id].by.length + 3 + MSG[id].tag.length) * 3.75 + 10, 15];
    function clip(from, id) {
      const [cx, cy] = POS[id], [hw, hh] = half(id), dx = cx - from[0], dy = cy - from[1];
      const s = Math.max(Math.abs(dx) / (hw + 3), Math.abs(dy) / (hh + 3)) || 1;
      return [cx - dx / s, cy - dy / s];
    }
    function drawWeb() {
      web.replaceChildren();
      svgEl(web, 'title', {}, 'The web of replies in the group chat');
      svgEl(web, 'desc', {}, 'Six messages. Arrows run from a message to each reply whose writer had read it: Pizza to Yes and to Why a frog, Frog to Why a frog and to Pizza box, Yes to Pizza box and to Bring it, Why a frog to Bring it.');
      const defs = svgEl(web, 'defs');
      for (const [id, color] of [['plain', '#8fa69e'], ['hot', TEAL]]) {
        const m = svgEl(defs, 'marker', {id: 'chat-arrow-' + id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto'});
        svgEl(m, 'path', {d: 'M0 0 L10 5 L0 10 Z', fill: color});
      }
      let lo = null, hi = null;
      if (picks.length === 2) {
        if (before(picks[0], picks[1])) [lo, hi] = picks;
        else if (before(picks[1], picks[0])) [hi, lo] = picks;
      }
      for (const [a, b] of covers) {
        const hot = lo !== null && (a === lo || before(lo, a)) && (b === hi || before(b, hi));
        const bend = a === 3 && b === 5 ? [440, 285] : null;
        const start = clip(bend || POS[b], a), end = clip(bend || POS[a], b);
        const d = bend ? `M${start[0]} ${start[1]} Q${bend[0]} ${bend[1]} ${end[0]} ${end[1]}` : `M${start[0]} ${start[1]} L${end[0]} ${end[1]}`;
        svgEl(web, 'path', {d, fill: 'none', stroke: hot ? TEAL : '#8fa69e', 'stroke-width': hot ? 2.6 : 1.6, 'marker-end': `url(#chat-arrow-${hot ? 'hot' : 'plain'})`});
      }
      for (const id of IDS) {
        const [x, y] = POS[id], [hw, hh] = half(id), pos = picks.indexOf(id);
        const g = svgEl(web, 'g', {class: 'chat-node', 'data-msg': id});
        svgEl(g, 'rect', {x: x - hw, y: y - hh, width: 2 * hw, height: 2 * hh, rx: hh, fill: TINT[MSG[id].by],
          stroke: pos === 0 ? '#d0762e' : pos === 1 ? '#6a3272' : '#7f9a8f', 'stroke-width': pos >= 0 ? 3.2 : 1.2});
        svgEl(g, 'text', {x, y: y + 4.5, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 650, fill: INK}, MSG[id].by + ' · ' + MSG[id].tag);
        g.addEventListener('click', () => pick(id));
      }
    }
    function drawPhones() {
      const active = document.activeElement && box.contains(document.activeElement) ? document.activeElement : null;
      const keep = active ? [active.closest('.phone').dataset.phone, active.dataset.msg] : null;
      box.replaceChildren();
      for (const [name, order] of Object.entries(orders)) {
        const art = htmlEl(box, 'article', {class: 'phone', 'data-phone': name});
        const head = htmlEl(art, 'h3', {}, name + '’s phone');
        htmlEl(head, 'small', {}, roles[name]);
        const ol = htmlEl(art, 'ol');
        for (const id of order) {
          const li = htmlEl(ol, 'li', MSG[id].by === name ? {class: 'mine'} : {});
          const pos = picks.indexOf(id);
          const b = htmlEl(li, 'button', {type: 'button', class: 'bubble' + (pos === 1 ? ' second' : ''), 'aria-pressed': String(pos >= 0), 'data-msg': id});
          htmlEl(b, 'small', {}, MSG[id].by);
          b.append(MSG[id].text);
          b.addEventListener('click', () => pick(id));
        }
      }
      if (keep) {
        const again = box.querySelector(`[data-phone="${keep[0]}"] [data-msg="${keep[1]}"]`);
        if (again) again.focus();
      }
    }
    function verdict() {
      if (!picks.length) { out.textContent = 'Tap two messages. Do all four phones show them in the same order?'; return; }
      if (picks.length === 1) { out.textContent = '“' + MSG[picks[0]].text + '” is marked on every phone. Now tap a second message.'; return; }
      let [a, b] = picks;
      if (before(b, a)) [a, b] = [b, a];
      if (before(a, b)) {
        out.textContent = 'Every phone shows “' + MSG[a].text + '” above “' + MSG[b].text + '” ' + MSG[b].by +
          ' had read the first before writing the second. Shake Dee’s phone as often as you like: this pair never swaps.';
        return;
      }
      const firstA = [], firstB = [];
      for (const [name, order] of Object.entries(orders)) (order.indexOf(a) < order.indexOf(b) ? firstA : firstB).push(name);
      out.textContent = owners(firstA, 'phone shows', 'phones show') + ' “' + MSG[a].text + '” first. ' +
        owners(firstB, 'phone shows', 'phones show') + ' “' + MSG[b].text + '” first. Neither writer had read the other message, so no phone is wrong. This pair has no order.';
    }
    function render() { drawPhones(); drawWeb(); verdict(); }
    function pick(id) {
      if (picks.includes(id)) picks = picks.filter(p => p !== id);
      else if (picks.length === 2) picks = [id];
      else picks.push(id);
      render();
    }
    function shake() {
      const old = orders.Dee.join('');
      for (let tries = 0; tries < 20; tries++) {
        const done = [], left = new Set(IDS);
        while (left.size) {
          const ready = [...left].filter(id => MSG[id].seen.every(s => done.includes(s)));
          const next = ready[Math.floor(Math.random() * ready.length)];
          done.push(next); left.delete(next);
        }
        if (done.join('') !== old) { orders.Dee = done; break; }
      }
      render();
    }
    $('shake').addEventListener('click', shake);
    $('chat-reset').addEventListener('click', () => { picks = []; orders.Dee = [1, 2, 3, 4, 5, 6]; render(); });
    render();
  }

  /* ---------- 2. The whole web of confirmed pages (published run) ---------- */
  function pagesWeb(data, beaData) {
    const svg = $('pages-plot'), out = $('web-verdict'), pickOut = $('web-pick'), counts = $('web-counts');
    const levelBox = $('web-level'), pageBox = $('web-page');
    if (!svg || !out) return;
    const W = 720, H = 440, L = 64, R = 16, T = 30, B = 26;
    const beaRuns = new Map(((beaData && beaData.runs) || []).map(r => [r.level + '/' + r.placement, r.pages]));
    const runs = new Map(data.runs.map(r => [String(r.level), prepare(r)]));
    const beaButton = document.querySelector('[data-arr="bea"]');
    function prepare(r) {
      const keys = Object.keys(r.pages).map(Number).sort((a, b) => a - b);
      const at = new Map(keys.map((k, i) => [k, i])), n = keys.length;
      const beaPages = beaRuns.get(r.level + '/' + r.placement);
      const hasBea = Boolean(beaPages) && keys.every(k => beaPages[k] && Number.isFinite(beaPages[k].beaFirstSealedPageCredit));
      const P = keys.map(k => Object.assign({key: k}, r.pages[k], hasBea ? {bea: beaPages[k].beaFirstSealedPageCredit, offer: beaPages[k].beaFirstAdaOfferCredit} : {}));
      const below = P.map(p => new Set(p.past.filter(k => k !== p.key).map(k => at.get(k))));
      const height = new Array(n).fill(0);
      for (const i of [...P.keys()].sort((a, b) => below[a].size - below[b].size))
        for (const j of below[i]) height[i] = Math.max(height[i], height[j] + 1);
      const covers = [];
      for (let j = 0; j < n; j++) for (const i of below[j]) {
        let direct = true;
        for (const k of below[j]) if (k !== i && below[k].has(i)) { direct = false; break; }
        if (direct) covers.push([i, j]);
      }
      let ordered = 0;
      for (const set of below) ordered += set.size;
      const top = Math.max(...height), rows = Array.from({length: top + 1}, () => []);
      for (let i = 0; i < n; i++) rows[height[i]].push(i);
      const x = new Array(n).fill(0), up = P.map(() => []), down = P.map(() => []);
      for (const [i, j] of covers) { up[j].push(i); down[i].push(j); }
      rows.forEach(row => row.forEach((i, k) => { x[i] = (k + .5) / row.length; }));
      for (let sweep = 0; sweep < 8; sweep++) {
        const forward = sweep % 2 === 0;
        for (const row of forward ? rows : [...rows].reverse()) {
          const score = new Map(row.map(i => {
            const near = forward ? up[i] : down[i];
            return [i, near.length ? near.reduce((s, k) => s + x[k], 0) / near.length : x[i]];
          }));
          row.sort((a, b) => score.get(a) - score.get(b) || a - b);
          row.forEach((i, k) => { x[i] = (k + .5) / row.length; });
        }
      }
      const slot = new Array(n).fill(0);
      rows.forEach(row => row.forEach((i, k) => { slot[i] = row.length > 20 ? (k % 2 ? 9 : -9) : 0; }));
      let early = 0, opposite = 0;
      if (hasBea) {
        early = P.filter(p => p.bea < p.offer).length;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++)
          if (!below[j].has(i) && !below[i].has(j) && (P[i].ack - P[j].ack) * (P[i].bea - P[j].bea) < 0) opposite++;
      }
      return {r, P, n, below, height, covers, ordered, pairs: n * (n - 1) / 2, x, slot, top, hasBea, early, opposite,
        writers: new Set(P.map(p => p.author)).size, ada: r.adaAndBeaRegisters[0]};
    }
    let run = runs.get(levelBox.value), mode = 'links', sel = null, cur = null, frame = 0;
    const value = (i, m = mode) => m === 'links' ? run.height[i] : m === 'writer' ? run.P[i].writerCredit : m === 'bea' ? run.P[i].bea : run.P[i].ack;
    function span(m = mode) {
      if (m === 'links') return [0, run.top];
      const all = run.P.map((_, i) => value(i, m));
      return [Math.min(...all), Math.max(...all)];
    }
    const yOf = (v, lo, hi) => T + (hi > lo ? (v - lo) / (hi - lo) : 0) * (H - T - B);
    function target() {
      const [lo, hi] = span();
      return run.P.map((_, i) => [L + run.x[i] * (W - L - R), yOf(value(i), lo, hi) + (mode === 'links' ? run.slot[i] : 0)]);
    }
    function middle() {
      let best = null, bestScore = -1;
      run.P.forEach((_, i) => {
        const before = run.below[i].size, after = run.P.filter((q, j) => run.below[j].has(i)).length;
        const s = Math.min(before, after) * 100 + before + after;
        if (s > bestScore) { bestScore = s; best = i; }
      });
      return best;
    }
    const backward = () => { let c = 0; for (let j = 0; j < run.n; j++) for (const i of run.below[j]) if (value(i) > value(j)) c++; return c; };
    function draw(pos) {
      svg.replaceChildren();
      svgEl(svg, 'title', {}, 'Confirmed pages and the arrows between them');
      svgEl(svg, 'desc', {}, `${run.n} pages. ${run.covers.length} direct arrows. ${num(run.ordered)} pairs have an order and ${num(run.pairs - run.ordered)} pairs have none.`);
      const defs = svgEl(svg, 'defs'), marker = svgEl(defs, 'marker', {id: 'back-arrow', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto'});
      svgEl(marker, 'path', {d: 'M0 0 L10 5 L0 10 Z', fill: RED});
      const [lo, hi] = span();
      const ticks = [];
      if (mode === 'links') for (let k = 0; k <= run.top; k++) ticks.push([k, k === 0 ? 'lamps' : k === 1 ? '1 step' : k + ' steps']);
      else {
        const rough = (hi - lo) / 5, pow = Math.pow(10, Math.floor(Math.log10(rough))), step = [1, 2, 5, 10].map(m => m * pow).find(s => s >= rough);
        for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push([v, String(v)]);
      }
      for (const [v, label] of ticks) {
        const y = yOf(v, lo, hi);
        svgEl(svg, 'line', {x1: L - 6, x2: W - R, y1: y, y2: y, stroke: '#e3eae4', 'stroke-width': 1});
        svgEl(svg, 'text', {x: L - 10, y: y + 4, 'text-anchor': 'end', 'font-size': 12, fill: '#4f666c'}, label);
      }
      svgEl(svg, 'text', {x: 6, y: 14, 'font-size': 12, 'font-weight': 700, fill: TEAL},
        mode === 'links' ? 'Earlier on top · steps of news' : mode === 'writer' ? 'Earlier on top · each writer’s own mark' : mode === 'bea' ? 'Earlier on top · Bea’s mark at first reading' : 'Earlier on top · Ada’s mark at confirmation');
      const pastOf = sel === null ? null : run.below[sel], inFuture = i => sel !== null && run.below[i].has(sel);
      const late = [];
      for (const [i, j] of run.covers) {
        const back = value(i) > value(j);
        if (back) { late.push([i, j]); continue; }
        let stroke = '#9db3aa', width = 1, opacity = sel === null ? .6 : .22;
        if (sel !== null && (j === sel || pastOf.has(j)) && pastOf.has(i)) { stroke = GREEN; width = 1.7; opacity = .95; }
        else if (sel !== null && (i === sel || inFuture(i)) && inFuture(j)) { stroke = BLUE; width = 1.7; opacity = .95; }
        svgEl(svg, 'line', {x1: pos[i][0], y1: pos[i][1], x2: pos[j][0], y2: pos[j][1], stroke, 'stroke-width': width, 'stroke-opacity': opacity});
      }
      for (const [i, j] of late)
        svgEl(svg, 'line', {x1: pos[i][0], y1: pos[i][1], x2: pos[j][0], y2: pos[j][1], stroke: RED, 'stroke-width': 2.6, 'marker-end': 'url(#back-arrow)'});
      const radius = run.n > 40 ? 6.5 : 8.5;
      run.P.forEach((p, i) => {
        const isSel = i === sel, past = pastOf && pastOf.has(i), future = inFuture(i);
        const g = svgEl(svg, 'g', {class: 'node', 'data-page': p.key});
        svgEl(g, 'title', {}, 'Page: ' + lampName(p.key));
        svgEl(g, 'circle', {class: 'dot', cx: pos[i][0], cy: pos[i][1], r: isSel ? radius + 2.5 : radius,
          fill: isSel ? INK : past ? GREEN : future ? '#9fc3e8' : '#f6f8f2',
          stroke: isSel ? INK : past ? '#1f6b55' : future ? BLUE : TEAL, 'stroke-width': 1.5,
          opacity: sel === null || isSel || past || future ? 1 : .32});
      });
    }
    function move() {
      cancelAnimationFrame(frame);
      const to = target();
      if (!cur || cur.length !== to.length || still.matches) { cur = to; draw(cur); return; }
      const from = cur.map(p => p.slice()), start = performance.now();
      const step = now => {
        const t = Math.min(1, (now - start) / 620), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        cur = to.map((p, i) => [from[i][0] + (p[0] - from[i][0]) * e, from[i][1] + (p[1] - from[i][1]) * e]);
        draw(cur);
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }
    function describe() {
      const back = backward(), where = run.r.level === 202 ? 'the Level 202 patch' : 'whole Level ' + run.r.level;
      let text;
      if (mode === 'links') text = `No clock was used for this view. The six lamp pages stand on top, and a page stands one row lower for every step of news behind it. On ${where}, ${num(run.ordered)} of the ${num(run.pairs)} pairs of pages have an order. The other ${num(run.pairs - run.ordered)} have none.`;
      else if (mode === 'writer') {
        text = `Each page stands at the mark its own writer stamped on it. That puts ${run.writers} different clocks into one picture.`;
        if (!back) text += ' On this run every arrow still points down.';
        else {
          const worst = run.covers.filter(([i, j]) => value(i) > value(j)).sort((a, b) => (value(b[0]) - value(b[1])) - (value(a[0]) - value(a[1])))[0];
          text += ` ${back === 1 ? 'One arrow points' : back + ' arrows point'} up, drawn in red. The page for ${lampName(run.P[worst[0]].key)} carries the stamp ${value(worst[0])}, and its news reached the page for ${lampName(run.P[worst[1]].key)}, which another writer stamped ${value(worst[1])}. Nothing ran backwards. Two stamps from two clocks were never promised to line up.`;
        }
      } else if (mode === 'bea') text = `Each page stands at the mark where Bea first read it. Her clock, her heights. ${back ? back + ' arrows point up.' : 'No arrow points up here either.'} Ada and Bea are next-door neighbours. Bea had read ${run.early} of the ${run.n} pages before Ada offered her a copy, and ` +
        (run.opposite ? `the two diaries list ${num(run.opposite)} unlinked pairs in opposite orders.` : 'on this run the two diaries never list two unlinked pages in opposite orders.');
      else text = 'Each page stands at the mark where Ada confirmed it. This is one clock, hers. No arrow points up. Where an arrow lies flat, Ada confirmed both pages at the same mark.';
      out.textContent = text;
      if (sel === null) pickOut.textContent = 'Tap a dot, or choose a page from the list, to see its past and its future.';
      else {
        const p = run.P[sel], nPast = run.below[sel].size, nFuture = run.P.filter((_, i) => run.below[i].has(sel)).length;
        const rest = run.n - 1 - nPast - nFuture;
        pickOut.textContent = `The page for ${lampName(p.key)} was sealed by ` +
          (p.author === run.ada ? `Ada herself at her mark ${p.writerCredit}. She confirmed it at her mark ${p.ack}, once Bea held it too. ` : `station ${num(p.author)} at mark ${p.writerCredit} of that station’s clock. Ada confirmed it at her mark ${p.ack}. `) +
          (run.hasBea ? `Bea first read it at her mark ${p.bea}. ` : '') +
          (nPast ? `News of ${nPast} earlier ${nPast === 1 ? 'page' : 'pages'} had reached its writer (green). ` : 'It is a lamp’s own announcement, so no earlier page stands behind it. ') +
          (nFuture ? `${nFuture} later ${nFuture === 1 ? 'page builds' : 'pages build'} on it (blue). ` : 'No later page builds on it. ') +
          (rest ? `With the other ${rest} it has no order: neither writer had the other’s news.` : '');
      }
      counts.replaceChildren();
      for (const [n, label, alarm] of [[run.ordered, 'pairs of pages with an order'], [run.pairs - run.ordered, 'pairs with no order'],
        [run.covers.length, 'direct arrows drawn'], [back, back === 1 ? 'arrow pointing up in this view' : 'arrows pointing up in this view', back > 0]]) {
        const cell = htmlEl(counts, 'div', alarm ? {class: 'alarm'} : {});
        htmlEl(cell, 'strong', {}, num(n));
        htmlEl(cell, 'span', {}, label);
      }
    }
    function fillPages() {
      pageBox.replaceChildren();
      htmlEl(pageBox, 'option', {value: ''}, 'none');
      for (const p of run.P) htmlEl(pageBox, 'option', {value: p.key}, lampName(p.key));
      pageBox.value = sel === null ? '' : String(run.P[sel].key);
    }
    function choose(i) { sel = i; pageBox.value = i === null ? '' : String(run.P[i].key); draw(cur); describe(); }
    svg.addEventListener('click', ev => {
      const box = svg.getBoundingClientRect(), scale = box.width / W;
      const x = (ev.clientX - box.left) / scale, y = (ev.clientY - box.top) / scale, reach = 26 / scale;
      let best = null, bestD = reach * reach;
      cur.forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bestD) { bestD = d; best = i; } });
      choose(best === sel ? null : best);
    });
    pageBox.addEventListener('change', () => choose(pageBox.value === '' ? null : run.P.findIndex(p => String(p.key) === pageBox.value)));
    const offerBea = () => {
      if (!beaButton) return;
      beaButton.hidden = !run.hasBea;
      if (!run.hasBea && mode === 'bea') { mode = 'ada'; for (const o of document.querySelectorAll('[data-arr]')) o.setAttribute('aria-pressed', String(o.dataset.arr === mode)); }
    };
    levelBox.addEventListener('change', () => {
      run = runs.get(levelBox.value); cur = null; offerBea();
      sel = middle();
      fillPages(); move(); describe();
    });
    for (const b of document.querySelectorAll('[data-arr]')) b.addEventListener('click', () => {
      mode = b.dataset.arr;
      for (const o of document.querySelectorAll('[data-arr]')) o.setAttribute('aria-pressed', String(o === b));
      move(); describe();
    });
    sel = middle(); offerBea();
    fillPages(); move(); describe();
  }

  /* ---------- 3. One history, two maps (published fits on the Level 202 patch) ---------- */
  function twoMaps(data) {
    const sheet = $('map-sheet'), room = $('map-room'), out = $('maps-verdict');
    if (!sheet || !room || !out) return;
    const run = data.runs.find(r => r.level === 202), M = data.boundedPatchMaps;
    const labels = M.flat2d.labels, n = labels.length, at = new Map(labels.map((k, i) => [k, i]));
    const past = labels.map(k => new Set(run.pages[k].past.map(q => at.get(q))));
    const A0 = M.flat2d.points.map(p => p.map(c => c / M.flat2d.denominator));
    const B0 = M.flat3d.points.map(p => p.map(c => c / M.flat3d.denominator));
    const unlinked = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (!past[j].has(i) && !past[i].has(j)) unlinked.push([i, j]);
    const redraw = (P, v, g) => { const ga = 1 / Math.sqrt(1 - v * v); return P.map(q => { const x = g * q[1]; return [ga * (q[0] - v * x), ga * (x - v * q[0])].concat(q.slice(2).map(c => g * c)); }); };
    function score(P) {
      let ok = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const dt = P[j][0] - P[i][0];
        let d2 = 0;
        for (let k = 1; k < P[0].length; k++) d2 += (P[j][k] - P[i][k]) ** 2;
        if ((dt >= 0 && dt * dt - d2 >= 0) === past[j].has(i)) ok++;
      }
      return ok;
    }
    const flips = (P, Q) => unlinked.filter(([i, j]) => (P[i][0] - P[j][0]) * (Q[i][0] - Q[j][0]) < 0).length;
    const total = n * n, apart = flips(A0, B0);
    const speed = $('speed'), gain = $('gain'), yaw = $('yaw'), pageBox = $('map-page');
    let sel = null;
    // The frame holds the largest stretch of the slider. A fly-past that
    // needs more room zooms out, so the frame depends on the speed alone.
    const STRETCH = 1.25;
    function frame(v) {
      const reach = {x: [0, 0], y: [0, 0], r: 0, z: [0, 0]};
      for (const g of [1, STRETCH]) {
        for (const q of redraw(A0, v, g)) { reach.x = [Math.min(reach.x[0], q[1]), Math.max(reach.x[1], q[1])]; reach.y = [Math.min(reach.y[0], q[2]), Math.max(reach.y[1], q[2])]; }
        for (const q of redraw(B0, v, g)) { reach.r = Math.max(reach.r, Math.hypot(q[1], q[2])); reach.z = [Math.min(reach.z[0], q[3]), Math.max(reach.z[1], q[3])]; }
      }
      return reach;
    }
    const SW = 340, SH = 250;
    const shade = u => {
      const stops = [[18, 58, 69], [47, 143, 114], [232, 210, 122]], s = Math.max(0, Math.min(1, u)) * 2, k = Math.min(1, Math.floor(s)), f = s - k;
      return 'rgb(' + stops[k].map((c, m) => Math.round(c + (stops[k + 1][m] - c) * f)).join(',') + ')';
    };
    function dot(svg, x, y, i, u, size) {
      const isSel = i === sel, before = sel !== null && past[sel].has(i) && !isSel, after = sel !== null && past[i].has(sel) && !isSel;
      const faded = sel !== null && !isSel && !before && !after;
      const g = svgEl(svg, 'g', {class: 'map-dot', 'data-i': i});
      svgEl(g, 'title', {}, 'Page: ' + lampName(labels[i]));
      svgEl(g, 'circle', {cx: x, cy: y, r: size + 7, fill: 'transparent'});
      if (isSel || before || after) svgEl(g, 'circle', {cx: x, cy: y, r: size + 3.6, fill: 'none', stroke: isSel ? INK : before ? GREEN : BLUE, 'stroke-width': isSel ? 3 : 2.6});
      svgEl(g, 'circle', {cx: x, cy: y, r: size, fill: shade(u), stroke: 'white', 'stroke-width': 1.2, opacity: faded ? .28 : 1});
      g.addEventListener('click', () => choose(i === sel ? null : i));
    }
    function draw() {
      const v = Number(speed.value) / 100, g = Number(gain.value) / 100;
      const A = redraw(A0, v, g), Bm = redraw(B0, v, g), reach = frame(v);
      // The sheet, seen from above.
      sheet.replaceChildren();
      svgEl(sheet, 'title', {}, 'The 29 pages on a flat sheet');
      const pad = 18, sx = (SW - 2 * pad) / (reach.x[1] - reach.x[0]), sy = (SH - 2 * pad) / (reach.y[1] - reach.y[0]), s = Math.min(sx, sy);
      const cx = SW / 2 - s * (reach.x[0] + reach.x[1]) / 2, cy = SH / 2 + s * (reach.y[0] + reach.y[1]) / 2;
      for (let k = -4; k <= 5; k++) {
        svgEl(sheet, 'line', {x1: cx + s * k, x2: cx + s * k, y1: 4, y2: SH - 4, stroke: '#eef2ee'});
        svgEl(sheet, 'line', {y1: cy - s * k, y2: cy - s * k, x1: 4, x2: SW - 4, stroke: '#eef2ee'});
      }
      const ta = A.map(q => q[0]), ta0 = Math.min(...ta), ta1 = Math.max(...ta);
      A.forEach((q, i) => dot(sheet, cx + s * q[1], cy - s * q[2], i, (q[0] - ta0) / (ta1 - ta0), 6));
      // The room, seen from the side and a little from above.
      room.replaceChildren();
      svgEl(room, 'title', {}, 'The same 29 pages in a room with depth');
      const th = Number(yaw.value) * Math.PI / 180, tilt = 24 * Math.PI / 180, floor = reach.z[0] - .15;
      const rs = Math.min((SW - 2 * pad) / (2 * reach.r), (SH - 2 * pad) / ((reach.z[1] - floor) * Math.cos(tilt) + 2 * reach.r * Math.sin(tilt)));
      const mid = (reach.z[1] + floor) / 2;
      const view = (x, y, z) => { const xr = x * Math.cos(th) - y * Math.sin(th), deep = x * Math.sin(th) + y * Math.cos(th); return [SW / 2 + rs * xr, SH / 2 - rs * ((z - mid) * Math.cos(tilt) + deep * Math.sin(tilt)), deep]; };
      const edge = reach.r;
      for (let k = -2; k <= 2; k++) {
        const a = view(k * edge / 2, -edge, floor), b = view(k * edge / 2, edge, floor), c = view(-edge, k * edge / 2, floor), d = view(edge, k * edge / 2, floor);
        svgEl(room, 'line', {x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: '#dfe7e1'});
        svgEl(room, 'line', {x1: c[0], y1: c[1], x2: d[0], y2: d[1], stroke: '#dfe7e1'});
      }
      const tb = Bm.map(q => q[0]), tb0 = Math.min(...tb), tb1 = Math.max(...tb);
      const seen = Bm.map((q, i) => ({i, at: view(q[1], q[2], q[3]), foot: view(q[1], q[2], floor), u: (q[0] - tb0) / (tb1 - tb0)})).sort((a, b) => b.at[2] - a.at[2]);
      for (const p of seen) svgEl(room, 'line', {x1: p.at[0], y1: p.at[1], x2: p.foot[0], y2: p.foot[1], stroke: '#c5d3cb', 'stroke-width': 1});
      for (const p of seen) dot(room, p.at[0], p.at[1], p.i, p.u, 5.2 + 1.3 * (1 - (p.at[2] + edge) / (2 * edge)));
      // Scores and the sentence.
      const okA = score(A), okB = score(Bm);
      for (const [id, ok] of [['score-sheet', okA], ['score-room', okB]]) {
        $(id).textContent = `${ok} of ${total} checks pass`;
        $(id).classList.toggle('bad', ok < total);
      }
      $('speed-out').textContent = Math.abs(Math.round(v * 100));
      $('gain-out').textContent = Math.round(g * 100);
      out.classList.toggle('warn', okA < total || okB < total);
      if (g !== 1) out.textContent = `Space ${g < 1 ? 'squashed' : 'stretched'} to ${Math.round(g * 100)}%, with the times left alone: the sheet gets ${total - okA} checks wrong and the room ${total - okB}. The mail rules these maps out. A map is no free drawing. It has to earn every arrow.`;
      else if (v !== 0) out.textContent = `Someone flying past ${v < 0 ? 'the other way ' : ''}at ${Math.abs(Math.round(v * 100))}% of light speed redraws both maps by Einstein’s rules for moving observers. Her maps pass all ${total} checks too. Her sheet lists ${flips(A0, A)} of the ${unlinked.length} unlinked pairs in the opposite time order, and her room ${flips(B0, Bm)}. Arrows that changed: none.`;
      else out.textContent = `Both maps pass all ${total} checks. They agree on every pair of pages that an arrow connects. For ${apart} of the ${unlinked.length} pairs that no arrow connects, the sheet and the room disagree about which page came first. Tap a dot to see its past (green ring) and its future (blue ring) in both maps.`;
    }
    function choose(i) { sel = i; pageBox.value = i === null ? '' : String(i); draw(); }
    htmlEl(pageBox, 'option', {value: ''}, 'none');
    labels.forEach((k, i) => htmlEl(pageBox, 'option', {value: i}, lampName(k)));
    pageBox.addEventListener('change', () => choose(pageBox.value === '' ? null : Number(pageBox.value)));
    speed.addEventListener('input', () => { gain.value = 100; draw(); });
    gain.addEventListener('input', () => { speed.value = 0; draw(); });
    yaw.addEventListener('input', draw);
    $('maps-reset').addEventListener('click', () => { speed.value = 0; gain.value = 100; yaw.value = 35; choose(null); });
    draw();
  }

  chat();
  const read = name => fetch(name).then(r => { if (!r.ok) throw Error(name); return r.json(); });
  Promise.all([read('data/six-lamp-pages.json'), read('data/six-lamp-bea-credits.json').catch(() => null)]).then(([data, bea]) => { pagesWeb(data, bea); twoMaps(data); }).catch(() => {
    for (const id of ['web-verdict', 'maps-verdict']) if ($(id)) $(id).textContent = 'The page data did not load. The download link below holds every page and both maps.';
  });
})();
