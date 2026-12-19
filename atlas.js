'use strict';
// Unison Spindle excitation series. Reads excitations.json, then lines/<sphere>.json and globe/L<level>.json on selection.
const $=id=>document.getElementById(id);
const number=x=>x.toLocaleString('en-US');
const sci=(x,u='',n=3)=>{
 if(!Number.isFinite(x))return '—';
 const [m,e]=x.toExponential(n).split('e');
 return m+' × 10<sup>'+Number(e).toString().replace('-','−')+'</sup>'+(u?' '+u:'');
};
const f=(x,n=3)=>Number.isFinite(x)?x.toFixed(n):'—';
const get=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return r.json()};
const AQUA='#00a888',ORANGE='#e76624',BLUE='#257de0',GRAY='#9aa9b1',INK='#102334',SUB='#526673',GRID='#e2ecec';
let data,run,lines=[],unit='mod';
const cache=new Map(),load=p=>{if(!cache.has(p))cache.set(p,get(p));return cache.get(p)};
const UW=Math.PI/(6*Math.log(3)); // modular units of the hand clock per active write

// ------------------------------------------------------------ tooltip
const tip=()=>$('tip');
function showTip(e,html){const t=tip();t.innerHTML=html;t.hidden=false;
 const x=Math.min(innerWidth-t.offsetWidth-12,e.clientX+14),y=Math.min(innerHeight-t.offsetHeight-12,e.clientY+14);
 t.style.left=x+'px';t.style.top=y+'px'}
function hideTip(){tip().hidden=true}
function bindTips(el,tips){
 el._tips=tips;
 if(el._bound)return;el._bound=true;
 const at=e=>e.target.closest&&e.target.closest('[data-tip]');
 el.addEventListener('pointermove',e=>{const n=at(e);n?showTip(e,el._tips[+n.dataset.tip]):hideTip()});
 el.addEventListener('pointerleave',hideTip);
 el.addEventListener('focusin',e=>{const n=at(e);if(n){const r=n.getBoundingClientRect();showTip({clientX:r.right,clientY:r.top},el._tips[+n.dataset.tip])}});
 el.addEventListener('focusout',hideTip);
}

// ------------------------------------------------------------ chart frame
// One x scale, one y scale, recessive grid, dashed named reference lines.
function frame(el,o){
 const w=Math.max(300,el.clientWidth||600),h=o.h||300,m={l:52,r:o.right||70,t:16,b:44};
 const X=v=>m.l+(w-m.l-m.r)*(v-o.x[0])/(o.x[1]-o.x[0]);
 const ylog=o.ylog,ty=v=>ylog?Math.log10(v):v,y0=ty(o.y[0]),y1=ty(o.y[1]);
 const Y=v=>m.t+(h-m.t-m.b)*(1-(ty(Math.min(Math.max(v,o.y[0]),o.y[1]))-y0)/(y1-y0));
 let s='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+o.label+'">';
 for(const t of o.yTicks){s+='<path d="M'+m.l+' '+Y(t)+'H'+(w-m.r)+'" stroke="'+GRID+'"/><text x="'+(m.l-8)+'" y="'+(Y(t)+4)+'" text-anchor="end">'+(o.yFmt?o.yFmt(t):t)+'</text>'}
 for(const t of o.xTicks){s+='<text x="'+X(t.v??t)+'" y="'+(h-m.b+18)+'" text-anchor="middle">'+(t.label??t)+'</text>'}
 s+='<path d="M'+m.l+' '+(h-m.b)+'H'+(w-m.r)+'" stroke="#9fb3bb"/>';
 s+='<text x="'+((m.l+w-m.r)/2)+'" y="'+(h-6)+'" text-anchor="middle">'+o.xLabel+'</text>';
 s+='<text transform="translate(13 '+((m.t+h-m.b)/2)+') rotate(-90)" text-anchor="middle">'+o.yLabel+'</text>';
 for(const r of o.refs||[]){const y=Y(r.y);s+='<path d="M'+m.l+' '+y+'H'+(w-m.r)+'" stroke="'+SUB+'" stroke-width="1.5" stroke-dasharray="6 4"/><text x="'+(w-m.r+6)+'" y="'+(y+4)+'">'+r.label+'</text>'}
 return {w,h,m,X,Y,s};
}
function dot(x,y,c,i,ring=false,r=5){
 return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(ring?'#fff':c)+'" stroke="'+(ring?c:'#fff')+'" stroke-width="2"/>'+
  '<circle class="hit" data-tip="'+i+'" tabindex="0" cx="'+x+'" cy="'+y+'" r="11"/>';
}
function legend(el,items){el.innerHTML=items.map(([c,t,ring])=>'<span><i class="'+(ring?'ring':'')+'" style="background:'+c+';--c:'+c+'"></i>'+t+'</span>').join('')}
const mark=v=>v?'<span class="mark yes" aria-label="pass">✓</span>':'<span class="mark no" aria-label="no">·</span>';

