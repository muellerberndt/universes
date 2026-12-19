'use strict';

// Each tile represents one actual pooled contrast. The graph has one keyboard stop.
function showReach(s, data) {
  const el = id => document.getElementById(id);
  const root = el('reach'), r = data?.levels[s.level];
  root.hidden = !r;
  el('matchedLaunch').hidden = !r || s.level !== 6;
  if (!r) return;
  const grid = el('reachGrid'), fmt = x => x == null ? '—' :
    (x < 0 ? '−' : '+') + Math.abs(x).toFixed(2);
  const rows = r.distances, width = rows[0].scores.length;
  const label = d => d + (d === 1 ? ' step' : ' steps');
  const detected = x => Math.abs(x) >= data.cut;
  const cards = [], hits = [];
  el('reachSample').textContent = 'Level ' + s.level + ' · 4 spheres · Even splits';
  el('reachRecord').href = 'reach/' + s.sphere + '.json';
  let selected;
  function choose(k) {
    if (selected != null) {
      cards[selected].tabIndex = -1;
      cards[selected].classList.remove('picked');
    }
    selected = k;
    const b = cards[k];
    b.tabIndex = 0;
    b.classList.add('picked');
    el('reachValue').textContent = b.getAttribute('aria-label');
  }
  grid.replaceChildren();
  function text(value) {
    const a = document.createElement('span');
    a.textContent = value;
    grid.appendChild(a);
  }
  text('');
  for (let i = 1; i <= width; ++i) text(i === 1 || i % 8 === 0 ? String(i) : '');
  for (const {scores, distance:d} of rows) {
    text(d);
    scores.forEach((v, t) => {
      const k = cards.length;
      const b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = -1;
      b.setAttribute('aria-label', label(d) + ' · Write ' + (t+1) + ' · Score ' + fmt(v));
      b.style.setProperty('--tone', v >= 0 ? '128 231 238' : '255 197 124');
      b.style.setProperty('--strength', v == null ? 0 : 0.04 + 0.91 * Math.min(1, Math.abs(v)/data.cut));
      if (detected(v)) {
        b.classList.add('hit');
        if (d) hits.push({d,t:t+1,k});
      }
      b.onfocus = b.onclick = () => choose(k);
      b.onpointerenter = e => {
        if (e.pointerType === 'mouse' && !grid.contains(document.activeElement)) choose(k);
      };
      b.onkeydown = e => {
        const jump = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-width, ArrowDown:width, Home:-k, End:cards.length-1-k};
        if (!(e.key in jump)) return;
        e.preventDefault();
        cards[Math.max(0,Math.min(cards.length-1,k+jump[e.key]))].focus();
      };
      grid.appendChild(b);
      cards.push(b);
    });
  }
  const last = hits.at(-1);
  const display = r.usable && last;
  const predicted = s.level === 6 && hits.find(x => x.d === 1 && x.t === 7);
  choose(display ? (predicted || last).k : 0);
  el('reachResult').textContent = r.early_flag ? 'An early control crossed the threshold.' :
    !r.usable ? 'The detector could not resolve the initial signal.' :
    !last ? 'Only the launch ring clears the threshold.' :
    hits.length === 1 ? 'Signal detected ' + label(last.d) + ' away at write ' + last.t + '.' :
    'Signal detected ' + (last.d > 1 ? 'up to ' : '') + label(last.d) + ' away.';
  const timing = r.followup;
  el('reachCheck').textContent = !timing ? '' :
    !timing.usable ? 'Timing controls unresolved.' :
    timing.opposite.every(Boolean) ? 'Both predicted changes of sign appear in the timing comparisons.' :
    timing.opposite[0] ? 'The first timing comparison passes. The second is unresolved.' :
    timing.opposite[1] ? 'Only the second timing comparison passes.' : 'Timing unresolved.';
}
