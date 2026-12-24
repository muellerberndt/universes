export const repo="https://github.com/muellerberndt/universes"
const law="https://github.com/FloatingPragma/observer-patch-holography/blob/ce9af6416fa61418ca6238bc0e4b4abfb52d02f6/model/candidate_laws/janus"
const data="https://dovybzrnzxfo1.cloudfront.net/local-replays/janus/20261224-janus-v1/"

// Source URLs and captions are constants supplied by the site.
export function external(url,label){
  return `<a href="${url}" target="_blank" rel="noopener noreferrer" title="Opens in a new tab" aria-describedby="new-tab">${label} <span aria-hidden="true">↗</span></a>`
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
    ${external(repo+"/blob/main/curved.md","Curved reconstruction")}
  </details>`
  return `<div class="cases" role="group" aria-label="Small-sphere examples">
    <span class="tag">Examples</span>
    <button data-case="wind">L3 · Loop 420</button>
    <button data-case="pair">L2 · Opposite pair</button>
    <button data-case="peak">L3 · Peak</button>
    <button data-case="move">L3 · Eight readings</button>
  </div>`
}

export function methods(){
  return `<details id="method"><summary>Methods and data</summary>
  <p>Each observer starts with its own seal at v4. The charts compare local journal versions. Counts include tracks cut off by the first or last record. No conversion to seconds or mass has been established.</p>
  <p>The scalar sums signed decisions. The winding measures how the two-sign field turns around a loop. The curved view checks for exact zeros at sampled receivers. The same delivery order admits other geometries.</p>
  <div class="downloads">
  ${external(law+"/PAIR.md","Winding detector")}
  ${external(repo+"/blob/main/CORE.md","Loop 420")}
  ${external(repo+"/blob/main/SCALAR.md","Scalar controls")}
  ${external(repo+"/blob/main/MOTION.md","Motion")}
  ${external(repo+"/blob/main/curved.md","Curved model")}
  ${external(data+"README.md","Release notes")}
  ${external(repo+"#reproduce","Reproduce")}
  </div>
  <div class="downloads">${Object.entries({manifest:"Manifest",inputs:"Checksums",surface:"Windings & pairs",core420:"Loop 420",hulls:"Interval tests",scalar:"Scalar peaks",motion:"Motion",curved:"Delivery order",hits:"Exact hits",survey:"Large runs"}).map(([file,label])=>`<a href="data/${file}.json" download>${label} ↓</a>`).join("")}</div></details>`
}