// ------------------------------------------------------------ 00 summary
// Check A counts on a sphere only where its shuffled and phase-randomized records fail it, as the plan requires.
const aCtl=s=>(s.controls.time_shuffle?.a_passed||0)+(s.controls.phase_random?.a_passed||0);
const aRuns=s=>(s.controls.time_shuffle?.present?.runs||0)+(s.controls.phase_random?.present?.runs||0);
function span(levels){return levels.length>1?'Levels '+levels[0]+' to '+levels.at(-1):levels.length?'Level '+levels[0]:'no level'}
function findings(){
 const S=data.spheres,tested=data.levels.filter(l=>l.eligible>0).map(l=>l.level);
 const aE=S.filter(s=>s.A.eligible),aOK=aE.filter(s=>!aCtl(s)),aP=aOK.filter(s=>s.A.passed),aBad=aE.filter(s=>aCtl(s));
 const sp=aP.map(s=>s.A.speed);
 const badLv=[...new Set(aBad.map(s=>s.level))];
 const aMore=aBad.length?' On '+aBad.length+' spheres of '+span(badLv)+' the shuffled or phase-randomized records pass Check A as well ('+aBad.reduce((t,s)=>t+aCtl(s),0)+' of '+aBad.reduce((t,s)=>t+aRuns(s),0)+' control runs), so there the check does not resolve a wave; '+aBad.filter(s=>s.A.passed).length+' of these real records pass it.':'';
 const elig=S.reduce((t,s)=>t+s.B.eligible,0),last=S.reduce((t,s)=>t+s.B.lasting,0);
 const fam=data.levels.reduce((t,l)=>t+l.families.length,0);
 const cS=S.filter(s=>s.C.spindle.spindle_clock).length,cL=S.filter(s=>s.C.loom&&s.C.loom.loom_clock).length,cN=S.filter(s=>s.C.loom).length;
 const g=S.filter(s=>s.D.gauss_passed).length;
 const rows=[
  [aP.length+' / '+aOK.length,'2a','A wave on the screen.','On '+aP.length+' of '+aOK.length+' spheres long enough to test and with controls that fail as required, the loop reports follow the electric reports as a wave would. Its speed is '+f(Math.min(...sp),2)+' to '+f(Math.max(...sp),2)+' of the bare law\'s speed. The tangle of the loops slows it, and the measured average trace predicts most of that slowing.'+aMore],
  [fam+'','2a','No lasting line family.',(fam?fam+' mode families lasted on at least three seeds of a level.':'No mode lasted on three seeds of one level on '+span(tested)+' under these checks.')+' Single lasting lines appeared in '+last+' of '+elig+' tested multiplets'+(nearMesh(S)>last/2?', mostly short waves near the mesh scale':'')+'. The modes are kicked by every load move, and most fade within a period.'],
  [cS+' / '+S.length,'2a','The hand clock is readable.','Fitting the two hand angles to the recorded signs recovers Spindle\'s clock on '+cS+' of '+S.length+' spheres. On the matching Loom records the reader prefers Loom\'s single turn on '+cL+' of '+cN+'. This is the one place the two laws differ.'],
  [g+' / '+S.length,'1 · 2a','Charges leave a field.','Summed around each home, the electric reports equal the load that home gained or lost, within 3 standard errors on '+g+' of '+S.length+' spheres. '+(S.every(s=>s.D.last_count_change===s.writes)?'On every sphere the defect count last changes at the final write, when the last opposite pair meets and the repair stops.':'')]];
 $('findings').innerHTML=rows.map(([n,l,t,d])=>'<div><dt><b>'+n+'</b><small>'+l+'</small></dt><dd><strong>'+t+'</strong> '+d+'</dd></div>').join('');
}

