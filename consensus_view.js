(() => {
  const host = document.getElementById("consensus-observatory");
  const evidence = window.OPH_CONSENSUS_VIEW;
  if (!host || !evidence) return;
  const css = document.createElement("style");
  css.textContent = `
    #consensus-observatory { margin:18px 0; color:#123a37 }
    #consensus-observatory .cv-tools { display:flex; flex-wrap:wrap; align-items:center; gap:12px 20px; padding:12px 0; border-block:1px solid #c3d3cf }
    #consensus-observatory label { display:inline-flex; align-items:center; gap:8px; font-size:13px }
    #consensus-observatory :is(select,button) { font:inherit; color:inherit }
    #consensus-observatory select { max-width:150px; border:1px solid #a8bcb6; border-radius:5px; background:#fff; padding:5px }
    #consensus-observatory .cv-play { background:#164c43; color:#fff; border:0; border-radius:5px; padding:7px 13px; cursor:pointer }
    #consensus-observatory input[type=range] { width:100px; accent-color:#147365 }
    #consensus-observatory input[type=checkbox] { accent-color:#a84825 }
    #consensus-observatory .cv-panels { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); margin:18px 0 12px; gap:14px }
    #consensus-observatory figure { min-width:0; margin:0; border:1px solid #bfd2ca; background:#f5f9f6; border-radius:8px; padding:12px }
    #consensus-observatory h3 { margin:0; font-size:17px; line-height:1.25 }
    #consensus-observatory svg { display:block; width:100%; height:auto; overflow:visible }
    #consensus-observatory figcaption { font-size:12px; color:#46645c; min-height:2.8em }
    #consensus-observatory .cv-track { stroke:#c6d6d1; stroke-width:1; stroke-dasharray:3 4 }
    #consensus-observatory .cv-axis { font:10px system-ui; fill:#536d66 }
    #consensus-observatory .cv-edge { fill:none; stroke-width:1.2 }
    #consensus-observatory .cv-node { cursor:pointer; }
    #consensus-observatory .cv-node:focus { outline:2px solid #aa4528; outline-offset:2px }
    #consensus-observatory .cv-card { margin:8px 0; padding:10px 12px; background:#edf5f0; border-left:3px solid #267361; font-size:13px; overflow-wrap:anywhere }
    #consensus-observatory .cv-card p,#consensus-observatory .cv-result { margin:4px 0; line-height:1.55 }
    #consensus-observatory .cv-result { color:#31554b; font-size:13px }
    #consensus-observatory summary { cursor:pointer; padding:5px 0; font-weight:600 }
    @media(max-width:760px){ #consensus-observatory .cv-panels { grid-template-columns:1fr } }
  `;
  host.append(css);
  const layout = document.createElement("div");
  layout.innerHTML = `
    <p>Follow one home and its three neighbours as they receive addressed pages. Select a point in either view to inspect its original event and the readers who have its copy.</p>
    <div class="cv-tools">
      <label>Reader <select id="cv-reader"></select></label>
      <label>Page <input type="range" min="1" max="4" step="1" value="3" id="cv-edition"><output id="cv-value">3</output></label>
      <button type="button" class="cv-play" id="cv-play">Play the pages</button>
      <label><input type="checkbox" id="cv-control"> Halve chart distances</label>
    </div>
    <div class="cv-panels">
      <figure><h3>Committed pages and delivered copies</h3><svg id="cv-dag" role="group" aria-label="Directed graph of fifteen page commitments"></svg>
        <figcaption>Time runs upward. Solid lines join consecutive pages of a home. Dashed lines carry a neighbour’s page. Green points are in the selected reader’s book.</figcaption>
        <div class="our-universe"><span class="comparison-label">OUR UNIVERSE</span><p>LIGO’s Livingston instrument recorded GW150914 about 7 milliseconds before Hanford. Analysts compared two local strain records to identify one merger. The playback here advances one page at a time. A page or a drawn side matches no measured duration and no network on Earth. <a href="https://www.ligo.caltech.edu/page/press-release-gw150914">LIGO event timing ↗</a></p></div></figure>
      <figure><h3>Projection of the virtual spacetime</h3><svg id="cv-bulk" role="group" aria-label="Conformal time and one spatial projection of the same pages"></svg>
        <figcaption>Up the page runs the time of one map we drew (physicists call this kind conformal time). Horizontal position is one projection of three spatial coordinates. All-pairs tests use the three coordinates.</figcaption>
        <div class="our-universe"><span class="comparison-label">OUR UNIVERSE</span><p>In NIST’s photon Bell test, light needed 617 nanoseconds to travel between the detectors. The detections finished more than 40 nanoseconds before a signal could join them. That spacelike classification uses measured timing and separation. The fifteen plotted points have no identified physical coordinates in our universe. <a href="https://www.nist.gov/news-events/news/2015/11/nist-team-proves-spooky-action-distance-really-real">NIST detector timing ↗</a></p></div></figure>
    </div>
    <div class="cv-card" id="cv-detail" aria-live="polite"></div>
    <p class="cv-result" id="cv-agreement"></p>
    <div class="our-universe"><span class="comparison-label">OUR UNIVERSE</span><p>CMS identifies a collision by its run, luminosity section, event number and timestamp. Reopening its stored tracks gives another view of that collision. Opening one page here, with its holders and its copies, is the same kind of check. Four books, sixty occurrences and fifteen shared events are counts of this OPH run. There is no measured cosmic register with those addresses or predecessor links. <a href="https://opendata.cern.ch/visualise/events/CMS">Inspect a real CMS event ↗</a></p></div>
    <p class="cv-result" id="cv-test"></p>
    <div class="our-universe"><span class="comparison-label">OUR UNIVERSE</span><p>The null, timelike and spacelike counts and the distance-halving control refer to this finite set. In physical ranging, NASA times laser pulses returning from lunar reflectors, typically after about 2.5 seconds. Halving an inferred range while holding its measured travel time fixed would conflict with that calibration. The SI defines the vacuum speed of light as exactly 299,792,458 m/s. <a href="https://www.nasa.gov/missions/lro/laser-beams-reflected-between-earth-and-moon-boost-science/">NASA lunar laser ranging ↗</a> · <a href="https://www.bipm.org/en/committees/cg/cgpm/26-2018/resolution-1">BIPM unit definition ↗</a></p></div>
    <details><summary>What the chart establishes</summary>
    <p class="kid-box"><b>Short answer.</b> All 15 events fit one flat map of space and time, and stretched versions of it fit too. The notes cannot pick one.</p>
    <p>We took everything that led up to page 3 of home 0, including that page. One note comes before another exactly when a chain of pages and deliveries links them. For every pair we check that the map agrees: the later event sits higher, <i>Δη &gt; 0</i>, and no faster than light, <i>Δη² ≥ Δx² + Δy² + Δz²</i>. Coincident readings at different home addresses stay distinct.</p>
    <p>The events fit a flat map and also stretched versions of it. One example is an empty growing space with Einstein gravity, <i>a(η) = −1/η</i> with <i>Λ = 3</i> in map units. The notes do not pick that curvature. The thermal detector and ranging experiments use their own acquired clock records. Extending the chart to the entire sphere, or identifying these coordinates with each physical aperture, needs further comparisons.</p>
    <p id="cv-reference"></p>
    <div class="our-universe"><span class="comparison-label">OUR UNIVERSE</span><p>Fitting flat ΛCDM to Planck’s microwave spectra, astronomers conclude that space expands today at 67.4 ± 0.5 km/s/Mpc. That empirical fit uses calibrated physical units and includes matter. The selected path’s H = 1 and the example vacuum Λ = 3 use chart units. Its 70 fitted and 15 withheld returns belong to that apparatus. <a href="https://arxiv.org/abs/1807.06209">Planck cosmological parameter analysis ↗</a></p></div>
    <a href="data/consensus_view.js">Inspect the finite causal graphs and exact checks ↗</a></details>`;
  host.append(layout);
  const el = name => layout.querySelector("#cv-" + name);
  const ref = evidence.rangedReference;
  if (ref) {
    el("reference").textContent = "A separate 20-home routed experiment checks " +
      ref.pairs.toLocaleString("en-US") + " pairs of " + ref.events.toLocaleString("en-US") +
      " committed pages. On that same preparation observer 0 infers H = " + ref.H +
      " in its calibrated clock unit. It uses " + ref.fitted + " light returns to reconstruct the layout and checks " +
      ref.reserved + " reserved returns. This larger order test belongs to the Level 0 path protocol.";
  }
  const ns = "http://www.w3.org/2000/svg";
  function svgElement(name, attrs, text) {
    const element = document.createElementNS(ns, name);
    Object.entries(attrs).forEach(([key, value]) => element.setAttribute(key, value));
    if (text !== undefined) element.textContent = text;
    return element;
  }
  let row, selected, timer = null;
  function stop() {
    clearInterval(timer);
    timer = null;
    el("play").textContent = "Play the pages";
  }
  function selectLevel(level) {
    if (!evidence.byLevel[level]) return;
    stop();
    row = evidence.byLevel[level];
    el("reader").replaceChildren(...row.readers.map((h, i) => {
      const opt = document.createElement("option");
      opt.value = i; opt.textContent = "Home " + h; return opt;
    }));
    selected = row.nodes.length - 1;
    el("edition").value = 3;
    el("control").checked = false;
    render();
  }
  const label = n => n.home + " (page " + n.edition + ")";
  function diagram(target, bulk, visible, changed) {
    target.replaceChildren();
    target.setAttribute("viewBox", "0 0 420 205");
    const locations = row.nodes.map((n, i) => {
      const same = row.nodes.map((other,j) => other.edition === n.edition ? j : -1).filter(j => j >= 0);
      const p = n.xyz[0] * 0.87 - n.xyz[1] * 0.47 + n.xyz[2] * 0.15;
      const x = bulk ? 205 + p * 92 * (changed ? 0.5 : 1)
                     : 40 + (same.indexOf(i) + 0.5) * 368 / same.length;
      return [x, 176 - (n.edition - 1) * 70];
    });
    [1,2,3].forEach(v => {
      const y = 176 - (v-1)*70;
      target.append(svgElement("line", {x1:37,x2:408,y1:y,y2:y,class:"cv-track"}));
      target.append(svgElement("text", {x:1,y:y + 3,class:"cv-axis"}, bulk ? "η " + (v-5) : "page " + v));
    });
    if (bulk) target.append(svgElement("text", {x:225,y:201,class:"cv-axis","text-anchor":"middle"}, "spatial projection →"));
    if (bulk && changed) {
      const {fromIndex, toIndex} = row.control.example;
      const [x1,y1] = locations[fromIndex], [x2,y2] = locations[toIndex];
      target.append(svgElement("line",{x1,y1,x2,y2,stroke:"#c34620","stroke-width":4,opacity:0.85}));
    }
    row.nodes.forEach((n,i) => {
      const [x2,y2] = locations[i];
      n.parents.forEach(j => {
        const [x1,y1] = locations[j];
        const isLocal = row.nodes[j].home === n.home;
        target.append(svgElement("line", {x1,y1,x2,y2,class:"cv-edge",
          stroke:visible.has(i) ? "#669385" : "#c3d0ca",
          ...(isLocal ? {} : {"stroke-dasharray":"3 3"})}));
      });
    });
    row.nodes.forEach((n,i) => {
      const [x,y] = locations[i];
      const g = svgElement("g", {class:"cv-node",tabindex:0,role:"button",
        "aria-label":"Inspect home " + label(n), "aria-pressed":i === selected});
      g.append(svgElement("title", {}, "Home " + label(n)));
      g.append(svgElement("circle", {cx:x,cy:y,r:9,fill:"transparent"}));
      if (i === selected) g.append(svgElement("circle",{cx:x,cy:y,r:9,fill:"none",stroke:"#cc6339","stroke-width":2}));
      g.append(svgElement("circle", {cx:x,cy:y,r:5.4,fill:visible.has(i) ? "#1a6553" : "#e7eeeb",
        stroke:visible.has(i) ? "#195746" : "#9caea6","stroke-width":1.2}));
      const choose = () => { selected=i; render(); };
      g.addEventListener("click",choose);
      g.addEventListener("keydown",e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault(); choose(); target.querySelectorAll(".cv-node")[i].focus();
        }
      });
      target.append(g);
    });
  }
  function render() {
    const frame = row.frames[Number(el("edition").value)-1];
    const visible = new Set(frame.readers[Number(el("reader").value)]);
    const changed = el("control").checked;
    el("value").textContent = frame.edition;
    diagram(el("dag"),false,visible,false);
    diagram(el("bulk"),true,visible,changed);
    const n = row.nodes[selected];
    const holders = row.readers.filter((_,i) => frame.readers[i].includes(selected));
    const parents = n.parents.map(i => label(row.nodes[i])).join(", ") || "Opening page";
    const [x,y,z] = n.xyz.map(v => changed ? v / 2 : v);
    const detail = el("detail");
    detail.replaceChildren();
    const title = document.createElement("strong");
    title.textContent = "Home " + label(n) + " · " + (visible.has(selected) ? "in this reader’s notebook" : "not in this reader’s notebook");
    detail.append(title);
    const lines = [
      "Built from · " + parents,
      "Readers who hold it by page " + frame.edition + " · " + (holders.join(", ") || "none of these four readers"),
      "Chart (η, x, y, z) · (" + [n.eta, x, y, z].join(", ") + ")"
    ];
    if (n.originalTags.length) lines.push("Opening instrument records · " + n.originalTags.length + ", including " + n.originalTags[0]);
    for (const line of lines) {
      const p = document.createElement("p"); p.textContent=line; detail.append(p);
    }
    el("agreement").textContent = "By page " + frame.edition + " the four notebooks hold " + frame.occurrences
      + " copies of " + frame.unique + " different pages from the set shown. All four readers hold "
      + frame.agreed.length + " of the 15 pages, so those they can compare.";
    const a = row.audit, c=row.control;
    el("test").textContent = changed
      ? "Changed chart · halving spatial separations adds " + c.falseRelations + " causal pairs. The orange line joins home "
        + label(row.nodes[c.example.fromIndex]) + " to home " + label(row.nodes[c.example.toIndex])
        + ", which the actual books leave unordered."
      : "Exact 3+1D check · all " + a.pairs + " pairs agree in both directions. "
        + a.timelike + " are timelike, " + a.null + " null and " + a.spacelike + " spacelike.";
  }
  el("edition").addEventListener("input",() => { stop(); render(); });
  el("control").addEventListener("change",render);
  el("reader").addEventListener("change",render);
  el("play").addEventListener("click",() => {
    if (timer !== null) { stop(); return; }
    if (+el("edition").value >= 3) { el("edition").value=1; render(); }
    el("play").textContent="Pause";
    timer=setInterval(() => {
      el("edition").value=+el("edition").value+1; render();
      if (+el("edition").value === 4) stop();
    }, 950);
  });
  window.addEventListener("oph:level", event => selectLevel(event.detail.level));
  window.addEventListener("oph:tab",event => { if (event.detail.panel !== "bulk") stop(); });
  selectLevel(window.ophTestedLevel || 7);
})();
