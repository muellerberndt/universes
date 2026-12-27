(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const ns = 'http://www.w3.org/2000/svg';
  const ink = '#18363e', teal = '#006e65';
  function draw(parent, name, attrs={}, label='') {
    const item = document.createElementNS(ns,name);
    for (const [k,v] of Object.entries(attrs)) item.setAttribute(k,v);
    if (label) item.textContent=label;
    parent.append(item);
    return item;
  }
  // A coordinate illustration, independent of the event data.
  function survey(svg, home) {
    svg.replaceChildren();
    draw(svg,'title',{},home+' at the centre of an illustrative survey');
    const marks={Ada:[0,0,0],Bea:[2.45,.6,.4],Cal:[1,2.5,1.7]};
    const turn=home==='Ada'?-.31:1.38, origin=marks[home];
    const project=([x,y,z])=>[150+32*(Math.cos(turn)*(x-origin[0])-Math.sin(turn)*(y-origin[1])),
      104+17*(Math.sin(turn)*(x-origin[0])+Math.cos(turn)*(y-origin[1]))-26*(z-origin[2])];
    for (const r of [1,2,3]) draw(svg,'ellipse',{cx:150,cy:104,rx:32*r,ry:17*r,fill:'none',stroke:'#d6e2d8','stroke-width':1.2});
    draw(svg,'line',{x1:150,y1:18,x2:150,y2:149,stroke:'#c3d3cb','stroke-dasharray':'3 3'});
    for(const [name,spot] of Object.entries(marks)) {
      const [x,y]=project(spot), remote=name!==home;
      if(remote) draw(svg,'line',{x1:150,y1:104,x2:x,y2:y,stroke:'#80aca3','stroke-width':1.5,'stroke-dasharray':'4 4'});
      draw(svg,'circle',{cx:x,cy:y,r:remote?4.7:6.6,fill:remote?teal:ink,stroke:'white','stroke-width':1.4});
      draw(svg,'text',{x:x+8,y:y-6,fill:ink,'font-size':14,'font-weight':650},name);
    }
  }
  survey(byId('map-a'),'Ada'); survey(byId('map-b'),'Bea');
  const size=window.matchMedia('(max-width:540px)');
  const buttons=Array.from(document.querySelectorAll('[data-mode]'));
  let mode='books', selected=null, runs;
  function eventGraph(run, first) {
    const svg=byId('order-graph');
    svg.replaceChildren();
    const other=first==='B7'?'C7':'B7', small=size.matches;
    const coords = small?{A6:[159,24], [first]:[87,93], [other]:[233,93], A7:[87,165], A8:[164,230]}:
      {A6:[48,103], [first]:[203,51], [other]:[203,158], A7:[369,51], A8:[535,119]};
    svg.setAttribute('viewBox',small?'0 0 320 270':'0 0 600 210');
    svg.setAttribute('role','group');
    draw(svg,'title',{},'Five events in the shared order. Select an event to read its ancestry.');
    const defs=draw(svg,'defs');
    for (const [id,color] of [['normal','#8fa69e'],['on',teal]]) {
      const marker=draw(defs,'marker',{id:'arrow-'+id,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto'});
      draw(marker,'path',{d:'M0 0 L10 5 L0 10 Z',fill:color});
    }
    const names={A6:'Ada opens',B7:'Bea signs',C7:'Cal signs',A7:'Gets '+(first==='B7'?'Bea':'Cal')+'’s reply',A8:'Gets '+(first==='B7'?'Cal':'Bea')+'’s reply'};
    const past=new Set();
    function parentsOf(id) {
      for(const [a,b] of run.coversWithinFive) if(b===id&&!past.has(a)){past.add(a);parentsOf(a);}
    }
    if(selected) parentsOf(selected);
    for(const [a,b] of run.coversWithinFive) {
      const [x,y]=coords[a], [u,v]=coords[b], length=Math.hypot(u-x,v-y);
      const dx=(u-x)/length,dy=(v-y)/length, hot=past.has(a)&&(past.has(b)||b===selected);
      draw(svg,'line',{x1:x+19*dx,y1:y+19*dy,x2:u-19*dx,y2:v-19*dy,stroke:hot?teal:'#8fa69e',
        'stroke-width':hot?2.5:1.8,'marker-end':'url(#arrow-'+(hot?'on':'normal')+')','data-from':a,'data-to':b});
    }
    for(const rec of run.records) {
      const id=rec.id,[x,y]=coords[id],active=id===selected;
      const g=draw(svg,'g',{'class':'event-node',role:'button',tabindex:0,'data-event':id,'aria-label':names[id]+', '+rec.author+' credit '+rec.credit,'aria-pressed':String(active)});
      draw(g,'rect',{x:x-29,y:y-21,width:58,height:44,rx:6,fill:'transparent'});
      draw(g,'circle',{cx:x,cy:y,r:16,fill:active?ink:past.has(id)?'#d4eae0':'#f6f8f2',stroke:active?ink:teal,'stroke-width':1.5});
      draw(g,'text',{x,y:y+4,'text-anchor':'middle','font-size':12,'font-weight':700,fill:active?'white':ink},id);
      const outside=small && (id==='B7'||id==='C7');
      const captionX=outside?x+(id===first?-22:22):x;
      const align=outside?(id===first?'end':'start'):'middle';
      draw(g,'text',{x:captionX,y:y+(outside?5:30),'text-anchor':align,'font-size':small?12:14,fill:ink,
        'font-weight':600,'paint-order':'stroke','stroke-width':3,stroke:'white'},names[id]);
      function choose(ev) {
        if(ev.type==='keydown'&&!['Enter',' '].includes(ev.key))return;
        ev.preventDefault();selected=id;render();
        if(ev.type==='keydown')byId('order-graph').querySelector('[aria-pressed="true"]').focus();
      }
      g.addEventListener('click',choose);g.addEventListener('keydown',choose);
    }
    if(selected) {
      const others=run.incomparableWithinFive.filter(p=>p.includes(selected)).map(p=>p.find(id=>id!==selected));
      byId('ticket-reading').textContent=names[selected]+' ('+selected+'). Earlier events among these five: '+(run.records.filter(r=>past.has(r.id)).map(r=>r.id).join(', ')||'none')+
        '. '+(others.length?'No chain in either direction connects this event to '+others.join(' or ')+'.':'Every other event shown can be ordered relative to this one.');
    }
  }
  function render() {
    const run=runs.find(r=>String(r.level)===byId('record-level').value);
    const bea=run.matchingPages.find(p=>p.origin==='B7');
    const first=run.records.find(r=>r.id==='A7').receivedSignedOriginal;
    byId('received-stamp').textContent='Ada · mark '+bea.matchingCopy.localCredit;
    byId('open-books').hidden=mode==='order';
    byId('open-books').classList.toggle('matching-books',mode==='match');
    byId('matching').hidden=mode!=='match';
    byId('order-view').hidden=mode!=='order';
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    const readings={
      books:'Bea signed at her mark 7. Ada received that page at her mark '+bea.matchingCopy.localCredit+'. Each date belongs to the person whose clock recorded it.',
      match:'The source stamp stays at Bea 7 in both copies. Ada’s local mark records when she learned the result. One signature, two distinct events.',
      order:'Ada received '+(first==='B7'?'Bea’s reply, then Cal’s.':'Cal’s reply, then Bea’s.')+' Neither signer had seen the other signature when signing. Select a dot to trace its earlier events.'};
    byId('ticket-reading').textContent=readings[mode];
    if(mode==='order') eventGraph(run,first);
  }
  async function load(){
    const response=await fetch('data/shared-event-example.json');
    if(!response.ok)throw Error('shared events');
    runs=(await response.json()).runs;
    for(const b of buttons)b.addEventListener('click',()=>{mode=b.dataset.mode;selected=null;render();});
    byId('record-level').addEventListener('change',()=>{selected=null;render();});
    size.addEventListener('change',render);
    render();
  }
  load().catch(()=>{for(const b of buttons)b.disabled=true;byId('record-level').disabled=true;
    byId('ticket-reading').textContent='The Level 4 books are shown here. The downloadable record contains all three comparisons.';});
})();
