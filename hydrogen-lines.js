'use strict';

const lines = {
  beta: {symbol: 'Hβ', index: 1},
  gamma: {symbol: 'Hγ', index: 2},
  delta: {symbol: 'Hδ', index: 3}
};
const byId = id => document.getElementById(id);
const fmt = new Intl.NumberFormat('en-US');
const wave = value => value.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}) + ' Å';
const svgNS = 'http://www.w3.org/2000/svg';
let source;

function drawSpectrum(label, score, forecast, target = 'sky') {
  const svg = byId(target);
  const prefix = target === 'sky' ? 'chart' : target;
  const w = Math.max(240, Math.floor(svg.parentElement.clientWidth));
  const h = 168, left = 36, right = w - 9, top = 26, bottom = h - 42;
  const pixels = score.pixels;
  const x0 = forecast.center - 17, x1 = forecast.center + 17;
  const fluxes = pixels.map(point => point[1]);
  const unit = Math.max(...fluxes) - Math.min(...fluxes) > 32 ? 20 : 10;
  const y0 = unit * Math.floor(Math.min(...fluxes) / unit);
  const y1 = unit * Math.ceil(Math.max(...fluxes) / unit);
  const x = wavelength => left + (right - left) * (wavelength - x0) / (x1 - x0);
  const y = flux => bottom - (bottom - top) * (flux - y0) / (y1 - y0);
  svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  svg.setAttribute('aria-labelledby', prefix+'-title '+prefix+'-desc');
  svg.replaceChildren();
  function add(tag, attributes, value) {
    const el = document.createElementNS(svgNS, tag);
    for (const [name, v] of Object.entries(attributes)) el.setAttribute(name, String(v));
    if (value !== undefined) el.textContent = value;
    svg.append(el);
    return el;
  }
  const labelText = (xp, yp, value, anchor = 'start') => add('text', {
    x: xp, y: yp, 'text-anchor': anchor, 'font-size': 11, 'fill':'#4c636a'
  }, value);
  add('title', {id:prefix+'-title'}, label + ' galaxy spectrum');
  add('desc', {id:prefix+'-desc'}, pixels.length + ' measured brightness values near the sealed forecast of ' +
    wave(forecast.center) + '. ' + (score.detected ? 'The signal passes the detection threshold.' : 'The signal falls below the detection threshold.'));
  labelText(left, 12, 'Brightness (flux)');
  for (let v = y0; v <= y1; v += unit) {
    add('line', {x1:left, y1:y(v), x2:right, y2:y(v), stroke:'#dbe3df'});
    labelText(left-6, y(v)+4, String(v), 'end');
  }
  const spacing = w < 325 ? 10 : 5;
  for (let v = Math.ceil((x0+1) / spacing) * spacing; v <= x1-1; v += spacing) {
    add('line', {x1:x(v), x2:x(v), y1:bottom, y2:bottom+4, stroke:'#9caeaa'});
    labelText(x(v), bottom+17, v, 'middle');
  }
  labelText((left + right) / 2, h-3, 'Observed wavelength (Å)', 'middle');
  const pos = x(forecast.center);
  add('line', {x1:pos, x2:pos, y1:top-5, y2:bottom, stroke:'#006f66','stroke-width':2,'stroke-dasharray':'4 3'});
  add('polyline', {points:pixels.map(p => x(p[0])+','+y(p[1])).join(' '),stroke:'#a4401b','stroke-width':1.55,fill:'none','stroke-linejoin':'round'});
  for (const p of pixels) {
    const dot = add('circle', {cx:x(p[0]), cy:y(p[1]), r:2.25, fill:'#a4401b'});
    const title = document.createElementNS(svgNS,'title');
    title.textContent = wave(p[0]) + ', brightness ' + p[1].toFixed(2);
    dot.append(title);
  }
}

