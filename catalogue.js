'use strict';
// Universes: one catalogue per sphere and a comparison across spheres, from excitations.json
// and lines/<sphere>.json (one row per mode group: dim, k, theta, tau, signal over noise, flags).
(() => {
const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const BIT = Object.entries({eligible: 1, b1: 2, b2: 4, b3: 8, lasting: 16});
const STATUS = [
  ['last', '#ffffff', 'lasting'],
  ['both', '#ffc57c', 'signal + lifetime'],
  ['long', '#8d98c9', 'lifetime only'],
  ['present', '#80e7ee', 'signal'],
  ['test', '#5f8a8d', 'testable'],
  ['off', '#2c4649', 'too few writes'],
];
const COLOR = Object.fromEntries(STATUS.map(s => [s[0], s[1]]));
const SEEDS = ['#80e7ee', '#ffc57c', '#8d98c9', '#3fd1b1'];
const LEVELS = ['#5b6f9c', '#8d98c9', '#3fd1b1', '#80e7ee', '#c9f27a', '#ffc57c', '#f4a85e', '#dba4ef'];
const TABLE_ROWS = 300, DENSE = 4096;
let page = 0;
let data, survey, hands, transfers, routes, comparisons, reachData, fieldData, sourceData, angularData, homeData, singleData, returnData, currentGroups, spheres = Object.create(null), levelOf = {}, cache = {}, cur = null, yMode = 'life';
let sortKey = 'm', sortDir = 1, showAll = false, token = 0;

const num = (x, d = 3) => {
  if (x == null || Number.isNaN(x)) return '—';
  if (x === Infinity) return '∞';
  const a = Math.abs(x);
  if (a !== 0 && (a >= 1e5 || a < 1e-3)) return x.toExponential(d - 1).replace('e', '×10^');
  return String(+x.toPrecision(d));
};
const int = n => n == null ? '—' : n.toLocaleString('en-US');
const pct = (a, b) => b ? `${(100 * a / b).toFixed(a && a / b < .1 ? 1 : 0)}%` : '—';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

function span(vals, lo, hi, pad = 1.5) {
  let min = Infinity, max = 0;
  for (const x of vals) if (x > 0 && x < Infinity) {
    min = Math.min(min, x);
    max = Math.max(max, x);
  }
  return max ? [Math.max(lo, min / pad), Math.max(hi, max * pad)] : [lo, hi];
}

async function load(name) {
  if (!cache[name]) cache[name] = fetch(`lines/${name}.json`).then(r => {
    if (!r.ok) throw new Error(`lines/${name}.json: ${r.status}`);
    return r.json();
  }).then(t => expand(t, spheres[name]));
  return cache[name];
}

function expand(t, s) {
  const dt = readings.step(s.level);
  return t.rows.map(([dim, k, theta, tau, sn, f], m) => {
    const period = theta > 0 ? 2 * Math.PI * dt / theta : Infinity;
    const g = {m, dim, K: k / (3 * dt), omega: theta / dt, theta, rate: theta / data.clock.modular_units_per_write,
      tau: tau == null ? null : tau * dt, sn, period,
      life: tau == null ? Infinity : tau * dt / period, ell: s.degrees[String(m)] ?? null};
    for (const [key, bit] of BIT) g[key] = !!(f & bit);
    g.status = g.lasting ? 'last' : g.eligible && g.b1 && g.b2 ? 'both' : g.eligible && g.b2 ? 'long' : g.eligible && g.b1 ? 'present'
      : g.eligible ? 'test' : 'off';
    return g;
  });
}

// ---------------------------------------------------------------- charts

function ticksLog(lo, hi) {
  const out = [];
  for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) {
    for (const factor of (hi / lo < 100 ? [1, 2, 5] : [1])) {
      const v = factor * 10 ** e;
      if (v >= lo * .999 && v <= hi * 1.001) out.push(v);
    }
  }
  return out;
}
function ticksLin(lo, hi, n = 5) {
  const step = 10 ** Math.floor(Math.log10((hi - lo) / n));
  const m = [1, 2, 5, 10].find(f => (hi - lo) / (step * f) <= n) * step;
  const out = [];
  for (let v = Math.ceil(lo / m) * m; v <= hi + 1e-12; v += m) out.push(+v.toPrecision(6));
  return out;
}

// Retain every point and the SVG axes. Reuse a small canvas stamp for
// identical markers and look up nearby groups only when a hint is requested.
function drawPoints(el, points, W, H, x, y) {
  const canvas = document.createElement('canvas');
  canvas.width = W * 2; canvas.height = H * 2;
  canvas.hidden = true;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d', {willReadFrequently: true}), stamps = new Map();
  const size = 12, cols = Math.ceil(W / size), bins = new Map();
  // Yield between batches. A new selection detaches the obsolete layer.
  let cursor = 0;
  function batch() {
    if (!canvas.isConnected) return;
    const end = Math.min(cursor + 8192, points.length);
    for (; cursor < end; cursor++) {
      const p = points[cursor];
      const key = [p.r, p.color, p.opacity, p.ring].join('/');
      let dot = stamps.get(key);
      if (!dot) {
        dot = document.createElement('canvas');
        dot.width = dot.height = 4 * Math.ceil(p.r + 1);
        const brush = dot.getContext('2d', {willReadFrequently: true});
        brush.beginPath();
        brush.arc(dot.width / 2, dot.height / 2, 2 * p.r, 0, 2 * Math.PI);
        brush.fillStyle = p.color; brush.globalAlpha = p.opacity; brush.fill();
        brush.strokeStyle = p.ring || p.color;
        brush.lineWidth = p.ring ? 3.6 : 1.2;
        brush.globalAlpha = 1; brush.stroke();
        stamps.set(key, dot);
      }
      p.x = Math.round(x(p.x) * 10) / 10;
      p.y = Math.round(y(p.y) * 10) / 10;
      ctx.drawImage(dot, Math.round(2 * p.x) - dot.width / 2, Math.round(2 * p.y) - dot.height / 2);
      const bin = Math.floor(p.y / size) * cols + Math.floor(p.x / size);
      if (!bins.has(bin)) bins.set(bin, []);
      bins.get(bin).push(p);
    }
    if (cursor < points.length) requestAnimationFrame(batch);
    else {
      canvas.dataset.count = cursor;
      canvas.hidden = false;
    }
  }
  canvas.onpointermove = canvas.onpointerdown = e => {
    const rect = canvas.getBoundingClientRect();
    const u = (e.clientX - rect.left) * W / rect.width;
    const v = (e.clientY - rect.top) * H / rect.height;
    const col = Math.floor(u / size), row = Math.floor(v / size);
    let best = null, distance = Infinity;
    for (let j = row - 1; j <= row + 1; j++) {
      for (let i = col - 1; i <= col + 1; i++) {
        for (const p of bins.get(j * cols + i) || []) {
          const d = (p.x - u) ** 2 + (p.y - v) ** 2;
          if (d <= distance && d <= (e.pointerType === 'touch' ? size : p.r + 1) ** 2) {
            best = p; distance = d;
          }
        }
      }
    }
    canvas.style.cursor = best ? 'pointer' : '';
    showTip(e, best && groupTip(best.group, best.sphere));
  };
  canvas.onpointerleave = e => { if (e.pointerType !== 'touch') tip.hidden = true; };
  canvas.onpointercancel = () => { tip.hidden = true; };
  el.append(canvas);
  requestAnimationFrame(batch);
}

function chart(el, o) {
  const W = o.w || 560, H = o.h || 330, L = 46, R = 12, T = 12, B = 36;
  const sx = o.x.log ? v => L + (Math.log10(v) - Math.log10(o.x.min)) / (Math.log10(o.x.max) - Math.log10(o.x.min)) * (W - L - R)
    : v => L + (v - o.x.min) / (o.x.max - o.x.min) * (W - L - R);
  const sy = o.y.log ? v => H - B - (Math.log10(v) - Math.log10(o.y.min)) / (Math.log10(o.y.max) - Math.log10(o.y.min)) * (H - T - B)
    : v => H - B - (v - o.y.min) / (o.y.max - o.y.min) * (H - T - B);
  const parts = [`<svg class="chart" viewBox="0 0 ${W} ${H}" xmlns="${NS}" role="img" aria-label="${esc(o.label || '')}">`];
  const xt = o.x.ticks || (o.x.log ? ticksLog(o.x.min, o.x.max) : ticksLin(o.x.min, o.x.max));
  const yt = o.y.ticks || (o.y.log ? ticksLog(o.y.min, o.y.max) : ticksLin(o.y.min, o.y.max));
  for (const v of xt) parts.push(`<line class="grid" x1="${sx(v)}" x2="${sx(v)}" y1="${T}" y2="${H - B}"/><text x="${sx(v)}" y="${H - B + 14}" text-anchor="middle">${o.x.fmt ? o.x.fmt(v) : num(v, 2)}</text>`);
  for (const v of yt) parts.push(`<line class="grid" x1="${L}" x2="${W - R}" y1="${sy(v)}" y2="${sy(v)}"/><text x="${L - 5}" y="${sy(v) + 3}" text-anchor="end">${o.y.fmt ? o.y.fmt(v) : num(v, 2)}</text>`);
  parts.push(`<line class="axis" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/><line class="axis" x1="${L}" x2="${L}" y1="${T}" y2="${H - B}"/>`);
  parts.push(`<text x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle">${esc(o.x.label)}</text>`);
  parts.push(`<text transform="translate(11 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">${esc(o.y.label)}</text>`);
  for (const h of o.hlines || []) {
    const y = sy(h.y);
    parts.push(`<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="${h.color || '#6d8f92'}" stroke-dasharray="4 4"/><text x="${L + 5}" y="${y - 4}" text-anchor="start">${esc(h.label || '')}</text>`);
  }
  for (const ln of o.lines || []) {
    const pts = ln.pts.filter(([x, y]) => x >= o.x.min && x <= o.x.max && y >= o.y.min && y <= o.y.max)
      .map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(' ');
    if (pts) parts.push(`<polyline fill="none" stroke="${ln.color}" stroke-width="${ln.width || 1.6}" ${ln.dash ? `stroke-dasharray="${ln.dash}"` : ''} points="${pts}"/>`);
  }
  const clipY = v => Math.min(o.y.max, Math.max(o.y.min, v));
  const clipX = v => Math.min(o.x.max, Math.max(o.x.min, v));
  const dense = o.points?.length > DENSE;
  for (const p of dense ? [] : o.points || []) {
    const text = p.group ? groupTip(p.group, p.sphere) : p.tip;
    const x = sx(clipX(p.x)).toFixed(1), y = sy(clipY(p.y)).toFixed(1), tip = text ? ` data-tip="${esc(text)}"` : '';
    if (p.shape === 'x') {
      const r = p.r || 4;
      parts.push(`<path d="M${x - r} ${y - r}L${+x + r} ${+y + r}M${x - r} ${+y + r}L${+x + r} ${y - r}" stroke="${p.color}" stroke-width="1.6"/><circle class="hit" cx="${x}" cy="${y}" r="${r + 2}" fill="transparent"${tip}/>`);
    } else {
      const fill = p.hollow ? 'none' : p.color;
      parts.push(`<circle class="hit" cx="${x}" cy="${y}" r="${p.r || 3}" fill="${fill}" fill-opacity="${p.opacity ?? .85}" stroke="${p.ring || p.color}" stroke-width="${p.ring ? 1.8 : p.hollow ? 1.4 : .6}"${tip}/>`);
    }
  }
  parts.push('</svg>');
  el.innerHTML = parts.join('');
  if (dense) drawPoints(el, o.points, W, H, v => sx(clipX(v)), v => sy(clipY(v)));
}

const tip = $('tip');
document.addEventListener('pointerover', e => {
  const t = e.target.closest && e.target.closest('[data-tip]');
  showTip(e, t?.dataset.tip);
});
function showTip(e, text) {
  if (!text) { tip.hidden = true; return; }
  tip.textContent = text;
  tip.hidden = false;
  const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8);
  tip.style.left = `${Math.max(4, x)}px`;
  tip.style.top = `${Math.max(4, e.clientY - tip.offsetHeight - 10)}px`;
}

