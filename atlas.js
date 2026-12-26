import {globe} from "./globe.js"
import {localLink,findings,methods} from "./text.js"
import {survey} from "./survey.js"
const $=id=>document.getElementById(id)
const curved=document.body.dataset.view==="3d"
const fmt=n=>n.toLocaleString("en-US")
const seeds=[321,881,20261224]
const options=(values,name)=>values.map(v=>`<option value="${v}">${name}${v}</option>`).join("")
const read=async file=>{
  const res=await fetch("data/"+file+".json")
  if(!res.ok)throw Error(file)
  return res.json()
}
const modes={
  wind:["Windings","winding tracks","Select a loop on the sphere to compare seeds."],
  pair:["Opposite pairs","pair tracks","Adjacent loops retain opposite signs. A loop may belong to several pairs."],
  peak:["Scalar peaks","fixed peak tracks","A positive high or negative low stays at the same receiver for consecutive readings."],
  move:["Moving peaks","peak segments","Unique matches at the same home or one contact away, including singletons."],
  zero:["Rank-3 zeros","rank-3 zeros","Only v5 has hits in these journals."]
}
const examples={
  wind:[3,321,7,[101,103,102,108,111,109]],
  pair:[2,321,5,[8,88,91,89,10,11],[89,91,90,93,95,94]],
  peak:[3,881,32,1020],move:[3,321,4],zero:[3,321,5,386]
}
function barChart(bins){
  const max=Math.max(...bins)
  return bins.map((v,i)=>`<div class="bar"><label>${i+1}</label>
      <div class="track">${v?`<div style="width:${100*Math.sqrt(v/max)}%"></div>`:""}</div><span>${fmt(v)}</span></div>`).join("")
}
async function start(){
  const [surface,scalar,motion,events,space]=await Promise.all(["surface","scalar","motion","hits","curved"].map(read))
  const tracks=curved?[]:(await read("recurrence")).tracks
  const hits=events.hits
  const runs=surface.runs.map(r=>{
    const same=x=>x.level===r.level&&x.seed===r.seed
    return {...r,s:scalar.runs.find(same),m:motion.runs.find(same),hits:hits.filter(same),events:space.levels.find(a=>a.level===r.level).delivery_events}
  })
  const tab=curved?["Samples","Hits","Longest","After v5"]:["Windings","Pairs","Fixed peaks","Unique path¹","Single core"]
  $("app").innerHTML=`<section class="deck" id="explore" aria-label="Record explorer">
    <div class="panel map"><div class="eyebrow" style="margin-bottom:10px">L0–L3 · all homes</div>
      <div class="toolbar"><div>
      <select id="level" aria-label="Sphere level">${options([0,1,2,3],"L")}</select>
      <select id="seed" aria-label="Seed">${options(seeds,"Seed ")}</select></div>
      ${curved?'<span class="tag">Receiver map</span>':`<select id="mode" aria-label="Detector">${Object.keys(modes).filter(k=>k!=="zero").map(k=>`<option value="${k}">${modes[k][0]}</option>`).join("")}</select>`}</div>
      <div class="stage"><canvas tabindex="0" aria-label="Receiver chart. Drag or use arrow keys to rotate."></canvas><div id="note" class="note"></div><div class="tip" hidden id="tip"></div></div>
      <div id="key" class="key"></div>
      <div class="seek">
        <button id="play" aria-label="Play records">▶</button>
        <button id="back" aria-label="Previous record">−</button>
        <input type="range" id="v" aria-label="Local journal version" min="4" max="51" value="7">
        <button id="next" aria-label="Next record">+</button>
        <output for="v" id="version" class="version"></output>
      </div>
      <div class="tiny" id="witness" aria-live="polite"></div>
    </div>
    <aside class="panel spectrum" aria-label="Consecutive records">
      <div class="row"><div class="tag">L0–L3 · Persistence</div><select aria-label="Histogram scope" id="scope"><option value="all">All 12 cases</option><option value="one">Selected case</option></select></div>
      <div><span class="count" id="total"></span><span class="dim" id="unit"></span></div>
      <div class="bars"><div class="row tiny"><span>Consecutive readings</span><span>Count · square-root scale</span></div><div id="bars"></div></div>
      <div id="compare" hidden>
        <div class="row"><label class="tag" for="loop">${curved?"Hits by seed":"Winding by seed"}</label>
        ${curved?'<span id="atLevel" class="tiny"></span>':'<label class="tiny">Loop <input type="number" id="loop" min="0" aria-label="Loop index"></label>'}</div>
        <div id="seeds"></div>
      </div>
      <p id="meaning"></p>
    </aside>
  </section>
  <section class="small" aria-label="Complete journal comparisons">
  ${findings(curved,hits)}
  <details><summary>Compare 12 runs · L0–L3</summary><div class="tablebox"><table aria-label="Full-journal cases">
  <thead><tr><th>Run</th><th>Homes</th><th>Last v²</th>${tab.map(t=>`<th>${t}</th>`).join("")}</tr></thead>
  <tbody>${runs.map((r,i)=>`<tr id="r${i}"><td><button data-run="${i}">L${r.level} · ${r.seed} →</button></td><td>${fmt(r.homes)}</td><td>${r.last}</td>${(curved?[r.events,r.hits.length,+!!r.hits.length,r.events-2*r.homes]:[r.tracks,r.pairs,r.s.tracks,r.m.isolated.length,tracks.filter(t=>t.level===r.level&&t.seed===r.seed&&t.one).length]).map(v=>`<td>${fmt(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
  <p>${curved?"“After v5” counts the records checked against the pooled forecast.":"Of 371 stretches with a protected boundary, 189 have one core at every reading for every tested triangulation. ¹ Longest path of uniquely matched peaks, in readings."} ² Latest recorded version in that sphere. Some receivers stop earlier.</p></details>
  </section>
  ${curved?'<section class="block panel" id="early" aria-label="Early receiver reconstruction"></section>':""}
  <section class="block panel survey" id="large"><p>Loading L4–L12 and Level 202…</p></section><section class="block" id="tests"></section>${methods()}`
  survey(read).catch(err=>{console.error(err);$("large").innerHTML='<p>Could not load the large runs. <a href="data/survey.json">Download the results.</a></p>'})
  const draw=globe(document.querySelector("canvas"),$("tip"),id=>selectLoop(id,false))
  let mode=curved?"zero":"wind",run,map,version,focus=[],timer,seq=0
  const cache=new Map()
  function fetchMap(level,seed){
    const key=`map-L${level}-${seed}`
    if(!cache.has(key))cache.set(key,read(key).catch(error=>{cache.delete(key);throw error}))
    return cache.get(key)
  }
  let maps=[],windowStart
  function selectLoop(id,centre){
    if(mode!=="wind")return
    stop()
    if(Number.isInteger(id)&&id>=0&&id<map.rings.length)focus=[id]
    show(version,centre)
  }
  if(!curved)$("loop").onchange=e=>selectLoop(e.target.valueAsNumber,true)
  function compare(){
    $("compare").hidden=!curved&&mode!=="wind"
    if($("compare").hidden)return
    const [id]=focus
    if(curved)$("atLevel").textContent=`L${run.level} · all homes`
    else{
      $("loop").max=map.rings.length-1
      $("loop").value=id
    }
    const active=document.activeElement?.closest("#seeds button")?.dataset
    if(!windowStart||version<windowStart||version>=windowStart+6){
      windowStart=Math.max(4,Math.min(version-1,run.last-5))
    }
    const vs=Array.from({length:6},(_,i)=>windowStart+i)
    const level=run.level
    $("seeds").innerHTML='<span>Seed</span>'+vs.map(v=>`<span>v${v}</span>`).join("")+
      seeds.map((s,i)=>{
        const other=runs.find(r=>r.level===level&&r.seed===s)
        return `<span class="${s===run.seed?"current":""}">${s}</span>`+vs.map(v=>{
          const n=curved?other.hits.filter(h=>h.version===v).length:maps[i].w[id][v-4]
          const value=n==null?"–":n===127?"?":n>0&&!curved?"+"+n:String(n).replace("-","−")
          const cls=n===127?"unknown":n>0?curved?"gold":"pos":n<0?"neg":""
          const meaning=n==null?"ended":n===127?"unresolved":curved?n+" hits":"winding "+n
          return `<button class="${cls}" data-seed="${s}" data-v="${v}" aria-label="Seed ${s}, v${v}, ${meaning}" aria-pressed="${s===run.seed&&v===version}">${value}</button>`
        }).join("")
      }).join("")
    if(active)$("seeds").querySelector(`[data-seed="${active.seed}"][data-v="${active.v}"]`)?.focus({preventScroll:true})
  }
  $("seeds").onclick=e=>{
    const {seed,v}=e.target.dataset
    if(seed)load(run.level,+seed,mode,+v,curved?undefined:focus[0],true)
  }
  function histogram(){
    const set=$("scope").value==="all"?runs:[run]
    const bins=Array(mode==="move"?8:mode==="pair"?4:5).fill(0)
    for(const r of set){
      if(mode==="zero")bins[0]+=r.hits.length
      else if(mode==="move")for(const [k,n] of Object.entries(r.m.isolatedHistogram))bins[k-1]+=n
      else for(const x of mode==="pair"?r.pairHistogram:mode==="peak"?r.s.histogram:r.histogram){
        bins[x.length-1]+=x.count??(x.positive+x.negative)
      }
    }
    $("total").textContent=fmt(bins.reduce((a,b)=>a+b))
    $("unit").textContent=modes[mode][1]
    $("bars").innerHTML=barChart(bins)
    $("meaning").textContent=curved?`${fmt(set.reduce((a,b)=>a+b.events,0))} samples. ${modes[mode][2]}`:modes[mode][2]
  }
  function stop(){
    clearInterval(timer);timer=null
    $("play").textContent="▶";$("play").setAttribute("aria-label","Play records")
  }
  function show(v,centre=false){
    if(!map)return
    version=Math.min(run.last,Math.max(4,v))
    const t=version-4,links=[],markers=new Map(),m=map
    let selected=focus,label="",ring=mode==="wind"||mode==="pair"
    if(mode==="wind"){
      m.w.forEach((row,i)=>{if(row[t]&&row[t]!==127)markers.set(i,row[t])})
    }else if(mode==="pair"){
      for(const [a,b] of m.pairs){
        const i=m.w[a][t],j=m.w[b][t]
        if(Math.abs(i)===1&&i===-j){markers.set(a,i);markers.set(b,j);links.push([a,b])}
      }
    }else if(mode==="zero"){
      for(const h of run.hits)if(h.version===version)markers.set(h.receiver,1)
    }else{
      m.u.forEach((row,i)=>{
        const u=row[t],ns=m.adj[i].map(n=>m.u[n][t])
        if(u===null||ns.includes(null))return
        if(u>Math.max(0,...ns)||u<Math.min(0,...ns))markers.set(i,Math.sign(u))
      })
      if(mode==="move"){
        const path=run.m.isolated
        const h=path.homes[version-path.start]
        selected=h===undefined?[]:[h]
        label=`Longest unique path · v${path.start}–${path.end}`
      }
    }
    const pos=[...markers.values()].filter(x=>x>0).length
    const neg=markers.size-pos
    $("key").innerHTML=(curved?`<span style="color:#ffe397">◎ ${pos} exact hits</span>`:
      `<span class="plus">+ ${pos} positive</span><span class="minus">− ${neg} negative</span>${mode==="pair"?`<span>${links.length} pairs</span>`:""}`)+
      '<span class="dim">Drag to rotate</span>'
    $("note").textContent=`${fmt(run.homes)} homes\n${curved?"Z = 0":modes[mode][0]}`
    const field=ring?m.w:m.u
    const described=selected.map(i=>{
      const x=field[i][t]
      return (ring?`Loop ${i} · W`:`Home ${i} · U`)+" = "+(x===null?"ended":ring&&x===127?"unresolved":x)
    })
    if(mode==="wind"){
      const active=tracks.find(x=>x.level===run.level&&x.seed===run.seed&&x.loop===focus[0]&&version>=x.first&&version<=x.last)
      if(active)described.push(`${active.one?"One core per reading":"Protected boundary"} · v${active.first}–${active.last}`)
    }
    $("witness").textContent=[label,...described].filter(Boolean).join("  /  ")||"All homes in the selected case"
    compare()
    $("v").value=version
    $("version").textContent=`v${version} / ${run.last}`
    draw({m,t,mode,markers,links,focus:selected},centre?(ring?m.vertices:m.homes)[selected[0]??markers.keys().next().value]:null)
    const search=new URLSearchParams({level:run.level,seed:run.seed,v:version,mode})
    if(mode==="wind")search.set("loop",selected[0])
    if(curved&&selected.length)search.set("home",selected[0])
    const large=new URLSearchParams(location.search).get("large")
    if(large)search.set("large",large)
    history.replaceState(null,"","?"+search+location.hash)
  }
  async function load(level,seed,nextMode,v,home,keepWindow=false){
    stop()
    const ticket=++seq
    let next,others
    try{
      others=nextMode==="wind"?await Promise.all(seeds.map(s=>fetchMap(level,s))):[]
      next=await fetchMap(level,seed)
    }catch(error){
      if(ticket===seq)$("witness").textContent="Map could not load. Refresh to retry."
      return
    }
    if(ticket!==seq)return
    if(!keepWindow)windowStart=null
    maps=others;map=next;mode=nextMode
    run=runs.find(r=>r.level===level&&r.seed===seed)
    if(!map.adj){
      map.adj=map.homes.map(()=>[])
      for(const [a,b] of map.contacts){map.adj[a].push(b);map.adj[b].push(a)}
    }
    $("level").value=level;$("seed").value=seed;$("v").max=run.last
    if(!curved)$("mode").value=mode
    runs.forEach((r,i)=>$("r"+i).classList.toggle("active",run===r))
    const [l,s,,a,b]=examples[mode]
    focus=[]
    if(curved){
      const id=run.hits.find(h=>h.receiver===home)?.receiver??run.hits[0]?.receiver
      if(id!==undefined)focus=[id]
    }else if(mode==="wind"){
      focus=[Number.isInteger(home)&&home>=0&&home<map.rings.length?home:[0,0,86,420][level]]
    }else if(l===level&&s===seed&&mode!=="move"){
      focus=mode==="peak"?[a]:[a,b].filter(Boolean).map(loop=>map.rings.findIndex(r=>r.join()===loop.join()))
    }
    histogram();show(v,true)
  }
  const q=new URLSearchParams(location.search)
  if(!curved&&["wind","pair","peak","move"].includes(q.get("mode")))mode=q.get("mode")
  const [l,s,v]=examples[mode]
  const idx=(name,valid,fallback)=>valid.includes(Number(q.get(name)??-1))?Number(q.get(name)):fallback
  await load(idx("level",[0,1,2,3],l),idx("seed",seeds,s),mode,idx("v",Array.from({length:48},(_,i)=>4+i),v),Number(q.get(curved?"home":"loop")??-1))
  $("scope").onchange=histogram
  $("seed").onchange=()=>load(run.level,+$("seed").value,mode,version,focus[0],true)
  $("level").onchange=()=>load(+$("level").value,+$("seed").value,mode,version)
  if(!curved)$("mode").onchange=()=>load(run.level,run.seed,$("mode").value,version)
  $("v").oninput=e=>{stop();show(+e.target.value)}
  $("next").onclick=()=>{stop();show(version+1)}
  $("back").onclick=()=>{stop();show(version-1)}
  $("play").onclick=()=>{
    if(timer)return stop()
    if(version===run.last)show(4)
    $("play").textContent="Ⅱ";$("play").setAttribute("aria-label","Pause records")
    timer=setInterval(()=>{show(version+1);if(version===run.last)stop()},850)
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()})
  $("app").onclick=e=>{
    const {hit,run:i,case:k}=e.target.dataset
    if(hit!==undefined){
      const h=hits[hit];load(h.level,h.seed,"zero",h.version,h.receiver)
    }else if(i!==undefined){
      const r=runs[i];$("scope").value="one"
      load(r.level,r.seed,mode,curved?5:mode==="move"?r.m.isolated.start:4)
    }else if(e.target.hasAttribute("data-repeat")){
      load(2,881,"wind",16,86)
    }else if(k){
      const [l,s,v]=examples[k];load(l,s,k,v)
    }else return
    $("explore").scrollIntoView({block:"start"})
    $("play").focus({preventScroll:true})
  }
}
start().catch(err=>{
  console.error(err)
  $("app").innerHTML=`<p>Could not load the analysis. ${localLink("readings.html#readme","Tables and methods")}</p>`
})
