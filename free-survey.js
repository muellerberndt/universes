(() => {
  'use strict';
  const host = document.getElementById('free-survey');
  const data = window.OPHFreeSurvey;
  if (!host || !data) return;
  const el = id => host.querySelector('#fs-' + id);
  const world = el('world'), group = el('group');
  const number = new Intl.NumberFormat('en-US');
  function lights(element, bits) {
    const labels = [];
    const lamps = Array.from({length:3}, (_,i) => {
      const lamp = document.createElement('i');
      const missing = i >= bits.length;
      lamp.className = missing ? 'waiting' : (bits[i] ? 'found' : '');
      labels.push(missing ? 'no recorded return' : (bits[i] ? 'new home seen' : 'no new home yet'));
      return lamp;
    });
    element.replaceChildren(...lamps);
    element.setAttribute('aria-label', labels.join(', '));
  }
  function draw() {
    const r = data.screens[world.value], idx = Number(group.value)-1;
    lights(el('lamps'),r.pages[idx]);
    el('label').textContent = (idx+1) + ' of ' + r.pages.length;
    el('small-title').textContent = world.value === 'torus' ? 'Equal-size doughnut' : 'Level ' + world.value + ' · complete screen';
    const done = idx+1 === r.pages.length;
    el('status').textContent = done ? 'Every home reached' : 'Keep exploring';
    el('detail').textContent = done ? 'All three returns stayed dark. The later count gives ' + number.format(r.homes) + ' triangular homes.' :
      'At least one new home lit the lamp in this group. Ada releases the same counter again.';
    el('ruler').textContent = !done ? 'The sky count is still open on this page of Ada’s journal.' :
      (r.span ? 'Ada and Bea counted ' + number.format(r.corners) + ' corner directions. From the twelve five-way corners, every straight walk to the next one took ' + r.span + ' edges.' :
      'Ada and Bea counted ' + number.format(r.corners) + ' corner directions. Every junction was six-way. Their five-way ruler has nowhere to start.');
  }
  function change() {
    const r = data.screens[world.value]; group.max=r.pages.length; group.value=r.pages.length; draw();
  }
  world.addEventListener('change',change); group.addEventListener('input',draw);
  const patch=data.patch;
  lights(el('patch-lamps'),patch.lastPage);
  el('patch-note').textContent='Ada has ' + patch.returns + ' completed returns here. Her next launch left the area we could simulate. Her own journal gives her no finishing signal. Before then, Ada and Bea really did compare their three nearest junctions: Ada saw ' + patch.periods['0'].join(', ') + ' triangles and Bea saw ' + patch.periods['3'].join(', ') + '.';
  el('projection').textContent='Under the full closed-screen construction, the same reader would count roughly 8.26 × 10¹²² triangular homes and 4.13 × 10¹²² corners. The all-clear time depends on the starting hands. Levels 4–8 predicted 770 groups for Level 9. Ada’s held survey took ' + data.heldLevel9.observed + ' groups.';
  change();
})();
