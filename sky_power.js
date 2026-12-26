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

  // Mollweide projection of the published ring-block means. Longitude 0 is at centre.
  function mapPicture(map) {
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 240;
    const context = canvas.getContext("2d");
    const picture = context.createImageData(canvas.width, canvas.height);
    const stops = [[18, 67, 129], [37, 145, 173], [215, 236, 217], [244, 176, 86], [160, 59, 43]];
    for (let row = 0; row < canvas.height; row++) {
      const v = 1 - 2 * (row + 0.5) / canvas.height;
      const theta = Math.asin(v), cosTheta = Math.cos(theta);
      const lat = Math.asin((2 * theta + Math.sin(2 * theta)) / Math.PI);
      const rr = Math.min(map.height - 1, Math.floor((0.5 - lat / Math.PI) * map.height));
      for (let col = 0; col < canvas.width; col++) {
        const u = 2 * (col + 0.5) / canvas.width - 1;
        if (u * u + v * v > 1) continue;
        const turn = u / (2 * cosTheta);
        const cc = Math.min(map.width - 1, Math.floor((turn - Math.floor(turn)) * map.width));
        const reading = map.values[rr * map.width + cc];
        const weight = Math.max(0, Math.min(4, 2 + 2 * reading / map.cap));
        const k = Math.min(3, Math.floor(weight)), blend = weight - k;
        const pos = 4 * (row * canvas.width + col);
        for (let ch = 0; ch < 3; ch++) {
          picture.data[pos + ch] = Math.round(stops[k][ch] * (1 - blend) + stops[k + 1][ch] * blend);
        }
        picture.data[pos + 3] = 255;
      }
    }
    context.putImageData(picture, 0, 0);
    return canvas.toDataURL("image/png");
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

  function makeCard(real) {
    const card = node("article");
    const heading = node("h4");
    const figure = node("figure", "sp-map");
    const image = node("img");
    image.width = 480;
    image.height = 240;
    const caption = node("figcaption");
    if (real) {
      image.src = "figures/our-sky-wmap.png";
      image.alt = "The observed pattern of warmer and cooler microwave light across our sky.";
      caption.append(source("NASA / WMAP", wmapUrl));
    } else {
      caption.textContent = "Simulated sky";
    }
    figure.append(image, caption);
    const temperature = node("strong"), redshift = node("strong");
    card.append(heading, figure, node("p", "sp-name", "Mean temperature"), temperature,
      node("p", "sp-name", "Redshift z"), redshift);
    return {card, heading, image, temperature, redshift};
  }

  function drawPower(svg, width, rows, full) {
    const w = Math.max(230, Math.round(width) || 580), h = w < 460 ? 162 : 180;
    const left = 40, right = w - 14, top = 23, bottom = h - 40;
    const x = ell => left + (ell - 37) / (356 - 37) * (right - left);
    const y = power => bottom - power / 6350 * (bottom - top);
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    const elements = [
      vector("title", {}, "Angular power of the microwave sky"),
      vector("desc", {}, full
        ? "A model curve and eleven nearly overlapping Planck measurements peak near angular degree 225."
        : "The model uses eight measured powers. Three diamond predictions lie below the observed circles; their errors are 1.32, 1.31 and 0.49 published error bars."),
      vector("text", {x:left, y:11}, "Earth-equivalent power (µK²)")
    ];
    for (const t of [0, 3000, 6000]) {
      elements.push(vector("line", {x1:left, x2:right, y1:y(t), y2:y(t), stroke:"#d9e2e8"}),
        vector("text", {x:left-7, y:y(t)+4, "text-anchor":"end"}, t.toLocaleString("en-US")));
    }
    const xticks = w < 430 ? [50, 225, 345] : [50, 100, 150, 225, 285, 345];
    for (const t of xticks) elements.push(vector("text", {x:x(t), y:bottom+16, "text-anchor":"middle"}, String(t)));
    elements.push(vector("text", {x:(left+right)/2,y:h-4,"text-anchor":"middle"}, "Angular degree ℓ  →  smaller patches"));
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
    header.append(node("h2","","What does the microwave sky look like?"),
      node("p","","The maps show warmer and cooler patches relative to each sky’s own mean. Both model observers receive the same fractional pattern."));
    const grid = node("div","compare-three");
    const cards = [makeCard(false),makeCard(false),makeCard(true)];
    grid.append(...cards.map(c => c.card));
    cards[1].heading.textContent = "Level 202 slice";
    cards[2].heading.textContent = "Our universe";
    cards[2].temperature.textContent = localTemperature(earth.temperatureK);
    cards[2].redshift.textContent = earth.lastScatteringZ.toLocaleString("en-US",{minimumFractionDigits:2});
    const section = node("div","sp-section");
    section.append(node("h3","","How closely do the patch sizes match?"));
    const controls = node("div","switcher");
    controls.setAttribute("role","group");
    controls.setAttribute("aria-label","Choose the sky calibration");
    const supply = node("button","","Supply all 11 bands");
    const predict = node("button","","Predict 3 bands");
    supply.type = predict.type = "button";
    controls.append(supply,predict);section.append(controls);
    const graph = node("figure","sp-chart");
    const svg = vector("svg",{role:"img","aria-label":"Power by patch size in the two model skies and in Planck’s observations"});
    const keys = node("div","sp-keys");
    const modelKey = node("span"), realKey = node("span"), predictKey = node("span");
    modelKey.append(node("i"),"Both model levels");
    realKey.append(node("b"),"Planck");
    predictKey.append(node("em"),"Predicted bands");
    keys.append(modelKey,realKey,predictKey);graph.append(keys,svg);
    const outcome = node("p","sp-outcome");outcome.setAttribute("aria-live","polite");
    const details = node("details","dive");
    const body = node("div","dive-body");
    details.append(node("summary","","What did the cameras measure, and what was supplied?"),body);
    const inputs=node("p","","Four model cameras measure 259,200 temperature differences across the sky. Observer 0 receives their complete copies by publication edition 8. That number counts copies in order. The camera’s pointing angles, sensitivity and the sky’s pattern are supplied.");
    const means=node("p");
    means.append("The small model stays much hotter under the fixed-area calibration. To compare patch strengths at different temperatures, we divide each temperature difference by the local mean, then express it at Earth’s mean of "+earth.temperatureK.toFixed(5)+" K. The heat and redshift numbers above come from the thermal history. Earth’s last-scattering redshift is inferred from the microwave data. ",source("Mean temperature measurement","https://doi.org/10.1088/0004-637X/707/2/916")," · ",source("Planck cosmological parameters",earth.planckTable));
    const camera=node("p");
    camera.append("Each band measures patch strength around one angular scale. The peak near ℓ = 225 corresponds to patches about 0.8° across. WMAP supplies Earth’s picture and Planck supplies the power measurements. Our model uses independently chosen phases, so matching band powers leaves the locations of individual patches free. Both model thumbnails average the original readings into blocks. ",source("Planck’s measured temperature bands",book.source.url));
    const comparison=node("p","","With all 11 powers supplied, thermometer rounding guarantees agreement within "+(Math.ceil(1000*book.reference.maxGuaranteedSigma)/1000).toFixed(3)+" of one published error bar. With three powers withheld, a smooth curve through the other eight supplies their estimates. The error-bar comparisons below use Planck’s published uncertainty for each band.");
    const table=node("table","sp-table");
    table.append(node("caption","","The three withheld comparisons"));
    const thead=node("thead"), head=node("tr");
    for(const name of ["Degree ℓ","Observed µK²","Predicted µK²","Error bars"]) {
      const th=node("th","",name);th.scope="col";head.append(th);
    }
    thead.append(head);const tbody=node("tbody");
    for(const r of book.rows.filter(r=>r.role==="withheld")){
      const tr=node("tr");
      [r.ell.toFixed(0),Math.round(r.earthPower).toLocaleString("en-US"),Math.round(r.modelPower).toLocaleString("en-US"),r.residualSigma.toFixed(2).replace("-","−")].forEach(t=>tr.append(node("td","",t)));
      tbody.append(tr);
    }
    table.append(thead,tbody);
    body.append(inputs,means,camera,comparison,table);
    host.replaceChildren(header,grid,section,graph,outcome,details);
    let level = history[window.ophTestedLevel] && Number(window.ophTestedLevel) < 9 ? Number(window.ophTestedLevel) : 7;
    let full = true;
    const maps = new Map();
    function setLevel(n) {
      if(!history[n] || n < 4 || n > 8)return;
      level=n;cards[0].heading.textContent="Level "+n;
      for(const [i,key] of [[0,n],[1,202]]){
        cards[i].temperature.textContent=localTemperature(history[key].temperatureK);
        cards[i].redshift.textContent=history[key].redshift.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
      }
    }
    function draw() {
      drawPower(svg,graph.getBoundingClientRect().width,book.rows,full);
    }
    function version(all) {
      full=all;
      supply.setAttribute("aria-pressed",String(full));predict.setAttribute("aria-pressed",String(!full));
      predictKey.hidden=full;
      if(!maps.has(full))maps.set(full,mapPicture(full ? book.referenceSky : book.sky));
      const alt = "Synthetic microwave map with independently chosen patch positions. "+(full ? "All eleven band powers were supplied." : "Eight band powers were supplied and three were estimated.");
      for(const card of cards.slice(0,2)) {card.image.src=maps.get(full);card.image.alt=alt;}
      outcome.textContent = full
        ? "All 11 bands match within the measurement errors because their observed strengths were supplied."
        : "With eight bands supplied, the predicted peak is slightly lower than Planck’s. All three predictions fall within two error bars. One falls within one.";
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