function aControlWords(){
 const S=data.spheres.filter(s=>s.A.eligible),bad=S.filter(s=>aCtl(s)),ok=S.filter(s=>!aCtl(s));
 $('aControlWords').textContent=bad.length?'They fail on '+ok.length+' of '+S.length+' testable spheres ('+span([...new Set(ok.map(s=>s.level))])+'). On the other '+bad.length+' ('+span([...new Set(bad.map(s=>s.level))])+') control runs pass '+bad.reduce((t,s)=>t+aCtl(s),0)+' times in '+bad.reduce((t,s)=>t+aRuns(s),0)+', and Check A is reported as unresolved there.':'They fail on every testable sphere listed below.';
}

function nearMesh(S){return S.reduce((t,s)=>t+(s.B.lasting_near_mesh||0),0)}

// ------------------------------------------------------------ 01 wave speed
function speedChart(){
 const S=data.spheres.filter(s=>s.A.all),levels=[...new Set(data.spheres.map(s=>s.level))];
 const pos=new Map();levels.forEach(l=>{const g=S.filter(s=>s.level===l);g.forEach((s,i)=>pos.set(s.sphere,l+(g.length>1?(i/(g.length-1)-.5)*.6:0)))});
 const el=$('speedChart');
 const F=frame(el,{h:300,x:[levels[0]-.6,levels.at(-1)+.6],y:[0,1.1],yTicks:[0,.2,.4,.6,.8,1],
  xTicks:levels.map(l=>({v:l,label:'Level '+l})),xLabel:'Settled spheres by level',yLabel:'Speed',refs:[{y:1,label:'Bare law'}],label:'Wave speed by sphere',right:78});
 let s=F.s;const tips=[];
 S.forEach(r=>{
  const b=r.A.all.b,se=r.A.all.se,c=Math.sqrt(Math.max(b,0)*r.A.s_mean),cse=.5*c*se/Math.max(b,1e-9),x=F.X(pos.get(r.sphere));
  const mf=Math.sqrt(r.A.s_mean);
  s+='<path d="M'+x+' '+F.Y(c-cse)+'V'+F.Y(c+cse)+'" stroke="'+AQUA+'" stroke-width="2" stroke-linecap="round"/>';
  tips.push('<b>'+r.sphere+'</b><br>'+r.writes+' writes<br>Predicted from traces '+f(mf));
  s+=dot(x,F.Y(mf),ORANGE,tips.length-1,true,4);
  const bad=aCtl(r)>0;
  tips.push('<b>'+r.sphere+'</b> · '+(bad?'controls pass too, not resolved':r.A.passed?'passes':'does not pass')+'<br>'+r.writes+' writes<br>Gain '+f(b)+' ± '+f(se)+'<br>Stiffness '+f(r.A.s_mean)+'<br>Speed '+f(c)+' ± '+f(cse)+'<br>Held gain '+f(r.A.held?.b)+' ('+f(r.A.held_z,1)+' SE)'+(bad?'<br>Control runs passing Check A: '+aCtl(r)+' of '+aRuns(r):''));
  s+=dot(x,F.Y(c),bad?GRAY:AQUA,tips.length-1,bad||!r.A.passed);
 });
 el.innerHTML=s+'</svg>';bindTips(el,tips);
 const P=data.spheres.filter(s=>s.A.passed&&!aCtl(s)),gm=P.reduce((t,s)=>t+s.A.all.b,0)/P.length;
 $('speedNote').innerHTML='<i class="key" style="background:'+AQUA+'"></i>Measured speed, √(gain × stiffness). Filled: passes Check A. Open: too short or not stable. <i class="key" style="background:#fff;box-shadow:inset 0 0 0 2px '+GRAY+'"></i>Gray: the shuffled or phase-randomized records pass as well, so the check does not resolve a wave on that sphere. <i class="key" style="background:#fff;box-shadow:inset 0 0 0 2px '+ORANGE+'"></i>Prediction from the loop traces alone, √stiffness. Across passing spheres the mean gain is '+f(gm)+', so the measured wave runs about '+f(100*(1-Math.sqrt(gm)),0)+'% slower than the trace prediction.';
}

