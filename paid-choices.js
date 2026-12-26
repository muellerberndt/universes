(() => {
  const data = window.OPH_PAID_CHOICES;
  const panel = document.getElementById('paid-choices');
  if (!data || !panel) return;
  const level = document.getElementById('paid-level');
  const next = document.getElementById('paid-next');
  const desk = document.getElementById('paid-books');
  const branches = ['A', 'B', 'C'];
  let group = 1;
  let revealed = false;
  const count = n => n.toLocaleString('en-US');

  function display() {
    const record = data.levels[level.value];
    const [, books, colours, trit] = record.examples[group];
    desk.replaceChildren();
    books.forEach(([, sent, received], i) => {
      const card = document.createElement('div');
      card.className = 'paid-book';
      const heading = document.createElement('strong');
      heading.textContent = 'Neighbour ' + branches[i];
      const numbers = document.createElement('p');
      numbers.textContent = count(sent) + ' sent · ' + count(received) + ' received';
      const balance = document.createElement('b');
      balance.textContent = revealed ? 'Score ' + colours[i] : 'Score ?';
      card.append(heading, numbers, balance);
      desk.append(card);
    });
    const answer = document.getElementById('paid-result');
    if (!revealed) {
      answer.textContent = 'Subtract the number received from the number sent. Write zero for any negative answer.';
    } else if (trit === null) {
      answer.textContent = 'All three scores match. This group passes. Ada keeps its blank entry.';
    } else {
      const cycles = colours.map((_, i) => colours.slice(i).concat(colours.slice(0, i)).join(''));
      answer.textContent = 'Start at A, B and C, reading around the triangle. The numbers are ' +
        cycles.join(', ') + '. The largest starts at ' + branches[trit] + '. That is this group’s choice.';
    }
    document.getElementById('paid-reveal').setAttribute('aria-expanded', String(revealed));
    document.getElementById('paid-reveal').textContent = revealed ? 'Cover the scores' : 'Uncover the scores';
    document.getElementById('paid-case').textContent = 'Group ' + (group + 1) + ' of ' + record.examples.length +
      ' · first opening · ' + (level.value === '202' ? 'a loaded patch of the Level 202 OPH Universe' : 'complete Level ' + level.value);
    const rows = record.runs;
    document.getElementById('paid-total').textContent = rows.map(r =>
      count(r.trits) + ' choices from ' + count(r.groups) + ' triangles, giving ' + count(r.pages) + ' signed pages'
    ).join(' in the first run. In the second, ') + '.';
  }

  level.addEventListener('change', () => { group = 1; revealed = false; display(); });
  next.addEventListener('click', () => {
    group = (group + 1) % data.levels[level.value].examples.length;
    revealed = false;
    display();
  });
  document.getElementById('paid-reveal').addEventListener('click', () => { revealed = !revealed; display(); });
  display();
})();