function groupTip(g, s) {
  const flag = v => g.eligible ? (v ? 'yes' : 'no') : '—';
  return `${s.sphere} · group ${g.m}${g.ell ? ` (ℓ = ${g.ell})` : ''} · dim ${g.dim}\n` +
    `ω = ${num(g.omega, 4)} rad per t · period ${num(g.period, 4)} in t\n` +
    `τ/period ${num(g.life, 3)} · signal/noise ${num(g.sn, 3)}\n` +
    `B1 ${flag(g.b1)} · B2 ${flag(g.b2)} · B3 ${flag(g.b3)} · lasting ${flag(g.lasting)}`;
}

// ---------------------------------------------------------------- one sphere

function analysis(s) {
  const c = s.controls, out = [];
  const d = s.D;
  out.push(['1', `${int(d.defects_initial)} defects at the first write, ${int(d.defects_final)} at write ${int(s.writes)}. The count last changes at write ${int(d.last_count_change)}. ${int(d.strict_repairs)} strict repairs.`]);
  const b = s.B;
  const sens = c.positive ? `synthetic lines with damping off pass in ${int(c.positive.lasting)} of ${int(c.positive.eligible)} (${pct(c.positive.lasting, c.positive.eligible)})` : '';
  const fl = c.short_lived ? `half-period ones in ${int(c.short_lived.lasting)} of ${int(c.short_lived.eligible)} (false lasting ${pct(c.short_lived.lasting, c.short_lived.eligible)})` : '';
  const sh = ['time_shuffle', 'phase_random'].filter(n => c[n]);
  const shl = sh.reduce((a, n) => a + c[n].lasting, 0), she = sh.reduce((a, n) => a + c[n].eligible, 0);
  out.push(['2a · B', b.eligible
    ? `${int(b.eligible)} of ${int(s.multiplets)} groups were testable. ${int(b.present)} present, ${int(b.long_lived)} long-lived, ${int(b.lasting)} lasting. In the controls, ${sens}, ${fl}, shuffled and phase-randomized records in ${int(shl)} of ${int(she)}.`
    : `No group fits two periods into ${int(s.writes)} writes, so none is testable.`]);
  const a = s.A, actl = sh.reduce((x, n) => x + c[n].a_passed, 0), aruns = sh.reduce((x, n) => x + c[n].runs, 0);
  let aw;
  if (!a.eligible) aw = `Check A needs at least 16 writes. This sphere has ${int(s.writes)}.`;
  else if (a.b == null) aw = `Check A failed with ${a.reason || 'too few writes in a half'}.`;
  else {
    const base = `gain b = ${num(a.b, 3)} ± ${num(a.b_se, 2)}, speed ${num(a.speed, 3)} times the bare speed`;
    if (a.passed && !actl) aw = `The loop reports follow the electric reports as a screen wave with ${base}.`;
    else if (a.passed) aw = `Check A passes (${base}), but ${actl} of ${aruns} shuffled or phase-randomized records pass it too, so no wave is resolved here.`;
    else aw = `Check A does not pass (${base}, held z ${num(a.held_z, 3)}, halves differ by ${num(a.stability_z, 3)} standard errors).`;
  }
  out.push(['2a · A', aw]);
  const C = s.C;
  let cw = C.signs ? (C.spindle_clock ? `Spindle’s hand angles are ${num(C.angles[0], 4)} and ${num(C.angles[1], 4)} against ${num(C.nominal[0], 4)} and ${num(C.nominal[1], 4)} (${int(C.signs)} signs).`
    : `Spindle's signs do not single out the Spindle hand (${int(C.signs)} signs).`) : 'No hand signs recorded.';
  cw += C.loom_clock == null ? ' The Loom record of this booking is still being read.'
    : C.loom_clock ? ' Loom\'s signs on the same booking read the Loom turn.' : ' Loom\'s signs on the same booking do not single out the Loom turn.';
  out.push(['2a · C', cw]);
  out.push(['2a · D', `Gauss gain ${num(d.gauss_gain, 4)} ± ${num(d.gauss_se, 2)} · ${d.gauss_passed ? 'the electric reports record the load moves' : 'not resolved on this sphere'}.`]);
  $('analysis').innerHTML = out.map(([l, t]) => `<li><b>${l}</b><span>${esc(t)}</span></li>`).join('');
}