// ------------------------------------------------------------ 02 lines of one sphere
function lineClass(l){return !l.eligible?['Too short to test',GRAY,true]:l.lasting?['Lasting',ORANGE,false]:l.b1?['Present, fades',AQUA,false]:['Not resolved',AQUA,true]}
function linesChart(){
 const L=lines,el=$('linesChart'),hz=unit==='hz';
 if(!L.length){el.innerHTML='';return}
 const xv=l=>hz?l.hz:l.theta/UW,xmax=Math.max(...L.map(xv))*1.05;
 const exp=hz?Math.floor(Math.log10(xmax)):0,sc=10**exp;
 const top=20,y=l=>l.lifetime_periods==null?top:Math.max(.05,l.lifetime_periods);
 const step=xmax/sc>4?1:xmax/sc>2?.5:.2,ticks=[];for(let v=0;v<=xmax/sc+1e-9;v+=step)ticks.push({v:v*sc,label:+v.toFixed(2)});
 const F=frame(el,{h:320,x:[0,xmax],y:[.05,top],ylog:true,yTicks:[.1,.3,1,3,10],yFmt:v=>v>=1?v:v.toFixed(1),
  xTicks:ticks,xLabel:hz?'Frequency (× 10'+String(exp).replace(/./g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]||'⁻')+' Hz at one Planck time per write)':'Frequency (radians per modular unit of the hand clock)',
  yLabel:'Lifetime in periods',refs:[{y:1,label:'One period'}],label:'Lifetime against frequency for every multiplet',right:86});
 let s=F.s;const tips=[];
 const deg=run.degrees||{};
 [...L].sort((a,b)=>(a.lasting-b.lasting)||(a.eligible-b.eligible)).forEach(l=>{
  const [name,c,ring]=lineClass(l);
  const lab=deg[l.multiplet]?'degree ℓ = '+deg[l.multiplet]:'multiplet '+l.multiplet;
  tips.push('<b>'+lab+'</b> · '+l.dim+' modes · '+name+'<br>ω = '+f(l.theta/UW)+' per modular unit<br>θ = '+f(l.theta)+' per write<br>f = '+sci(l.hz,'Hz',2)+'<br>E = '+sci(l.joules,'J',2)+'<br>Lifetime '+(l.lifetime==null?'∞':f(l.lifetime,1)+' writes')+' = '+(l.lifetime_periods==null?'∞':f(l.lifetime_periods,2))+' periods'+(l.eligible?'<br>B1 '+f(l.b1_vs_zero,1)+' · B3 '+f(l.b3_memory,1):''));
  s+=dot(F.X(xv(l)),F.Y(y(l)),c,tips.length-1,ring,l.eligible?5:4);
 });
 s+='<text x="'+(F.w-F.m.r+6)+'" y="'+(F.Y(top)+4)+'">No decay</text>';
 el.innerHTML=s+'</svg>';bindTips(el,tips);
 legend($('linesLegend'),[[ORANGE,'Lasting (B1, B2, B3)'],[AQUA,'Present, fades (B1 only)'],[AQUA,'Not resolved',true],[GRAY,'Too short to test',true]]);
 const B=run.B;
 $('linesBar').textContent='Level '+run.level+'  /  Seed '+run.seed;
 $('linesCount').textContent=B.eligible+' testable multiplets · '+B.present+' present · '+B.lasting+' lasting';
 $('linesNote').innerHTML='Each dot is one multiplet of modes that share a frequency. Its frequency uses the measured stiffness '+f(B.s_eff_mean)+'. Lifetime is the fitted damping time divided by the period. '+(B.eligible?'':'This record is shorter than two periods of every mode, so no multiplet can be tested.');
 const head=['Multiplet','Modes','ω per modular unit','θ per write','f (Hz)','E (J)','Lifetime (writes)','Periods','Signal / noise','B1','B2','B3','Lasting'];
 $('linesTable').innerHTML='<table><thead><tr>'+head.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+L.map(l=>'<tr><td>'+(deg[l.multiplet]?'ℓ = '+deg[l.multiplet]:l.multiplet)+'</td><td class="num">'+l.dim+'</td><td class="num">'+f(l.theta/UW)+'</td><td class="num">'+f(l.theta)+'</td><td>'+sci(l.hz,'',3)+'</td><td>'+sci(l.joules,'',3)+'</td><td class="num">'+(l.lifetime==null?'∞':f(l.lifetime,1))+'</td><td class="num">'+(l.lifetime_periods==null?'∞':f(l.lifetime_periods,2))+'</td><td class="num">'+f(l.signal_over_noise,2)+'</td><td>'+(l.eligible?mark(l.b1):'')+'</td><td>'+(l.eligible?mark(l.b2):'')+'</td><td>'+(l.eligible?mark(l.b3):'')+'</td><td>'+(l.eligible?mark(l.lasting):'too short')+'</td></tr>').join('')+'</tbody></table>';
 document.querySelectorAll('#axisUnit button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.u===unit));
}
function controlWords(){
 const sum=(k,p)=>data.spheres.reduce((t,s)=>t+(s.controls[k]?.[p]?.total||0),0),el=(k,p)=>data.spheres.reduce((t,s)=>t+(s.controls[k]?.[p]?.eligible||0),0);
 $('controlWords').textContent='Across all spheres: shuffled writes gave '+sum('time_shuffle','lasting')+' lasting lines in '+number(el('time_shuffle','lasting'))+' tests, randomized phases '+sum('phase_random','lasting')+' in '+number(el('phase_random','lasting'))+'. Never-decaying synthetic lines passed '+number(sum('positive','lasting'))+' of '+number(el('positive','lasting'))+'. Lines decaying in half a period passed '+sum('short_lived','lasting')+' of '+number(el('short_lived','lasting'))+'.';
}

