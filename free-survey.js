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
      labels.push(missing ? 'no return recorded' : (bits[i] ? 'news of a new home' : 'no news'));
      return lamp;
    });
    element.replaceChildren(...lamps);
    element.setAttribute('aria-label', labels.join(', '));
  }
  function draw() {
    const r = data.screens[world.value], idx = Number(group.value)-1;
    lights(el('lamps'),r.pages[idx]);
    el('label').textContent = (idx+1) + ' of ' + r.pages.length;
    el('small-title').textContent = world.value === 'torus' ? 'A doughnut of the same size' : 'Level ' + world.value + ' · full sphere';
    const done = idx+1 === r.pages.length;
    el('status').textContent = done ? 'Every home reached' : 'Keep exploring';
    el('detail').textContent = done ? 'No news on all three returns, so the survey is complete. The count that follows gives ' + number.format(r.homes) + ' homes.' :
      'At least one home raised its flag in this group. Ada lets the counter go again.';
    el('ruler').textContent = !done ? 'The count has to wait until the survey is complete.' :
      (r.span ? 'Counted: ' + number.format(r.corners) + ' corners, and ' + r.span + ' links on every straight walk from one five-way corner to the next. Both numbers are fixed by the way the sphere was built, so they check the method.' :
      'Counted: ' + number.format(r.corners) + ' corners, every one of them six-way. A doughnut has no five-way corner, so the corner-to-corner ruler has nowhere to start.');
  }
  function change() {
    const r = data.screens[world.value]; group.max=r.pages.length; group.value=r.pages.length; draw();
  }
  world.addEventListener('change',change); group.addEventListener('input',draw);
  const patch=data.patch;
  lights(el('patch-lamps'),patch.lastPage);
  el('patch-note').textContent='The counter came home ' + patch.returns + ' times and then walked off the patch, so Ada never got her all-clear. Before that, Ada and Bea compared the three corners of their own homes. Ada found ' + patch.periods['0'].join(', ') + ' homes round hers and Bea ' + patch.periods['3'].join(', ') + '. That fits: Ada lives at a five-way corner.';
  el('projection').textContent='A complete Level 202 sphere has about 8.26 × 10¹²² homes and 4.13 × 10¹²² corners. With all hands starting at door 0, the all-clear came after 26, 50, 98, 194 and 386 groups on Levels 4 to 8: double, and take away 2. That pattern forecast 770 groups for Level 9, and Level 9 took ' + data.heldLevel9.observed + '. It is the one number in this box that could have come out differently. Other starting hands give other waits.';
  change();
})();