function spectrum(s, groups) {
  const [x0, x1] = span(groups.map(g => g.omega), 1e-6, 1e-6, 1.4);
  const x = {log: true, min: x0, max: x1, label: 'ω, radians per unit of t'};
  let y, val;
  if (yMode === 'life') {
    const [lo, hi] = span(groups.map(g => g.life), 1e-4, 10);
    y = {log: true, min: lo, max: hi, label: 'τ / period'};
    val = g => g.life;
  } else {
    const [lo, hi] = span(groups.map(g => g.sn), 1e-3, 10);
    y = {log: true, min: lo, max: hi, label: 'signal / noise'};
    val = g => g.sn > 0 ? g.sn : y.min;
  }
  const order = ['off', 'test', 'present', 'long', 'both', 'last'];
  const pts = [...groups].sort((p, q) => order.indexOf(p.status) - order.indexOf(q.status))
    .filter(g => g.omega > 0).map(g => ({x: g.omega, y: val(g), r: 1.6 + 1.1 * Math.sqrt(g.dim),
      color: COLOR[g.status], opacity: g.status === 'off' ? .5 : .9, ring: g.lasting ? '#80e7ee' : null, group: g, sphere: s}));
  chart($('spec'), {x, y, points: pts, label: `Spectrum of ${s.sphere}`,
    hlines: yMode === 'life' ? [{y: 1, label: 'τ = one period (B2)'}] : []});
  $('specCount').textContent = `${int(groups.length)} groups`;
}