// ------------------------------------------------------------ 03 size series
function scaleChart(){
 const lv=data.levels,el=$('scaleChart');
 const maxM=Math.max(...lv.map(l=>l.low_multiplets.length)),vals=lv.flatMap(l=>l.low_multiplets.map(m=>m.theta_scaled/UW));
 const ymax=Math.ceil(Math.max(...vals)*1.15*2)/2;
 const F=frame(el,{h:300,x:[lv[0].level-.4,lv.at(-1).level+.4],y:[0,ymax],yTicks:Array.from({length:Math.floor(ymax/.5)+1},(_,i)=>+(i*.5).toFixed(1)),
  xTicks:lv.map(l=>({v:l.level,label:'Level '+l.level})),xLabel:'Sphere level',yLabel:'ω × 2^L',label:'Scaled frequency of the lowest multiplets by level',right:44});
 let s=F.s;const tips=[];
 for(let m=0;m<maxM;m++){
  const pts=lv.map(l=>[l,l.low_multiplets[m]]).filter(([,x])=>x);
  if(pts.length>1)s+='<polyline fill="none" stroke="'+AQUA+'" stroke-width="2" stroke-linejoin="round" points="'+pts.map(([l,x])=>F.X(l.level)+','+F.Y(x.theta_scaled/UW)).join(' ')+'"/>';
  pts.forEach(([l,x])=>{tips.push('<b>Level '+l.level+' · '+(m<2?'ℓ = '+(m+1):'multiplet '+m)+'</b><br>'+x.dim+' modes<br>ω × 2^L = '+f(x.theta_scaled/UW)+' per modular unit'+'<br>Lifetime '+f(x.lifetime_periods,2)+' periods<br>Lasting on '+x.lasting+' of '+x.eligible+' testable spheres');s+=dot(F.X(l.level),F.Y(x.theta_scaled/UW),AQUA,tips.length-1,!x.lasting,4)});
  const [l,x]=pts.at(-1);if(m<3)s+='<text class="lab" x="'+(F.X(l.level)+10)+'" y="'+(F.Y(x.theta_scaled/UW)+4)+'">'+(m<2?'ℓ'+(m+1):'#'+m)+'</text>';
 }
 el.innerHTML=s+'</svg>';bindTips(el,tips);
 const tl=lv.filter(l=>l.eligible>0),a=tl[0]||lv[0],b=lv.at(-1),r=a.low_multiplets.map((m,i)=>b.low_multiplets[i]?b.low_multiplets[i].theta_scaled/m.theta_scaled:null).filter(Boolean);
 const lows=lv.filter(l=>l.eligible>0).map(l=>({level:l.level,life:l.low_multiplets.map(m=>m.lifetime_periods).filter(v=>v!=null)}));
 const fade=lows.filter(l=>l.life.length&&l.life.filter(v=>v<1).length>l.life.length/2).map(l=>l.level);
 $('scaleWords').innerHTML=lv.length>1?'From Level '+a.level+' to Level '+b.level+' the scaled frequency of the lowest eight multiplets changes by a factor between '+f(Math.min(...r),2)+' and '+f(Math.max(...r),2)+'. A frequency fixed on the hand clock would double the scaled value at each level. These frequencies come from the mesh and the measured stiffness. The model that uses them predicts the loop reports of most testable multiplets, so the records are consistent with a gapless screen wave. These checks measure no separate gap.'+(fade.length?' Most of the lowest multiplets fade in less than one period on '+span(fade)+'.':''):'Only one level is available.';
 $('pending').textContent=data.pending||'';
 const head=['Level','Homes','Spheres','Writes','Check A','A controls passing','Speed','Testable multiplets','Present','Lasting','Families','Short-lived false rate','Clock S / L','Charge field'];
 const ctlA=l=>{const g=data.spheres.filter(s=>s.level===l.level);return g.reduce((t,s)=>t+aCtl(s),0)+' / '+g.reduce((t,s)=>t+aRuns(s),0)};
 $('levelTable').innerHTML='<table><thead><tr>'+head.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+lv.map(l=>'<tr><td>'+l.level+'</td><td class="num">'+number(l.homes)+'</td><td class="num">'+l.spheres+'</td><td>'+Math.min(...l.writes)+'–'+Math.max(...l.writes)+'</td><td class="num">'+l.a_passed+'</td><td class="num">'+ctlA(l)+'</td><td class="num">'+f(l.speed,2)+'</td><td class="num">'+l.eligible+'</td><td class="num">'+l.present+'</td><td class="num">'+l.lasting+'</td><td class="num">'+l.families.length+'</td><td class="num">'+(l.short_lived_rate==null?'—':f(100*l.short_lived_rate,1)+'%')+'</td><td class="num">'+l.spindle_clock+' / '+l.loom_clock+'</td><td class="num">'+l.gauss_passed+'</td></tr>').join('')+'</tbody></table>';
}

