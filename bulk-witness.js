(() => {
  'use strict';
  const panel = document.getElementById('bulk-witness');
  const data = window.OPHBulkWitness;
  if (!panel || !data) return;
  const slider = panel.querySelector('#bw-time');
  const elapsed = panel.querySelector('#bw-elapsed');
  const format = new Intl.NumberFormat('en-US', {maximumFractionDigits: 1});
  function advance() {
    const step = Number(slider.value);
    const phase = step * 0.006;
    elapsed.textContent = step + '% of the example interval';
    for (const frame of panel.querySelectorAll('[data-law]')) {
      const curved = frame.dataset.law === 'wave';
      const horizontal = curved ? Math.cosh(phase) : 1;
      const vertical = curved ? Math.cos(phase) : 1;
      frame.style.setProperty('--east', (horizontal * 52) + '%');
      frame.style.setProperty('--north', (vertical * 52) + '%');
      frame.querySelector('.bw-reading').textContent =
        'East ' + format.format(100 * horizontal) + ' · north ' + format.format(100 * vertical);
    }
  }
  const tests = panel.querySelector('#bw-tests');
  tests.textContent = String(data.books.reduce((sum, run) => sum + run.pairsTested, 0));
  slider.addEventListener('input', advance);
  advance();
})();
