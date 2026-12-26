export function localLink(url,label){
  return `<a href="${url}">${label}</a>`
}

function norm([a,b]){
  return b===0 ? String(a) : a+(b<0?" − ":" + ")+Math.abs(b)+"/√5"
}

export function findings(curved,hits){
  if(curved)return `
  <details><summary>Eight rank-3 hits at v5</summary>
    <div class="tablebox"><table aria-label="Exact nontrivial detector zeros">
    <thead><tr><th>Receiver</th><th>Level</th><th>Seed</th><th>Seals</th><th>Squared length</th><th>Next hit</th></tr></thead>
    <tbody>${hits.map((h,i)=>`<tr><td><button data-hit="${i}">Home ${h.receiver} →</button></td><td>L${h.level}</td><td>${h.seed}</td><td>${h.seals.join(" · ")}</td><td>${norm(h.squared_norm)}</td><td>None</td></tr>`).join("")}</tbody></table></div>
    <p>Home 263 receives identical reports on L2 and L3 at seed 881. All 183,120 later records match the delivery prediction. The geometry remains underdetermined.</p>
    ${localLink("readings.html#curved","Curved reconstruction")}
  </details>`
  return `<div class="cases" role="group" aria-label="Small-sphere examples">
    <button data-repeat>L2 · Two seeds</button>
    <button data-case="wind">L3 · Loop 420</button>
    <button data-case="pair">L2 · Opposite pair</button>
    <button data-case="peak">L3 · Peak</button>
    <button data-case="move">L3 · Moving peak</button>
  </div>`
}

export function methods(){
  return `<details id="method"><summary>Methods and data</summary>
  <p>v4 marks each observer’s own seal. We align local versions for comparison. The observations supply no conversion to seconds or mass. Tracks can start or end at a journal boundary.</p>
  <p>Winding counts turns around a loop. A track keeps the same nonzero winding. The scalar sums signed decisions. The curved view tests projected commands at individual receivers. Other geometries fit the same delivery order.</p>
  <div class="downloads">
  ${localLink("readings.html#early","Reconstruction and controls")}
  ${localLink("readings.html#source-pair-42-79-ce9af641","Winding detector")}
  ${localLink("readings.html#core","Loop 420")}
  ${localLink("readings.html#scalar","Scalar controls")}
  ${localLink("readings.html#motion","Motion")}
  ${localLink("readings.html#curved","Curved model")}
  ${localLink("data/manifest.json","Release manifest")}
  ${localLink("readings.html#readme--reproduce","Reproduce")}
  </div>
  <div class="downloads">${Object.entries({manifest:"Manifest",inputs:"Checksums",surface:"Windings & pairs",core420:"Loop 420",hulls:"Interval tests",scalar:"Scalar peaks",motion:"Motion",curved:"Delivery order",hits:"Exact hits",survey:"Large runs",recurrence:"Core persistence",interpolation:"Interpolation",early:"Early readings",controls:"Link controls"}).map(([file,label])=>`<a href="data/${file}.json" download>${label} ↓</a>`).join("")}</div></details>`
}
