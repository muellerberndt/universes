(() => {
  'use strict';
  const panel = document.getElementById('radar-cells');
  const book = window.OPHRadarCells;
  if (!panel || !book) return;

  const get = sel => panel.querySelector(sel);
  const level = get('#radar-level');
  const depth = get('#radar-depth');
  const tagged = get('#radar-tagged');
  const names = ['Centre', '⅛ of the horizon radius', '¼ of the horizon radius', '½ of the horizon radius', '¾ of the horizon radius', '⅞ of the horizon radius'];
  const counts = new Intl.NumberFormat('en-US');
  const percent = new Intl.NumberFormat('en-US', {style:'percent', maximumSignificantDigits:3});
  const superscript = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const tau = 2*Math.PI;

  const raceControl = get('#radar-race-span');
  function renderRace() {
    const longSpan = raceControl.value === 'long';
    const race = longSpan ? book.longRaces : book.races;
    const small = race['4'], patch = race['202'];
    get('#radar-race-setup').textContent = longSpan
      ? 'The strip is 16 links long, the distance from corner to corner on Level 4. We built loops at the centre and at link 8 first and then moved to link 12, where the loop has 52 homes. The Level 202 patch holds the same strip.'
      : 'Here the strip is 5 links long, a length we chose. We built loops at the centre and at link 3 first and then tried link 4: a loop of 20 homes against a clock chain of 16. The shorter chain usually finishes first, so the clock rings first about three times in four.';
    const reads = [
      ['Counting the homes in the loop gives', small.guided],
      ['The balance, read as a travel time, gives', small.logClock],
      ...(longSpan ? [['The same with whole passes gives', small.integerClock]] : []),
      ['Level 4 recorded', small.clockFirst / small.trials, small],
      ['Level 202 patch recorded', patch.clockFirst / patch.trials, patch]
    ];
    if (longSpan) {
      for (const [label, r] of [['Level 4, repeated', small], ['Level 202 patch, repeated', patch]]) {
        const repeat = {clockFirst:r.repeatClockFirst, trials:r.repeatTrials};
        reads.push([label, repeat.clockFirst / repeat.trials, repeat]);
      }
    }
    const elements = [];
    const title = document.createElement('strong');
    title.textContent = 'How often does the clock ring first?';
    elements.push(title);
    for (const [label, value, observed] of reads) {
      const row = document.createElement('div');
      if (observed) row.className='radar-observation';
      const name = document.createElement('span');
      name.textContent = label;
      const track = document.createElement('span');
      track.className = 'radar-race-track';
      track.setAttribute('aria-hidden','true');
      const bar = document.createElement('i');
      bar.style.width = (value * 100) + '%';
      track.append(bar);
      const result = document.createElement('strong');
      result.textContent = (100 * value).toFixed(1) + '%' +
        (observed ? ' (' + counts.format(observed.clockFirst) + '/' + counts.format(observed.trials) + ')' : '');
      row.append(name, track, result);
      elements.push(row);
    }
    get('#radar-echo-outcome').replaceChildren(...elements);
    get('#radar-race-limit').textContent = longSpan
      ? 'The first samples came out a little high, 1,077 and 1,084 of 2,048, so we ran 8,192 more and those came out at 50%. Counting the homes settles the matter before any race is run: 52 against 52. The balance is a gadget that wears a bigger pile down to the size of a smaller one and counts the passes. Read as a travel time, it would have needed a loop of 60 or 61 homes. The homes’ own part was to settle once, each relay home paying exactly once. The races are coin tosses made by our program.'
      : 'Counting the homes settles this before any race is run: a loop of 20 against a chain of 16. The balance, read as a travel time, would have needed a loop of 23 homes. The races are coin tosses made by our program.';
  }
  raceControl.addEventListener('change',renderRace);
  renderRace();

  function count(value) {
    const digits = String(value);
    if (digits.length <= 12) return counts.format(Number(digits));
    const mantissa = (Number(digits.slice(0,4))/1000).toFixed(2);
    const power = [...String(digits.length-1)].map(d => superscript[Number(d)]).join('');
    return mantissa + ' × 10' + power;
  }

  function context(canvas) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width*dpr);
    canvas.height = Math.round(bounds.height*dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    return {ctx,w:bounds.width,h:bounds.height};
  }

  function paintShell(canvas, x, projected) {
    const chart = context(canvas);
    if (!chart) return;
    const {ctx,w,h} = chart;
    const radius = Math.min(w*.44,(h-20)/1.5);
    const cx=w/2, cy=(h-12)/2;
    const color=projected ? '#68469a' : '#096b60';
    ctx.save();
    ctx.translate(cx,cy);
    ctx.scale(1,.73);
    // The display is a schematic equatorial section viewed at a tilt.
    // The radius and the bar measure different quantities.
    for (const k of [.25,.5,.75,1]) {
      ctx.beginPath();ctx.arc(0,0,radius*k,0,tau);
      ctx.strokeStyle=k===1?'#7e8d99':'#c4cdd1';ctx.lineWidth=k===1?1.3:.7;
      ctx.setLineDash(k===1?[3,3]:[]);ctx.stroke();
    }
    ctx.setLineDash([]);
    if (x>0) {
      ctx.beginPath();ctx.arc(0,0,radius*x,0,tau);
      ctx.fillStyle=projected?'rgba(106,76,154,.19)':'rgba(13,110,98,.2)';ctx.fill();
      ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.stroke();
      const steps = Math.min(28,Math.max(4,Math.round(radius*x/2.5)));
      for (let i=0;i<steps;i++) {
        const a=i*tau/steps;
        const sx=radius*x*Math.cos(a), sy=radius*x*Math.sin(a);
        ctx.beginPath();ctx.arc(sx,sy,1.7,0,tau);ctx.fillStyle=color;ctx.fill();
        if (i%3===0) {
          ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(sx,sy);
          ctx.strokeStyle=projected?'rgba(106,76,154,.36)':'rgba(13,110,98,.38)';ctx.lineWidth=.8;ctx.stroke();
        }
      }
    }
    ctx.restore();
    ctx.beginPath();ctx.arc(cx,cy,3,0,tau);ctx.fillStyle='#173344';ctx.fill();
    ctx.font='600 11px system-ui,sans-serif';ctx.fillStyle='#253f51';ctx.textAlign='center';
    ctx.fillText('Ada',cx,Math.min(h-2,cy+radius*.73+11));
  }

  function paintEarth(canvas) {
    const chart=context(canvas);
    if (!chart) return;
    const {ctx,w,h}=chart;
    const a=Math.min(w*.44,h*.80), b=a*.51, cx=w*.5,cy=h*.49;
    ctx.save();ctx.translate(cx,cy);ctx.beginPath();ctx.ellipse(0,0,a,b,0,0,tau);
    ctx.fillStyle='#f3dfb9';ctx.fill();ctx.clip();
    ctx.lineWidth=.8;ctx.strokeStyle='#ae824a';
    for(let k=-2;k<=2;k++) {
      const y=b*k/3;
      ctx.beginPath();ctx.moveTo(-a,y);ctx.lineTo(a,y);ctx.stroke();
    }
    for (const f of [.22,.5,.78,1]){
      ctx.beginPath();ctx.ellipse(0,0,a*f,b,0,0,tau);ctx.stroke();
    }
    ctx.beginPath();ctx.moveTo(0,-b);ctx.lineTo(0,b);ctx.stroke();ctx.restore();
    ctx.fillStyle='#754b24';
    ctx.font='550 10px system-ui,sans-serif';ctx.textAlign='center';
    ctx.fillText(w<104?'Sky map':'Sky map · diagram',cx,Math.min(h-2,cy+b+14));
  }

  function updateSky() {
    const i=Number(depth.value);
    const actual = book.levels[level.value];
    const ar = actual.rows[i];
    get('#radar-depth-label').textContent=names[i];
    depth.setAttribute('aria-valuetext',names[i]);
    get('[data-radar-level-title]').textContent='Level '+level.value+' · full sphere';
    for (const kind of ['small','projection']) {
      const projected=kind==='projection';
      const card=get('[data-radar-card="'+kind+'"]');
      const dataset=projected?book.projection:actual;
      const row=dataset.rows[i];
      const label=count(row.corners);
      const frac=percent.format(row.volume);
      const countField=card.querySelector('[data-radar-corners]');
      countField.textContent=label;
      countField.dataset.exact=String(row.corners);
      card.querySelector('[data-radar-volume]').textContent=frac;
      card.querySelector('.radar-volume-bar i').style.width=row.volume*100+'%';
      const canvas=card.querySelector('canvas');
      canvas.setAttribute('aria-label','Ada at the centre, looking out to '+names[i].toLowerCase()+'. '+label+' directions on this shell. The dotted outline is the edge of the handed-over map. Only a few directions are drawn.');
      paintShell(canvas,row.x,projected);
      card.querySelector('[data-radar-total]').textContent=projected
        ? 'Whole sky by the same building rule: '+count(dataset.fullSky)+' corners. Nobody ran this. The patch that we can run has '+count(book.patch.homes)+' homes.'
        : 'The whole sky of this sphere has '+count(dataset.fullSky)+' corners. The number is fixed by the way the sphere was built.';
    }
    get('#radar-survey-note').textContent=i===0
      ? 'At the centre Ada has only her own address. No shell of directions is open yet.'
      : 'A bigger sphere gives Ada more directions to tell apart. The share of room does not depend on the sphere. The handed-over map puts '+percent.format(ar.volume)+' of its room inside this depth at every level.';
    paintEarth(get('[data-radar-earth-sky]'));
    updatePhase(ar);
  }

  function updatePhase(row) {
    const box=get('#radar-phase-readings');
    box.replaceChildren();
    const lasting = row.marks ? 'A second gadget, the balance, takes away one counter in every 21 each time a pile passes through it. Here it took '+row.marks+(row.marks===1?' pass':' passes')+' to wear the bigger pile down to the size of the smaller one. The race below asks whether that number of passes can stand in for a travel time.' : '';
    if (!row.phase) {
      const why = row.x===0
        ? 'At the centre the two lengths are equal, so there is nothing to compare.'
        : 'None of our three lamps is as unequal as the two lengths at this depth, so the three settings were not run here.';
      box.append(el('p',null,why+' '+lasting));
      return;
    }
    const cards=el('div');cards.className='radar-phase-books';
    const patch=book.patch.dyadic.find(test=>test.x===row.x);
    for (const [name,test] of [['Level '+level.value+' · full sphere',row],['Level 202 OPH Universe · one patch',patch]]) {
      const cell=el('div');cell.className='radar-phase-book';
      cell.append(el('b',null,name));
      const numbers=el('span',null,test.phase.join(' · '));numbers.className='radar-phase-counts';
      cell.append(numbers,el('span',null,'contrast, squared: '+test.contrastSquared));cards.append(cell);
    }
    box.append(cards,el('p',null,'Each number counts detector clicks with the crests of the two beams lined up in a different way. The contrast says how strongly the counts swing: 1 is a full swing and 0 is none. The ruler gave the same number before the lamp was lit, and the two cards are one bench shown twice.'),el('p',null,(lasting?lasting+' ':'')+'To read this swing as a clock that gravity slows down, somebody has to bring a clock. The flashes box further down did, and the clock did not slow.'));
  }

  function el(tag,role,text) {
    const node=document.createElement(tag);
    if(role) node.setAttribute('role',role);
    if(text!==undefined) node.textContent=text;
    return node;
  }

  function meter(cell,value,label) {
    const bar=el('div');bar.className='radar-meter';bar.setAttribute('aria-hidden','true');
    for(let k=0;k<5;k++){
      const piece=el('i');
      if(k<Math.round(value*5)) piece.className='lit';
      bar.append(piece);
    }
    cell.append(bar,el('span',null,label));
  }

  function updateFringe() {
    const grid=get('#radar-fringe');
    const headers=el('div','row');
    const headings=['Divider moved','The sum says','Level '+level.value,'Level 202 patch'];
    for(const name of headings) headers.append(el('div','columnheader',name));
    grid.replaceChildren(headers);
    for(const sample of book.fringe) {
      const row=el('div','row');row.dataset.mark=sample.m;
      row.append(el('div','rowheader',sample.m+' of 5'));
      const forecast=el('div','cell');forecast.dataset.fringeRead='prediction';
      const fifths=Math.round(5*sample.expected);
      meter(forecast,sample.expected,fifths===5?'1':fifths+'/5');
      row.append(forecast);
      for(const [kind,tested] of [['small',book.patch.fringeLevels.includes(Number(level.value))],['patch',book.patch.fringeLevels.includes(202)]]) {
        const cell=el('div','cell');cell.dataset.fringeRead=kind;
        if(tested) {
          const actual=tagged.checked?sample.tagged:sample.bright;
          meter(cell,actual/sample.reference,actual+' / '+sample.reference);
        } else {
          cell.className='radar-unread';cell.textContent='Untested';
        }
        row.append(cell);
      }
      grid.append(row);
    }
    get('#radar-fringe-note').textContent = tagged.checked
      ? 'Put a label on each beam, so that a detector could tell which beam a click belongs to, and the swing is gone on both benches. The reference counts stay the same. It is the two-slit rule again.'
      : 'Each fraction is two counts: the swing over a steady reference. This strip bench sat in a small region round Ada on Level 4 and on the Level 202 patch. It never touches the rest of the sphere, which is why the two columns agree. On Levels 5 to 8 it was not run.';
  }

  function passive() {
    const table=el('table'), head=el('thead'), names=el('tr');
    for (const s of ['Who pays next?', 'Between receipts 1 and 9','Between receipts 1 and 37','Empty windows']) {
      const th=el('th',null,s);th.scope='col';names.append(th);
    }
    head.append(names);table.append(head);
    const body=el('tbody');
    for(const [key,name] of [['fifo','First come, first served'],['lifo','Last come, first served'],['uniform','Drawn at random']]){
      const r=book.passive[key], tr=el('tr');
      const th=el('th',null,name);th.scope='row';tr.append(th);
      for (const s of [count(r.short),count(r.long),r.missing+' / '+r.totalCells]) tr.append(el('td',null,s));
      body.append(tr);
    }
    table.append(body);get('#radar-native-table').replaceChildren(table);
    get('#radar-native-note').textContent = 'All three queues made the same '+count(book.passive.fifo.payments)+' payments. For this rule that is certain: the order never changes what gets paid. It does change what comes between two lines of Ada’s book. “Empty windows” counts pairs of stretches of her book, out of '+book.passive.fifo.totalCells+', with no payment in between at all. So “how much happened” is no fixed amount, and giving every payment the same share of room would paper over that. The random row is one draw. Another starting arrangement gave 70, 7 and 85 in the first column.';
  }

  get('#radar-earth-pixels').textContent=count(book.earth.pixels);
  get('#radar-earth-cm').textContent=book.earth.clockSeparationCm;
  level.addEventListener('change',()=>{updateSky();updateFringe();});
  depth.addEventListener('input',updateSky);
  tagged.addEventListener('change',updateFringe);
  let renderPending=false;
  const queueDraw=()=>{
    if (renderPending) return;
    renderPending=true;
    requestAnimationFrame(()=>{renderPending=false;if(panel.open) updateSky();});
  };
  new ResizeObserver(queueDraw).observe(get('.radar-cards'));
  panel.addEventListener('toggle',queueDraw);
  passive();updateFringe();updateSky();
})();