function dispersion(s, groups) {
  const count = aControls(s);
  $('waveNote').textContent = !s.A.speed ? 'Check A provides no speed here.' :
    !s.A.passed ? 'The solid curve is a fit. Check A fails here.' :
    count ? 'Speed unresolved. ' + count + ' of 8 controls also pass Check A.' :
    'Fitted speed passes all controls.';
  const kmax = groups.reduce((high, g) => Math.max(high, g.K), 1e-3) * 1.03;
  const dt = readings.step(s.level);
  const curve = c => Array.from({length: 121}, (_, i) => {
    const K = kmax * i / 120;
    return [K, 2 * Math.asin(Math.min(1, c * K * dt / 2)) / dt];
  });
  const lines = [{pts: curve(1), color: '#6d8f92', dash: '5 4', width: 1.2}];
  if (s.A.speed) lines.push({pts: curve(s.A.speed), color: s.A.passed && !aControls(s) ? '#80e7ee' : '#5f8a8d', width: 1.8});
  const order = ['off', 'test', 'present', 'long', 'both', 'last'];
  const pts = [...groups].sort((p, q) => order.indexOf(p.status) - order.indexOf(q.status))
    .map(g => ({x: g.K, y: g.omega, r: 1.3 + .8 * Math.sqrt(g.dim), color: COLOR[g.status], opacity: .9, group: g, sphere: s}));
  const ymax = 1.15 * Math.max(groups.reduce((high, g) => Math.max(high, g.omega), 0), ...lines.map(l => l.pts[l.pts.length - 1][1]));
  chart($('disp'), {x: {min: 0, max: kmax, label: 'K, surface wavenumber'}, y: {min: 0, max: ymax, label: 'ω, radians per unit of t'},
    points: pts, lines, label: `Dispersion of ${s.sphere}`});
}

const COLS = [
  ['m', 'group'], ['dim', 'dim'], ['ell', 'ℓ'], ['K', 'K'], ['omega', 'ω'], ['theta', 'θ'], ['rate', 'θ/Δu'], ['period', 'period'],
  ['tau', 'τ'], ['life', 'τ/period'], ['sn', 'S/N'], ['b1', 'B1'], ['b2', 'B2'], ['b3', 'B3'], ['lasting', 'lasting']];

const filters = [
  ['both', 'Signal + lifetime', g => g.eligible && g.b1 && g.b2],
  ['lasting', 'All three tests', g => g.lasting],
  ['present', 'Signal', g => g.eligible && g.b1],
  ['all', 'All groups', () => true],
];
function setupTable(groups) {
  $('scope').innerHTML = filters.map(([key, name, test]) => {
    const n = groups.filter(test).length;
    return `<option value="${key}" ${n ? '' : 'disabled'}>${name} · ${int(n)}</option>`;
  }).join('');
  $('scope').value = groups.some(filters[0][2]) ? 'both' : 'all';
  $('legend').innerHTML = STATUS.filter(([key]) => groups.some(g => g.status === key))
    .map(([, color, label]) => `<span><i style="background:${color}"></i>${label}</span>`).join('');
  showAll = false;
  table();
}

