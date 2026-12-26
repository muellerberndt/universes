"use strict";
(() => {
  const root = document.getElementById("five-source-dimension");
  const data = window.fiveSourceRecords;
  if (!root || !data) return;
  const mode = root.querySelector("#five-mode");
  const choice = root.querySelector("#five-pair");
  const views = new Map();
  const pairs = Array.from(choice.options, o => o.value);
  const xy = [[88,18],[150,60],[126,136],[50,136],[26,60]];
  const svgNS = "http://www.w3.org/2000/svg";
  const elem = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  function shape(tag, attributes, text) {
    const e = document.createElementNS(svgNS, tag);
    for (const [k,v] of Object.entries(attributes)) e.setAttribute(k, v);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const letter = i => String.fromCharCode(65+i);
  const town = (home, rail) => "home " + home + ", notebook " + rail;
  function board(view, row) {
    const svg = shape("svg", {viewBox:"0 0 176 155", role:"img",
      "aria-label":Object.keys(row.pages).length+" returned pairs. Selected pair "+choice.value+"."});
    const ordered = pairs.filter(p=>p!==choice.value).concat(choice.value);
    for (const pair of ordered) {
      const [[x1,y1],[x2,y2]] = Array.from(pair, c=>xy[c.charCodeAt(0)-65]);
      const group = shape("g", {class:(row.pages[pair]?"five-present":"five-absent")+(pair===choice.value?" five-picked":"")});
      group.append(shape("line",{x1,y1,x2,y2}),shape("line",{x1,y1,x2,y2,class:"five-hit"}));
      group.addEventListener("click",()=>{
        choice.value=pair;
        drawAll();
        if (row.pages[pair]) view.detail.open=true;
      });
      svg.append(group);
    }
    xy.forEach(([cx,cy],i)=>{
      const selected = choice.value.includes(letter(i));
      svg.append(shape("circle",{cx,cy,r:9,class:selected?"five-node selected":"five-node"}),
                 shape("text",{x:cx,y:cy+3.5,class:"five-letter","text-anchor":"middle"},letter(i)));
    });
    return svg;
  }
  function fact(list, name, value) {
    list.append(elem("dt",name),elem("dd",value));
  }
  function show(view) {
    const records = data.cases.filter(r=>r.level===view.level && r.mode===mode.value);
    const row = records.find(r=>r.seed===Number(view.seed.value));
    const pair = choice.value, w = row.pages[pair];
    view.figure.replaceChildren(board(view,row));
    view.total.textContent=Object.keys(row.pages).length+" of 10 pairs";
    const complete=records.filter(r=>Object.keys(r.pages).length===10).length;
    view.rate.textContent="All ten in "+complete+" of "+records.length+" tested placements.";
    view.absent.hidden=Boolean(w);
    view.detail.hidden=!w;
    view.absent.textContent=pair+" · No matching page reached Ada in this run.";
    if (!w) {view.detail.open=false; return;}
    view.summary.textContent=pair+" · Receipt "+w.id;
    view.facts.replaceChildren();
    for (const c of pair) {
      const i=c.charCodeAt(0)-65;
      fact(view.facts,"Flash "+c,town(...row.sources[i]));
    }
    fact(view.facts,"Listener",town(w.home,w.lane)+" · credit "+w.writer);
    fact(view.facts,"Bea",town(...row.readers[1])+" · echoed this page");
    fact(view.facts,"Ada",town(...row.readers[0])+" · acknowledgment on credit "+w.ada);
    if (w.chart) fact(view.facts,"One fitted chart","(time, x, y, z) = ("+w.chart.map(v=>v.toFixed(3)).join(", ")+") rounded to 0.001 chart units.");
    const url=new URL(location.href);
    url.searchParams.set("five-level",String(view.level));url.searchParams.set("five-run",String(row.seed));
    url.searchParams.set("five-mode",row.mode);url.searchParams.set("five-pair",pair);
    url.hash="five-source-dimension";
    view.link.href=url.href;
  }
  function drawAll() { views.forEach(show); }
  for (const card of root.querySelectorAll("[data-five-level]")) {
    const level=Number(card.dataset.fiveLevel);
    const label=elem("label","Placement "),seed=elem("select");
    seed.setAttribute("aria-label","Placement on Level "+level);
    data.cases.filter(r=>r.level===level && r.mode==="opposite").forEach(r=>{
      const option=elem("option","Run "+r.seed+(level===5?(r.seed<17?" · continued":" · fresh"):""));
      option.value=r.seed;
      seed.append(option);
    });
    seed.value=level===5?"3":"1";
    label.append(seed);
    const figure=elem("div",undefined,"five-figure"),total=elem("strong",undefined,"five-value");
    const rate=elem("p",undefined,"five-rate"),absent=elem("p",undefined,"five-absence");
    const detail=elem("details",undefined,"five-receipt"),summary=elem("summary"),facts=elem("dl");
    const link=elem("a","Link to this receipt","five-permalink");
    detail.append(summary,facts,link);card.append(label,figure,total,rate,detail,absent);
    const view={level,seed,figure,total,rate,detail,summary,facts,absent,link};
    views.set(level,view);
    seed.addEventListener("change",()=>show(view));
  }
  mode.addEventListener("change",drawAll);choice.addEventListener("change",drawAll);
  drawAll();
  const params=new URLSearchParams(location.search);
  const linked=views.get(Number(params.get("five-level")));
  if(linked && pairs.includes(params.get("five-pair")) &&
      data.cases.some(r=>r.level===linked.level && String(r.seed)===params.get("five-run") && r.mode===params.get("five-mode"))) {
    linked.seed.value=params.get("five-run");mode.value=params.get("five-mode");choice.value=params.get("five-pair");
    drawAll();linked.detail.open=!linked.detail.hidden;
  }

  const earth=data.earth, distances=earth.distances;
  const flatButton=root.querySelector("#five-flat");
  function earthDrawing() {
    const flat=flatButton.getAttribute("aria-pressed")==="true";
    const base=distances["12"];
    const along=(a,b)=>(a*a+base*base-b*b)/(2*base);
    const cx=along(distances["13"],distances["23"]),cy=Math.sqrt(distances["13"]**2-cx**2);
    const dx=along(distances["14"],distances["24"]);
    const dy=(distances["13"]**2+distances["14"]**2-distances["34"]**2-2*cx*dx)/(2*cy);
    const project=([x,y,z])=>[26+5.2*x+1.65*y,122-2.1*y-4.6*z];
    const points=[[0,0,0],[base,0,0],[cx,cy,0],flat?[dx,Math.sqrt(distances["14"]**2-dx**2),0]:[dx,dy,earth.height]].map(project);
    const svg=shape("svg",{viewBox:"0 0 176 155",role:"img","aria-label":flat?"One planar candidate misses the measured final baseline":"Four spacecraft form a tetrahedron. The dashed height drops to the plane of spacecraft 1, 2 and 3."});
    svg.append(shape("polygon",{points:points.slice(0,3).map(p=>p.join(",")).join(" "),class:"five-plane"}));
    const join=(p,q,cls)=>svg.append(shape("line",{x1:p[0],y1:p[1],x2:q[0],y2:q[1],class:cls}));
    for(let i=0;i<3;i++)join(points[i],points[3],flat&&i===2?"five-bad-line":"five-baseline");
    if(!flat)join(points[3],project([dx,dy,0]),"five-height");
    points.forEach(([x,y],i)=>{
      svg.append(shape("circle",{cx:x,cy:y,r:5,class:"five-satellite"}),shape("text",{x:x+6,y:y-6,class:"five-sat-name"},String(i+1)));
    });
    root.querySelector("#five-earth-figure").replaceChildren(svg);
    flatButton.textContent=flat?"Show the measured formation":"Try drawing it flat";
    root.querySelector("#five-earth-number").textContent=flat?distances["34"].toFixed(2)+" km":earth.height.toFixed(2)+" km";
    root.querySelector("#five-earth-caption").textContent=flat?"Measured last side. The two flat drawings predict "+earth.flatPredictions.map(x=>x.toFixed(2)).join(" or ")+" km.":"Height of MMS4 above the plane of the other three spacecraft.";
  }
  flatButton.addEventListener("click",()=>{
    flatButton.setAttribute("aria-pressed",String(flatButton.getAttribute("aria-pressed")!=="true"));
    earthDrawing();
  });
  earthDrawing();
  const rich=root.querySelector("#five-richer");
  for(const r of data.largerBooks){
    const card=elem("section"),title=elem("b",(r.level===202?"202 patch":"Level "+r.level)+" · run "+r.seed);
    card.append(title,elem("strong",r.pages+" / 31"),elem("span","by Ada’s credit "+r.clock),
                elem("small",r.ordered+" of "+r.tested+" directed comparisons were in causal order."));
    rich.append(card);
  }
  root.querySelector("#five-last-ack").textContent=data.refinement.lastAck;
  const forecasts=root.querySelector("#five-expansion");
  for(const [key,name] of [["static","Static vacuum"],["radiation","Expanding · radiation"],["dust","Expanding · dust"]]) {
    const tr=elem("tr"),heading=elem("th",name),values=data.suggestedLightTest[key];
    heading.scope="row";tr.append(heading,elem("td",values.redshift),elem("td",values.volume));forecasts.append(tr);
  }
  const clock=data.clock, num=n=>n.toLocaleString("en-US");
  const {patch, held, exclusion}=data.jointTests;
  root.querySelector("#five-joint-clock").textContent=
    "On the bounded Level 202 patch, all "+patch.pages+" signed events fit one flat spacetime map with "+
    patch.clockTicksPerHome+" ticks from each observer. All "+num(patch.total)+" comparisons passed, including "+
    num(patch.cross)+" between pages and clock ticks. Even with those clocks, a gently expanding universe filled with dust or radiation also fits.";
  const fraction=r=>r.split("/").map(Number).reduce((a,b)=>a/b);
  root.querySelector("#five-broken-clock").textContent=
    "On whole Levels 4 and 5, one map per run fits the five flashes, all ten pair pages and both clocks. "+
    "Then Ada opens one more Level 5 page, from a listener who heard four flashes. Four pages now contradict a flat map with Ada coasting and ticking uniformly. "+
    "Imagine two pins on a globe. The straight gap between them would have to exceed "+
    fraction(exclusion.chordGreaterThan).toFixed(3)+", yet a three-step route between them is at most "+
    fraction(exclusion.pathAtMost).toFixed(3)+". A detour cannot be shorter than the straight route. Ada’s book contains "+
    held.clockTicksPerHome+" ticks. Even an expanding three-dimensional map with flat spatial slices fails if Ada rides with that expansion and distances grow by at most a factor of "+num(exclusion.scaleFactorRatioExcludedThrough)+" between her ticks 53 and 67. That includes ordinary expanding dust and radiation maps. Faster growth has no demonstrated fit here. A changing clock rate, acceleration or delayed delivery could change the answer.";
  root.querySelector("#five-clock-check").textContent="Ada tried ticking on every credit. On three successive ticks the latest stamp she knew from Bea read "+clock.latest.join(", ")+". If every possible causal contact was recorded, two freely coasting observers with uniformly ticking clocks in flat space cannot explain that jump. Counting one tick per "+clock.creditsPerTick+" credits let the same relative clock setting fit all "+num(clock.primary)+" comparisons across four runs. Changing the payment order on the 202 patch made "+clock.shuffledMisses+" of "+num(clock.shuffledPatch)+" comparisons miss. The two observers would need a fresh clock comparison. Each observer can have a three-position quantum dial driven by its own modular flow. Every third incoming credit brings its hand back to zero. The sketch supplies the dial, its starting mark and the rule connecting each credit to a turn. A tick has no measured duration in seconds here.";
})();
