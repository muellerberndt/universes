import {repo,external} from "./text.js"

const fmt=n=>n.toLocaleString("en-US")
const label=r=>r.run.startsWith("sphere")?r.run.slice(7):"Level 202"

export function regions(analysis){
  const fmtW=x=>x===null?"?":x<0?"−1":x>0?"+1":"0"
  const rows=analysis.links.filter(r=>r.bilinear).map(r=>{
    const values=[r.flanks[0],...r.winding,r.flanks[1]]
    return `<tr><td>${r.seed}</td><td>${r.start} → ${r.end}</td>${values.map(w=>`<td class="${w>0?"plus":w<0?"minus":""}">${fmtW(w)}</td>`).join("")}</tr>`
  })
  return `<details id="regions"><summary>Level 202 · three regions with a connected zero</summary>
    <p>Observer 0 can reconstruct a loop around each pair of hits. With bilinear interpolation along the boundary, a connected set of zeros meets both v5 and v6 in each region. The field can also contain other zeros.</p>
    <div class="tablebox"><table aria-label="Winding around linked receivers"><thead><tr><th>Seed</th><th>Receivers at v5 → v6</th><th>v4</th><th>v5</th><th>v6</th><th>v7</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>
    <p>All three loops return to zero winding at v7. The records leave open which zeros connect. A question mark indicates an unresolved reading.</p>
    ${external(repo+"/blob/main/EARLY.md#what-the-surrounding-loops-prove","Boundary proof")} <a href="data/continuation.json" download>All 53 loops ↓</a>
  </details>`
}

export function tests(data){
  const examples=[
    ["both","L4",3,4,5,"First unresolved"],
    ["l8","L8",2,41,44,"1"],
    ["deep","L9",2,501,503,"1"],
    ["l202","Level 202",1,48,49,"1 or 3, then 1"],
    ["negative","Level 202",2,92,93,"1"]
  ]
  const sign=x=>x===null?"?":x>0?"+"+x:String(x).replace("-","−")
  const rows=examples.map(([key,name,loop,v,end,cores])=>{
    const r=data.intervals.find(x=>label(x)===name&&x.loop===loop&&x.v===v)
    const field=Array.from({length:end-v+1},(_,i)=>{
      const diff=data.differences.find(x=>x.run===r.run&&x.home===r.home&&x.seed===r.seed&&x.loop===loop&&x.v===v+i)
      return diff?diff.chord:r.w
    })
    const readout=field.every(z=>z===r.w)?sign(r.w):field.map(sign).join(" → ")
    return `<tr><td><a href="?large=${key}#large">${name} →</a></td><td>v${v}–${end}</td><td>${r.seed}</td><td>${sign(r.w)}</td><td class="${readout===sign(r.w)?"":"minus"}">${readout}</td><td>${cores}</td></tr>`
  })
  return `<div class="row"><h2>Repeated windings</h2><span class="tiny">Both interpolations agree at ${data.protected.same} of ${data.protected.total} protected endpoints</span></div>
  <div class="tablebox"><table aria-label="Winding under two interpolations"><thead><tr><th>Level</th><th>Records</th><th>Seed</th><th>Commands</th><th>Field</th><th>Cores · commands</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>
  <details><summary>How the two readings differ</summary>
    <p>Join the measured commands along each edge, then compute the field. Or compute the field at each end and join those values directly. The L8 and L9 examples keep their signs either way. At Level 202, observer 0 loses the second negative winding under the field interpolation.</p>
    <p>Across 720 nonzero readings, 131 intervals repeat and 28 pass the boundary test. None of those 28 repeats its signed pair on another seed. Core counts use the command interpolation and all 14 triangulations. No charge or species follows.</p>
    <div class="links">
      ${external(repo+"/blob/main/EARLY.md","Comparisons")}
      ${external(repo+"/blob/main/CHARGE.md","Charge and spin")}
      ${external(repo+"/blob/main/FULL_RINGS.md","Loop analysis")}
      <a href="data/full-rings.json" download>Loop data ↓</a>
    </div>
  </details>`
}

export function early(data,controls){
  const summary=controls.summary
  const runs=data.runs.map(run=>{
    const points=run.cases.flatMap(c=>c.readings)
    const total=(key,v)=>points.reduce((s,x)=>s+(!v||v===x.v?x[key]:0),0)
    return [label(run),run.samples,total("rank3",5),total("rank3",6),total("rank8"),total("both"),run.links.length]
  })
  const samples=runs.reduce((s,x)=>s+x[1],0)
  const details=data.runs.flatMap(r=>r.triple.map(t=>`<tr><td>${label(r)}</td><td>${t.seed}</td><td>${t.home}</td><td>v${t.v}</td><td>${t.norm3[0]} ${t.norm3[1]<0?"−":"+"} ${Math.abs(t.norm3[1])}/√5</td></tr>`))
  const bars=[["Same seed",summary.links],["Crossed seeds",controls.distinct.crossed[0]],["Same length",summary.sameNorm],["Same length and central sums",summary.sameNormAndCentral]]
  return `<div class="row"><h2>Early readings</h2><span class="tag">Reconstructed · L4–L9 &amp; Level 202</span></div>
  <div class="early-grid"><div>
    <div><span class="count">${fmt(summary.checked)}</span><span class="dim">exact hits</span></div>
    <p>${fmt(samples)} readings at v4–8, inferred from delivered reports and the contact map. Each v6 match includes all four earlier authors.</p>
  </div><div><div class="tiny">Rank-3 links · v5 → v6 · distinct inputs</div>
  ${bars.map(([key,n])=>`<div class="bar"><label>${key}</label><div class="track">${n?`<div style="width:${100*n/summary.links}%"></div>`:""}</div><span>${n}</span></div>`).join("")}</div></div>
  <details><summary>Compare seven archives</summary>
  <div class="tablebox"><table aria-label="Reconstructed readings and links"><thead><tr><th>Level</th><th>Readings</th><th>Rank 3 · v5</th><th>Rank 3 · v6</th><th>Rank 8</th><th>Both</th><th>Links</th></tr></thead>
  <tbody>${runs.map(([name,...nums])=>`<tr><td>${name}</td>${nums.map(n=>`<td>${fmt(n)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
  <p>A link joins two rank-3 hits at the same receiver or one contact away. The 53 links reduce to 49 distinct inputs after merging repeated reports across levels. Each cyclic swap of the later seeds gives 22. No link reaches v7.</p>
  <p>Eight links keep the projected length. None also keeps both signed totals. Only two later hits survive removal of the four earlier authors. The data allow simple relay of reports.</p>
  ${external(repo+"/blob/main/EARLY.md","Method and controls")} <a href="data/early.json" download>Readings ↓</a> <a href="data/controls.json" download>Controls ↓</a>
  </details>
  <details><summary>Four simultaneous zeros</summary>
    <p>Of ${fmt(summary.both)} hits in both quadratic tests, four also pass the cubic test. In all four, opposite ports have exactly reversed commands. That symmetry already forces the cubic zero.</p>
    <div class="tablebox"><table aria-label="Simultaneous detector zeros"><thead><tr><th>Level</th><th>Seed</th><th>Receiver</th><th>Record</th><th>4 × squared length · rank 3</th></tr></thead><tbody>${details.join("")}</tbody></table></div>
    ${external(repo+"/blob/main/EARLY.md#why-the-cubic-vanishes","Symmetry proof")}
  </details>`
}
