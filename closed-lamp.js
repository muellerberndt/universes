(() => {
  const box = document.querySelector('#closed-lamp');
  if (!box) return;
  const find = id => box.querySelector('#' + id);
  const number = new Intl.NumberFormat('en-US');
  const fmt = n => number.format(n);
  const ns = 'http://www.w3.org/2000/svg';
  function chart(svg, points, column, selected, name) {
    svg.replaceChildren();
    const node = (tag, attrs) => {
      const el = document.createElementNS(ns, tag);
      for (const [k,v] of Object.entries(attrs)) el.setAttribute(k, v);
      svg.append(el);
      return el;
    };
    node('title', {}).textContent = name;
    const x = i => 14 + i * 25;
    const y = val => 55 - val * 43 / 32767;
    node('line', {x1:12,y1:55,x2:291,y2:55,stroke:'#a9bbb8','stroke-dasharray':'3 4'});
    node('polyline', {points:points.map((p,i)=>x(i)+','+y(p[column])).join(' '),
      fill:'none',stroke:'currentColor','stroke-width':2});
    points.forEach((p,i)=>node('circle',{cx:x(i),cy:y(p[column]),r:i===selected?5:2.6,fill:'currentColor',
      stroke:i===selected?'white':'none','stroke-width':1.3}));
  }
  async function start() {
    const response = await fetch('data/closed-lamp.json');
    if (!response.ok) throw Error('lamp data');
    const data = await response.json();
    function render() {
      const arm = find('cl-field').value;
      const level = find('cl-screen').value;
      const method = find('cl-order').value;
      const which = Number(find('cl-step').value)-1;
      const experiment = data.cases['L'+(level==='202'?'8':level)+'-D'+arm];
      const run = experiment.schedules[method];
      const pages = run.firstTwelve;
      const page = pages[which];
      chart(find('cl-saved'),pages,3,which,'Saved readings on Ada’s source clock');
      chart(find('cl-live'),pages,4,which,'Instantaneous readings if the sender always samples at dispatch');
      find('cl-caption').textContent = 'Reading '+(which+1)+' of 12. Ada recorded it at credit '+fmt(page[0])+
        ', sent it at '+fmt(page[1])+', and Bea received it at her own credit '+fmt(page[2])+'.';
      find('cl-saved-code').textContent=fmt(page[3]);
      find('cl-live-code').textContent=fmt(page[4]);
      const spectrum=experiment.sourceClock;
      find('cl-outcome').textContent='Bea received all 131,072 saved readings. She found '+spectrum.totalPeaks+
        (spectrum.redCandidates===1?' rhythms, including one in the red band.':' slow rhythms and none in the red band.')+
        ' Her receipt reached Ada on Ada’s credit '+fmt(run.acknowledgement.Ada)+'.';
      find('cl-pile').textContent=method==='postponed'?'The first '+fmt(run.firstSendBatch)+
        ' samples left together at Ada’s credit '+fmt(run.firstSendCredit)+'. Taking a fresh reading at dispatch would repeat one value throughout that batch.':
        'In this order Ada passed the first sample on at credit '+fmt(run.firstSendCredit)+'. The two plots show what changes if she samples when the message leaves.';
      const amplitude=run.receiverClock.redBandMax;
      const threshold=data.fieldHoldout.amplitudeThreshold;
      find('cl-meter-fill').style.width=Math.min(100,amplitude*1000)+'%';
      const label=amplitude>threshold?'on':amplitude<threshold?'off':'undecided';
      find('cl-field-verdict').textContent='Red-band strength '+amplitude.toFixed(5)+'. The marker at 0.01000 is the cutoff. Bea calls the field '+label+'. '+
        (level==='6'?'Level 6 was the new test. Its arrival timings had never been used to set the cutoff.':'The earlier Level 7 and 8 readings were used to choose this cutoff.');
      find('cl-bea').textContent='On her own arrival clock, the red-band search found '+fmt(run.receiverClock.redCandidates)+
        ' candidate'+(run.receiverClock.redCandidates===1?'':'s')+'. '+(run.receiverClock.fourLinePattern?
        'The four-line check passed.':'The four-line check did not pass.')+
        ' This uses the first quarter of the arrivals to calibrate her clock and tests the rest.';
    }
    for (const id of ['cl-field','cl-screen','cl-order','cl-step']) find(id).addEventListener('input',render);
    render();
    find('cl-exhibit').hidden=false;
    find('cl-status').hidden=true;
  }
  start().catch(()=>{find('cl-status').textContent='The interactive records could not be loaded. The comparison and downloadable readings are below.';});
})();
