(() => {
  'use strict';

  const colors = {
    panel: '#15343c', ring: '#385862', rim: '#729098', dot: '#284853',
    text: '#f4f9f8', muted: '#bdd1d2', a: '#75e4c0', b: '#ffc17c',
  };
  const formatPercent = value => `${(100 * value).toFixed(1)}%`;
  const signed = value => value > 0 ? '+1' : '−1';

  function trace(start, next) {
    const sites = [start];
    while (next[sites.at(-1)] !== sites.at(-1)) {
      const target = next[sites.at(-1)];
      if (!Number.isInteger(target) || target < 0 || target >= next.length || sites.includes(target)) {
        throw new Error('Invalid route in detector-memory board');
      }
      sites.push(target);
    }
    return sites;
  }

  function init() {
    const data = window.OPH_DETECTOR_MEMORY;
    const lab = document.getElementById('memory-lab');
    if (!data || !lab) return;
    const canvas = document.getElementById('memory-diagram');
    const follow = document.getElementById('memory-follow');
    const readout = document.getElementById('memory-reading');
    const choices = Array.from(lab.querySelectorAll('[data-memory-start]'));
    const levelSelect = document.getElementById('memory-level');
    const counts = document.getElementById('memory-level-counts');
    const bars = document.getElementById('memory-bars');

    function showCounts() {
      const level = levelSelect.value;
      const row = data.levels[level];
      if (!row) return;
      const total = row.ordinary.reduce((sum, n) => sum + n, 0);
      const n = row.totalEach * row.ordinary.length;
      counts.textContent = `Level ${level}: ${total.toLocaleString()} of ${n.toLocaleString()} paired readings agreed (${formatPercent(total / n)}). These are the first two signs in the marked 25-site detector, with starts 0 and 8, through edition ${row.edition}.`;
      const fragment = document.createDocumentFragment();
      row.ordinary.forEach((value, i) => {
        const line = document.createElement('div');
        line.className = 'memory-seed-row';
        const name = document.createElement('span');
        name.className = 'memory-seed-name';
        name.textContent = `Seed ${[321, 881][i]}`;
        const track = document.createElement('span');
        track.className = 'memory-bar-track';
        track.setAttribute('aria-hidden', 'true');
        const fill = document.createElement('span');
        fill.style.width = `${100 * value / row.totalEach}%`;
        track.append(fill);
        const exact = document.createElement('span');
        exact.className = 'memory-seed-value';
        exact.textContent = `${value} / ${row.totalEach} · ${formatPercent(value / row.totalEach)}`;
        line.append(name, track, exact);
        fragment.append(line);
      });
      bars.replaceChildren(fragment);
    }
    if (levelSelect && counts && bars) {
      levelSelect.addEventListener('change', showCounts);
      showCounts();
    }
    if (!canvas || !follow || !readout || !choices.length) return;
    const {next, signs} = data.board;
    if (next.length !== 25 || signs.length !== next.length) return;
    const ctx = canvas.getContext('2d');
    const initial = choices.find(item => item.getAttribute('aria-pressed') === 'true');
    let start = initial ? Number(initial.dataset.memoryStart) : 1;
    let paths, move;
    const stopped = i => move >= paths[i].length - 1;
    const active = i => paths[i][Math.min(move, paths[i].length - 1)];
    const complete = () => stopped(0) && stopped(1);
    const visible = i => paths[i].slice(0, move + 1);

    function report() {
      const ends = [active(0), active(1)];
      const text = [0, 1].map(i => {
        const status = stopped(i) ? `Exit ${ends[i]}, sign ${signed(signs[ends[i]])}.` : `At ${ends[i]}.`;
        return `Route ${i === 0 ? 'A' : 'B'} starts at ${paths[i][0]}. ${status}`;
      });
      if (complete()) {
        text.push(ends[0] === ends[1] ? `Both routes read the same exit at ${ends[0]}.` : `Two exits give ${signs[ends[0]] === signs[ends[1]] ? 'matching' : 'different'} signs.`);
      }
      readout.textContent = text.join(' ');
      canvas.setAttribute('aria-label', `${text.join(' ')} Traced sites: ${visible(0).join(' to ')} and ${visible(1).join(' to ')}.`);
      follow.textContent = complete() ? 'Trace again' : 'Follow next arrow';
      choices.forEach(el => el.setAttribute('aria-pressed', String(Number(el.dataset.memoryStart) === start)));
      draw();
    }

    function draw() {
      if (!ctx || !paths) return;
      const width = Math.round(canvas.getBoundingClientRect().width);
      if (!width) return;
      const sideBySide = width >= 500;
      const diameter = Math.min(sideBySide ? width * .47 : width - 43, 314);
      const radius = diameter / 2;
      const height = Math.round(sideBySide ? Math.max(295, diameter + 54) : diameter + 175);
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      if (canvas.style.height !== `${height}px`) canvas.style.height = `${height}px`;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      ctx.fillStyle = colors.panel;
      ctx.fillRect(0, 0, width, height);
      const cx = sideBySide ? Math.max(radius + 26, width * .29) : width / 2;
      const cy = sideBySide ? height / 2 : radius + 28;
      const count = next.length;
      const angle = site => -Math.PI / 2 + site * 2 * Math.PI / count;
      const point = (site, r = radius) => [cx + r * Math.cos(angle(site)), cy + r * Math.sin(angle(site))];
      const circle = (x, y, r, fill, stroke, lineWidth = 1) => {
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
        if (fill) {ctx.fillStyle = fill; ctx.fill();}
        if (stroke) {ctx.lineWidth = lineWidth; ctx.strokeStyle = stroke; ctx.stroke();}
      };
      const label = (str, x, y, size, color, weight = 500, align = 'left') => {
        ctx.textAlign = align; ctx.textBaseline = 'middle';
        ctx.font = `${weight} ${size}px system-ui, sans-serif`;
        ctx.fillStyle = color; ctx.fillText(str, x, y);
      };
      circle(cx, cy, radius, null, colors.ring, 1);
      const nodeRadius = Math.max(8, Math.min(12, radius * .095));
      // The thin rim shows address order. Arrows are drawn only for links in the frozen board.
      for (let i = 0; i < count; i++) {
        const j = next[i];
        if (j === i) continue;
        const [x, y] = point(i), [tx, ty] = point(j);
        const dir = Math.atan2(ty - y, tx - x);
        const tipX = tx - (nodeRadius + 2) * Math.cos(dir), tipY = ty - (nodeRadius + 2) * Math.sin(dir);
        ctx.beginPath(); ctx.moveTo(x + nodeRadius * Math.cos(dir), y + nodeRadius * Math.sin(dir));
        ctx.lineTo(tipX, tipY); ctx.lineWidth = 1.8; ctx.strokeStyle = colors.rim; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX - 5 * Math.cos(dir - .5), tipY - 5 * Math.sin(dir - .5));
        ctx.lineTo(tipX - 5 * Math.cos(dir + .5), tipY - 5 * Math.sin(dir + .5));
        ctx.closePath(); ctx.fillStyle = colors.rim; ctx.fill();
      }
      const tracks = [colors.a, colors.b];
      paths.forEach((path, i) => {
        const seen = visible(i);
        if (seen.length < 2) return;
        ctx.beginPath(); ctx.lineWidth = 3.5; ctx.strokeStyle = tracks[i]; ctx.lineCap = 'round';
        seen.forEach((site, k) => {
          const [x, y] = point(site, radius + (i ? -3 : 3));
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      });
      for (let i = 0; i < count; i++) {
        const atA = i === active(0), atB = i === active(1);
        const [x, y] = point(i);
        const passedA = visible(0).includes(i), passedB = visible(1).includes(i);
        const accent = atA ? colors.a : atB ? colors.b : null;
        circle(x, y, nodeRadius, accent || colors.dot, passedA ? colors.a : passedB ? colors.b : colors.ring, 1.4);
        if (atA && atB) circle(x, y, nodeRadius + 3, null, colors.b, 2);
        label(String(i), x, y + .3, nodeRadius > 10 ? 11 : 10, accent ? '#102c32' : colors.text, atA || atB ? 750 : 530, 'center');
      }
      const middle = !move ? 'Starting sites' : complete() ? (active(0) === active(1) ? 'Shared exit' : 'Separate exits') : 'Following';
      label(middle, cx, cy - 9, radius < 100 ? 14 : 18, colors.text, 650, 'center');
      label(`A ${active(0)}    B ${active(1)}`, cx, cy + 17, radius < 100 ? 13 : 16, colors.muted, 550, 'center');
      const cardX = sideBySide ? Math.max(cx + radius + 29, width * .59) : 21;
      const cardY = sideBySide ? cy - 56 : cy + radius + 39;
      paths.forEach((path, i) => {
        const y = cardY + (sideBySide ? 86 : 54) * i;
        const place = active(i);
        const trail = visible(i).join(' → ');
        label(`ROUTE ${i === 0 ? 'A' : 'B'}`, cardX, y, 11, tracks[i], 750);
        label(trail, cardX, y + 19, sideBySide ? 18 : 16, colors.text, 650);
        const state = stopped(i) ? `Exit ${place} reads ${signed(signs[place])}` : `At site ${place}`;
        if (sideBySide) label(state, cardX, y + 41, 14, colors.muted);
        else label(state, width - 21, y + 19, 13, colors.muted, 550, 'right');
      });
    }

    function reset(newStart) {
      start = newStart;
      paths = [trace(0, next), trace(start, next)];
      move = 0;
      report();
    }
    choices.forEach(el => el.addEventListener('click', () => reset(Number(el.dataset.memoryStart))));
    follow.addEventListener('click', () => {
      if (complete()) reset(start);
      else {move++; report();}
    });
    // Drawing changes only on an explicit click or reflow. There is no timed motion.
    if ('ResizeObserver' in window) new ResizeObserver(draw).observe(canvas);
    else window.addEventListener('resize', draw, {passive: true});
    reset(start);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
})();
