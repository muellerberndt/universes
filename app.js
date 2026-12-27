"use strict";
const byId = id => document.getElementById(id);
const canvas = byId("sphere"), ctx = canvas.getContext("2d");
const state = {data:null,home:0,peer:null,target:0,tab:"range",mode:"screen",
  yaw:0,pitch:.15,zoom:1,hover:null,cover:false,hops:[],screenHits:[],spaceHits:[],redraw:false};
let centers=[],spatial=[],origin=[0,0,0],extent=1,drag=null;
const circle=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);};
const pad=n=>String(n).padStart(4,"0");
const f6=n=>Number(n).toLocaleString("en-US",{maximumFractionDigits:6});
const normal=p=>{const d=Math.hypot(...p)||1;return p.map(x=>x/d);};
const home=()=>state.data.homes[state.home];
let travel=0, playing=false, timer=null;
function pulseState(){
  const p=home().range.pulses[state.target], t=p.send+(p.receive-p.send)*travel;
  const h=home().gravity.h;
  // Uniform motion along a comoving ray is linear in conformal time.
  const leg=(from,to)=>h ? Math.expm1(-h*(t-from))/Math.expm1(-h*(to-from)) : (t-from)/(to-from);
  if(travel<=0)return [0,"Pulse leaves"];
  if(travel>=1)return [0,"Echo is back"];
  if(t<p.arrive)return [leg(p.send,p.arrive),"On the way out"];
  if(t<=p.reply)return [1,"Waiting at the far home"];
  return [1-leg(p.reply,p.receive),"On the way back"];
}
function updateTravel(value){
  travel=Math.min(1,Math.max(0,value));byId("travel").value=Math.round(travel*1000);
  byId("phase").textContent=pulseState()[1];mark();
}
function stopTravel(reset=false){
  playing=false;if(timer!=null)cancelAnimationFrame(timer);timer=null;
  byId("replay").textContent="▷ Play the echo";
  if(reset){travel=0;byId("travel").value=0;byId("phase").textContent="Pulse leaves";}
}
function replay(){
  if(!state.data||state.tab!=="range")return;
  if(playing){stopTravel();return;}
  if(state.mode!=="reconstruction")setMode("reconstruction");
  if(travel===1)updateTravel(0);
  playing=true;byId("replay").textContent="Ⅱ Pause the echo";
  const start=performance.now()-4800*travel;
  function advance(now){
    if(!playing)return;updateTravel((now-start)/4800);
    if(travel>=1){stopTravel();return;}timer=requestAnimationFrame(advance);
  }
  timer=requestAnimationFrame(advance);
}
byId("replay").onclick=replay;
byId("travel").oninput=e=>{
  if(!state.data)return;stopTravel();if(state.mode!=="reconstruction")setMode("reconstruction");
  updateTravel(Number(e.target.value)/1000);
};
function mark(){
  if(state.redraw)return;
  state.redraw=true;requestAnimationFrame(()=>{state.redraw=false;draw();});
}
function aimAt(id){
  if(!state.data)return;
  const pos=state.mode==="screen"?centers[id]:spatial[id].map((x,i)=>x-origin[i]);
  const direction=normal(pos||centers[id]);
  state.yaw=Math.atan2(direction[1],direction[0])+.26;
  state.pitch=Math.max(-1.4,Math.min(1.4,Math.asin(direction[2]||0)-.17));
  state.zoom=1;mark();
}
function resetView(){aimAt(state.home);}
byId("peer-locator").onclick=()=>{if(state.peer!=null)aimAt(state.peer);};
function camera(){
  const y=state.yaw,p=state.pitch,sy=Math.sin(y),cy=Math.cos(y),sp=Math.sin(p),cp=Math.cos(p);
  return ([x,b,z])=>[-sy*x+cy*b,-sp*cy*x-sp*sy*b+cp*z,cp*cy*x+cp*sy*b+sp*z];
}
function draw(){
  if(!state.data)return;
  const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
  const w=rect.width,h=rect.height,dpr=Math.min(window.devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const cx=w/2,cy=h/2,base=Math.min(h*.424,w*.393),size=base*state.zoom;
  const glow=ctx.createRadialGradient(cx,cy,base*.25,cx,cy,base*1.8);
  glow.addColorStop(0,"#2a3e38");glow.addColorStop(1,"#101e20");ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  ctx.fillStyle="#5470644d";for(let x=13;x<w;x+=24)for(let y=12;y<h;y+=24)ctx.fillRect(x,y,1,1);
  const rotate=camera();
  const project=p=>{const q=rotate(p);return [cx+q[0]*size,cy-q[1]*size,q[2]];};
  state.screenHits=[];state.spaceHits=[];
  if(state.mode==="screen"){
    const pts=state.data.vertices.map(project),views=centers.map(rotate);
    const ids=state.data.homes.map(x=>x.id).filter(i=>views[i][2]>-.13).sort((a,b)=>views[a][2]-views[b][2]);
    ctx.lineWidth=Math.max(.5,Math.min(1.5,size/380));ctx.lineJoin="round";
    for(const i of ids){
      const verts=state.data.homes[i].face.map(j=>pts[j]),v=views[i];
      const reached=state.cover && state.hops[i]<Number(byId("edition").value);
      const light=Math.max(0,v[0]*-.5+v[1]*.66+v[2]*.56),value=16+light*79+Math.max(0,v[2])*9;
      ctx.fillStyle=i===state.home?"#9ee5bf":i===state.peer&&!state.cover?"#f2ad71":reached?"#689e89":i===state.hover?"#92a99a":
        ("rgb("+[value*.75+6,value*.83+24,value*.70+24].map(Math.round).join(",")+")");
      ctx.strokeStyle=i===state.home?"#d5ffe7":i===state.peer&&!state.cover?"#ffe1bf":"rgba(135,163,142,.58)";
      ctx.beginPath();ctx.moveTo(verts[0][0],verts[0][1]);ctx.lineTo(verts[1][0],verts[1][1]);ctx.lineTo(verts[2][0],verts[2][1]);ctx.closePath();ctx.fill();ctx.stroke();
      if(v[2]>0)state.screenHits.push([i,verts]);
    }
    ctx.lineWidth=.75;ctx.strokeStyle="#63746b70";circle(cx,cy,size+8);ctx.stroke();
    for(let deg=0;deg<360;deg+=10){
      const a=deg*Math.PI/180,r=size+8,edge=r+(deg%30===0?4:2);
      ctx.beginPath();ctx.moveTo(cx+r*Math.cos(a),cy+r*Math.sin(a));ctx.lineTo(cx+edge*Math.cos(a),cy+edge*Math.sin(a));ctx.stroke();
    }
    if(state.peer!=null)byId("peer-label").textContent=peerName()+(views[state.peer][2]<=.04?" · on the far side":"");
    if(!state.cover&&state.peer!=null&&views[state.peer][2]>.04)labelPoint(project(centers[state.peer]),"P "+pad(state.peer),"#efac73",w,h,true);
    if(views[state.home][2]>.04)labelPoint(project(centers[state.home]),"H "+pad(state.home),"#a4e8c6",w,h,false);
  }else{
    if(state.peer!=null)byId("peer-label").textContent=peerName();
    const pts=spatial.map(p=>project(p.map((x,i)=>(x-origin[i])/extent)));
    const ids=pts.map((p,i)=>[i,p[2]]).sort((a,b)=>a[1]-b[1]);
    if(state.peer!=null){
      const a=pts[state.home],b=pts[state.peer];ctx.strokeStyle="#d2ac7d";ctx.setLineDash([4,4]);ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.setLineDash([]);
    }
    for(const [i,z] of ids){
      const [x,y]=pts[i],selected=i===state.home||i===state.peer;
      ctx.fillStyle=i===state.home?"#a4e8c6":i===state.peer?"#efac73":i===state.hover?"#e0f2e4":"rgba(158,192,169,"+(.25+Math.min(1,Math.max(0,(z+1)/2))*.65)+")";
      circle(x,y,selected?5:Math.min(3,1.5*state.zoom));ctx.fill();state.spaceHits.push([i,x,y]);
    }
    if(state.tab==="range"&&state.peer!=null&&travel>0){
      const pulse=home().range.pulses[state.target],a=pts[pulse.source],b=pts[pulse.mirror],f=pulseState()[0];
      const x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f;
      ctx.fillStyle="#fff1c64a";circle(x,y,9);ctx.fill();ctx.fillStyle="#fff7d6";circle(x,y,4);ctx.fill();
    }
    if(state.peer!=null)labelPoint(pts[state.peer],"P "+pad(state.peer),"#efac73",w,h,true);
    labelPoint(pts[state.home],"H "+pad(state.home),"#a4e8c6",w,h,false);
  }
  const ax=30,ay=h-27;
  for(const [dir,color,name] of [[[1,0,0],"#e9ab78","x"],[[0,1,0],"#9dceb5","y"],[[0,0,1],"#a4b8d3","z"]]){
    const q=rotate(dir),x=ax+q[0]*15,y=ay-q[1]*15;ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(x,y);ctx.stroke();
    ctx.fillStyle=color;ctx.font="9px monospace";ctx.fillText(name,x+1,y-2);
  }
}
function labelPoint(p,label,color,w,h,left){
  const [x,y]=p,lw=59,xx=Math.max(4,Math.min(w-lw-4,left?x-lw-16:x+14)),yy=Math.max(14,Math.min(h-13,y+(left?18:-18)));
  ctx.fillStyle=color;circle(x,y,2.7);ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=.8;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(left?xx+lw:xx,yy);ctx.stroke();
  ctx.fillStyle="#142626f0";ctx.fillRect(xx,yy-9,lw,18);ctx.strokeStyle="#607368";ctx.strokeRect(xx,yy-9,lw,18);
  ctx.fillStyle=color;ctx.font="10px monospace";ctx.fillText(label,xx+9,yy+3.5);
}
function hit(x,y){
  if(state.mode==="reconstruction"){
    let index=null,distance=10;
    for(const [i,px,py] of state.spaceHits){const d=Math.hypot(x-px,y-py);if(d<distance){distance=d;index=i;}}
    return index;
  }
  const cross=(a,b)=>(x-b[0])*(a[1]-b[1])-(a[0]-b[0])*(y-b[1]);
  for(let j=state.screenHits.length-1;j>=0;j--){
    const [id,t]=state.screenHits[j],a=cross(t[0],t[1]),b=cross(t[1],t[2]),c=cross(t[2],t[0]);
    if(!(a<0||b<0||c<0)||!(a>0||b>0||c>0))return id;
  }
  return null;
}
function zoom(scale){state.zoom=Math.max(.65,Math.min(4,state.zoom*scale));mark();}
function rotate(dx,dy){state.yaw-=dx*.009;state.pitch=Math.max(-1.54,Math.min(1.54,state.pitch+dy*.009));mark();}
canvas.addEventListener("pointerdown",e=>{
  if(drag||!state.data)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove",e=>{
  const r=canvas.getBoundingClientRect();
  if(drag?.id===e.pointerId){
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4)drag.moved=true;
    if(drag.moved)rotate(e.clientX-drag.x,e.clientY-drag.y);
    drag.x=e.clientX;drag.y=e.clientY;
  }else if(!drag&&e.pointerType==="mouse"){
    const next=hit(e.clientX-r.left,e.clientY-r.top);
    if(next!==state.hover){state.hover=next;canvas.title=next==null?"Drag to turn":"Open the notebook of home "+next;mark();}
  }
});
canvas.addEventListener("pointerup",e=>{
  if(drag?.id!==e.pointerId)return;
  if(!drag.moved){const r=canvas.getBoundingClientRect(),i=hit(e.clientX-r.left,e.clientY-r.top);if(i!=null)chooseHome(i,false);}
  drag=null;
});
canvas.addEventListener("pointercancel",()=>{drag=null;});
canvas.addEventListener("pointerleave",()=>{state.hover=null;mark();});
canvas.addEventListener("wheel",e=>{if(!state.data)return;e.preventDefault();zoom(Math.exp(-e.deltaY*.002));},{passive:false});
canvas.addEventListener("keydown",e=>{
  const delta={ArrowUp:[0,-14],ArrowDown:[0,14],ArrowLeft:[-14,0],ArrowRight:[14,0]};
  if(delta[e.key]){e.preventDefault();rotate(...delta[e.key]);}
  if(e.key==="+"||e.key==="=")zoom(1.15);
  if(e.key==="-")zoom(1/1.15);
  if(e.key==="Home"){e.preventDefault();resetView();}
});
byId("zoom-in").onclick=()=>zoom(1.18);byId("zoom-out").onclick=()=>zoom(1/1.18);byId("refocus").onclick=resetView;
new ResizeObserver(mark).observe(canvas);

