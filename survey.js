import {repo,external} from "./text.js"
import {early,regions,tests} from "./tests.js"
const $=id=>document.getElementById(id)
const fmt=v=>v.toLocaleString("en-US")
const signed=v=>v===null?"?":v>0?"+"+v:String(v)
const labels=name=>name.replace("sphere-L","L").replace("slice-L","Slice L").replace("observers-L","Named L").replace("-R"," · R")
const opts=(list,label=x=>x)=>list.map(x=>`<option value="${x}">${label(x)}</option>`).join("")
function peak([a,...rest]){
  return a>Math.max(0,...rest)?1:a<Math.min(0,...rest)?-1:0
}
export async function survey(read){
  const [raw,rect,rings,depth,alt,links]=await Promise.all(["survey","rectangles","rings","full-rings","interpolation","continuation"].map(read))
  const all=raw.runs
  const names=[...new Set(all.map(r=>r.run))]
  const archives=names.map(n=>{
    const runs=all.filter(r=>r.run===n)
    const tracks=runs.flatMap(r=>r.centres.map(c=>c.stats.longest))
    return `<tr><td><button data-name="${n}">${labels(n)} →</button></td><td>${runs[0].receivers}</td><td>${fmt(runs[0].last)}</td><td>${fmt(runs.reduce((v,r)=>v+r.events,0))}</td><td>${Math.max(...tracks)}</td><td>${runs.reduce((v,r)=>v+r.hits.length,0)}</td></tr>`
  })
  $("large").innerHTML=`<div class="row"><h2>L4–L12 &amp; Level 202</h2><span class="tag">132 saved journals · Three seeds</span></div>
    <div class="metrics"><span><b>422,901</b> readings</span><span><b>19,662</b> fixed peak tracks</span><span><b>0</b> rank-3 or rank-8 hits</span></div>
    <div class="quick"><button data-pick="l9">L9 · peak</button><button data-pick="deep">L9 · winding</button><button data-pick="l202">Level 202 · observer 0</button><button data-pick="l8">L8 · winding</button></div>
    <div class="toolbar" id="sample"><div>
    <select aria-label="Larger run" id="archive">${opts(names,labels)}</select>
    <select aria-label="Larger run seed" id="otherSeed">${opts([321,881,20261224],s=>"Seed "+s)}</select>
    <select aria-label="Primary receiver" id="centre"></select></div>
    <div><button id="longest">Longest peak</button><select id="zoom" aria-label="Chart range"><option value="32">32 readings</option><option value="128">128 readings</option><option value="0">Whole history</option></select></div></div>
    <div class="row"><div class="tiny" id="scopeLabel"></div>
    <div class="key"><span class="plus">━ Primary</span><span>━ Neighbours</span><span class="minus">● Peak</span></div></div>
    <svg id="trace" role="img" aria-label="Signed scalar sum U at four receivers"></svg>
    <div class="seek"><button id="earlier" aria-label="Earlier reading">−</button><input type="range" min="4" max="35" id="sampleV" aria-label="Larger run record"><button id="later" aria-label="Later reading">+</button><output id="sampleClock" for="sampleV"></output></div>
    <div id="readout" aria-live="polite"></div>
    <p class="selection" id="selected"></p>
    <div class="row"><h3>Loop windings</h3><span id="pathScope" class="tiny"></span><button id="sync">Centre on reading</button></div>
    <div id="ringchart"></div>
    <p id="ringtext" aria-live="polite"></p>
    <details><summary>Loop reconstruction</summary>
    <p id="loopHomes"></p><p>Each loop uses delivered seals and the contact chart. A dot means zero and a question mark marks an unresolved value. The underline marks an interval protected under the convex boundary assumption.</p>
    <p id="spokes"></p>
    ${external(repo+"/blob/main/LARGE.md","Methods and controls")}</details>
    <details><summary>Coverage by archive</summary><div class="tablebox"><table aria-label="Larger archive coverage"><thead><tr><th>Archive</th><th>Receivers</th><th>Last v</th><th>Readings</th><th>Longest peak</th><th>Exact hits</th></tr></thead><tbody>${archives.join("")}</tbody></table></div>
    <p>Totals include nested Level 202 patches and the shared L9 history. Removing those prefixes leaves 349,158 readings and 16,144 peak tracks. Last v is the latest version of any named receiver. The chart stops when the first of its four journals ends.</p><a href="data/survey.json" download>Readings and peak counts ↓</a></details>
    `
  if($("early")){
    const [data,controls]=await Promise.all(["early","controls"].map(read))
    $("early").innerHTML=early(data,controls)+regions(links)
    $("tests").hidden=true
  }else $("tests").innerHTML=tests(alt)+regions(links)
  const svg=$("trace")
  let run,c,peaks,syncLoops
  function plot(){
    const v=+$("sampleV").value
    const len=c.trace[0].length,span=Math.min(len,+$("zoom").value||len)
    const start=Math.max(0,Math.min(len-span,v-4-Math.floor(span/2)))
    const part=c.trace.map(t=>t.slice(start,start+span))
    const values=part.flat()
    const width=Math.max(248,svg.clientWidth),height=width>500?186:160
    const low=Math.min(...values)-1,high=Math.max(...values)+1
    const x=i=>57+i*(width-83)/(span-1),y=a=>17+(high-a)*(height-56)/(high-low)
    svg.setAttribute("viewBox",`0 0 ${width} ${height}`)
    const ticks=width>520?6:3
    const px=x(v-4-start)
    svg.innerHTML=[high,Math.round((high+low)/2),low].map(a=>`<text x="1" y="${y(a)+4}">${a}</text><path d="M53 ${y(a)}H${width-20}" stroke="#34484c"/>`).join("")+
      Array.from({length:ticks},(_,k)=>Math.round((span-1)*k/(ticks-1))).map(i=>`<text text-anchor="middle" x="${x(i)}" y="${height-8}">v${start+4+i}</text>`).join("")+
      [3,2,1,0].map(i=>`<polyline points="${part[i].map((a,t)=>x(t)+","+y(a)).join(" ")}" fill="none" stroke="${i?["","#abbccd","#778d9f","#99b0b5"][i]:"#6bf2c1"}" stroke-width="${i?1.25:2.25}" />`).join("")+
      peaks.slice(start,start+span).map((p,i)=>p?`<circle cx="${x(i)}" cy="${y(part[0][i])}" r="${span>128?1.8:3.8}" fill="#ffa87f"/>`:"").join("")+
      `<path d="M${px} 4V${height-28}" stroke="white" stroke-dasharray="4 3"/>`
    const [a,...others]=c.trace.map(row=>row[v-4])
    syncLoops(v)
    $("sampleClock").textContent=`v${v} / ${c.last}`
    $("readout").textContent=`${run.level===202?"Observer 0":"Home "+c.home} U = ${a} · Neighbours ${others.join(", ")} · ${["Negative peak","No peak","Positive peak"][peaks[v-4]+1]}`
    $("scopeLabel").textContent=`U · ${fmt(c.stats.tracks)} peaks · longest ${c.stats.longest} · fresh-only longest ${c.fresh.longest}`
    svg.onclick=e=>{
      const index=Math.round((e.offsetX-57)*(span-1)/(width-83))
      $("sampleV").value=4+start+Math.max(0,Math.min(index,span-1))
      plot()
    }
  }
  function choose(name,seed,home,v){
    run=all.find(r=>r.run===name&&r.seed===seed)
    c=run.centres.find(x=>x.home===home)??run.centres[0]
    $("archive").value=name
    $("otherSeed").value=seed
    $("centre").innerHTML=opts(run.centres.map(x=>x.home),x=>run.level===202?"Observer 0":"Home "+x)
    $("centre").value=c.home
    $("sampleV").max=c.last
    $("sampleV").value=v??c.example?.start??4
    peaks=c.trace[0].map((_,t)=>peak(c.trace.map(row=>row[t])))
    const match=x=>x.run===name&&x.seed===seed
    const long=depth.runs.find(match)
    const history=(long??rings.runs.find(match)).stars.find(a=>a.home===c.home)
    const last=Math.min(...history.history.map(r=>r.w.length))+3
    $("sync").textContent=long?"Centre on reading":"Loop coverage ends at v68"
    $("sync").disabled=!long
    let selectedLoop
    function drawLoops(at){
      const index=Math.max(0,Math.min(last-68,(at??history.best?.start??4)-36))
      $("pathScope").textContent="Reconstructed · v"+(index+4)+"–"+(index+68)

      const edges=rect.runs.find(match).spokes.filter(x=>x.home===c.home)
      const allHits=edges.reduce((v,x)=>v+x.positive+x.negative,0)
      $("spokes").textContent=`A separate test on these three contacts across successive journal versions finds ${allHits} nonzero windings in contact and time. These measure local changes across a contact. They cannot establish a spatial particle track.`
      $("ringchart").innerHTML=history.history.map((r,j)=>`<div class="strip" aria-label="Loop ${j+1}">${r.w.slice(index,index+65).map((x,k)=>`<button class="${x===null?"unknown":x>0?"pos":x<0?"neg":"none"}${r.clear.includes(k+index+4)?" clear":""}" title="Loop ${j+1} · v${k+index+4} · ${signed(x)}" aria-label="Loop ${j+1}, v${k+index+4}, winding ${signed(x)}" data-loop="${j}" data-time="${k+index+4}">${x===null?"?":x===0?"·":x>0?"+":"−"}</button>`).join("")}</div>`).join("")+`<div class="row tiny"><span>v${index+4}</span><span>v${index+36}</span><span>v${index+68}</span></div>`
      function inspect(j,t){
        const r=history.history[j]
        $("loopHomes").textContent=`Loop ${j+1} · homes ${r.ring.join(" → ")}`
        const d=alt.differences.find(x=>match(x)&&x.home===c.home&&x.loop===j+1&&x.v===t)
        const field=long&&r.w[t-4]?" · field "+signed(d?d.chord:r.w[t-4]):""
        $("ringtext").textContent=`Loop ${j+1} · v${t} · winding ${signed(r.w[t-4])}${field}${r.clear.includes(t)?" · protected to v"+(t+1):""}`
      }
      $("ringchart").onclick=e=>{
        const b=e.target.dataset
        if(!b.time)return
        selectedLoop=+b.loop
        $("sampleV").value=+b.time
        plot()
      }
      const best=history.best
      const first=best?history.history.findIndex(r=>r.ring.join()===best.ring.join()):0
      syncLoops=t=>{
        if(t>last){
          $("ringchart").querySelectorAll(".now").forEach(b=>b.classList.remove("now"))
          $("ringtext").textContent=`No loop reconstruction at v${t}. Coverage ends at v${last}.`
          return
        }
        if(t<index+4||t>index+68){drawLoops(t);return syncLoops(t)}
        if(selectedLoop===undefined){
          const j=history.history.findIndex(r=>r.clear.includes(t))
          selectedLoop=j>=0?j:first
        }
        inspect(selectedLoop,t)
        const el=$("ringchart")
        el.querySelectorAll(".now").forEach(b=>b.classList.remove("now"))
        const cell=el.querySelector(`[data-loop="${selectedLoop}"][data-time="${t}"]`)
        if(cell){
          cell.classList.add("now")
          const delta=cell.getBoundingClientRect().left-el.getBoundingClientRect().left
          if(delta<0||delta+cell.clientWidth>el.clientWidth)el.scrollLeft+=delta-el.clientWidth/2
        }
      }
    }
    drawLoops(+$("sampleV").value)
    $("sync").onclick=()=>{drawLoops(+$("sampleV").value);plot()}
    const top=c.example
    $("selected").textContent=run.level===9&&seed===321&&c.home===262143&&name==="sphere-L9"
      ?"v2706–2715 · A one-record delivery delay explains the ten-reading peak."
      :top?`Longest peak · v${top.start}–${top.start+top.length-1} · Fresh arrivals agree on ${top.fresh.filter(a=>a===top.sign).length} of ${top.length} readings.`:"No fixed peak in this window."
    plot()
  }
  $("sampleV").oninput=plot
  $("earlier").onclick=()=>{$("sampleV").stepDown();plot()}
  $("later").onclick=()=>{$("sampleV").stepUp();plot()}
  $("longest").onclick=()=>{$("sampleV").value=c.example?.start??4;plot()}
  for(const id of ["archive","otherSeed","centre"])$(id).onchange=()=>choose($("archive").value,+$("otherSeed").value,+$("centre").value)
  $("zoom").onchange=plot
  const pick={negative:["slice-L202-R3072",881,67108863,92],both:["sphere-L4",881,0,4],deep:["sphere-L9",321,0,501],l9:["sphere-L9",321,262143,2706],l202:["slice-L202-R3072",881,67108863,48],l8:["sphere-L8",321,0,41]}
  $("large").onclick=e=>{
    const {name,pick:key}=e.target.dataset
    if(key){
      $("zoom").value=32;choose(...pick[key])
      const url=new URL(location.href)
      url.searchParams.set("large",key);url.hash="large"
      history.replaceState(null,"",url)
    }
    if(name){choose(name,run.seed);$("sample").scrollIntoView()}
  }
  const initial=new URLSearchParams(location.search).get("large")
  choose(...(Object.hasOwn(pick,initial)?pick[initial]:pick.l9))
  new ResizeObserver(plot).observe(svg)
  if(location.hash==="#regions"){$("regions").open=true;$("regions").scrollIntoView()}
  if(["#large","#tests","#early"].includes(location.hash))$(location.hash.slice(1))?.scrollIntoView()
}