function table(next = 0) {
  if (!currentGroups) return;
  const groups = currentGroups.filter(filters.find(([key]) => key === $('scope').value)[2]);
  const key = sortKey, dir = sortDir;
  const v = g => { const x = g[key]; return x == null ? -Infinity : typeof x === 'boolean' ? +x : x; };
  const rows = [...groups].sort((p, q) => (q.eligible - p.eligible) || dir * (v(p) - v(q)) || p.m - q.m);
  const pages = Math.ceil(rows.length / TABLE_ROWS);
  page = rows.length > DENSE ? Math.max(0, Math.min(next, pages - 1)) : 0;
  const shown = showAll && rows.length <= DENSE ? rows : rows.slice(page * TABLE_ROWS, (page + 1) * TABLE_ROWS);
  const head = '<thead><tr>' + COLS.map(([k, l]) =>
    `<th scope="col" data-k="${k}"${k === key ? ` aria-sort="${dir > 0 ? 'ascending' : 'descending'}"` : ''}>${l}${k === key ? (dir > 0 ? ' ↑' : ' ↓') : ''}</th>`).join('') + '</tr></thead>';
  const flag = (g, x) => g.eligible ? (x ? '<td class="y">yes</td>' : '<td>no</td>') : '<td class="n">—</td>';
  const body = shown.map(g => `<tr class="${g.eligible ? '' : 'off'}${g.lasting ? ' last' : ''}"><td>${g.m}</td><td>${g.dim}</td><td>${g.ell ?? ''}</td>` +
    `<td>${num(g.K, 4)}</td><td>${num(g.omega, 4)}</td><td>${num(g.theta, 4)}</td><td>${num(g.rate, 4)}</td><td>${num(g.period, 4)}</td>` +
    `<td>${g.tau == null ? '∞' : num(g.tau, 4)}</td><td>${num(g.life, 3)}</td><td>${num(g.sn, 3)}</td>` +
    `${flag(g, g.b1)}${flag(g, g.b2)}${flag(g, g.b3)}${flag(g, g.lasting)}</tr>`).join('');
  $('table').innerHTML = head + '<tbody>' + body + '</tbody>';
  $('table').parentElement.scrollTop = 0;
  if (rows.length > DENSE) {
    const options = Array.from({length: pages}, (_, i) =>
      `<option value="${i}"${i === page ? ' selected' : ''}>${int(i * TABLE_ROWS + 1)}–${int(Math.min((i + 1) * TABLE_ROWS, rows.length))} of ${int(rows.length)}</option>`);
    $('more').innerHTML = `<button type="button" id="prev" aria-label="Previous rows" ${page ? '' : 'disabled'}>‹</button>
      <select aria-label="Rows to show">${options.join('')}</select>
      <button type="button" id="next" aria-label="Next rows" ${page + 1 < pages ? '' : 'disabled'}>›</button>`;
    return;
  }
  $('more').innerHTML = rows.length > TABLE_ROWS
    ? (showAll ? `All ${int(rows.length)} groups shown. <button type="button" id="less">Show the first ${TABLE_ROWS}</button>`
      : `First ${TABLE_ROWS} of ${int(rows.length)} groups, testable ones first. <button type="button" id="all">Show all</button>`) : '';
}

function showOne(name) {
  const row = singleData?.[name];
  $('oneMove').hidden = !row;
  if (!row) return;
  $('oneRecord').href = 'single/' + name + '.json';
  const far = row.grid[5][4] === 3;
  $('oneWhere').textContent = 'Write ' + int(row.label) + ' · Homes ' + row.homes.join(' and ') + '. ' +
    (far ? 'Both meters distinguish the transfer 12 or more steps away.' :
      'The distant comparison remains open.');
  const distances = ['0', '1', '2–3', '4–7', '8–11', '12+', 'Home 0'];
  const marks = ['·', 'E', 'L', 'E+L'];
  const words = ['Unresolved', 'Electric', 'Loop', 'Electric and loop'];
  $('oneGrid').tBodies[0].innerHTML = row.grid.map((line, i) =>
    '<tr><th scope="row">' + distances[i] + '</th>' + line.map(v =>
      `<td data-pass="${v}" aria-label="${words[v]}">${marks[v]}</td>`).join('') + '</tr>').join('');
}

function showHome(name) {
  const row = homeData?.[name];
  $('homeForecast').hidden = !row;
  if (!row) return;
  const {all, quiet} = row;
  $('homeRecord').href = 'home/' + name + '.json';
  function verdict(group) {
    if (!group.n) return 'too few ticks';
    if (group.better) return 'both meters favor the forecast';
    const [e, l] = group.meters || [0, 0];
    if (e === -1 && l === -1) return 'both meters favor zero';
    if (!e && !l) return 'forecast advantage unresolved';
    const choice = v => v > 0 ? 'favors forecast' : v < 0 ? 'favors zero' : 'unresolved';
    return 'electric meter ' + choice(e) + ' · Loop ' + choice(l);
  }
  const sentence = verdict(all);
  $('homeResult').textContent = sentence[0].toUpperCase() + sentence.slice(1) + '.';
  const rank = x => x.two ? 'two response directions resolved' : 'second direction unresolved';
  $('homeInfo').dataset.info = 'Observer 0 uses earlier local answers to predict the change beyond direct transfers. Zero means no extra change. ' +
    int(all.n) + ' windows, ' + rank(all) + '. ' +
    (quiet.n ? 'Restricting to ' + int(quiet.n) + ' locally quiet windows, ' +
      verdict(quiet) + ', ' + rank(quiet) + '.' :
      'No locally quiet windows.');
}

