(() => {
  "use strict";

  const namespace = "http://www.w3.org/2000/svg";
  const wmapUrl = "https://lambda.gsfc.nasa.gov/product/wmap/current/m_images.html";

  function node(name, className, text) {
    const item = document.createElement(name);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  }

  function vector(name, attributes = {}, text) {
    const item = document.createElementNS(namespace, name);
    for (const [key, value] of Object.entries(attributes)) item.setAttribute(key, value);
    if (text !== undefined) item.textContent = text;
    return item;
  }

  function source(label, address) {
    const link = node("a", "", label);
    link.href = address;
    return link;
  }

  function localTemperature(value) {
    if (value < 10000) return value.toFixed(5) + " K";
    const [mantissa, exponent] = value.toExponential(2).split("e");
    const superscripts = "⁰¹²³⁴⁵⁶⁷⁸⁹";
    return mantissa + " × 10" + String(Number(exponent)).split("").map(d => superscripts[Number(d)]).join("") + " K";
  }

  function attachStyles() {
    const style = node("style");
    style.textContent = `
      #sky-power-test {background:#fff;margin-bottom:1.5rem}
      #sky-power-test .sp-map {margin:.35rem 0 .7rem}
      #sky-power-test .sp-map img {display:block;width:100%;height:auto;aspect-ratio:2;object-fit:contain}
      #sky-power-test .sp-map a {display:block}
      #sky-power-test .sp-how {margin:.2rem 0 0}
      #sky-power-test figcaption {font:.8rem/1.35 var(--sans);color:var(--muted);margin-top:.35rem}
      #sky-power-test a {color:#076f68;text-decoration:underline;text-underline-offset:2px}
      #sky-power-test .sp-name {margin:.68rem 0 .05rem;font-size:.8rem}
      #sky-power-test .compare-three strong {font-size:clamp(.93rem,2vw,1.3rem)}
      #sky-power-test .sp-section {display:flex;align-items:center;justify-content:space-between;gap:8px 20px;flex-wrap:wrap;margin:1.35rem 0 .4rem}
      #sky-power-test .sp-section h3 {margin:0;font:650 clamp(1.2rem,2.1vw,1.47rem)/1.25 var(--sans);letter-spacing:-.03em}
      #sky-power-test .switcher {display:flex;gap:.45rem;align-items:center;flex-wrap:wrap}
      #sky-power-test .switcher button {min-height:38px}
      #sky-power-test .sp-chart {margin:0;max-width:900px}
      #sky-power-test .sp-chart svg {display:block;width:100%;height:auto;overflow:visible}
      #sky-power-test .sp-chart svg text {font:11px var(--sans);fill:#506579}
      #sky-power-test .sp-keys {display:flex;flex-wrap:wrap;gap:5px 18px;color:var(--muted);font:.84rem/1.45 var(--sans);margin:.5rem 0}
      #sky-power-test .sp-keys span {display:inline-flex;gap:6px;align-items:center}
      #sky-power-test .sp-keys i {display:inline-block;width:18px;border-top:2px solid #6654ae}
      #sky-power-test .sp-keys b {width:9px;height:9px;border:2px solid #ab5818;border-radius:50%;background:#fff}
      #sky-power-test .sp-keys em {width:7px;height:7px;background:#6654ae;transform:rotate(45deg)}
      #sky-power-test .sp-keys [hidden] {display:none}
      #sky-power-test .sp-outcome {margin:.4rem 0 1rem;color:#294356;font-size:.96rem;max-width:78ch}
      #sky-power-test .sp-table {width:auto;max-width:100%;border-collapse:collapse;color:var(--ink);margin:.8rem 0;font-variant-numeric:tabular-nums}
      #sky-power-test .sp-table :is(th,td) {padding:.3rem clamp(.32rem,1.4vw,1rem);text-align:right;border-bottom:1px solid var(--line);font-size:.84rem}
      #sky-power-test .sp-table :is(th,td):first-child {padding-left:0;text-align:left}
      #sky-power-test .sp-table caption {text-align:left;font-size:.88rem;color:var(--muted);padding-bottom:.3rem}
      @media (max-width:550px) {
        #sky-power-test .sp-map figcaption {min-height:2.5em;font-size:.72rem}
        #sky-power-test .sp-name {font-size:.72rem;margin-top:.4rem}
        #sky-power-test .compare-three strong {font-size:clamp(.77rem,3.2vw,.95rem)}
        #sky-power-test .sp-section {margin-top:1rem}
        #sky-power-test .sp-keys {gap:3px 12px;font-size:.76rem}
        #sky-power-test .sp-table :is(th,td) {padding-inline:.22rem;font-size:.75rem}
      }`;
    document.head.append(style);
  }

  function drawPower(svg, width, rows, full) {
    const w = Math.max(230, Math.round(width) || 580), h = w < 460 ? 162 : 180;
    const left = 46, right = w - 14, top = 23, bottom = h - 40;
    const x = ell => left + (ell - 37) / (356 - 37) * (right - left);
    const y = power => bottom - power / 6350 * (bottom - top);
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    const elements = [
      vector("title", {}, "Angular power of the microwave sky"),
      vector("desc", {}, full
        ? "A model curve and eleven nearly overlapping Planck measurements peak at patches about 0.8 degrees across."
        : "The model uses eight measured powers. Three diamond predictions lie below the observed circles; their errors are 1.32, 1.31 and 0.49 published error bars."),
      vector("text", {x:w < 460 ? 4 : left, y:11}, w < 460 ? "How patchy the sky is (taller = stronger spots)" : "How patchy the sky is at this patch size (taller = stronger spots)")
    ];
    for (const t of [0, 2000, 4000, 6000]) {
      elements.push(vector("line", {x1:left, x2:right, y1:y(t), y2:y(t), stroke:"#d9e2e8"}),
        vector("text", {x:left-7, y:y(t)+4, "text-anchor":"end"}, t.toLocaleString("en-US")));
    }
    // The same patch sizes label the chart of test 1 further down the page.
    const size = r => (360 / (r.degrees[0] + r.degrees[1])).toFixed(1) + "°";
    for (const i of (w < 430 ? [0, 6, 10] : [0, 2, 4, 6, 8, 10])) elements.push(vector("text", {x:x(rows[i].ell), y:bottom+16, "text-anchor":"middle"}, size(rows[i])));
    elements.push(vector("text", {x:(left+right)/2,y:h-4,"text-anchor":"middle"}, "Patch size on the sky  →  smaller patches"));
    const power = r => full ? r.referencePower : r.modelPower;
    const line = rows.map((r,i) => (i ? "L" : "M") + x(r.ell).toFixed(2) + " " + y(power(r)).toFixed(2)).join(" ");
    elements.push(vector("path", {d:line, fill:"none", stroke:"#6654ae", "stroke-width":2.7, "stroke-linejoin":"round"}));
    for (const r of rows) {
      const cx=x(r.ell), cy=y(r.earthPower), upper=y(r.earthPower+r.plusSigma), lower=y(r.earthPower-r.minusSigma);
      elements.push(vector("path", {d:`M${cx} ${upper}V${lower}M${cx-2.7} ${upper}h5.4M${cx-2.7} ${lower}h5.4`,stroke:"#ab5818", fill:"none"}),
        vector("circle",{cx,cy,r:3.2,stroke:"#ab5818",fill:"white","stroke-width":1.5}));
      if (!full && r.role === "withheld") {
        const py = y(power(r));
        elements.push(vector("path", {d:`M${cx} ${py-4}l4 4l-4 4l-4 -4Z`, fill:"#6654ae", stroke:"white","stroke-width":.65}));
      }
    }
    svg.replaceChildren(...elements);
  }

  function start() {
    const host = document.getElementById("sky-power-test");
    const book = window.OPH_CALIBRATED_SKY, history = window.OPH_MATCH_HISTORY?.byLevel;
    const earth = window.OPH_OUR_UNIVERSE;
    if (!host || host.dataset.ready || !book?.referenceSky || !history || !earth) return;
    host.dataset.ready = "true";
    attachStyles();
    const header = node("header", "brief");
    header.append(node("h2","","What does the sky look like?"),
      node("p","","Point a microwave telescope anywhere and you see a faint glow. Scientists think it is the oldest light there is. Each map shows the whole sky, flattened into an oval the way a world map flattens the globe. Red and yellow spots are a touch warmer than average, blue ones a touch cooler. The differences are tiny, about a ten-thousandth of a degree."));
    const grid = node("div");
    const Kid = window.Kid;
    const redshiftOf = n => n === "earth" ? earth.lastScatteringZ : history[n].redshift;
    function renderStrip() {
      const kit = "One microwave sky made from the lab’s recipe and blurred like the photograph beside it. The spots sit in other places than on our sky.";
      // A baby universe of Level n has 20 × 4^n homes, and its sky holds one number per home:
      // room for the spot sizes up to multipole √homes − 1 (tools/make_level_skies.py).
      const homes = n => 20 * 4 ** n, finest = n => 180 / (Math.floor(Math.sqrt(homes(n))) - 1);
      const fullSize = [4, 5, 6, 7, 8].map(n => `<a href="figures/sky-level${n}.png">${n === 4 ? "Level " : ""}${n}</a>`).join(" · ");
      Kid.strip(grid, {rows:true,
        picture:(n,big) => n === "earth"
          ? `<figure class="sp-map"><a href="figures/our-sky-wmap.png"><img src="figures/our-sky-wmap.png" width="480" height="240" loading="lazy" alt="The observed pattern of warmer and cooler microwave light across our sky."></a><figcaption>A photograph. <a href="${wmapUrl}">NASA’s WMAP satellite</a> took nine years over it.</figcaption></figure>`
          : big
          ? `<figure class="sp-map"><a href="figures/level202-sky-kit.png"><img src="figures/level202-sky-kit.png" width="480" height="240" loading="lazy" alt="${kit}"></a><figcaption>Painted from the scientist’s camera notes. The middle-sized spots come from the notes, the broadest blobs and the finest grain from the lab’s recipe. Blurred to WMAP’s sharpness, in NASA’s colours.</figcaption></figure>`
          : `<figure class="sp-map"><img src="figures/sky-level${n}-small.webp" width="480" height="240" loading="lazy" alt="The microwave sky of the Level ${n} universe: one temperature for each of its ${homes(n).toLocaleString("en-US")} homes, with its own roll of the dice."></figure>`,
        value:n => localTemperature(Kid.temperature(n)),
        caption:n => n === 202 || n === "earth" ? "the glow today" : homes(n).toLocaleString("en-US") + " homes",
        note:`<b>Why do the skies differ?</b> The lab’s recipe says how many spots of each size a sky gets, the same in every universe. Where the spots land is a roll of the dice, and every universe rolls its own. So compare the kind of pattern: how big the blobs are, how fine the speckle is, how much red there is. <b>Why are the small skies coarse?</b> The edge of a scientist’s map has room for one patch of sky per home, so each baby map shows one temperature per home. Level 4 has ${homes(4).toLocaleString("en-US")} homes. That is room for spots down to about ${finest(4).toFixed(1)}° across, and in its full-size map you can see the triangles. Every smaller spot is missing, so its sky is paler, with about a quarter of the red of ours. From Level 6 on, the homes are finer than the one-degree blur of WMAP’s camera, and the maps look alike apart from the dice. Full size: ${fullSize}. Their glow differs in temperature. In the scientists’ picture a small universe is young and has had little time and little room to cool. K stands for kelvin, degrees above absolute zero.`});
    }
    const compare = node("p","kid-note sp-how");
    compare.innerHTML = "The eye says the two big maps are the same kind of sky. The camera chart below checks eleven patch sizes. On the page Which is ours?, a separate scorecard checks our forecast against 613 measured sky bands. Two satellites appear on this page. NASA’s WMAP took the photograph. The Planck satellite, a later and sharper one, measured the numbers in the charts.";
    const section = node("div","sp-section");
    section.append(node("h3","","Do the patch sizes match our sky?"));
    const controls = node("div","switcher");
    controls.setAttribute("role","group");
    controls.setAttribute("aria-label","Choose the sky calibration");
    const supply = node("button","","All 11 sizes from Planck");
    const predict = node("button","","Leave out 3 sizes");
    supply.type = predict.type = "button";
    controls.append(supply,predict);section.append(controls);
    const graph = node("figure","sp-chart");
    const svg = vector("svg",{role:"img","aria-label":"Power by patch size in the Level 202 sky and in Planck’s observations"});
    const keys = node("div","sp-keys");
    const modelKey = node("span"), realKey = node("span"), predictKey = node("span");
    modelKey.append(node("i"),"The simulated sky at Level 202");
    realKey.append(node("b"),"Our sky, measured by the Planck satellite");
    predictKey.append(node("em"),"Guessed from the neighbouring sizes");
    keys.append(modelKey,realKey,predictKey);graph.append(keys,svg);
    const outcome = node("p","sp-outcome");outcome.setAttribute("aria-live","polite");
    const details = node("details","dive");
    const body = node("div","dive-body");
    details.append(node("summary","","What did the cameras measure, and what was supplied?"),body);
    const shortAnswer=node("p","kid-box");
    shortAnswer.append(node("b","","Short answer.")," The cameras measured 259,200 temperature differences. We supplied where they point, how sensitive they are and the pattern of the sky.");
    body.append(shortAnswer);
    const inputs=node("p","","In the Level 202 OPH Universe four model cameras measure 259,200 temperature differences across the sky. The scientist holds complete copies of all four camera books by page 8. A page number counts swaps of notes between neighbours. It is no clock time. The cameras’ pointing angles, their sensitivity and the sky’s pattern are part of the kit.");
    const means=node("p");
    means.append("The small spheres’ skies stay far hotter than ours. To compare their spots with ours, we turn each temperature difference into a share of that sky’s average, then scale it to Earth’s average of "+earth.temperatureK.toFixed(5)+" K. The temperatures and redshifts above come from the kit’s recipe for how the sky cools. Earth’s last-scattering redshift is inferred from the microwave data. ",source("Mean temperature measurement","https://doi.org/10.1088/0004-637X/707/2/916")," · ",source("Planck cosmological parameters",earth.planckTable));
    const camera=node("p");
    camera.append("Each band measures patch strength around one patch size. Scientists label a band by a number ℓ, and the patch size is about 180° divided by ℓ. The peak near ℓ = 225 corresponds to patches about 0.8° across. WMAP supplies Earth’s picture and the Planck satellite supplies the strength measurements. Our model rolls its own dice for where spots land, so matching the strength of each size says nothing about where each spot sits. ",source("Planck’s measured temperature bands",book.source.url));
    const comparison=node("p","","With all 11 strengths typed in, only the thermometer’s rounding can spoil the match, and it stays within "+(Math.ceil(1000*book.reference.maxGuaranteedSigma)/1000).toFixed(3)+" of one published error bar. With three powers withheld, a smooth curve through the other eight supplies their estimates. The error-bar comparisons below use Planck’s published uncertainty for each band.");
    const table=node("table","sp-table");
    table.append(node("caption","","The three sizes that were left out. Strengths are in µK², millionths of a degree squared."));
    const thead=node("thead"), head=node("tr");
    for(const name of ["Patch size (band ℓ)","Observed µK²","Guessed µK²","Miss in error bars"]) {
      const th=node("th","",name);th.scope="col";head.append(th);
    }
    thead.append(head);const tbody=node("tbody");
    for(const r of book.rows.filter(r=>r.role==="withheld")){
      const tr=node("tr");
      [(180/r.ell).toFixed(2)+"° ("+r.ell.toFixed(0)+")",Math.round(r.earthPower).toLocaleString("en-US"),Math.round(r.modelPower).toLocaleString("en-US"),r.residualSigma.toFixed(2).replace("-","−")].forEach(t=>tr.append(node("td","",t)));
      tbody.append(tr);
    }
    table.append(thead,tbody);
    const painting=node("p");
    painting.append("How the Level 202 picture was painted. The spots between half a degree and six degrees across are the ones in the camera book that reached the scientist. The broadest blobs and the finest grain lie outside that book. For those missing sizes we used our model’s growth curve, the matter and the starting ripples we supplied, and a second roll of the dice. Then we blurred everything to one degree, the sharpness of WMAP’s nine-year map, and painted it with NASA’s colours. Across eleven patch-size bins in the two finished pictures, the simulated power ranges from 72% to 119% of the WMAP image power. This compares two blurred pictures. The camera test below reads the original instrument books. The five baby maps come from a second script with the same recipe. It gives each universe its own roll of the dice and one temperature per home. ",source("The script that paints it","tools/make_kit_sky.py")," · ",source("The script for the baby skies","tools/make_level_skies.py")," · ",source("Their numbers","figures/level-skies.json"));
    body.append(inputs,painting,means,camera,comparison,table);
    host.replaceChildren(header,grid,compare,section,graph,outcome,details);
    let level = history[window.ophTestedLevel] && Number(window.ophTestedLevel) < 9 ? Number(window.ophTestedLevel) : 7;
    let full = true;
    function setLevel(n) {
      if(!history[n] || n < 4 || n > 8)return;
      level=n;
    }
    function draw() {
      drawPower(svg,graph.getBoundingClientRect().width,book.rows,full);
    }
    function version(all) {
      full=all;
      supply.setAttribute("aria-pressed",String(full));predict.setAttribute("aria-pressed",String(!full));
      predictKey.hidden=full;
      if(!grid.firstChild)renderStrip();
      outcome.textContent = full
        ? "The line runs through every circle. That is no surprise: the lab sets the strength of all 11 patch sizes to the Planck satellite’s measurements. What the match does show is that the numbers survive the trip. In the Level 202 OPH Universe four cameras, at homes 3, 7, 12 and 48, record the sky. The sharing rule copies their notes from home to home, and by page 8 the scientist holds them all. She does the arithmetic, and the numbers arrive unharmed. The peak says that spots about 0.8° across, about one and a half full Moons, are the strongest. The button “Leave out 3 sizes” hides three of those numbers and lets a smooth curve through the other eight guess them. Test 1 further down works the other way round: a recipe for the sound waves sets eight sizes, and three stay as set."
        : "Three of the 11 sizes are hidden, and a smooth curve through the other eight guesses them (the diamonds). The guessed peak comes out a little low, each time within two error bars. An error bar is the plus-or-minus that comes with a measurement, drawn here as the small stroke through each circle. This checks only that the curve is smooth. Test 1 further down, “Eight knobs come off the camera”, is harder and works the other way round: a recipe sets eight of the eleven sizes, and three stay as set.";
      draw();
    }
    supply.addEventListener("click",()=>version(true));
    predict.addEventListener("click",()=>version(false));
    window.addEventListener("oph:level",event=>setLevel(Number(event.detail?.level)));
    const resize=new ResizeObserver(draw);resize.observe(graph);
    setLevel(level);version(true);
  }

  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
