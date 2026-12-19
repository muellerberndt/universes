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
    for (const link of document.querySelectorAll('a[data-page], a.brand')) link.hash = s.sphere;
    $('record').href = 'records/spindle/' + s.sphere + '.json';
    document.title = s.sphere + ' · 2+1D continuum · Universes';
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
      link.textContent = name + (r.sign > 0 ? ' (+)' : ' (−)');
      if (i) line.append(', ');
      line.append(link);
    });
  }

  function tracks(s, survey) {
    const panel = survey?.spheres[s.sphere];
    const heading = '<h3>Moving charges</h3>';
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
      '<div class="narrow">' + table([headers[0], ...rows.map(r => r[0])], columns) + '</div>' +
      '<p class="note">Each observer tests the same route against no motion and reversed charge. Home 0 uses electrical readings at closing, the other home at the next opening. Estimates show charge ± one standard error. <a href="TRACKS.md">Test and controls</a></p>';
    return panel.tracks.filter(r => resolved(r, 'whole'));
  }

  function clock(s, du) {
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
    $('signs').textContent = c.signs ? 'Across all homes, ' + int(c.signs) + ' signs through write ' + Math.min(52, s.writes) +
      ' give fitted turns of ' + c.angles.map(fmt).join(' and ') + ' rad per write. ' +
      'The model specifies ' + c.nominal.map(fmt).join(' and ') + '. ' +
      (c.spindle_clock ? 'The hand passes Check C.' : 'Check C does not resolve the hand here.') : 'No hand signs were recorded.';
    $('control').textContent = s.loom_field_identical === true ?
      'On the same preparation, changing the hand’s free turn from Spindle to Loom leaves the electric and loop readings identical.' :
      'The release has no confirmed match with the Loom field readings on this preparation.';
  }

  function surface(s, groups, level, du, survey) {
    const b = s.B;
    const both = groups.filter(g => g.eligible && g.b1 && g.b2).length;
    const shared = tracks(s, survey);
    const persistent = shared.filter(bothHalves);
    const observers = 'Home 0 and home ' + int(s.homes - 1);
    const signs = rows => rows.length > 1 ? 'both signs' : rows[0].sign > 0 ? 'positive charge' : 'negative charge';
    // A–D and the signed paths test finite signals. They supply no independent
    // particle dispersion or enduring species identification.
    $('result').textContent = persistent.length ? 'Shared charge detected · Stability unconfirmed' :
      'No stable particle species identified';
    $('consensus').textContent = persistent.length
      ? observers + ' detect ' + signs(persistent) + ' in both halves of the track. Their agreement covers this interval of motion.'
      : shared.length
        ? observers + ' detect ' + signs(shared) + ' over the full interval. They cannot confirm it in both halves separately.'
        : observers + ' agree on the active history. Identifying a particle requires a signal both can distinguish over time and a reproducible energy spectrum.';
    let report;
    if (b.eligible) {
      report = int(b.present) + ' of ' + int(b.eligible) + ' groups pass the signal test. ' +
        int(both) + (both === 1 ? ' also passes' : ' also pass') + ' the lifetime test. ' +
        (b.lasting ? int(b.lasting) + (b.lasting === 1 ? ' passes' : ' pass') + ' all three tests. ' : 'None pass all three tests. ');
      if (!level.complete) report += 'The level is incomplete.';
      else if (unresolved(level)) report += 'The controls leave the result unresolved.';
      else if (level.families.length) report += 'Recurring groups need independent energy measurements.';
      else report += 'No group lasts on three seeds at this level.';
    } else report = 'A test needs a full period in each half of the history. No group meets that condition.';
    $('counts').textContent = report;
    clock(s, du);
    bands(groups, du);
  }

  return {step, units, select, surface, comparison, unresolved};
})();