function showSource(name) {
  const row = sourceData?.spheres[name];
  $('source').hidden = !row;
  if (!row) return;
  const bands = ['dipole', 'quadrupole'];
  const seen = bands.filter(b => row[b].all?.resolved);
  $('sourceResult').textContent = seen.length === 2 ? 'in both bands.' :
    seen.length ? 'in the ' + seen[0] + ' only.' : 'unresolved.';
  const gain = ({all}) => all?.gain == null ? 'unavailable' :
    all.gain.toFixed(3).replace('-', '−') + ' ± ' + all.se.toFixed(3);
  const halves = seen.length === 2 && bands.every(b => row[b].early?.resolved && row[b].late?.resolved);
  $('sourceInfo').dataset.info = 'Full record, gain ± one standard error. Dipole ' + gain(row.dipole) +
    ', quadrupole ' + gain(row.quadrupole) + '. A gain of 1 matches the predicted electric response.' +
    (halves ? ' Both bands also pass in each half.' : '') +
    ' The electric term cancels in the load comparison.';
}

function aControls(s) {
  return ['time_shuffle', 'phase_random'].reduce((a, n) => a + (s.controls[n] ? s.controls[n].a_passed : 0), 0);
}

async function show(name) {
  const s = spheres[name];
  if (!s) return;
  tip.hidden = true;
  readings.select(s);
  currentGroups = null;
  $('reading').hidden = true;
  motion.show(s, null, readings.step(s.level), laws.key);
  document.querySelector('.plots').hidden = true;
  $('compare').hidden = true;
  for (const id of ['overlay', 'seedLegend', 'familyLine']) $(id).replaceChildren();
  const mine = ++token;
  cur = name;
  $('pick').value = name;
  if (location.hash !== `#${name}`) history.replaceState(null, '', `#${name}`);
  const lv = levelOf[s.level];
  $('sphereInfo').innerHTML = `Level ${s.level} · ${int(s.homes)} homes · ${int(s.writes)} active writes` +
    (lv.complete ? '' : ` · <span class="incomplete">${lv.spheres} of ${lv.full} spheres read</span>`);
  try {
    if (laws.loom && (s.loom_field_identical !== true || s.C.loom_clock == null)) {
      throw new Error('Loom comparison pending for this preparation.');
    }
    const [groups, map] = await Promise.all([load(name), fetch('motion/' + name + '.json')
      .then(response => response.ok ? response.json() : null).catch(() => null)]);
    if (mine !== token) return;
    currentGroups = groups;
    readings.surface(s, groups, lv, data.clock.modular_units_per_write, survey, hands?.spheres[name]);
    showOne(name);
    showHome(name);
    showSource(name);
    readings.transfers(s, transfers, routes, comparisons, fieldData, angularData);
    showReach(s, reachData);
    const panel = survey?.spheres[name];
    if (map && panel && map.active_sha256 === panel.active_sha256 && map.paths.length === panel.tracks.length) {
      const chosen = readings.preferred(panel);
      const tracks = panel.tracks.map((r, i) => ({...r, path: map.paths[i], preferred: r === chosen}));
      const trips = returnData?.results.find(r => r.sphere === name && r.writes === s.writes &&
        r.receipts.spindle[0].active_sha256 === map.active_sha256)?.trips;
      motion.show(s, {...panel, tracks, trips, local: map.local}, readings.step(s.level), laws.key);
    }
    $('rotationCheck').hidden = s.level !== 6;
    $('sensitivity').hidden = s.level !== 6;
    analysis(s);
    spectrum(s, groups);
    dispersion(s, groups);
    setupTable(groups);
    document.querySelector('.plots').hidden = false;
    $('compare').hidden = false;
    sameLevel(s.level, mine);
    $('reading').hidden = false;
  } catch (e) {
    if (mine === token) $('sphereInfo').textContent = String(e);
  }
}

// ---------------------------------------------------------------- comparison

