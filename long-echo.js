(() => {
  'use strict';
  const element = id => document.getElementById(id);
  const books = element('echo-book');
  const cases = element('echo-case');

  function draw(name, value, label) {
    element('echo-' + name).textContent = label;
    element('echo-' + name + '-bar').style.width = (25 * value) + '%';
  }

  async function openBooks() {
    const response = await fetch('data/long-echo.json');
    if (!response.ok) throw Error('echo records');
    const runs = await response.json();
    function show() {
      const run = runs.find(r => r.level + '-' + r.schedule === books.value);
      const p = run.examples.find(r => r.kind === cases.value);
      const wait = p.adaReads - p.adaOpens;
      const wave = (p.waveMinimum[0] + p.waveMinimum[1]) / 2;
      const unit = wait === 1 ? ' mark' : ' marks';
      element('echo-slip').textContent = 'Ada sent at ' + p.adaOpens + ' · Dee signed at ' + p.deeSigns + ' · Ada received at ' + p.adaReads;
      element('echo-clock').textContent = 'Ticket ' + p.ticket + ' in Ada’s book. She waited ' + wait + unit + '.';
      draw('observed', wait, wait + unit);
      draw('flat', p.flatMinimum, p.flatMinimum.toFixed(5) + ' marks');
      draw('wave', wave, wave.toFixed(5) + ' marks');
      const flatFits = wait >= p.flatMinimum;
      const waveFits = wait >= p.waveMinimum[1];
      let verdict = 'Both maps give the ticket enough time.';
      if (flatFits && !waveFits) {
        verdict = 'The flat map allows this ticket. Even the quickest return in this wave takes about ' + (wave - wait).toFixed(5) + ' of a mark too long.';
      } else if (!flatFits && !waveFits) {
        verdict = 'Neither map allows a reply this soon with the original distance and clock settings.';
      }
      element('echo-verdict').textContent = verdict;
    }
    books.addEventListener('change', show);
    cases.addEventListener('change', show);
    show();
  }

  openBooks().catch(() => {
    books.disabled = true;
    cases.disabled = true;
    element('echo-clock').textContent = 'Saved bounded Level 202 example. Ada waited 3 marks.';
  });
})();
