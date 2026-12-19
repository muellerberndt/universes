'use strict';
// 2+1D continuum coordinates. Only the free, linear field has a refinement theorem.
const readings = (() => {
  const $ = id => document.getElementById(id);
  const int = n => n.toLocaleString('en-US');
  const fmt = x => Number.isFinite(x) ? String(+x.toPrecision(4)) : '—';
  const step = level => Math.sqrt(1.5) / (3 * 2 ** level);
  const units = 3 / Math.sqrt(1.5);  // θ·2^L → phase per continuum time
  const unresolved = level => level.shuffled[0] > 0 || level.short_lived[0] > .05 * level.short_lived[1];

  function select(s) {
    laws.select(s.sphere);
    $('record').href = 'records/' + laws.key + '/' + s.sphere + '.json';
    $('record').textContent = laws.name + ' record ↗';
  }

  function table(headers, rows) {
    return '<div class="scroll"><table><thead><tr>' + headers.map(c => '<th scope="col">' + c + '</th>').join('') +
      '</tr></thead><tbody>' + rows.map(row => '<tr>' + row.map((v, i) =>
        i ? '<td>' + v + '</td>' : '<th scope="row">' + v + '</th>').join('') + '</tr>').join('') + '</tbody></table></div>';
  }

  function bands(groups, du) {
    const low = [], thermal = [];
    for (const g of groups.filter(g => g.ell != null)) {
      const label = '<span class="band-name">' + (g.ell === 1 ? 'Dipole' : 'Quadrupole') + ' · </span>ℓ = ' + g.ell;
      const tests = !g.eligible ? 'Too short' : ['b1', 'b2', 'b3'].filter(k => g[k]).join(' · ').toUpperCase() || 'None';
      low.push([label, g.dim, fmt(g.K), fmt(g.omega),
        g.eligible ? (g.life === Infinity ? '∞' : fmt(g.life)) : '—', tests]);
      const gap = g.theta / du;
      thermal.push([label, fmt(g.theta), fmt(gap), fmt(Math.exp(-gap)), fmt(1 / Math.tanh(gap / 2)) + '×']);
    }
    $('bands').innerHTML = table(['Band', 'Modes', 'K', 'ω', 'τ / period', 'Tests passed'], low);
    $('thermal').innerHTML = table(['Band', 'θ', 'θ / Δu', 'pₙ₊₁ / pₙ', 'Variance / vacuum'], thermal);
  }

  // Log likelihood of the proposed unit charge against a stationary source
  // and the opposite charge. Require both meters to clear each comparison.
  function resolved(row, window) {
    const fit = row[window];
    return fit && fit.charge.every(q => Math.min(row.sign * q - .5, 2 * row.sign * q) >= Math.log(20) * fit.se ** 2);
  }

  const bothHalves = r => resolved(r, 'whole') && resolved(r, 'early') && resolved(r, 'late');

  function comparison(survey) {
    if (!survey) return;
    const entries = Object.entries(survey.spheres);
    const paths = entries.flatMap(([name, panel]) => panel.tracks.map(r => ({name, r})));
    const clear = paths.filter(({r}) => resolved(r, 'whole'));
    const halves = clear.filter(({r}) => bothHalves(r));
    const line = $('chargeComparison');
    line.textContent = 'Across ' + int(entries.length) + ' spheres, the two observers agree on the sign for ' +
      int(clear.length) + ' of ' + int(paths.length) + ' tracks over the full interval. ';
    line.append('Tracks that also pass in both halves · ');
    if (!halves.length) line.append('None');
    halves.forEach(({name, r}, i) => {
      const link = document.createElement('a');
      link.setAttribute('href', '#' + name);
      link.textContent = name + (r.sign > 0 ? ' (+)' : ' (−)') + (r.ending.kind === 'stop' ? ' through settlement' : '');
      if (i) line.append(', ');
      line.append(link);
    });
  }

  function tracks(s, survey) {
    const panel = survey?.spheres[s.sphere];
    const heading = '<h3>Charge readings <button class="info" type="button" aria-label="Charge test" data-info="Each home tests the same path against no motion and reversed charge. Home 0 uses closings. The other uses the next openings. Errors are one standard error. Both halves requires agreement in each half and overall.">i</button></h3>';
    if (!panel || !panel.tracks.length) {
      const msg = !survey ? 'Charge comparison unavailable.' : !panel ? 'The two-observer charge comparison is pending for this sphere.' :
        s.writes <= survey.prefix ? 'The history ends before the charge test begins.' : 'No moving segment after the opening window.';
      $('tracks').innerHTML = heading + '<p class="note">' + msg + '</p>';
      return [];
    }
    const dt = step(s.level);
    const rows = panel.tracks.map(r => {
      const value = i => r.whole ? (r.whole.charge[i] >= 0 ? '+' : '') +
        r.whole.charge[i].toFixed(2).replace('-', '−') + ' ± ' + r.whole.se.toFixed(2) : '—';
      const status = !resolved(r, 'whole') ? 'Unresolved' :
        bothHalves(r) ? 'Both halves' : 'Full interval only';
      const end = {meeting: 'Identity lost', cancellation: 'Cancelled', stop: 'Record ends'}[r.ending.kind];
      return [r.sign < 0 ? 'Negative' : 'Positive', '[' + fmt(dt*r.first) + ', ' + fmt(dt*r.last) + ')',
        value(0), value(1), status, end + ' · ' + fmt(r.ending.write * dt)];
    });
    const headers = ['Tested sign', 'Interval in t', 'Home 0', 'Home ' + int(s.homes-1), 'Sign agreement', 'End · t'];
    const columns = headers.slice(1).map((h, i) => [h, ...rows.map(r => r[i + 1])]);
    $('tracks').innerHTML = heading + '<div class="wide">' + table(headers, rows) + '</div>' +
      '<div class="narrow">' + table([headers[0], ...rows.map(r => r[0])], columns) + '</div>';
    return panel.tracks.filter(r => resolved(r, 'whole'));
  }

  function turn(s, pooled, fields) {
    const row = pooled ? fields?.levels[s.level] : fields?.spheres[s.sphere];
    $('turn').hidden = !row;
    if (!row) return;
    const p = row.phase, v = p.stats, f = row.flux.integrated['1'];
    const alternatives = [['-1', 'Reverse'], ['0', 'None'], ['0.5', 'Half'], ['1', 'Full'],
      ['1.5', '1½'], ['lag', 'Delayed'], ['omit', 'Omit']];
    const cut = fields.cut, chart = $('turnChart');
    const max = Math.max(2 * cut, ...alternatives.map(([key]) => Math.abs(v[key].z)));
    $('turnResult').textContent = v['1'].rejected ? 'The predicted turn fails this check.' :
      !p.direction_resolved ? 'Turn direction unresolved.' :
      v.lag.rejected && v.omit.rejected ?
        'The next turn tracks the electric reading, including this write’s net charge transfer.' :
      v.omit.rejected ? 'Dropping this write’s net transfer fails. A one-write delay still fits.' :
      'The electric reading predicts the direction of the next turn.';
    chart.replaceChildren();
    chart.style.setProperty('--limit', (cut / max * 100) + '%');
    const buttons = [];
    const choose = i => {
      const [key, name] = alternatives[i], a = v[key];
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
      $('turnValue').textContent = name + ' · ' + (a.z == null ? 'Too few readings' :
        'Score ' + a.z.toFixed(2).replace('-', '−') + ' · Limit ±' + cut.toFixed(2) +
        ' · ' + (a.rejected ? 'Rejected' : 'Compatible'));
    };
    alternatives.forEach(([key, label], i) => {
      const a = v[key], b = document.createElement('button');
      b.type = 'button';
      b.className = a.rejected ? 'outside' : '';
      b.setAttribute('aria-label', label + ' · ' + (a.z == null ? 'Unresolved' : a.z.toFixed(2)));
      b.innerHTML = '<span><i></i></span>' + label;
      b.style.setProperty('--score', (100 * Math.abs(a.z || 0) / max) + '%');
      b.onfocus = b.onclick = () => choose(i);
      chart.append(b);
      buttons.push(b);
    });
    choose(3);
    $('fluxResult').textContent = f.linear?.over ? 'No uniform linear combination fits magnetic flux.' :
      f.central?.over ? 'The standard loop sum varies beyond noise.' : 'Magnetic flux unresolved.';
    $('fieldRecord').href = pooled ? 'field.json' : 'field/' + s.sphere + '.json';
  }

  function byQuarter(s, pooled, data) {
    const row = data?.[s.sphere];
    $('angular').hidden = !row;
    if (!row) return;
    const chart = $('angularChart');
    chart.replaceChildren();
    $('angularRecord').href = pooled ? 'angular.json' : 'angular/' + s.sphere + '.json';
    if (pooled) {
      const level = Object.values(data).filter(x => x.level === s.level);
      $('angularResult').textContent = 'Weaker in the last quarter on ' +
        level.filter(x => x.declines).length + ' of ' + level.length + ' spheres.';
      return;
    }
    $('angularResult').textContent = row.declines ?
      'Every tested pattern responds less in the last quarter than in the first.' :
      'The first and last ranges overlap.';
    const low = Math.min(0, ...row.quarters.map(x => x[2]));
    const high = Math.max(0, ...row.quarters.map(x => x[3]));
    const x = v => (100 * (v-low)/(high-low)) + '%';
    const out = (v, up) => ((up ? Math.ceil : Math.floor)(v*10000)/10000).toFixed(4).replace('-', '−');
    for (const [i, [a, b, lo, hi]] of row.quarters.entries()) {
      const label = document.createElement('div');
      label.className = 'angular-range';
      label.title = 'Active writes ' + int(a) + '–' + int(b);
      label.setAttribute('aria-label', label.title + ', response ' + out(lo, false) + ' to ' + out(hi, true));
      label.innerHTML = '<span>Q' + (i+1) + '</span><span aria-hidden="true"><b></b></span><span>' +
        out(lo, false) + ' – ' + out(hi, true) + '</span>';
      label.style.setProperty('--zero', x(0));
      label.style.setProperty('--start', x(lo));
      label.style.setProperty('--end', x(hi));
      chart.append(label);
    }
  }

  function transfers(s, data, routes, comparisons, fields, angular) {
    const here = data?.spheres[s.sphere], level = data?.levels[s.level];
    $('transfers').hidden = !here || !level;
    if (!here || !level) return;
    const signed = x => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2);
    const cutoff = Math.log(20);
    function show(pooled) {
      $('single').setAttribute('aria-pressed', String(!pooled));
      $('pooled').setAttribute('aria-pressed', String(pooled));
      const sample = pooled ? level : here;
      const p = sample.paired.persistence, d = sample.paired.directional.all;
      const scores = [p.all.closing, p.all.next_opening];
      const verdict = !p.all.pairs ? 'No eligible contacts on both meters.' :
        scores.every(x => x >= cutoff) ? 'Both meters favor a steady signal.' :
        scores.every(x => x <= -cutoff) ? 'Both meters favor fading.' :
        'The two meters leave fading unresolved.';
      $('transferResult').textContent = verdict;
      const rows = [['All', p.all], ['Late', p.late], ['Moves', p.swaps], ['Late moves', p.late_swaps]]
        .map(([label, r]) => [label, int(r.pairs), ...[r.closing, r.next_opening].map(x =>
          !r.pairs ? '—' : Math.abs(x) >= cutoff ? '<strong>' + signed(x) + '</strong>' : signed(x))]);
      $('transferTable').innerHTML = table(['Sample', 'Pairs', 'Home 0', 'Home ' + int(s.homes - 1)], rows);
      $('transferScale').textContent = 'Log likelihood · + steady, − fading. A score of ±3 gives about 20∶1. ' +
        'Late begins ' + int(sample.half_life_writes) + ' writes after write 5, one assumed half-life. Rows overlap.';
      const meter = (pooled ? comparisons?.levels[s.level] : comparisons?.spheres[s.sphere]);
      const n = 2 ** s.level;
      const result = (pooled ? routes?.levels[s.level] : routes?.spheres[s.sphere]?.scores)?.[n];
      const route = $('routeErrors');
      route.replaceChildren();
      if (result?.windows) {
        const largest = Math.max(result.continue, result.stay) || 1;
        const bar = (label, value) => '<div class="route-bar"><span>' + label +
          '</span><span><b style="width:' + (100 * value/largest) + '%"></b></span><span>' +
          value.toFixed(3) + ' rad</span></div>';
        route.innerHTML = '<p class="note">Position error after ' + int(n) + ' writes · ' +
          int(result.windows) + (result.windows === 1 ? ' window' : ' windows') + '</p>' +
          bar('Continue', result.continue) + bar('Stay', result.stay);
      }
      const h = meter?.heading, limit = comparisons?.heading_limit;
      $('headings').textContent = !h ? '' : !h.headings ? 'No eligible headings.' :
        int(h.headings) + ' heading forecasts · ' +
          (h.continuation <= -limit && h.reversal <= -limit ? 'Fair choices fit better than either tested turn bias.' :
           h.continuation >= limit ? 'The tested preference for continuing fits better than fair choices.' :
           h.reversal >= limit ? 'The tested preference for reversing fits better than fair choices.' :
           'Direction unresolved.');
      $('direction').textContent = d.pairs ? 'Single contacts · ' + int(d.pairs) + ' comparisons. ' +
        (d.transactions <= -cutoff ? 'Even odds fit better than a 60∶40 preference to avoid returning.' :
         d.transactions >= cutoff ? 'The recorded moves favor avoiding returns at 60∶40 over even odds.' :
         'The preference to avoid returning remains unresolved.') : '';
      const f = meter?.response;
      $('response').hidden = !f?.n;
      if (f?.n) {
        const detected = x => Math.max(x.arrival, x.reverse) >= comparisons.response_limit;
        $('arrival').textContent = detected(f.prior) || detected(f.earlier) ? 'Control flagged.' :
          f.remote.arrival >= comparisons.response_limit ? 'Outside contacts detect the signal.' :
          f.remote.reverse >= comparisons.response_limit ? 'The outside response has reversed sign.' :
          'Outside response unresolved.';
        $('responseValues').textContent = int(f.n) + ' launches · Loop estimate ' + f.real.toFixed(4) +
          ' · Outside reading ' + f.remote.mean.toFixed(4) + ' ± ' + f.remote.scatter.toFixed(4);
      }
      turn(s, pooled, fields);
      byQuarter(s, pooled, angular);
      $('measures').href = pooled ? 'comparisons.json' : 'comparisons/' + s.sphere + '.json';
    }
    $('pooled').textContent = 'Level ' + s.level + ' · ' + level.seeds.length + ' spheres';
    $('single').onclick = () => show(false);
    $('pooled').onclick = () => show(true);
    show($('pooled').getAttribute('aria-pressed') === 'true');
  }

  function clock(s, du, pair) {
    const c = s.C, dt = step(s.level);
    $('timeLine').textContent = 'Continuum time t = 0 to ' + fmt(s.writes * dt) +
      ' · ' + fmt(dt) + ' time units per active write';
    const slider = $('endWrite');
    slider.max = s.writes;
    slider.value = s.writes;
    slider.oninput = () => {
      const n = slider.valueAsNumber;
      $('endLabel').value = int(n);
      $('clock').value = int(3*n) + ' comparisons · u = ' + (n * du).toFixed(3) + ' · t = ' + (n * dt).toFixed(3);
    };
    slider.oninput();
    const match = s.loom_field_identical === true;
    const selected = laws.loom ? c.loom_angles : c.angles;
    const seen = laws.loom ? c.loom_clock : c.spindle_clock;
    const comparison = match && pair ? 'Same field · ' + int(pair.different) + ' of ' +
      int(pair.signs) + ' signs differ · ' : 'Paired sign counts pending. ';
    $('lawDifference').textContent = comparison + (seen ? laws.name + ' ' +
      selected.map(fmt).join(' and ') + ' rad per write.' : laws.name + ' clock unresolved');
    function row(law, nominal, angles, passed) {
      const link = '<a href="records/' + law.toLowerCase() + '/' + s.sphere + '.json">' + law + '</a>';
      return [laws.name === law ? '<strong>' + link + '</strong>' : link, nominal.map(fmt).join(' / '),
        angles?.length ? angles.map(fmt).join(' / ') : '—', passed == null ? 'Pending' : passed ? 'Pass' : 'Unresolved'];
    }
    $('hands').innerHTML = table(['Law', 'Expected turns', 'Fitted turns', 'Check C'], [
      row('Spindle', [Math.PI/6, (3 + Math.sqrt(5))*Math.PI/12], c.angles, c.spindle_clock),
      row('Loom', [0, Math.PI/6], c.loom_angles, c.loom_clock)
    ]);
    $('signs').textContent = 'Angles in radians per write. The fit uses ' + int(c.signs) +
      ' answers across all homes through write ' + Math.min(52, s.writes) + '.' +
      (pair ? ' In this window ' + int(pair.fit_different) + ' answers differ.' : '');
    $('control').textContent = 'Spindle turns two parts of the hand at different rates. Loom leaves the first fixed. ' +
      'The random stream for the hand also changes, so the number of different signs alone cannot identify the turn. ' +
      'The same homes answer at the same writes under both laws. The hand never drives the field.';
  }

  function surface(s, groups, level, du, survey, pair) {
    const b = s.B;
    const both = groups.filter(g => g.eligible && g.b1 && g.b2).length;
    const shared = tracks(s, survey);
    const persistent = shared.filter(bothHalves);
    const observers = 'Home 0 and home ' + int(s.homes - 1);
    const signs = rows => rows.length > 1 ? 'both signs' : rows[0].sign > 0 ? 'positive charge' : 'negative charge';
    // A–D and the signed paths test finite signals. They supply no independent
    // particle dispersion or enduring species identification.
    $('result').textContent = 'No stable species established';
    $('consensus').textContent = persistent.length
      ? observers + ' detect ' + signs(persistent) + ' in both halves.' +
        (persistent.some(r => r.ending.kind === 'stop') ? ' Track identifiable through settlement.' : '')
      : shared.length
        ? observers + ' detect ' + signs(shared) + ' over the full interval only.'
        : observers + ' agree on the records. No charge sign resolved on both meters.';
    if (!survey?.spheres[s.sphere]?.tracks.length) {
      $('consensus').textContent = observers + ' agree on ' + int(s.writes) + ' active writes.';
    }
    let report;
    if (b.eligible) {
      report = int(b.present) + ' of ' + int(b.eligible) + ' signals · ' + int(both) +
        ' also pass lifetime · ' + int(b.lasting) + ' pass all three tests';
      if (!level.complete) report += ' · Level incomplete';
      else if (unresolved(level)) report += ' · Controls unresolved';
      else report += ' · ' + int(level.families.length) + ' recurring families';
    } else report = 'Too few writes for two periods.';
    $('counts').textContent = report;
    clock(s, du, pair);
    bands(groups, du);
  }

  function preferred(panel) {
    return panel.tracks.find(r => bothHalves(r) && r.ending.kind === 'stop') ||
      panel.tracks.find(bothHalves) || panel.tracks.find(r => resolved(r, 'whole')) || panel.tracks[0];
  }

  return {step, units, select, surface, comparison, unresolved, preferred, transfers};
})();