async function sameLevel(level, mine) {
  const lv = levelOf[level];
  const names = data.spheres.filter(s => s.level === level).map(s => s.sphere);
  $('sameTitle').textContent = `Same level · Level ${level}`;
  $('compareInfo').innerHTML = lv.complete ? `Level ${level} · all ${lv.full} spheres read` : `<span class="incomplete">Level ${level} · ${lv.spheres} of ${lv.full} spheres read so far</span>`;
  let all;
  try { all = await Promise.all(names.map(load)); } catch (e) {
    if (mine === token) $('familyLine').textContent = 'Could not read all spheres for comparison.';
    return;
  }
  if (mine !== token) return;
  const fam = new Set((lv.complete && !readings.unresolved(lv) ? lv.families : []).map(f => f.multiplet + '/' + f.dim));
  const pts = [];
  all.forEach((groups, i) => groups.forEach(g => {
    if (!(g.omega > 0)) return;
    pts.push({x: g.omega, y: g.life, r: g.lasting ? 3.4 : 1.8, color: SEEDS[i % 4], opacity: g.eligible ? .85 : .25,
      ring: fam.has(g.m + '/' + g.dim) ? '#ffffff' : null, group: g, sphere: spheres[names[i]]});
  }));
  const [lo, hi] = span(pts.map(p => p.y), 1e-4, 10);
  const [left, right] = span(pts.map(p => p.x), 1e-6, 1e-6, 1.4);
  chart($('overlay'), {w: innerWidth < 640 ? 560 : 900, h: 340, label: `Spectra of the seeds of Level ${level}`,
    x: {log: true, min: left, max: right, label: 'ω, radians per unit of t'},
    y: {log: true, min: lo, max: hi, label: 'τ / period'},
    points: pts, hlines: [{y: 1, label: 'τ = one period (B2)'}]});
  $('seedLegend').innerHTML = names.map((n, i) => `<span><i style="background:${SEEDS[i % 4]}"></i>${n} · ${int(spheres[n].B.lasting)} lasting</span>`).join('') +
    '<span>Larger dots last · Faint dots lack two periods · White rings mark a family</span>';
  $('familyLine').textContent = !lv.complete
    ? `Level ${level} has ${lv.spheres} of ${lv.full} spheres read. A family needs one group lasting on 3 of 4 seeds, so none is counted yet.`
    : readings.unresolved(lv) ? 'The controls leave this level unresolved.'
    : lv.families.length
      ? `Families on Level ${level} include ${lv.families.map(f => `group ${f.multiplet} on ${f.seeds} seeds`).join(', ')}.`
      : `On Level ${level} no group lasts on 3 of the ${lv.full} seeds${lv.most_seeds ? ` (at most ${lv.most_seeds})` : ''}.`;
}

