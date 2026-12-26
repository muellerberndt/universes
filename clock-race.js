(() => {
  const panel = document.getElementById('clock-race');
  const records = window.OPH_CLOCK_RACE;
  if (!panel || !records) return;
  const get = id => panel.querySelector('#clock-race-' + id);
  const station = get('home');
  const offset = get('gap');
  const number = n => n.toLocaleString('en-US');
  const winner = gap => Math.abs(gap) <= 1 ? 'close' : gap < 0 ? 'amber' : 'blue';
  const labels = {amber: 'Amber', blue: 'Blue'};

  function show(guess) {
    const book = records.receivers[station.value];
    const [a, b, c, d] = book.races[offset.value];
    const clue = winner(a - b);
    const result = winner(c - d);
    get('a1').textContent = number(a);
    get('b1').textContent = number(b);
    get('a2').textContent = guess ? number(c) : 'Covered';
    get('b2').textContent = guess ? number(d) : 'Covered';
    const speaker = station.value.endsWith('/0') ? 'Ada' : 'Bea';
    get('caption').textContent = speaker + '’s clock reading at each return · joined path, both shutters open';
    if (!guess) {
      get('feedback').textContent = 'The smaller reading came home first. Which finish does the first pair let you predict?';
    } else {
      const answer = clue === 'close'
        ? 'The first pair is inside our one-mark margin, so it leaves the winner open.'
        : labels[clue] + ' arrives first on the visible path, so it also arrives first on the other.';
      const finish = result === 'close'
        ? 'The covered pair is also too close for this clock rule to call.'
        : 'On the covered path, ' + labels[result].toLowerCase() + ' got home first by ' + number(Math.abs(c - d)) + ' marks.';
      get('feedback').textContent = (clue === guess ? 'Yes. ' : 'Look at the first pair again. ') + answer + ' ' + finish;
    }
    const [lo, hi, observed, initial] = book.numeric;
    get('reading').textContent = 'In a separate timed run, ' + speaker + ' sent a pulse when her clock read 55,000. Before that, three practice pulses on each of three earlier routes gave a forecast of ' + number(lo) + ' to ' + number(hi) + '. The return landed on ' + number(observed) + '. With just one old trip time per route she would have forecast about ' + number(initial) + '.';
  }

  station.addEventListener('change', () => show(null));
  offset.addEventListener('change', () => show(null));
  panel.querySelectorAll('[data-clock-guess]').forEach(button => {
    button.addEventListener('click', () => show(button.dataset.clockGuess));
  });
  show(null);
})();