function node(tag,cls,text){
  const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;
}
function line(label,value){
  const el=node("div","readout-line");el.append(node("span","",label),node("strong","",value));return el;
}
function metric(value,unit,caption){
  const el=node("div","metric");el.append(node("span","metric-value",value),node("span","metric-unit",unit),node("p","metric-caption",caption));return el;
}
function timeline(rows,precise){
  const list=node("ol","timeline");
  for(const [i,[action,h,page,stamp,isPeer]] of rows.entries()){
    const item=node("li",isPeer?"remote":""),title=node("span","",action);
    title.append(node("small","step-home","home "+h));
    const proper=node("code","stamp",f6(stamp));proper.title=precise?.[i] || String(stamp);
    item.append(node("i","point"),title,proper);list.append(item);
  }
  return list;
}
function partner(p){
  return p.source===state.home?p.mirror:p.source;
}
function peerName(){
  return state.tab==="field"?"P · other end of the pulse":"P · echo target";
}
const raised=s=>String(s).replace(/[-0-9]/g,c=>"⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]);
function distanceFromClocks(p,h){
  const turn=p.reply-p.arrive,total=p.receive-p.send;
  if(h===0)return (total-turn)/2;
  // Only within-clock differences enter the reciprocal de Sitter echo formula.
  const held=Math.exp(-h*turn);
  return held*(-Math.expm1(-h*(total-turn)))/(h*(1+held));
}
function rangeView(container){
  const r=home().range,pulses=r.pulses,p=pulses[state.target];
  if(!p){container.append(node("p","note","No echo delivered to this home."));state.peer=null;return;}
  state.peer=partner(p);
  const test=pulses.find(q=>q.role==="held-out"),beacons=state.data.summary.anchors;
  container.append(node("p","lab-plain",test
    ?"Four echoes, to the beacon homes "+beacons.slice(0,-1).join(", ")+" and "+beacons.at(-1)+", place this home in space. That placement predicts its distance to a fifth home, number "+partner(test)+". The fifth echo was kept out of the placement, and it gives the same distance."
    :"This home is one of the four beacons. The other homes time echoes to it, and those echoes place them in space."));
  const form=node("div","row form-row"),sel=node("select","");
  sel.id="echo-select";const lab=node("label","","Echo");lab.htmlFor=sel.id;
  for(let i=0;i<pulses.length;i++){
    const q=pulses[i],opt=node("option","","Home "+q.source+" → "+q.mirror+" · "+(q.role==="held-out"?"the test echo":"used for placing"));
    opt.value=i;sel.append(opt);
  }
  sel.value=state.target;sel.onchange=()=>{stopTravel(true);state.target=Number(sel.value);renderReadings();};form.append(lab,sel);
  const header=node("div","receipt-head");header.append(node("h3","","The four clock readings"),node("span","","each home reads its own clock"));
  const err=Number(p.error),[digits,power]=Math.abs(err).toExponential(2).split("e"),held=p.role==="held-out";
  const rate=home().gravity.h,half=(p.receive-p.send-(p.reply-p.arrive))/2;
  const details=node("details","more");
  details.append(node("summary","","More about this echo"));
  details.append(node("p","note","Two details of this echo: how long the far home waited before it replied, and on which notebook page each of the four readings was written."),line("Wait at the far home before the reply",f6(p.turnaround)),line("Distance if the wait is ignored",f6(p.naive)),line("Name of this echo",p.id),line("Notebook pages of the four readings",[p.sendPage,p.arrivePage,p.replyPage,p.receivePage].join(", ")));
  container.append(form,metric(f6(distanceFromClocks(p,rate)),"length units","Distance between the two homes when the pulse left, worked out from the four clock readings below"),
    line(held?"Predicted without this echo":"Distance in the placement",f6(p.predicted)),line("Difference",err===0?"exactly 0":digits+" × 10"+raised(Number(power))+", zero for the first "+(-Number(power)-1)+" decimal places"),
    node("p","note",held?"Prediction and echo agree. The match is this exact because the clocks and the mirrors are ideal ones from the kit, and so is the Einstein model with growing distances that we used to prepare the signals. What the test shows is that four echoes are enough to place a home.":"This echo was used for the placement, so the agreement is expected. Choose the test echo to see the check."),
    header,
    timeline([["Pulse leaves",p.source,p.sendPage,p.send,false],["Pulse arrives",p.mirror,p.arrivePage,p.arrive,true],["Reply leaves",p.mirror,p.replyPage,p.reply,true],["Echo is back",p.source,p.receivePage,p.receive,false]],p.clockText),
    node("p","note","Two of these four readings were taken at the other home. The sharing rule carried them here, one home per page. This home holds the whole echo by page "+(p.source===state.home?p.receivePage:p.mirrorCopyPage)+" and has placed itself in space by page "+home().range.readyPage+"."));
  if(rate)container.append(line("Half the round trip, wait removed",f6(half)),node("p","note","Light covers one length unit per clock unit. In a space that stood still, half the round trip would be the distance. In the Einstein model we used to prepare the signals, the distances grow while the pulse travels, so in that model the distance at the start was shorter."));
  container.append(details);
}
function fieldView(container){
  const f=home().field;state.peer=f.source===state.home?f.receiver:f.source;
  const sign=n=>Number(n)>0?"+1":"−1";
  container.append(node("p","lab-plain","One light pulse arrives here with a tag that names its sender. This home reads two things off it: how far its frequency dropped on the way, and which way the light wiggles."),
    metric(f6(f.frequencyRatio),"received ÷ sent","Frequency on arrival divided by the frequency at the sender"),
    line("Sent by","Home "+f.source),line("Received by","Home "+f.receiver),
    line("Wiggle direction, first reading",sign(f.firstSign)),line("Filter setting for the second reading",f.setting==="repeat"?"the same again":String(f.setting)),line("Wiggle direction, second reading",sign(f.repeatSign)),line("Name of the pulse",f.packet),line("Notebook pages of sending and the two readings",[f.emissionVersion,f.arrivalVersion,f.continuationVersion].join(", ")),
    node("p","note","A ratio below 1 means the waves arrived stretched: space grew while the pulse was on its way. The wiggle direction is the light’s polarization, read as +1 or −1. Asking again with the same filter setting gives the same answer. The ideal light pulse and the instruments are part of the kit."));
}
function gravityView(container){
  const g=home().gravity;state.peer=null;
  container.append(node("p","lab-plain","Two beads float freely next to this home. The home measures the gap between them three times and reads its clock in between. The gap keeps growing, and from that the home works out how fast space grows here."),
    metric(f6(g.h),"per clock unit","Growth rate of space, worked out from the drifting beads"),
    line("Gap at the first reading",f6(g.firstLength)),line("Gap at the second reading",f6(g.secondLength)),line("Gap at the third reading",f6(g.thirdLength)),
    line("Clock time from reading 1 to 2",f6(g.firstGap)),line("Clock time from reading 2 to 3",f6(g.secondGap)),line("Pull that drives the beads apart (tidal eigenvalue)",f6(g.tidal)),line("Curvature of spacetime (Ricci scalar)",f6(g.ricci)),
    node("p","note","Every home in this run reads the same numbers here. The beads, the clock and the steady growth of empty space are ideal ones from the kit."));
}
function renderReadings(){
  if(!state.data)return;
  byId("replay-strip").hidden=state.tab!=="range";
  const container=byId("readings");container.replaceChildren();
  for(const button of document.querySelectorAll("[data-tab]"))button.setAttribute("aria-pressed",button.dataset.tab===state.tab);
  if(state.tab==="range")rangeView(container);else if(state.tab==="field")fieldView(container);else gravityView(container);
  byId("peer-locator").hidden=state.peer==null;
  byId("peer-label").textContent=peerName();
  mark();
}
function chooseHome(id,focus=true){
  if(!state.data||!Number.isInteger(id)||id<0||id>=state.data.homeCount)return;
  stopTravel(true);state.home=id;state.hover=null;
  // Preceding pages move one native edge per publication edition.
  state.hops=Array(state.data.homeCount).fill(-1);
  const queue=[id];state.hops[id]=0;
  for(let head=0;head<queue.length;head++){
    const current=queue[head];
    for(const next of state.data.homes[current].neighbors)if(state.hops[next]===-1){state.hops[next]=state.hops[current]+1;queue.push(next);}
  }state.target=Math.max(0,home().range.pulses.findIndex(p=>p.role==="held-out"));
  byId("home-title").textContent="Home "+pad(id);byId("home-input").value=id;renderReadings();
  renderLabs();
  if(focus)resetView();
}
for(const button of document.querySelectorAll("[data-tab]"))button.onclick=()=>{stopTravel(true);state.cover=false;state.tab=button.dataset.tab;renderReadings();showCoverage();};
byId("home-form").onsubmit=e=>{e.preventDefault();chooseHome(byId("home-input").valueAsNumber);};
function setMode(mode){
  if(!state.data)return;
  if(mode==="screen")stopTravel(true);
  if(mode==="reconstruction"&&state.cover){state.cover=false;showCoverage();}
  state.mode=mode;state.hover=null;byId("surface-mode").setAttribute("aria-pressed",mode==="screen");
  byId("space-mode").setAttribute("aria-pressed",mode==="reconstruction");
  byId("scene-title").textContent=mode==="screen"?"Holographic screen: one cell on every triangle":"Reconstruction: homes placed by their echoes";
  canvas.setAttribute("aria-label",mode==="screen"?"Rotatable OPH holographic screen, one triangle per home.":"Rotatable positions reconstructed from light returns.");
  resetView();
}
byId("surface-mode").onclick=()=>setMode("screen");byId("space-mode").onclick=()=>setMode("reconstruction");
function init(data){
  if(!Array.isArray(data.vertices)||!Array.isArray(data.homes)||data.homes.length!==data.homeCount)throw Error("Invalid sphere export");
  state.data=data;if(data.volume)data.recoveredVolume=reconstructVolume(data.volume,data.homes[0].gravity.h);centers=data.homes.map(h=>normal(h.face.reduce((sum,v)=>sum.map((x,i)=>x+data.vertices[v][i]),[0,0,0])));
  spatial=data.homes.map(h=>h.position);
  origin=[0,1,2].map(i=>(Math.min(...spatial.map(p=>p[i]))+Math.max(...spatial.map(p=>p[i])))/2);
  extent=Math.max(...spatial.map(p=>Math.hypot(...p.map((x,i)=>x-origin[i]))))||1;
  byId("run-label").textContent="Level "+data.level+" · "+data.homeCount.toLocaleString("en-US")+" homes";
  byId("home-input").max=data.homeCount-1;byId("scene-status").textContent="";
  const s=data.summary;
  byId("method-clock").textContent="Subtract send from return on the source clock and arrival from reply on the reflector clock. These two durations give the emission-epoch range in the calibrated reciprocal de Sitter model. Each clock may choose its own zero.";
  byId("method-check").textContent=s.fitCount.toLocaleString("en-US")+" fit echoes replace the opening distance survey. Four beacon ranges locate each ordinary home. "+s.heldOutCount.toLocaleString("en-US")+" held-out returns test its distance to a fifth beacon, with a tolerance of "+Number(s.tolerance).toExponential(0)+" length units.";
  byId("method-scope").textContent="Level "+data.level+" supplies the triangular holographic screen. The recovered positions describe an ideal comoving array with direct optical links, calibrated clocks and a supplied de Sitter background.";
  chooseHome(0);
}
async function start(){
  try{
    if(window.OPH_LEVEL3)init(window.OPH_LEVEL3);
    else{const r=await fetch("data/level3.json");if(!r.ok)throw Error("No sphere records");const d=await r.json();byId("source-link").href="data/level3.json";init(d);}
  }catch(err){byId("scene-status").textContent="Sphere records could not be loaded.";byId("readings").textContent="Open this page alongside the exported data/level3.js file.";byId("run-label").textContent="Records unavailable";console.error(err);}
}

let hilbertStage=0,leftState=2,rightState=3;
function exactComplex(z){
  if(!z.im)return String(z.reExact);
  const imaginary=String(z.imExact).replace("-","").replace(/^1$/,"");
  if(!z.re)return (z.im<0?"−":"")+imaginary+"i";
  return z.reExact+(z.im<0?" − ":" + ")+imaginary+"i";
}
function bar(title,count,total){
  const row=node("div","bar-row",title),value=node("span","",count+" / "+total),track=node("div","bar-track"),ink=node("i","");
  ink.style.width=100*count/total+"%";track.append(ink);row.append(value,track);return row;
}
function fraction(n,d){
  function gcd(a,b){while(b){const r=a%b;a=b;b=r;}return a;}
  const g=gcd(Math.abs(n),d);return d===g?String(n/g):String(n/g)+"/"+String(d/g);
}
function localQuantum(archive,id){
  // Read the selected home's addressed outcome masks, counting each fresh exposure once.
  const masks=archive.brightMasks[archive.bookClass[id]];
  const counts=masks.map(mask=>{
    let value=BigInt("0x"+mask),bright=0;
    while(value){value&=value-1n;bright++;}return bright;
  });
  const grams=[],arms=[];
  for(let i=0;i<4;i++){
    const row=[],probes=[];
    for(let j=0;j<4;j++){
      const index=2*(4*i+j),r=counts[index]-25,m=counts[index+1]-25;
      row.push({r,m,re:r/25,im:m/25,reExact:fraction(r,25),imExact:fraction(m,25)});
      probes.push({zero:{bright:counts[index],total:50},quarter:{bright:counts[index+1],total:50}});
    }
    grams.push(row);arms.push(probes);
  }
  if(grams[0][0].r!==25||grams[1][1].r!==25||grams[0][1].r||grams[0][1].m)throw Error("Invalid basis on home "+id);
  const coords={};
  for(let j=0;j<4;j++)coords[archive.states[j]]=[grams[0][j],grams[1][j]];
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    let real=0,imag=0;
    for(let k=0;k<2;k++){
      const a=grams[k][i],b=grams[k][j];real+=a.r*b.r+a.m*b.m;imag+=a.r*b.m-a.m*b.r;
    }
    if(real!==25*grams[i][j].r||imag!==25*grams[i][j].m)throw Error("Two-component reconstruction fails on home "+id);
  }
  const z=grams[2][3],forecastNumerator=125+3*z.r+4*z.m;
  if(forecastNumerator!==2*counts[32])throw Error("Reserved phase mismatch on home "+id);
  return {...archive,gram:grams,phaseCounts:arms,coordinates:coords,rank:2,kernelDimension:2,
    heldOut:{...archive.heldOut,forecast:fraction(forecastNumerator,250),bright:counts[32]}};
}
function renderHilbert(){
  const data=window.OPH_HILBERT?localQuantum(window.OPH_HILBERT,state.home):null,controls=byId("hilbert-controls"),figure=byId("gram-figure"),readout=byId("hilbert-readout");
  if(!data){readout.textContent="The phase-sensitive experiment has no loaded records.";return;}
  controls.replaceChildren();figure.replaceChildren();readout.replaceChildren();
  const tabs=node("div","hilbert-tabs");
  ["1 · Counts","2 · Gram","3 · Span","4 · Test"].forEach((s,i)=>{
    const b=node("button","",s);b.type="button";b.setAttribute("aria-pressed",i===hilbertStage);
    b.onclick=()=>{hilbertStage=i;renderHilbert();};tabs.append(b);
  });
  controls.append(tabs);
  const labels=data.states,peer=data.peers[state.home],arm=data.phaseCounts[leftState][rightState],z=data.gram[leftState][rightState];
  byId("hilbert-intro").textContent="Home "+state.home+" reads results written by home "+peer+" on page 2 and confirmed on page 3. Compare the phase settings for one pair of prepared light states.";
  if(hilbertStage===0){
    const scene=node("div","quant-figure");
    for(const [name,idx] of [["Left",leftState],["Right",rightState]]){
      const label=node("label","",name),sel=node("select","");sel.setAttribute("aria-label",name+" optical preparation");
      labels.forEach((value,i)=>{const opt=node("option","",value);opt.value=i;sel.append(opt);});sel.value=idx;
      sel.onchange=()=>{if(name==="Left")leftState=Number(sel.value);else rightState=Number(sel.value);renderHilbert();};
      label.append(sel);scene.append(label);
    }
    scene.append(bar("Zero phase · bright",arm.zero.bright,arm.zero.total),bar("Quarter turn · bright",arm.quarter.bright,arm.quarter.total));figure.append(scene);
    readout.append(line("Real part from 2p₀ − 1",z.reExact),line("Imaginary part from 2pπ/₂ − 1",z.imExact),node("p","note","Each count comes from fresh exposures with the same calibrated two-arm comparator. A shared copy preserves the original count."));
  }else if(hilbertStage===1){
    const grid=node("div","gram-grid");grid.append(node("span","","G"));for(const name of labels)grid.append(node("span","",name));
    for(let i=0;i<labels.length;i++){grid.append(node("span","",labels[i]));
      for(let j=0;j<labels.length;j++){const b=node("button","",exactComplex(data.gram[i][j]));b.type="button";
        b.setAttribute("aria-label","Inner product "+labels[i]+" with "+labels[j]);b.setAttribute("aria-pressed",i===leftState&&j===rightState);
        b.onclick=()=>{leftState=i;rightState=j;renderHilbert();};grid.append(b);}
    }
    figure.append(grid);readout.append(line("Selected overlap ⟨"+labels[leftState]+"|"+labels[rightState]+"⟩",exactComplex(z)),line("Zero / quarter bright",arm.zero.bright+" / "+arm.quarter.bright+" of "+arm.zero.total+" each"),node("p","note","Each cell pairs two phase counts. Exchanging its row and column conjugates the measured inner product."));
  }else if(hilbertStage===2){
    const scene=node("div","quant-figure"),header=node("div","coord-row");for(const txt of ["State","⟨H|state⟩","⟨V|state⟩"])header.append(node("span","",txt));scene.append(header);
    for(const l of labels){const row=node("div","coord-row");row.append(node("span","",l));for(const c of data.coordinates[l])row.append(node("span","",exactComplex(c)));scene.append(row);}
    figure.append(scene);readout.append(line("Independent directions · rank G",data.rank),line("Zero-norm combinations",data.kernelDimension),
      node("p","note","Project onto the measured H,V basis. Its two amplitude coordinates reproduce every inner product. Quotienting the formal four-dimensional span by the null space gives a two-dimensional complex Hilbert space for this menu."));
  }else{
    const scene=node("div","quant-figure"),held=data.heldOut,rival=data.conjugateControl;
    scene.append(bar("Reserved M,Q arm · bright",held.bright,held.total),bar("Conjugate control · bright",rival.bright,rival.total));figure.append(scene);
    readout.append(line("Reserved phase (cos φ, sin φ)","("+held.cos+", "+held.sin+")"),line("Forecast from G",held.forecast),line("Conjugate rival forecast",rival.forecast),
      node("p","note","The decoder fixes G before asking the reserved setting. Conjugating the preparations preserves all zero-phase counts. The signed quarter-turn counts separate that rival."));
  }
}
function renderLaw(){
  const data=window.OPH_SETTLEMENT;if(!data){byId("law-step-note").textContent="Publication records are unavailable.";return;}
  const record=data.perHome[state.home],slider=byId("edition");slider.max=record.known.length;
  const v=Math.max(1,Math.min(record.known.length,Number(slider.value)));byId("edition-label").textContent=v+" / "+record.known.length;
  const picker=byId("law-steps");picker.replaceChildren();
  for(const [name,k] of [["Opening",1],["First comparison",2],["Complete",record.completeEdition]]){
    const button=node("button","");button.type="button";button.append(node("span","","Edition "+k),document.createTextNode(name));
    button.setAttribute("aria-pressed",k===v);button.onclick=()=>{slider.value=k;renderLaw();};picker.append(button);
  }
  byId("native-standing").textContent=data.serviceCount.toLocaleString("en-US")+" side repairs produce a unique set of provenance-preserving pages for the fixed account. The complete sphere reaches quiescence at edition "+data.editionCount+". Forward and reversed service priorities agree.";
  byId("law-step-home").textContent="Home "+state.home+" · publication edition "+v;
  byId("law-step-title").textContent=record.known[v-1].toLocaleString("en-US")+" of "+data.homeCount.toLocaleString("en-US")+" source dossiers";
  byId("law-step-note").textContent=v===1?"The opening contains this observer’s dossier.":v>=record.completeEdition?"All source dossiers have reached this observer. Copies with the same original address count once.":"Seal one union of the preceding local page and the preceding pages received from all three neighbours.";
  byId("law-step-stamp").textContent="Neighbours H"+record.parents.join(" · H")+". H"+data.reservedAuthor+"’s original dossier first arrives at edition "+record.reservedSealEdition+". Editions count comparisons, not elapsed time.";
  showCoverage();
}
function showCoverage(){
  const strip=byId("coverage-strip");strip.hidden=!state.cover;
  byId("replay-strip").hidden=state.cover||state.tab!=="range";
  byId("peer-locator").hidden=state.peer==null||state.cover;
  if(state.cover){
    const v=Number(byId("edition").value), count=state.hops.reduce((n,d)=>n+(d<v),0);
    if(count!==window.OPH_SETTLEMENT.perHome[state.home].known[v-1])throw Error("Local propagation disagrees with native receipt count");
    byId("coverage-label").textContent="Teal · "+count.toLocaleString("en-US")+" dossiers at edition "+v+" ↘";
  }
  mark();
}
byId("map-edition").onclick=()=>{if(!window.OPH_SETTLEMENT)return;setMode("screen");state.cover=true;showCoverage();location.hash="instrument";};
byId("clear-coverage").onclick=()=>{state.cover=false;showCoverage();};
byId("edition").oninput=renderLaw;
function reconstructVolume(archive,h){
  const epochs=archive.epochs.map(e=>{
    const ranges=e.ranges.map(r=>{
      const measured=distanceFromClocks(r,h);
      if(Math.abs(measured-r.measured)>2e-12)throw Error("Clock calculation differs from the archived edge");
      return {...r,measured};
    });
    function distance(i,j){
      const a=archive.anchors[i],b=archive.anchors[j];
      return ranges.find(r=>(r.source===a&&r.mirror===b)||(r.source===b&&r.mirror===a)).measured;
    }
    const d01=distance(0,1),d02=distance(0,2),d03=distance(0,3);
    const x2=(d01*d01+d02*d02-distance(1,2)**2)/(2*d01),y2=Math.sqrt(d02*d02-x2*x2);
    const x3=(d01*d01+d03*d03-distance(1,3)**2)/(2*d01);
    const y3=((d02*d02+d03*d03-distance(2,3)**2)/2-x2*x3)/y2;
    const z3=Math.sqrt(d03*d03-x3*x3-y3*y3),volume=d01*y2*z3/6;
    if(!Number.isFinite(volume)||Math.abs(volume-e.volume)>2e-12)throw Error("Tetrahedron differs from the archived reconstruction");
    return {...e,ranges,volume,vertices:[[0,0,0],[d01,0,0],[x2,y2,0],[x3,y3,z3]]};
  });
  return {...archive,epochs:epochs.map(e=>({...e,volumeRatio:e.volume/epochs[0].volume}))};
}
function volumePicture(series,index){
  const c=byId("volume-canvas"),g=c.getContext("2d"),rect=c.getBoundingClientRect(),w=rect.width,h=rect.height;
  if(!w||!h)return;
  const dpr=Math.min(2,window.devicePixelRatio||1);c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);g.setTransform(dpr,0,0,dpr,0,0);
  const project=p=>[p[0]*.80+p[1]*-.58,p[0]*.3+p[1]*.42-p[2]*.84];
  const all=series.epochs.flatMap(e=>e.vertices.map(project));
  const xmin=Math.min(...all.map(p=>p[0])),xmax=Math.max(...all.map(p=>p[0])),ymin=Math.min(...all.map(p=>p[1])),ymax=Math.max(...all.map(p=>p[1]));
  const size=Math.min((w-90)/(xmax-xmin||1),(h-55)/(ymax-ymin||1));const tx=p=>[w/2+(p[0]-(xmin+xmax)/2)*size,h/2+(p[1]-(ymin+ymax)/2)*size+7];
  function lines(vertices,reference){
    const pts=vertices.map(p=>tx(project(p)));g.lineWidth=reference?1:1.3;g.strokeStyle=reference?"#efb580":"#a7ddbe";g.setLineDash(reference?[3,3]:[]);
    if(!reference){
      for(const face of [[0,1,2],[0,2,3],[1,2,3]]){
        g.beginPath();g.moveTo(...pts[face[0]]);g.lineTo(...pts[face[1]]);g.lineTo(...pts[face[2]]);g.closePath();g.fillStyle="#95c49a20";g.fill();
      }
    }
    for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){g.beginPath();g.moveTo(...pts[i]);g.lineTo(...pts[j]);g.stroke();}
    if(!reference){g.font="10px monospace";g.fillStyle="#dbe9d8";
      pts.forEach(([x,y],i)=>{g.beginPath();g.arc(x,y,2.6,0,2*Math.PI);g.fill();g.fillText("H"+series.anchors[i],x+4,y-4);});}
  }
  lines(series.epochs[index].vertices,false);lines(series.epochs[0].vertices,true);
}
function renderVolume(){
  const series=state.data?.recoveredVolume,readout=byId("volume-readout"),slider=byId("epoch");
  if(!series?.epochs?.length){readout.textContent="Volume records are unavailable.";return;}
  slider.max=series.epochs.length-1;const i=Number(slider.value),v=series.epochs[i];
  byId("epoch-label").textContent=(i+1)+" / "+series.epochs.length;volumePicture(series,i);
  readout.replaceChildren(metric(Number(v.volume).toPrecision(7),"length units³","Physical volume of these four beacons at emission"),
    line("Local launch proper time τ",f6(v.tau)),line("Receipt at home "+state.home,"page "+home().range.volumePages[i]),
    line("Measured / first volume",f6(v.volumeRatio)+"×"),line("Predicted / first volume",f6(v.predictedRatio)+"×"),line("Flat control / first volume",f6(v.flatRatio)+"×"));
  const edges=byId("edges");edges.replaceChildren();
  for(const r of v.ranges)edges.append(line("H"+r.source+" → H"+r.mirror,f6(r.measured)));
}
byId("epoch").oninput=renderVolume;
new ResizeObserver(()=>{if(state.data?.recoveredVolume)volumePicture(state.data.recoveredVolume,Number(byId("epoch").value));}).observe(byId("volume-canvas"));
function renderLabs(){renderLaw();renderHilbert();renderVolume();}
start();