function acrossLevels() {
  const levels = data.levels.map(lv => ({...lv, frequencies: lv.low_theta_scaled.map(x => x * readings.units)}));
  const lines = levels.map(lv => ({pts: lv.frequencies.map((v, m) => [m, v]), color: LEVELS[lv.level % LEVELS.length],
    dash: lv.complete ? null : '4 3', width: 1.6}));
  const vals = levels.flatMap(lv => lv.frequencies).filter(v => v > 0);
  chart($('collapse'), {w: 420, h: 300, label: 'Continuum frequency of the lowest groups by level',
    x: {min: 0, max: 40, label: 'group index, lowest K first'}, y: {log: true, min: Math.min(...vals) / 1.3, max: Math.max(...vals) * 1.3, label: 'ω'},
    lines, points: levels.flatMap(lv => lv.frequencies.map((v, m) => ({x: m, y: v, r: 1.8, color: LEVELS[lv.level % LEVELS.length],
      tip: `Level ${lv.level}${lv.complete ? '' : ` (${lv.spheres} of ${lv.full} spheres)`} · group ${m} · ω = ${num(v, 4)}`})))});
  const marks = key => data.spheres.filter(s => s.A.eligible && s.A[key] != null).map(s => {
    const i = data.spheres.filter(t => t.level === s.level).indexOf(s);
    const clean = s.A.passed && !aControls(s);
    return {x: s.level + (i - 1.5) * .12, y: s.A[key], r: 3.6, color: LEVELS[s.level % LEVELS.length],
      hollow: s.A.passed && !clean, shape: s.A.passed ? null : 'x',
      tip: `${s.sphere} · ${key === 'speed' ? 'speed' : 'gain b'} ${num(s.A[key], 3)} · ${clean ? 'A passes, controls fail' : s.A.passed ? 'A passes, controls pass too' : 'A fails'}`};
  });
  const maxL = Math.max(...levels.map(l => l.level), 6);
  const xl = {min: -.5, max: maxL + .5, ticks: Array.from({length: maxL + 1}, (_, i) => i), fmt: v => `L${v}`, label: 'level'};
  const sp = marks('speed'), gb = marks('b');
  chart($('speedChart'), {w: 360, h: 300, label: 'Check A speed by level', x: xl,
    y: {min: 0, max: Math.max(1, ...sp.map(p => p.y)) * 1.05, label: 'effective speed (bare law = 1)'}, points: sp});
  chart($('gainChart'), {w: 360, h: 300, label: 'Check A gain by level', x: xl,
    y: {min: Math.min(0, ...gb.map(p => p.y)), max: Math.max(1.5, ...gb.map(p => p.y)) * 1.05, label: 'gain b'}, points: gb,
    hlines: [{y: 1, label: 'b = 1'}]});
  $('levelLegend').innerHTML = levels.map(lv => `<span><i style="background:${LEVELS[lv.level % LEVELS.length]}"></i>Level ${lv.level}${lv.complete ? '' : ` · <span class="incomplete">${lv.spheres} of ${lv.full} spheres</span>`}</span>`).join('');
  const head = [['Level', 'level'], ['Spheres', 'spheres read of the level'], ['Homes', 'homes per sphere'],
    ['Writes', 'active writes on the receiver\'s hand clock'], ['A', 'Check A passes (with failing controls)'],
    ['A ctl', 'shuffled or phase-randomized records passing Check A'], ['Speed', 'mean effective speed where A passes with failing controls'],
    ['b', 'mean gain b, same spheres'], ['Testable', 'testable groups'], ['B1', 'present groups'], ['B2', 'long-lived groups'],
    ['Lasting', 'lasting groups (B1 + B2 + B3)'], ['Fam.', 'families lasting on 3 of 4 seeds'],
    ['Sens.', 'eligible synthetic groups passing all three checks with damping off'], ['False', 'half-period synthetic lines found lasting (false-lasting rate)'],
    ['Shuf.', 'lasting group trials among eligible shuffled and phase-randomized trials'], ['Clock S / L', 'Spindle clock read / Loom clock read'],
    ['Gauss', 'Check D passes']];
  const body = levels.map(lv => `<tr><td>${lv.level}</td><td class="${lv.complete ? '' : 'w'}">${lv.spheres}/${lv.full}</td><td>${int(lv.homes)}</td>` +
    `<td>${int(lv.writes[0])}–${int(lv.writes[1])}</td><td>${lv.a_passed} (${lv.a_clean})</td><td>${lv.a_controls[0]}/${lv.a_controls[1]}</td>` +
    `<td>${num(lv.speed, 3)}</td><td>${num(lv.gain, 3)}</td><td>${int(lv.eligible)}</td><td>${int(lv.present)}</td><td>${int(lv.long_lived)}</td>` +
    `<td>${int(lv.lasting)}</td><td>${lv.complete && !readings.unresolved(lv) ? lv.families.length : '—'}</td><td>${pct(...lv.positive)}</td><td>${pct(...lv.short_lived)}</td>` +
    `<td>${int(lv.shuffled[0])}/${int(lv.shuffled[1])}</td><td>${lv.spindle_clock}/${lv.spheres} · ${lv.loom_read ? `${lv.loom_clock}/${lv.loom_read}` : '—'}</td><td>${lv.gauss_passed}/${lv.spheres}</td></tr>`).join('');
  $('levelTable').innerHTML = `<thead><tr>${head.map(([h, t]) => `<th scope="col" title="${esc(t)}">${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody>`;
  $('pending').textContent = data.pending || '';
}

// ---------------------------------------------------------------- start

function picker() {
  const sel = $('pick');
  sel.innerHTML = data.levels.map(lv => `<optgroup label="Level ${lv.level} · ${int(lv.homes)} homes${lv.complete ? '' : ` · ${lv.spheres} of ${lv.full} read`}">` +
    data.spheres.filter(s => s.level === lv.level).map(s => `<option value="${s.sphere}">${s.sphere}</option>`).join('') +
    '</optgroup>').join('');
  sel.addEventListener('change', () => show(sel.value));
}

function start() {
  const read = async file => {
    const response = await fetch(file);
    if (!response.ok) throw new Error(file + ' (' + response.status + ')');
    return response.json();
  };
  Promise.all([read('excitations.json?v=4'), read('tracks.json?v=4').catch(() => null),
    read('hands.json?v=4').catch(() => null), read('transfers.json?v=2').catch(() => null),
    read('routes.json?v=2').catch(() => null), read('comparisons.json?v=2').catch(() => null),
    read('reach.json?v=2').catch(() => null), read('field.json?v=2').catch(() => null),
    read('source.json?v=2').catch(() => null), read('angular.json?v=2').catch(() => null),
    read('home.json?v=2').catch(() => null), read('single.json?v=1').catch(() => null),
    read('returns/scores.json?v=1').catch(() => null)
  ]).then(([d, tracks, paired, tests, movement, results, reach, field, source, angular, home, one, returns]) => {
    returnData = returns;
    singleData = one;
    homeData = home;
    angularData = angular;
    sourceData = source;
    fieldData = field;
    reachData = reach;
    routes = movement;
    comparisons = results;
    transfers = tests;
    survey = tracks;
    hands = paired;
    data = d;
    for (const s of d.spheres) spheres[s.sphere] = s;
    for (const lv of d.levels) levelOf[lv.level] = lv;
    if (d.release) $('release').textContent = d.release;
    picker();
    readings.comparison(survey);
    acrossLevels();
    const complete = d.levels.filter(l => l.complete);
    const lastFull = complete.length ? complete[complete.length - 1].level : d.levels[0].level;
    const first = d.spheres.find(s => s.level === lastFull);
    const want = location.hash.slice(1);
    show(spheres[want] ? want : first.sphere);
  }).catch(e => { $('sphereInfo').textContent = `Could not read excitations.json: ${e}`; });
  window.addEventListener('hashchange', () => {
    const want = location.hash.slice(1);
    if (spheres[want] && want !== cur) {
      show(want);
      window.scrollTo(0, 0);
    }
  });
  $('scope').addEventListener('change', () => { showAll = false; table(); });
  $('yUnit').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    yMode = b.dataset.y;
    for (const x of $('yUnit').querySelectorAll('button')) x.setAttribute('aria-pressed', String(x === b));
    if (currentGroups) spectrum(spheres[cur], currentGroups);
  });
  $('table').addEventListener('click', e => {
    const th = e.target.closest('th');
    if (!th) return;
    const k = th.dataset.k;
    sortDir = k === sortKey ? -sortDir : (k === 'm' ? 1 : -1);
    sortKey = k;
    table();
  });
  $('more').addEventListener('change', e => {
    table(Number(e.target.value));
    $('more').querySelector('select')?.focus({preventScroll: true});
  });
  $('more').addEventListener('click', e => {
    if (!e.target.closest('button')) return;
    const id = e.target.id;
    if (id === 'prev' || id === 'next') {
      table(page + (id === 'prev' ? -1 : 1));
      $(id).focus({preventScroll: true});
      return;
    }
    showAll = id === 'all';
    table();
  });
}
start();
})();