// ------------------------------------------------------------ 04 clock
function clockChart(){
 const S=data.spheres,el=$('clockChart'),levels=[...new Set(S.map(s=>s.level))];
 const pos=new Map();levels.forEach(l=>{const g=S.filter(s=>s.level===l);g.forEach((s,i)=>pos.set(s.sphere,l+(g.length>1?(i/(g.length-1)-.5)*.6:0)))});
 const wrap=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
 const lo=Math.PI/6,hi=(3+Math.sqrt(5))/2*Math.PI/6;
 const F=frame(el,{h:300,x:[levels[0]-.6,levels.at(-1)+.6],y:[-.3,1.7],yTicks:[0,.5,1,1.5],xTicks:levels.map(l=>({v:l,label:'Level '+l})),
  xLabel:'Settled spheres by level',yLabel:'Radians per write',refs:[{y:lo,label:'π/6'},{y:hi,label:'ρπ/6'}],label:'Fitted hand angles',right:62});
 let s=F.s;const tips=[];
 S.forEach(r=>{const x=F.X(pos.get(r.sphere));
  for(const [law,c,ring] of [['loom',null,true],['spindle',null,false]]){const C=r.C[law];if(!C||!C.angles)continue;
   C.angles.forEach((a,j)=>{tips.push('<b>'+r.sphere+' · '+(law==='spindle'?'Spindle':'Loom')+' records</b><br>'+C.signs+' signs, '+C.writes+' writes<br>'+(j?'High':'Low')+' angle '+f(wrap(a))+'<br>Spindle clock ahead of Loom by '+f(C.spindle_vs_loom,1)+' log units');
    s+=dot(x,F.Y(wrap(a)),j?ORANGE:AQUA,tips.length-1,ring,4.5)});}
 });
 el.innerHTML=s+'</svg>';bindTips(el,tips);
 legend($('clockLegend'),[[AQUA,'Low angle'],[ORANGE,'High angle'],[SUB,'Filled: Spindle records'],[SUB,'Open: Loom records',true]]);
 const cS=S.filter(s=>s.C.spindle.spindle_clock).length,cN=S.filter(s=>s.C.loom).length,cL=S.filter(s=>s.C.loom&&s.C.loom.loom_clock).length;
 const miss=S.filter(s=>!s.C.spindle.spindle_clock),L20=Math.log(20);
 const weak=miss.filter(s=>!(s.C.spindle.spindle_vs_loom>=L20&&s.C.spindle.spindle_vs_stopped>=L20)),off=miss.filter(s=>!weak.includes(s));
 const dist=(a,b)=>Math.abs(((a-b+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI);
 const missWords=(weak.length?' On '+weak.length+' records of '+Math.min(...weak.map(s=>s.writes))+' to '+Math.max(...weak.map(s=>s.writes))+' writes ('+Math.min(...weak.map(s=>s.C.spindle.signs))+' to '+Math.max(...weak.map(s=>s.C.spindle.signs))+' signs) the signs cannot separate the clocks.':'')+
  off.map(s=>' On '+s.sphere+' the Spindle clock leads by '+f(s.C.spindle.spindle_vs_loom,1)+' log units, but a fitted angle lies '+f(Math.max(dist(s.C.spindle.angles[0],Math.PI/6),dist(s.C.spindle.angles[1],(3+Math.sqrt(5))/2*Math.PI/6)),2)+' rad from the law, outside the 0.1 rad window.').join('');
 $('clockNote').innerHTML='Signs through write 52 or the earlier stop. Spindle records recover both Spindle angles within 0.1 rad, with the Spindle clock ahead of Loom\'s and of a stopped hand by a likelihood ratio of 20, on '+cS+' of '+S.length+' spheres. '+(cN?'Loom records prefer Loom\'s single turn on '+cL+' of '+cN+'.':'The Loom records of these bookings are not yet read.')+missWords;
}

// ------------------------------------------------------------ 05 defects
function defectChart(){
 const D=run.D,el=$('defectChart'),n=D.holes_by_write.length,ymax=Math.max(...D.holes_by_write,...D.heaps_by_write,1);
 const yt=ymax>40?[0,20,40,60,80].filter(v=>v<=ymax*1.1):ymax>10?[0,5,10,15,20,25,30].filter(v=>v<=ymax*1.1):[0,2,4,6,8,10].filter(v=>v<=ymax*1.2);
 const xt=[0,Math.round((n-1)/2),n-1];
 const F=frame(el,{h:260,x:[0,n-1],y:[0,Math.max(yt.at(-1),ymax)],yTicks:yt,xTicks:xt.map(v=>({v,label:v})),xLabel:'Active write',yLabel:'Homes',label:'Defects by write',right:64});
 const line=(a,c)=>'<polyline fill="none" stroke="'+c+'" stroke-width="2" stroke-linejoin="round" points="'+a.map((v,i)=>F.X(i)+','+F.Y(v)).join(' ')+'"/>';
 let s=F.s+line(D.holes_by_write,AQUA)+line(D.heaps_by_write,ORANGE);
 let y0=F.Y(D.holes_by_write.at(-1)),y2=F.Y(D.heaps_by_write.at(-1));
 if(Math.abs(y0-y2)<16){const mid=(y0+y2)/2;[y0,y2]=D.holes_by_write.at(-1)>=D.heaps_by_write.at(-1)?[mid-8,mid+8]:[mid+8,mid-8]}
 s+='<text class="lab" x="'+(F.X(n-1)+8)+'" y="'+(y0+4)+'">Load 0</text><text class="lab" x="'+(F.X(n-1)+8)+'" y="'+(y2+4)+'">Load 2</text>';
 s+='<rect class="hit" id="defectHit" x="'+F.m.l+'" y="'+F.m.t+'" width="'+(F.w-F.m.l-F.m.r)+'" height="'+(F.h-F.m.t-F.m.b)+'"/><path id="cross" stroke="'+SUB+'" visibility="hidden"/>';
 el.innerHTML=s+'</svg>';
 const hit=$('defectHit'),cross=$('cross'),svg=el.querySelector('svg');
 hit.addEventListener('pointermove',e=>{const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)*F.w/r.width,i=Math.max(0,Math.min(n-1,Math.round((x-F.m.l)/(F.w-F.m.l-F.m.r)*(n-1))));
  cross.setAttribute('d','M'+F.X(i)+' '+F.m.t+'V'+(F.h-F.m.b));cross.setAttribute('visibility','visible');
  showTip(e,'<b>After write '+i+'</b><br>Load 0: '+D.holes_by_write[i]+'<br>Load 2: '+D.heaps_by_write[i])});
 hit.addEventListener('pointerleave',()=>{cross.setAttribute('visibility','hidden');hideTip()});
 legend($('defectLegend'),[[AQUA,'Homes with load 0'],[ORANGE,'Homes with load 2']]);
 $('defectBar').textContent='Level '+run.level+'  /  Seed '+run.seed+' · defects by write';
 $('gaussWords').innerHTML='On this sphere the electric reports summed around each home follow its load change with gain <b>'+f(D.gauss_gain)+' ± '+f(D.gauss_se)+'</b> (label 2a). The law predicts 1. '+(D.gauss_passed?'This passes Check D.':'This misses the 3 standard error window of Check D.')+' The sphere started with '+D.defects_initial+' defects and settled with '+D.defects_final+' after '+D.strict_repairs+' strict repairs (label 1). The defect count last changed at write '+D.last_count_change+' of '+run.writes+'. The field marks where load moved from the random start, not where the remaining defects sit.';
}

// ------------------------------------------------------------ 06 3+1D gate
function familyWords(){
 const lv=data.levels,fam=lv.filter(l=>l.families.length),tested=lv.filter(l=>l.eligible>0).map(l=>l.level);
 $('familyWords').textContent=fam.length?'Families formed on '+fam.map(l=>'Level '+l.level+' ('+l.families.length+')').join(', ')+'.':'No family has formed on '+span(tested)+'.';
}

// ------------------------------------------------------------ 07 records
function records(){
 const head=['Sphere','Homes','Writes','Receivers agree','Check A','Lasting lines','Clock','Charge field','Result'];
 $('runs').innerHTML='<table><thead><tr>'+head.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+data.spheres.map(r=>'<tr data-key="'+r.sphere+'"><td><button data-key="'+r.sphere+'">'+r.sphere+'</button></td><td class="num">'+number(r.homes)+'</td><td class="num">'+r.writes+'</td><td>'+r.receipts.map(x=>x.receiver).join(' and ')+' · '+r.receipts[0].active_sha256.slice(0,10)+'…</td><td>'+mark(r.A.passed)+'</td><td class="num">'+r.B.lasting+' / '+r.B.eligible+'</td><td>'+mark(r.C.spindle.spindle_clock)+'</td><td>'+mark(r.D.gauss_passed)+'</td><td><a href="records/spindle/'+r.sphere+'.json">Spindle</a>'+(r.C.loom?'<a href="records/loom/'+r.sphere+'.json">Loom</a>':'')+'</td></tr>').join('')+'</tbody></table>';
 $('runs').querySelectorAll('button').forEach(b=>b.onclick=()=>{select(b.dataset.key);$('top').scrollIntoView()});
}

// ------------------------------------------------------------ selection
async function select(key){
 run=data.spheres.find(s=>s.sphere===key)||data.spheres[0];
 const mine=run;
 document.querySelectorAll('#levels button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.l===run.level));
 $('seed').innerHTML=data.spheres.filter(s=>s.level===run.level).map(s=>'<option value="'+s.sphere+'" '+(s===run?'selected':'')+'>'+s.seed+'</option>').join('');
 $('runs').querySelectorAll('tr[data-key]').forEach(t=>t.classList.toggle('active',t.dataset.key===run.sphere));
 $('metrics').innerHTML=[['Homes',number(run.homes)],['Active writes',number(run.writes)],['Lasting lines',run.B.lasting+' / '+run.B.eligible]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('');
 defectChart();
 $('linesBar').textContent='Level '+run.level+'  /  Seed '+run.seed;
 $('linesCount').textContent='Reading '+number(run.B.eligible)+' testable multiplets…';
 const [L,m]=await Promise.all([load('lines/'+run.sphere+'.json'),load('globe/L'+run.level+'.json').catch(()=>null)]);
 if(run!==mine)return;
 lines=L;
 if(m)window.drawGlobe($('globe'),{...m,loads:m.loads[run.seed]});
 linesChart();
}
async function init(){
 data=await get('excitations.json');
 const levels=[...new Set(data.spheres.map(s=>s.level))];
 $('levels').innerHTML=levels.map(l=>'<button data-l="'+l+'" aria-label="Level '+l+'">'+l+'</button>').join('');
 $('levels').querySelectorAll('button').forEach(b=>b.onclick=()=>select(data.spheres.find(s=>s.level===+b.dataset.l).sphere));
 $('seed').onchange=()=>select($('seed').value);
 $('axisUnit').querySelectorAll('button').forEach(b=>b.onclick=()=>{unit=b.dataset.u;linesChart()});
 $('loading').hidden=true;
 findings();speedChart();controlWords();aControlWords();scaleChart();clockChart();records();familyWords();
 await select(data.default||data.spheres.at(-1).sphere);
 let t;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(()=>{speedChart();scaleChart();clockChart();linesChart();defectChart()},150)});
 if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
init().catch(e=>{$('loading').hidden=false;$('loading').textContent='Results unavailable. Please reload or open the data archive.';console.error(e)});
