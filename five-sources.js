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
  const brief = home => { const s = String(home); if (s.length > 12) return s.slice(0, 4) + "…" + s.slice(-4) + " (" + s.length + " digits)"; return /^[0-9]+$/.test(s) ? Number(s).toLocaleString("en-GB") : s; };
  const town = (home, rail) => "home " + brief(home) + ", notebook " + rail;
  function board(view, row) {
    const svg = shape("svg", {viewBox:"0 0 176 155", role:"img",
      "aria-label":Object.keys(row.pages).length+" of 10 pairs have a page. Selected pair "+choice.value+"."});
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
    view.rate.textContent="All ten in "+complete+" of "+records.length+" placements.";
    view.absent.hidden=Boolean(w);
    view.detail.hidden=!w;
    view.absent.textContent=pair+" · No listener’s page for this pair reached Ada in this run.";
    if (!w) {view.detail.open=false; return;}
    view.summary.textContent=pair+" · who heard exactly these two?";
    view.facts.replaceChildren();
    for (const c of pair) {
      const i=c.charCodeAt(0)-65;
      fact(view.facts,"Flash "+c,town(...row.sources[i]));
    }
    fact(view.facts,"Listener",town(w.home,w.lane)+" · wrote the page at her receipt "+w.writer);
    fact(view.facts,"Bea",town(...row.readers[1])+" · took the page from Ada");
    fact(view.facts,"Ada",town(...row.readers[0])+" · Bea’s next payment was back at her receipt "+w.ada);
    if (w.chart) fact(view.facts,"The page on one map that fits","(time, x, y, z) = ("+w.chart.map(v=>v.toFixed(3)).join(", ")+"). Many other maps fit as well, and the units are arbitrary.");
    fact(view.facts,"Label of the page",w.id);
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
      const option=elem("option","Run "+r.seed+(level===5?(r.seed<17?" · places as on Level 4":" · new places"):""));
      option.value=r.seed;
      seed.append(option);
    });
    seed.value=level===5?"3":"1";
    label.append(seed);
    const figure=elem("div",undefined,"five-figure"),total=elem("strong",undefined,"five-value");
    const rate=elem("p",undefined,"five-rate"),absent=elem("p",undefined,"five-absence");
    const detail=elem("details",undefined,"five-receipt"),summary=elem("summary"),facts=elem("dl");
    const link=elem("a","Link to this page","five-permalink");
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
    const svg=shape("svg",{viewBox:"0 0 176 155",role:"img","aria-label":flat?"A flat drawing of the four spacecraft. Its sixth distance does not match the measured one.":"Four spacecraft form a pyramid. The dashed line drops from the fourth to the plane of the other three."});
    svg.append(shape("polygon",{points:points.slice(0,3).map(p=>p.join(",")).join(" "),class:"five-plane"}));
    const join=(p,q,cls)=>svg.append(shape("line",{x1:p[0],y1:p[1],x2:q[0],y2:q[1],class:cls}));
    for(let i=0;i<3;i++)join(points[i],points[3],flat&&i===2?"five-bad-line":"five-baseline");
    if(!flat)join(points[3],project([dx,dy,0]),"five-height");
    points.forEach(([x,y],i)=>{
      svg.append(shape("circle",{cx:x,cy:y,r:5,class:"five-satellite"}),shape("text",{x:x+6,y:y-6,class:"five-sat-name"},String(i+1)));
    });
    root.querySelector("#five-earth-figure").replaceChildren(svg);
    flatButton.textContent=flat?"Show the measured pyramid":"Try drawing it flat";
    root.querySelector("#five-earth-number").textContent=flat?distances["34"].toFixed(2)+" km":earth.height.toFixed(2)+" km";
    root.querySelector("#five-earth-caption").textContent=flat?"The sixth distance as measured. The two flat drawings need "+earth.flatPredictions.map(x=>x.toFixed(2)).join(" km or ")+" km.":"Height of the fourth spacecraft above the plane of the other three. Distances can show a third dimension. A pattern of before and after cannot.";
  }
  flatButton.addEventListener("click",()=>{
    flatButton.setAttribute("aria-pressed",String(flatButton.getAttribute("aria-pressed")!=="true"));
    earthDrawing();
  });
  earthDrawing();
  const rich=root.querySelector("#five-richer");
  for(const r of data.largerBooks){
    const card=elem("section"),title=elem("b",(r.level===202?"Level 202 patch":"Level "+r.level)+" · run "+r.seed);
    card.append(title,elem("strong",r.pages+" of 31 pages"),elem("span","by Ada’s receipt "+r.clock),
                elem("small","In "+(r.ordered-r.pages)+" of "+(r.tested-r.pages)+" cases one page could have influenced another."));
    rich.append(card);
  }
  root.querySelector("#five-last-ack").textContent=data.refinement.lastAck;
  const forecasts=root.querySelector("#five-expansion");
  for(const [key,name] of [["static","Standing still"],["radiation","Growing · filled with light"],["dust","Growing · filled with dust"]]) {
    const tr=elem("tr"),heading=elem("th",name),values=data.suggestedLightTest[key];
    const plain=v=>v.includes("/")?v+" ("+v.split("/").map(Number).reduce((a,b)=>a/b).toFixed(2)+")":v;
    heading.scope="row";tr.append(heading,elem("td",plain(values.redshift)),elem("td",plain(values.volume)));forecasts.append(tr);
  }
  const clock=data.clock, num=n=>n.toLocaleString("en-US");
  const {patch, held, exclusion}=data.jointTests;
  root.querySelector("#five-joint-clock").textContent=
    "On the Level 202 patch they do. One flat map holds all "+patch.pages+" pages and "+
    patch.clockTicksPerHome+" ticks of each clock, and all "+num(patch.total)+" comparisons agree, "+
    num(patch.cross)+" of them between a page and a tick. This could have failed. Maps of a growing universe fit as well, but we chose the growth so slow, less than one part in ten thousand over the whole book, that they are the flat map again.";
  const fraction=r=>r.split("/").map(Number).reduce((a,b)=>a/b);
  root.querySelector("#five-broken-clock").textContent=
    "On Level 4 run 1 and on Level 5 run 3 one flat map still holds the five flashes, the ten pair pages and both clocks. "+
    "Then Ada opens one more Level 5 page, from a listener who heard A, C, D and E. Four pages now contradict the simple map. That map says: space is flat, Ada drifts freely, each of her "+
    held.clockTicksPerHome+" ticks is equally long and every ray of light that can arrive shows up in a notebook. "+
    "Here is the clash. Stick two pins in a globe for the directions in which Ada would see two of the pages. The straight line through the globe from pin to pin would have to be longer than "+
    fraction(exclusion.chordGreaterThan).toFixed(3)+" globe radii. Yet a zigzag of three steps by way of the other two pages is at most "+
    fraction(exclusion.pathAtMost).toFixed(3)+" long. A detour cannot be shorter than the straight line. A growing universe does not help, unless distances grow more than "+num(exclusion.scaleFactorRatioExcludedThrough)+"-fold between her ticks 53 and 67, and no such map has been shown to fit. So at least one of the four assumptions is wrong. The pages do not say which.";
  root.querySelector("#five-clock-check").textContent="Bea lives next door to Ada, and her hand points at Ada once in every three payments. So the news that Ada has of Bea’s clock moves in jumps: "+clock.latest.join(", ")+" on three receipts in a row. Two clocks that drift freely through flat space and tick evenly cannot show such jumps. Count one tick for every "+clock.creditsPerTick+" receipts and the jumps even out. With that one setting all "+num(clock.primary)+" clock comparisons of the four runs agree. That was close to certain beforehand: both clocks follow the steady rhythm of three doors. On the patch we then changed the order of the payments. Ada’s rhythm slipped by one tick, "+clock.shuffledMisses+" of "+num(clock.shuffledPatch)+" comparisons missed, and setting the two clocks against each other again repaired every one. Each clock here is a dial with three positions that moves one step per receipt. We handed over the dial, its starting mark and the rule “one receipt, one step”. A tick has no length in seconds.";
})();