function render() {
  if (!source) return;
  const id = document.querySelector('input[name="line"]:checked').value;
  const line = lines[id], level = Number(byId('level').value), armKey = byId('arm').value;
  const {forecast, score} = source;
  const bench = forecast.cases.find(row => row.level === level).arms[armKey];
  const p = forecast.predictions[id], s = score.lines[id];
  const red = bench.counts[0], selected = bench.counts[line.index];
  const countWave = forecast.anchor.center * red / selected;
  const range = bench.windows[line.index];
  const lost = !bench.inside[line.index];
  byId('red-count').textContent = fmt.format(red);
  byId('line-count').textContent = fmt.format(selected);
  byId('line-symbol').textContent = line.symbol;
  byId('red-bar').style.width = (100 * red / 45000) + '%';
  byId('line-bar').style.width = (100 * selected / 45000) + '%';
  byId('count-wave').textContent = wave(countWave);
  byId('count-text').textContent = 'Bea expected ' + fmt.format(range[0]) + '–' + fmt.format(range[1]) +
    ' ' + line.symbol + ' marks from her red-only trial. Her tally falls ' + (lost ? 'outside' : 'inside') + ' that range.' +
    (lost ? '' : ' Allowing one mark either way in each count puts her wavelength between ' +
      wave(p.countBounds[0]) + ' and ' + wave(p.countBounds[1]) + '.');
  byId('earth-reading').textContent = s.detected ? 'Line centre fitted to the telescope pixels' : 'Detection in this telescope exposure';
  byId('earth-wave').textContent = s.detected ? wave(s.measured.center) : 'Too faint to call';
  byId('earth-text').textContent = 'Sealed forecast ' + wave(p.center) + '. The signal at that position is ' +
    s.fixedCenterSNR.toFixed(1) + ' times the estimated noise. The test requires 5.' +
    (s.detected ? ' Fit uncertainty ±' + s.measured.statSigma.toFixed(2) + ' Å (statistical).' : '');
  drawSpectrum(line.symbol, s, p);
  let finding;
  if (lost) finding = 'Half the Hγ marks are missing. Bea’s inferred wavelength nearly doubles. The telescope pixels stay exactly as recorded.';
  else if (id === 'beta') finding = 'Hβ is the rehearsal. This previously inspected line shows what a strong galaxy peak looks like next to the forecast.';
  else if (id === 'gamma') finding = 'Hγ passes the reserved test. Its fitted centre is ' + Math.abs(s.residualA).toFixed(2) +
    ' Å from the sealed forecast, with a combined statistical uncertainty of ' + s.combinedStatA.toFixed(2) + ' Å.';
  else finding = 'Hδ keeps us honest. Bea counted this channel, but the galaxy pixels give too little evidence to locate a line here.';
  byId('take').textContent = finding;
  const armCopy = {
    oneSided: 'Fresh credit enters at one home. Compare how many marks arrive on each holographic screen during the same number of direct contacts.',
    balanced: 'Fresh credit alternates between two homes. Bea records the same pulse totals in a shorter stretch of her own clock, so she infers the same wavelength ratio.',
    loss: 'The receiver misses every other Hγ mark. Select Hγ above to see where the broken detector would send a line hunter. The galaxy exposure is the same.'
  };
  byId('arm-description').textContent = armCopy[armKey];
  byId('table-caption').textContent = 'Recorded during 131,072 direct intervals on each holographic screen';
  byId('table-channel').textContent = line.symbol + ' marks';
  const rows = forecast.cases.map(item => {
    const row = document.createElement('tr'), arm = item.arms[armKey];
    if (item.level === level) row.className = 'active';
    const th = document.createElement('th');
    th.scope = 'row'; th.textContent = item.level === 202 ? '202 · patch' : 'Level ' + item.level;
    row.append(th);
    for (const count of [arm.counts[0], arm.counts[line.index], arm.clockSpan]) {
      const cell = document.createElement('td'); cell.textContent = fmt.format(count); row.append(cell);
    }
    return row;
  });
  byId('cases').replaceChildren(...rows);
}

function renderBlindReader() {
  const arm = byId('blind-arm').value;
  const result = source.oneBit.cases[arm];
  const cells = Array.from(result.first48, bit => {
    const cell = document.createElement('i');
    if (bit === '1') cell.className = 'flash';
    return cell;
  });
  byId('bit-trace').replaceChildren(...cells);
  const ratios = result.ratios.map(rate => rate.toFixed(3) + '×').join(', ');
  byId('blind-reading').textContent = 'Bea recorded ' + fmt.format(result.yes) + ' flashes in ' +
    fmt.format(result.intervals) + ' contacts. The four strongest rhythms, ordered from slow to fast, run at ' +
    ratios + ' the rate of red.';
  const findings = {
    original: 'All four agree with the separate colour counters to within one frequency bin. The page also contains weaker patterns. Four peaks alone cannot tell Bea how many channels are inside the lamp.',
    gammaShutter: 'The original Hγ rhythm drops out of the strongest four. A different peak takes its place even though only three lamp channels are open.',
    softCore: 'The red rhythm stays fixed. All three other strong rhythms move when the central force changes, just as the separate counters record.',
    variableClock: 'All four peaks still match the separate counters. The old red-only trial could no longer tell Bea which peak was red. She ran a fresh red-only lamp with the same change of pace. Its 237 flashes in 1,024 contacts picked out the red peak, letting her compare the other three.'
  };
  byId('blind-result').textContent = findings[arm];
}

async function start() {
  try {
    const response = await fetch('data/hydrogen-lines.json');
    if (!response.ok) throw new Error('Missing dataset');
    source = await response.json();
    byId('blind-arm').addEventListener('change', renderBlindReader);
    renderBlindReader();
    for (const control of document.querySelectorAll('input[name="line"], #level, #arm')) control.addEventListener('change', render);
    byId('live').hidden = false;
    byId('load').hidden = true;
    render();
    if ('ResizeObserver' in window) {
      let lastWidth = byId('sky').parentElement.clientWidth;
      const observer = new ResizeObserver(() => {
        const width = byId('sky').parentElement.clientWidth;
        if (width !== lastWidth) { lastWidth = width; render(); }
      });
      observer.observe(byId('sky').parentElement);
    } else {
      window.addEventListener('resize', render);
    }
  } catch {
    byId('load').hidden = false;
    byId('load').textContent = 'The exhibit could not load the measurements. Reload the page or use the data download below.';
  }
}
start();
