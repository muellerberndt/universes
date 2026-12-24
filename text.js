export const repo="https://github.com/muellerberndt/universes"
const law="https://github.com/FloatingPragma/observer-patch-holography/blob/ce9af6416fa61418ca6238bc0e4b4abfb52d02f6/model/candidate_laws/janus"
const data="https://dovybzrnzxfo1.cloudfront.net/local-replays/janus/20261224-janus-v1/"
function norm([a,b]){
  return b===0 ? String(a) : a+(b<0?" − ":" + ")+Math.abs(b)+"/√5"
}
export function findings(curved,hits){
  if(curved)return `
  <section class="block">
    <div class="tag">Curved 3+1D · all complete journals</div>
    <h2>Eight rank-3 readings, one record each</h2>
    <p class="text">At these receivers the two measured command vectors have the same nonzero length and meet at right angles. Select a receiver to locate it, then advance one record. Every allowed successor at v6 fails the same test.</p>
    <div class="tablebox"><table aria-label="Exact nontrivial detector zeros">
    <thead><tr><th>Locate hit</th><th>Level</th><th>Seed</th><th>Received seals including own</th><th>Squared length</th><th>Next hit</th></tr></thead>
    <tbody>${hits.map((h,i)=>`<tr><td><button data-hit="${i}">Home ${h.receiver} ↗</button></td><td>L${h.level}</td><td>${h.seed}</td><td>${h.seals.join(" · ")}</td><td>${norm(h.squared_norm)}</td><td>None</td></tr>`).join("")}</tbody></table></div>
    <p class="text">The two commands have four distinct squared lengths across the eight hits, in unit port directions. These amplitudes have no mass calibration. At seed 881, home 263 receives identical signed reports on L2 and L3. Both readings count. They share the same input and provide no independent repeat over time.</p>
  </section>
  <section class="block">
    <div class="tag">Compatibility control</div><h2>Can short pulses explain the records?</h2>
    <div class="columns">
    <article><h3>Predict the later readings</h3><p>Pool the signed seals at v4 and the contact lists at v5. Forecast arrivals by contact distance, counting each source once. All 25 integer channels agree at all <strong>183,120 later records</strong> across the 12 cases.</p></article>
    <article><h3>Fit the delivery order</h3><p>A curved spatial chamber for each event and tubes along the dependencies give a compatible 3+1D spacetime. A short pulse per seal integrated over each receiver’s causal past gives the observed readings. Changing tube lengths can break the order.</p></article>
    <article><h3>Test what follows</h3><p>The same order also fits two spatial dimensions. The records leave the interior field, physical distances and duration underdetermined. A core between samples could escape detection. No unique particle trajectory, mass or gravity measurement follows.</p></article>
    </div>
    <a href="${repo}/blob/main/curved.md">Read the construction and its failure control ↗</a>
  </section>`
  return `
  <section class="block">
    <div class="tag">2+1D · all complete journals</div><h2>What survives the next comparison?</h2>
    <div class="columns">
      <article><h3>One connected core at v7–10</h3><p>At L3, seed 321, all 14 triangulations of loop 420 give one negative core at each reading. Under the stated continuity assumptions, one connected set of zeros meets all four readings. A split between them remains possible. <a href="${repo}/blob/main/CORE.md">Proof and control ↗</a></p><button data-case="wind">Inspect the loop ↗</button></article>
      <article><h3>Opposite signs through v5–8</h3><p>Two adjacent loops at L2, seed 321, give +1 and −1 at four records. Across all runs only 25 of 265 repeating pair intervals pass the boundary test. No pair passes it twice in succession. The four readings leave binding open.</p><button data-case="pair">Inspect the pair ↗</button></article>
      <article><h3>One peak through v32–36</h3><p>Home 1020 at L3, seed 881, records 45, 64, 73, 76 and 80, each above all three neighbours. Fresh arrivals alone support this peak only at v32, v33 and v36. Stored evidence can extend its apparent duration.</p><button data-case="peak">Inspect the peak ↗</button></article>
    </div>
    <div class="tag">Allowing motion</div><h2>How far can one sign be followed?</h2>
    <p class="text">Let a peak stay or move one contact at each record. The longest same-sign path spans <strong>41 readings</strong>, with 21 forks and 19 merges along that path. Across the scans, 31,767 of 40,828 fully checked links have another possible match.</p>
    <div class="columns" style="margin-top:20px">
    <article><h3>Eight with unique matches</h3><p>Require one successor and one predecessor with every alternative observed. A negative peak visits 403 → 402 → 81 → 83 → 83 → 81 → 81 → 83 at L3, seed 321. Requiring motion at every step reduces the maximum to seven.</p><button data-case="move">Follow the eight records ↗</button></article>
    <article><h3>Ten with fresh arrivals</h3><p>Repeat the same matching test using only the seals just received at each home. A uniquely matched path can still last ten readings. The same report can reach different receivers at different times.</p></article>
    <article><h3>What would identify a particle?</h3><p>Predict a further detector response specific to the same excitation after it changes receiver. That could distinguish a transported object from successive peaks caused by the spread of reports. <a href="${repo}/blob/main/MOTION.md">Matching method ↗</a></p></article>
    </div>
  </section>`
}
export function methods(){
  return `<section class="block" id="method"><div class="tag">Methods &amp; data</div><h2>How to read the spectra</h2>
  <details open><summary>Record lengths and observation limits</summary>
  <p>Each observer starts this comparison with its own three signed pages at v4. A new batch of complete reports advances its journal. We match local version numbers to compare homes. A track of four readings spans three intervals. The release gives no conversion here to seconds or calibrated modular time.</p>
  <p>Each chart counts observed lengths, including runs cut off by the beginning or end of a journal. A missing or unresolved reading breaks the track. Counts can overlap between detectors, neighbouring loops and repeated inputs. A duration distribution alone cannot determine a rest mass or energy spectrum.</p>
  </details>
  <details><summary>Detectors and interpolation assumptions</summary>
  <p>Count each distinct delivered seal once. Add its three decisions to the scalar U. Sum the two sets of reported signs along their requested port directions to obtain vectors a and b. The comparison field is Z = (|a|² − |b|², 2a·b). Exact tests use integer arithmetic in the icosahedral basis.</p>
  <p>On the surface, follow Z around each loop of five or six homes, interpolating the commands on each contact before evaluating Z. A track keeps the same nonzero integer winding on the same loop. A pair keeps +1 and −1 on the same adjacent loops with the same orientation. Of 95,580 loop comparisons, 362 were unresolved. Among 5,619 tracks, 4,211 have observed flanks at both ends. The corresponding pair count is 2,612 of 3,587.</p>
  <p>For loop 420 we fill each sampled hexagon using affine commands on triangles with no new vertices. Between records we assume continuous fields whose boundary commands stay in the convex hull of the four measured endpoint commands on each contact. The boundary check subdivides the convex hull of the four endpoint commands for every contact across an interval. A strict sign in one component of the polarized form rules out a zero on that part. This certifies 389 of 1,429 repeated winding intervals. A failed certificate leaves the interval undecided. The 3+1D detector instead checks Z = 0 at actual receiver events with nonzero commands and tests all causal successors at the next matched version.</p>
  <p>Scalar peaks are positive strict maxima or negative strict minima against the three immediate neighbours. Among 37,042 fixed-home tracks, 35,003 have observed flanks. At a three-record delay the four homes’ fresh arrivals have no source in the original four collections. Of 37,188 eligible peak readings, 9,017 then give the same sign on fresh evidence, 9,256 give the opposite sign and 18,915 give neither.</p>
  <a href="${law}/PAIR.md">Janus winding detector ↗</a><a href="${repo}/blob/main/SCALAR.md">Scalar controls ↗</a><a href="${repo}/blob/main/curved.md">Curved model ↗</a>
  </details>
  <details><summary>Release coverage and verification</summary>
  <p>Janus v1, 24 December 2026. The four complete journal archives cover 20, 80, 320 and 1,280 homes at each of three seeds. Ordinary L0–L3 releases have identical signed pages. L0 and L1 use the native sizes. Larger charts use the published extension. All results come from the archived observer records with no added perturbations.</p>
  <p>The 21 release folders include three Level 202 slice depths and four repeats of the small spheres with every journal. All 21 listed ZIP digests agree with the manifest. We read individual files against the pinned manifest. The large-run analysis checks the complete signed page and named journal files. The original short-window pilot and its range receipts remain available for comparison.</p>
  <a href="${data}README.md">Release notes ↗</a><a href="data/manifest.json">Pinned manifest</a><a href="data/inputs.json">Pilot checksums</a></details>
  <div class="downloads"><a href="${repo}#reproduce">Reproduce the analysis ↗</a>${Object.entries({surface:"Windings & pairs",core420:"Loop 420",hulls:"Interval tests",scalar:"Scalar peaks",motion:"Motion",curved:"Delivery order",hits:"Exact hits",named:"Large runs"}).map(([file,label])=>`<a href="data/${file}.json" download>${label} ↓</a>`).join("")}</div></section>`
}
