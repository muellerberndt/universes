export function survey(runs){
  const byId=id=>document.getElementById(id)
  const names=[...new Set(runs.map(r=>r.run))]
  byId("large").innerHTML=`<div class="tag">Larger releases · sampled journals</div>
  <h2>Four receivers at a time</h2>
  <p>In each of 13 larger archives and three seeds, compare one receiver with its three neighbours from v4 to v35. The longest fixed peak at the selected centre lasts two readings across the survey. None of the 4,992 samples passes the exact zero test. These windows leave the rest of each run untested.</p>
  <div class="toolbar" id="sample">
  <div><select aria-label="Larger run" id="archive">${names.map(n=>`<option>${n}</option>`).join("")}</select>
  <select aria-label="Larger run seed" id="otherSeed">${[321,881,20261224].map(s=>`<option value="${s}">Seed ${s}</option>`).join("")}</select></div>
  <input type="range" min="4" max="35" value="12" id="sampleV" aria-label="Larger run record"></div>
  <svg id="trace" role="img" aria-label="Scalar U at four receivers"></svg>
  <div class="key"><span class="plus">━ Primary receiver</span><span>━ Three neighbours</span><span class="minus">● Primary peak</span></div>
  <div id="readout" aria-live="polite"></div>
  <p>Level 202 uses observer 0 at the centre of each slice. The other runs use the last indexed home. The three slice depths reproduce the same traces over this window for each seed, as do the two L9 archives. Shared readings are counted in the coverage.</p>`
  const svg=byId("trace")
  byId("archive").value="slice-L202-R3072"
  function plot(){
    const r=runs.find(x=>x.run===byId("archive").value&&x.seed===+byId("otherSeed").value)
    const v=+byId("sampleV").value, values=r.traces.flat()
    const width=Math.max(280,svg.clientWidth),height=width>500?212:180
    const low=Math.min(...values,0),high=Math.max(...values,0)
    const x=i=>45+i*(width-65)/31,y=a=>16+(high-a)*(height-51)/(high-low||1)
    svg.setAttribute("viewBox",`0 0 ${width} ${height}`)
    svg.innerHTML=[...new Set([high,0,low])].map(a=>`<text x="0" y="${y(a)+4}">${a}</text><path d="M41 ${y(a)}H${width-16}" stroke="#34484c"/>`).join("")+
      [4,12,20,28,35].map(i=>`<text x="${x(i-4)-9}" y="${height-8}">v${i}</text>`).join("")+
      [3,2,1,0].map(i=>`<polyline points="${r.traces[i].map((a,t)=>x(t)+","+y(a)).join(" ")}" fill="none" stroke="${i?"#7d929a":"#6bf2c1"}" stroke-width="${i?1:2.4}" />`).join("")+
      r.peaks.map((p,i)=>p?`<circle cx="${x(i)}" cy="${y(r.traces[0][i])}" r="4.2" fill="#ffa87f"/>`:"").join("")+
      `<path d="M${x(v-4)} 4V${height-25}" stroke="#fff" stroke-dasharray="4 3"/>`
    const [a,...others]=r.traces.map(row=>row[v-4])
    byId("readout").textContent=`v${v} · ${r.level===202?"Observer 0":"Home "+r.home} U = ${a} · Neighbours ${others.join(", ")} · ${["Negative peak","No peak","Positive peak"][r.peaks[v-4]+1]} · Longest in window ${r.summary.longest}`
  }
  byId("sample").oninput=plot
  new ResizeObserver(plot).observe(svg)
  plot()
}