// One explanation at a time. Touch, keyboard and pointer use the same text.
(() => {
  const note = document.getElementById('explain');
  let current, pinned = false;
  function close() {
    if (current) current.removeAttribute('aria-describedby');
    current = null;
    note.hidden = true;
    pinned = false;
  }
  function show(button) {
    if (current === button) return;
    close();
    current = button;
    note.textContent = button.dataset.info;
    button.setAttribute('aria-describedby', note.id);
    note.hidden = false;
    const r = button.getBoundingClientRect();
    note.style.left = Math.max(12, Math.min(innerWidth - note.offsetWidth - 12, r.left-20)) + 'px';
    note.style.top = (r.top > note.offsetHeight+16 ? r.top - note.offsetHeight-8 : r.bottom+8) + 'px';
  }
  document.addEventListener('pointerover', e => {
    if (!pinned && e.pointerType !== 'touch' && e.target.matches('button.info')) show(e.target);
  });
  document.addEventListener('pointerout', e => {
    if (e.target === current && !pinned && current !== document.activeElement) close();
  });
  document.addEventListener('focusin', e => {
    if (e.target.matches('button.info')) show(e.target);
    else close();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('button.info');
    if (!b || (pinned && current === b)) close();
    else { show(b); pinned = true; }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  window.addEventListener('scroll', close, {passive:true});
  window.addEventListener('resize', close);
})();
