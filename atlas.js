'use strict';
const $=id=>document.getElementById(id);
const number=x=>x.toLocaleString("en-US");
const sci=(x,u='',n=3)=>{
 if(!Number.isFinite(x))return "—";
 const [m,e]=x.toExponential(n).split('e');
 return m+' × 10<sup>'+Number(e).toString().replace('-','−')+'</sup> '+u;
};
const pct=x=>(x*100).toFixed(2)+'%';
const get=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path);return r.json()};
const key=r=>'L'+r.level+'-'+r.seed;
const palette=['#007c73','#2e65a1','#a04b20','#805e9b','#a37c17'];
// Each point pools four unforced histories. Keep this selector independent of
// the single pulse-run selector and keep one common scale for both levels.
async function strengths(){
 const source=await get('fluctuation.json');
 const names=['Luma','Vesper','Aster','Nacre','Orison'];
 const controls=$('strengthLevels'), buttons=controls.querySelectorAll('button');
 function show(selected){
  const {blocks,degrees,same}=source.levels.find(r=>r.level===selected);
  const rows=degrees.map((n,i)=>{
   const a=same.measured[i], sd=same.instrument_sd[i];
   const left=(a-sd)*100/6,width=2*sd*100/6;
   return '<div class="strengthLine" role="listitem"><strong>'+names[n]+'</strong>'+
    '<div class="interval" aria-hidden="true"><i style="left:'+left+'%;width:'+width+'%"></i></div>'+
    '<span>'+a.toFixed(3)+' ± '+sd.toFixed(3)+'</span></div>';
  });
  const ticks=[0,1,2,3,4,5,6].map(v=>'<span>'+v+'</span>').join('');
  $('strengthChart').innerHTML='<div class="bar"><strong>Level '+selected+' · '+blocks+' blocks of 16 writes</strong><span>Relative strength ± 1 SD</span></div>'+
   '<div role="list" aria-label="Line strengths at Level '+selected+'">'+rows.join('')+'</div>'+
   '<div class="strengthLine axis" aria-hidden="true"><span></span><div>'+ticks+'</div><span></span></div>';
  buttons.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.level===selected));
 }
 buttons.forEach(b=>b.onclick=()=>show(+b.dataset.level));
 show(4);
 controls.hidden=false;
}
strengths().catch(e=>console.error('No-pulse strength estimates unavailable',e));
let data,mesh,lines,checks,level=3,seed=1804,degree=0,unit="hz",run,record;
function cell(name,val){return '<div><small>'+name+'</small><b>'+val+'</b></div>'}
function tab(head,rows){return '<table><thead><tr>'+head.map(s=>'<th scope="col">'+s+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')+'</tbody></table>'}
function spectrum(){
 const list=run.families;
 const active=list.find(v=>v.degree===degree)||list[0];
 $('runTitle').textContent='Level '+level+'  /  Seed '+seed;
 $('lineCount').textContent=run.accepted+' fits pass · '+run.contributing+' contribute at 30°';
 document.querySelectorAll('#units button').forEach(b=>b.setAttribute("aria-pressed",b.dataset.u===unit));
 if(!active){
  $('lines').innerHTML='<div class="empty">Settled after '+run.passes+' writes. This record is too short for a spectral fit and its independent check.</div>';
  $('readout').innerHTML='';$('bandNote').textContent='At least 12 training writes and eight held writes are required. The unfiltered reports remain available.';
  $('componentDetails').hidden=true;return;
 }
 $('componentDetails').hidden=false;
 degree=active.degree;
 const top=Math.max(...list.map(g=>g[unit]))*1.13;
 const exponent=Math.floor(Math.log10(top));
 const scale=10**exponent, label=unit==='hz'?'Hz':'J';
 const maxW=Math.max(...list.map(g=>g.weight));
 $('lines').innerHTML=list.map(g=>{
  const left=100*g[unit]/top,height=79*g.weight/maxW;
  return '<button class="pole" data-n="'+g.degree+'" aria-label="'+g.name+' '+g[unit].toExponential(4)+' '+label+'" aria-pressed="'+(g===active)+'" style="left:'+left+'%;--color:'+palette[g.degree]+'"><small style="bottom:calc('+height+'% + 12px)">'+g.name+'</small><span class="stem" style="height:'+height+'%"></span></button>';
 }).join('')+Array.from({length:6},(_,i)=>'<span class="axis" style="left:'+(i*19.5)+'%">'+(i?(top/scale*i*.195).toFixed(2):0)+'</span>').join('');
 $('lines').querySelectorAll('button').forEach(b=>b.onclick=()=>{degree=+b.dataset.n;spectrum();$('lines').querySelector('[aria-pressed=true]').focus({preventScroll:true})});
 $('readout').innerHTML=cell('Family · degree '+degree,active.name)+cell('Frequency',sci(active.hz,'Hz'))+cell('Energy per quantum',sci(active.joules,'J'))+cell('Period',sci(active.period_s,'s'));
 const subset=lines[key(run)].filter(r=>r.valid&&!r.node&&r.degree===degree);
 const alpha=subset.filter(r=>r.channel==='alpha').length;
 $('bandNote').innerHTML='<strong>Axis × 10<sup>'+exponent+'</sup> '+label+'.</strong> Height is relative spectral weight at 30° latitude. '+active.name+' combines '+alpha+' value and '+(subset.length-alpha)+' derivative terms. '+(active.complete?'':'Some terms failed. This is a partial family. ')+'Largest held waveform error '+pct(active.max_held)+'. The horizontal position is a weighted mean. Fourier bin spacing is '+sci(run.bin_hz,'Hz')+'.';
 $('components').innerHTML=tab(['Family','Channel','Inputs','Output ℓ','Frequency (Hz)','Energy (J)','Weight at 30°','Held error','Fit check'],lines[key(run)].map(r=>[r.name,r.channel==='alpha'?'α · value':'β · derivative',r.modes.join(' + '),r.ell,sci(r.hz,'',5),sci(r.joules,'',4),r.bulk_weight.toPrecision(4),pct(r.late),r.valid?(r.node?'Node at 30°':'Pass'):'<span class="fail">'+r.flags.join(', ').replaceAll('_',' ')+'</span>']));
}
function trend(){
 const levels=data.levels, good=levels.filter(r=>r.hz);
 const max=Math.max(...good.map(r=>r.hz));
 $('trend').innerHTML=levels.map(r=>'<div class="ratio"><span>L'+r.level+'</span><div><i style="width:'+(r.hz?100*r.hz/max:0)+'%"></i></div><strong>'+(r.hz?sci(r.hz,'Hz'):'Too short')+'</strong></div>').join('')+'<p>Median of passing Luma readings by level. Usable runs out of four, from L0 to L4, were '+levels.map(r=>r.usable).join(', ')+'.</p>';
 const f=good.map(r=>r.hz),ratios=f.slice(1).map((n,i)=>100*n/f[i]);
 $('trendWords').innerHTML='The median frequency drops from '+sci(f[0],'Hz')+' at Level 1 to '+sci(f.at(-1),'Hz')+' at Level 4. Successive values are '+ratios.map(n=>n.toFixed(2)+'%').join(', ')+' of the previous level.';
 const gaps=checks.trials.filter(r=>r.gap_squared).map(r=>Object.values(r.gap_squared));
 $('gap').textContent='Of '+gaps.length+' runs with both terms, '+gaps.filter(x=>x.every(v=>v>0)).length+' had a positive intercept in both detectors.';
 const sum=k=>checks.levels.reduce((s,r)=>s+r[k],0);
 $('shuffle').textContent='Across the campaign, '+sum('passed')+' of '+sum('profiles')+' two-detector tests passed the independent frequency checks. Shuffling the time order before repeating the fits left '+sum('shuffled_passed')+' passing. These tests share data and are not independent trials.';
}
function wave(){
 if(!record)return;
 const name=$('channel').value, pin=name==='close', y=record.reports[name][0];
 const fit=record.fits[name]?.[0],n=y.length;
 const model=fit?y.map((_,i)=>fit.amplitude*(pin?Math.sin:Math.cos)(fit.energy*run.delta*(i+(pin?1:.5)))):[];
 const ymax=Math.max(...y.map(Math.abs),...model.map(Math.abs),.00001)*1.1;
 const w=Math.max(285,$('wave').clientWidth-28),h=204;
 const X=i=>16+(w-32)*i/(n-1),Y=v=>100-v/ymax*82;
 const points=a=>a.map((v,i)=>X(i).toFixed(2)+','+Y(v).toFixed(2)).join(' ');
 const split=X(run.train-.5);
 $('wave').innerHTML='<svg role="img" aria-label="Measured detector values and fitted waveform by active write" viewBox="0 0 '+w+' '+h+'">'+
 (fit?'<rect x="'+split+'" width="'+(w-split-8)+'" y="12" height="169" fill="#112f40"/><path d="M'+split+' 12v169" stroke="#50717c" stroke-dasharray="4 4"/>':'')+
 '<path d="M16 100H'+(w-16)+'" stroke="#446478"/><polyline stroke="#7ee9d7" stroke-width="2.5" fill="none" points="'+points(y)+'"/>'+
 (fit?'<polyline fill="none" stroke="#ffb86f" stroke-dasharray="5 4" stroke-width="1.6" points="'+points(model)+'"/>':'')+
 '<g fill="#b4c8d5" font-family="monospace" font-size="11"><text x="15" y="198">1</text><text x="'+w/2+'" y="198" text-anchor="middle">active write</text><text x="'+(w-15)+'" y="198" text-anchor="end">'+n+'</text></g></svg><p><i class="key" style="background:#7ee9d7"></i>Measured · pulse-normalized '+(fit?'<i class="key" style="background:#ffb86f"></i>Model &nbsp; / &nbsp; Shaded area held out':'')+'</p>';
 $('waveStats').innerHTML=fit?'Fit on writes 1–'+run.train+'. Over the next '+(n-run.train)+' writes, the error norm was '+pct(fit.late)+' of the measured norm. This is a screen reading before the 3+1D reconstruction.':'The detector recorded '+n+' active writes. No forecast is scored on this short history.';
}
function records(){
 $('runs').innerHTML=tab(['Run','Homes','Strict repairs','Active writes','Active time (s)','Lowest line (Hz)','Files'],data.runs.map(r=>['<button data-seed="'+r.seed+'">'+key(r)+'</button>',number(r.homes),r.strict,number(r.passes),sci(r.duration_s),sci(r.families[0]?.hz),'<a href="records/'+key(r)+'.json">Reports</a><a href="https://floatingpragma.ai/experiments/lss202-data.html#arc-'+key(r)+'">Raw data ↗</a>']));
 $('runs').querySelectorAll('button').forEach(b=>b.onclick=()=>{select(+b.dataset.seed);$('spectrum').scrollIntoView()});
}
async function select(id){
 run=data.runs.find(r=>r.seed===id);
 level=run.level;seed=run.seed;
 document.querySelectorAll('#levels button').forEach(b=>b.setAttribute("aria-pressed",+b.dataset.l===level));
 $('seed').innerHTML=data.runs.filter(r=>r.level===level).map(r=>'<option '+(r.seed===seed?'selected':'')+'>'+r.seed+'</option>').join('');
 $('runs').querySelectorAll('button').forEach(b=>b.closest('tr').classList.toggle('active',+b.dataset.seed===seed));
 $('metrics').innerHTML=[['Observer homes',number(run.homes)],['Strict repairs',number(run.strict)],['Active writes',number(run.passes)]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('');
 const m=mesh[level];
 window.drawGlobe($('globe'),{...m,loads:m.loads[seed]});
 const a=run.receipts.first,b=run.receipts.last;
 $('digest').innerHTML='Homes 0 and '+number(b.receiver)+' verified the same '+run.passes+' active writes. Their own records sealed at versions '+a.seal+' and '+b.seal+'. Delivery adds no active time. <a href="records/'+key(run)+'.json">Read the receipts ↗</a>';
 spectrum();
 record=null;
 $('wave').innerHTML='<p>Retrieving detector reports…</p>';
 const chosen=run;
 const res=await get('records/'+key(chosen)+'.json');
 if(run!==chosen)return;
 record=res;wave();
}
async function init(){
 [data,mesh,lines,checks]=await Promise.all(['data.json','spheres.json','particles.json','controls.json'].map(get));
 $('levels').innerHTML=data.levels.map(r=>'<button data-l="'+r.level+'" aria-label="Level '+r.level+'">'+r.level+'</button>').join('');
 $('levels').querySelectorAll('button').forEach(b=>b.onclick=()=>select(data.runs.find(r=>r.level===+b.dataset.l).seed));
 $('seed').onchange=()=>select(+$('seed').value);
 $('channel').onchange=wave;
 $('units').querySelectorAll('button').forEach(b=>b.onclick=()=>{unit=b.dataset.u;spectrum()});
 $('loading').hidden=true;trend();records();await select(seed);
 addEventListener('resize',wave);
 if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
init().catch(e=>{$('loading').hidden=false;$('loading').textContent='Reports unavailable. Please reload or open the data archive.';console.error(e)});
