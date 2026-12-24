import {repo,external} from "./text.js"

export function tests(){
  return `<div class="tag">Reconstructed loops</div><h2>Repeated windings</h2>
  <p class="dim">720 nonzero readings · 28 of 131 repeated intervals pass the boundary test</p>
  <div class="tablebox"><table aria-label="Unclassified field observations"><thead><tr><th>Level</th><th>Seed</th><th>Receiver</th><th>Versions</th><th>Winding</th><th>Cores per reading</th></tr></thead><tbody>
    <tr><td><a href="?large=both#large">L4 →</a></td><td>881</td><td>0</td><td>4–5</td><td>−1</td><td>First unresolved</td></tr>
    <tr><td><a href="?large=l8#large">L8 →</a></td><td>321</td><td>0</td><td>41–44</td><td>+1</td><td>1</td></tr>
    <tr><td><a href="?large=deep#large">L9 →</a></td><td>321</td><td>0</td><td>501–503</td><td>+1</td><td>1</td></tr>
    <tr><td><a href="?large=l202#large">Level 202 →</a></td><td>881</td><td>Observer 0</td><td>48–49</td><td>+1</td><td>1 or 3, then 1</td></tr>
    <tr><td><a href="?large=negative#large">Level 202 →</a></td><td>881</td><td>Observer 0</td><td>92–93</td><td>−1</td><td>1</td></tr>
  </tbody></table></div>
  <details><summary>Interpolation and charge tests</summary>
    <p>These five examples assume continuous interpolation within the measured boundary limits. All 14 triangulations agree on one core at each selected L8 and L9 reading and at Level 202 v92–93.</p>
    <p>The two command sectors share no zero on any of the 1,100 tested triangles under affine interpolation. Opposite windings can also share the same central pulse history. No charge or particle identity follows.</p>
    <div class="links">
      ${external(repo+"/blob/main/CHARGE.md","Charge and spin")}
      ${external(repo+"/blob/main/FULL_RINGS.md","Loop analysis")}
      ${external(repo+"/blob/main/OFFSET.md","Delivery control")}
      <a href="data/full-rings.json" download>Loop data ↓</a>
    </div>
  </details>`
}
