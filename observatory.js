"use strict";

(() => {
  const get = id => document.getElementById(id);
  const matched = window.OPH_MATCH_HISTORY;
  const smallBooks = matched.byLevel;
  const endpoint = smallBooks[202];
  const earth = window.OPH_OUR_UNIVERSE;
  const runs = window.OPH_PUBLICATION;
  const forecast = window.OPH_LEVEL_FORECAST;
  const deep = window.OPH_DEEP_RECEIVERS;
  const tones = ["#087c72","#7157bf","#ab5818"];
  const billionYears = 31557600 * 1e9;
  const integer = value => value.toLocaleString("en-US");
  let level = window.ophTestedLevel;
  const worldNames = () => ["Level " + level, "Level 202 OPH Universe", "Our universe"];
  const Kid = window.Kid;

  function number(value, digits=3) {
    const [m,e] = value.toExponential(digits-1).split("e");
    return m + " × 10<sup>" + Number(e).toString().replace("-","−") + "</sup>";
  }
  function time(seconds, precision=3) {
    if (seconds < 1) return number(seconds,precision) + " s";
    if (seconds < billionYears/10) return (seconds/31557600).toLocaleString("en-US",{maximumSignificantDigits:4}) + " years";
    return (seconds/billionYears).toFixed(precision) + " billion years";
  }
  function metric(key, value) {
    if (key === "ageSeconds") return time(value,4);
    if (key === "temperatureK") return (value>10000?number(value,4):value.toFixed(5))+" K";
    return number(value,4)+" m³";
  }
  function triple(titles, contents) {
    return '<div class="compare-three">' + titles.map((title,i) =>
      `<article><h4>${title}</h4>${contents[i]}</article>`).join("")+'</div>';
  }
  function setup(canvas) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return null;
    const scale = Math.min(2,window.devicePixelRatio||1);
    const w = Math.round(width*scale), h = Math.round(height*scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,width,height);
    return {ctx,width,height};
  }
  function pen(ctx,x,y,r,color) {
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.arc(x,y,r,0,2*Math.PI);
    ctx.fill();
  }
  function wirePlayer(button,slider,render,panel,duration) {
    const label = button.textContent;
    const min = Number(slider.min), max = Number(slider.max);
    let frame;
    function pause() {
      if (frame) cancelAnimationFrame(frame);
      frame = null;
      button.textContent=label;
      button.setAttribute("aria-pressed","false");
    }
    slider.oninput=()=>{pause();render();};
    button.onclick=()=>{
      if (frame) {pause();return;}
      if (Number(slider.value)===max || button.dataset.started!=="yes") slider.value=min;
      button.dataset.started="yes";
      button.textContent="Pause";
      button.setAttribute("aria-pressed","true");
      const start=performance.now() - duration*(slider.value-min)/(max-min);
      let prior;
      function tick(now) {
        slider.value = Math.min(max, min+(max-min)*(now-start)/duration);
        if (slider.value!==prior) render();
        prior=slider.value;
        if (Number(slider.value)>=max) pause();
        else frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
    };
    window.addEventListener("oph:tab",e=>{if(e.detail.panel!==panel) pause();});
    document.addEventListener("visibilitychange",()=>{if(document.hidden) pause();});
    button.setAttribute("aria-pressed","false");
  }

  // Project the original 1,280 triangular homes. Distances are checked
  // against the archived complete local page counts at every edition.
  const globe = get("book-globe");
  const mesh = window.OPH_LEVEL3;
  const book = window.OPH_SETTLEMENT.perHome[0];
  const hops = Array(mesh.homeCount).fill(-1);
  const queue = [0];
  hops[0] = 0;
  for (const h of queue) {
    for (const peer of mesh.homes[h].neighbors) {
      if (hops[peer]!==-1) continue;
      hops[peer]=hops[h]+1;
      queue.push(peer);
    }
  }
  if (!book.known.every((value,k)=>hops.filter(d=>d<=k).length===value))
    throw Error("The displayed propagation disagrees with the settled sphere");
  function showGlobe() {
    const surface=setup(globe);
    if (!surface) return;
    const {ctx,width,height}=surface;
    const edition=Number(get("globe-step").value);
    const radius=Math.min(width*.40,height*.455);
    const x0=width/2, y0=height*.49;
    const first=mesh.homes[0].face.map(v=>mesh.vertices[v]);
    const home=first[0].map((_,i)=>first.reduce((total,v)=>total+v[i],0)/3);
    // Follow the travelling front toward the far side of the sphere.
    const yaw=Math.atan2(-home[0],home[2])+.48-Math.PI*(edition-1)/48;
    const tilt=.18;
    const points=mesh.vertices.map(([x,y,z])=>{
      const u=x*Math.cos(yaw)+z*Math.sin(yaw);
      const w=z*Math.cos(yaw)-x*Math.sin(yaw);
      return [x0+radius*u,y0-radius*(y*Math.cos(tilt)-w*Math.sin(tilt)),w*Math.cos(tilt)+y*Math.sin(tilt)];
    });
    ctx.save();
    ctx.translate(x0,y0);
    ctx.scale(1,.105);
    const shadow=ctx.createRadialGradient(0,radius*9.5,0,0,radius*9.5,radius*.86);
    shadow.addColorStop(0,"#19395426");
    shadow.addColorStop(1,"#19395400");
    pen(ctx,0,radius*9.5,radius*.86,shadow);
    ctx.restore();
    const faces=mesh.homes.map(h=>{
      const vertices=h.face.map(i=>points[i]);
      const depth=vertices.reduce((s,v)=>s+v[2],0)/3;
      return {vertices,depth,id:h.id};
    }).filter(f=>f.depth>-.1).sort((a,b)=>a.depth-b.depth);
    for (const {vertices,depth,id} of faces) {
      const value=hops[id]+1;
      const brightness=depth*12 - .021*(vertices[0][0]-x0) - .026*(vertices[0][1]-y0);
      ctx.fillStyle= value===edition ? "#f5b745" : value<edition ?
        `hsl(${175+depth*5},56%,${34+brightness}%)` :
        `hsl(206,35%,${82+brightness}%)`;
      ctx.beginPath();
      for (const [x,y] of vertices) ctx.lineTo(x,y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle=value<=edition ? "#14665c80" : "#8196ad78";
      ctx.lineWidth=.7;
      ctx.stroke();
    }
    const corner=first.map((_,i)=>points[mesh.homes[0].face[i]]);
    const centre=corner[0].map((_,i)=>corner.reduce((s,v)=>s+v[i],0)/3);
    if (centre[2]>.16) {
      const [x,y]=centre;
      pen(ctx,x,y,6,"white");
      pen(ctx,x,y,4,"#192e46");
      ctx.beginPath();
      ctx.moveTo(x,y);
      const labelX=Math.max(30,x0-radius-29);
      ctx.lineTo(labelX,y-38);
      ctx.strokeStyle="#193c49";
      ctx.lineWidth=1.2;
      ctx.stroke();
      ctx.font="600 12px system-ui";
      ctx.textAlign="center";
      ctx.fillStyle="#152f41";
      ctx.fillText("Home 0",labelX,y-43);
    }
    const count=integer(book.known[edition-1]);
    get("globe-count").textContent="Home 0 has heard from "+count+" of 1,280 homes";
    get("globe-page").textContent="Page "+edition;
    globe.setAttribute("aria-label",`Page ${edition}. Home 0, the astronomer, has notes from ${count} homes, with the newest ones in gold.`);
  }
  wirePlayer(get("globe-play"),get("globe-step"),showGlobe,"sketch",7200);
  new ResizeObserver(showGlobe).observe(globe);

  function summary() {
    const row=smallBooks[level], ref=matched.comparison;
    const star=n=>n===202||n==="earth";
    // Bars compare the baby universes with each other. Each is twice the one above.
    const share=(n,value,full)=>star(n)?undefined:100*value/full;
    const ageCell=n=>{
      const s=Kid.age(n);
      return {html:star(n)?Kid.time(s):Kid.sci(s)+" s", bar:share(n,s,Kid.age(8)),
        sub:n==="earth"?"from the Planck satellite’s map of the sky, ± 0.023 billion years":
          n===202?Kid.sci(s/Kid.TICK,3)+" clock ticks":Math.round(s/Kid.TICK)+" clock ticks"};
    };
    const sizeCell=n=>{
      const r=Kid.radius(n);
      return {html:Kid.length(r), bar:share(n,r,Kid.radius(8)),
        sub:star(n)?(r/Kid.LIGHT_YEAR/1e9).toFixed(1)+" billion light-years"+(n==="earth"?", worked out from the same map":""):""};
    };
    const skyCell=n=>{
      const t=Kid.temperature(n);
      return {html:Kid.kelvin(t), bar:share(n,t,Kid.temperature(4)),
        sub:star(n)?(t-273.15).toFixed(2).replace("-","−")+" °C":""};
    };
    Kid.board(get("quick-numbers"),{
      columns:[
        {label:"Age",hint:"what its astronomer infers",cell:ageCell},
        {label:"Size",hint:"how far its astronomer can see",cell:sizeCell},
        {label:"Sky temperature",short:"Sky",hint:"of the glow that fills its sky",cell:skyCell}],
      gap:"Each level up doubles the age and the size, and cools the sky. 194 doublings separate Level 8 from Level 202.",
      note:`The highlighted row is the baby universe that the close-ups on the other tabs show. Pick another row to switch. A tick is one step of an astronomer’s clock, ${Kid.sci(Kid.TICK,3)} seconds. K stands for kelvin, degrees above absolute zero. The Level 202 values match ours because we chose the size of a triangle and the early sky from our own measurements. So this row shows that the Level 202 astronomer measures those values back correctly. It is no forecast. <a href="#kit">See what we handed the astronomers.</a> How can anyone see 46.1 billion light-years in a universe 13.8 billion years old? Space kept stretching while the light was on its way.`});
    Kid.board(get("age-comparison"),{
      columns:[
        {label:"Age",hint:"from two timed waits and Einstein’s growth curve",cell:ageCell},
        {label:"How far the astronomer can see",short:"Size",hint:"the farthest place a light signal could have come from",cell:sizeCell}],
      gap:"One level up, twice the age and twice the size. 194 doublings separate Level 8 from Level 202.",
      who:[`Einstein’s growth curve with ${(100*matched.calibration.omegaMatter).toFixed(2)}% matter, the area of one triangle, and clocks that tick once per Planck time.`,
        "It carries the companion’s clock readings from home 1 to the astronomer at home 0. They arrive on page 3.",
        "The age and the size of her universe, from those readings and the curve."],
      note:`The bars compare the baby universes with each other: each is twice as long as the one above. A tick is one step of the hand of an astronomer’s clock. We set it to one Planck time, ${Kid.sci(Kid.TICK,3)} seconds, a natural unit built from the constants of nature. The ± 0.023 is an error bar. It says how unsure a measurement is. <b>Why are the baby universes so tiny?</b> Because of two choices of ours. Every triangle gets the same small area on every screen, and one tick lasts one Planck time. A universe a few hundred ticks old is then far smaller than a proton. With the other size rule, bigger triangles on the small screens, the same Level 7 notes describe a universe about 7 billion years old. <a href="#fit-lab">Play “Will it fit?” with both size rules</a>. <b>How can the Level 202 astronomer see 46.1 billion light-years in a universe that is 13.8 billion years old?</b> Space kept stretching while the light was on its way. The place the light left has moved much farther away than the distance the light covered.`});
    get("age-comparison").insertAdjacentHTML("beforeend",Kid.say(level,
      `<p>“A proton from your lab is <b>${number(8.4e-16/row.particleHorizonM)} times wider than everything I can see</b>. Good thing nobody asked me to pack one.”</p><p class="kb-sub">The astronomer of Level ${level}, whose universe is ${Math.round(row.ageSeconds/Kid.TICK)} clock ticks old.</p>`));
    // One gigaparsec in billions of light-years.
    // The follow-up stretch 1,090.95 in the dive below is OPH_ACOUSTIC_SOURCE.massiveFollowup202.redshift + 1;
    // that data file loads after this script.
    const GLY=3.2615638;
    const gauge=(name,x,centre,error,digits,unit)=>{
      const z=(x-centre)/error;
      return `<section><h4>${name}</h4><strong>${x.toFixed(digits)} ${unit}</strong>
        <div class="sigma-scale" aria-hidden="true"><i style="left:${50+z*25}%"></i></div>
        <p>Humans &nbsp;${centre.toFixed(digits)} ± ${error.toFixed(digits)} ${unit}</p><b>${Math.abs(z).toFixed(2)} error bars ${z<0?"below":"above"} the human value</b></section>`;
    };
    get("match-test").innerHTML=`<div class="intro-row"><h3>Does the Level 202 age match ours?</h3></div>
      <p class="plain">Two checks against the human values, which come from the <a href="${ref.planckSource}">Planck satellite team’s fit</a> to the microwave sky. The shaded band is the human value with one error bar on each side. The purple dot is the answer of the Level 202 astronomer.</p>
      <div class="sigma-pair">${gauge("Age",endpoint.ageGyr,earth.ageGyr,earth.ageUncertaintyGyr,3,"billion years")}
      ${gauge("Distance to the place the oldest light came from",ref.sourceComovingDistanceGpc*GLY,ref.planckComovingDistanceGpc*GLY,ref.planckComovingDistanceErrorGpc*GLY,2,"billion light-years")}</div>
      <p class="hint">Both dots sit well inside the band. Level 202 and our universe agree on both numbers, closer than humans can measure. The agreement is expected, for two reasons. The kit is built from the Planck satellite team’s numbers. And we set the area of one triangle from those same numbers: 1.604 Planck areas. A Planck area is a square one Planck length, 1.6 × 10<sup>−35</sup> metres, on each side. OPH’s own estimate, 1.631 Planck areas, gave ${ref.frozenAgeGyr.toFixed(3)} billion years, which is ${((ref.frozenAgeGyr-earth.ageGyr)/earth.ageUncertaintyGyr).toFixed(1)} error bars too old. So this check shows that the clock and the growth curve were put together correctly. It is no test of OPH’s own triangle size. The distance says how far away that place is today. It has kept moving away since the light left. It is a little less than the 46.1 billion light-years on the board above, because the oldest light set out when the hot early fog cleared, some time after the start. <a href="#kid-score">The score card on the Start page has more checks.</a></p>
      <details class="dive"><summary>Which answers did we put in?</summary><div class="dive-body">
      <p>We typed in how fast space grows (67.36 km/s per megaparsec), matter’s share (31.53%), the temperature of the microwave sky (2.72548 K) and how much the oldest light got stretched (1,090.92 times, which astronomers write as redshift 1089.92). These fix the size of the universe and the place the oldest light came from, in a flat expanding space with matter, light and dark energy. Putting the source of the glow at that stretch is our choice. A follow-up run works the stretch out from a recipe for how atoms form and gets 1,090.95. Getting an early universe that turns clear out of the sharing rule alone is an open problem.</p>
      <p>Every home has its own clock. We give its turning hand an ideal lap counter, read it to 1/64 of a tick and set each tick to one Planck time. A companion at home 1 times two waits, and the astronomer uses the fitted curve to work out the age. Counting only the errors of the clock and of the time standard, the age lies between ${ref.measuredAgeIntervalGyr.map(v=>v.toFixed(5)).join(" and ")} billion years. The two purple dots show the gaps in human error bars. They add no new evidence, because the kit was built from the same human numbers.</p>
      <p>The first triangle size was OPH’s own estimate, 1.631 Planck areas. It gave ${ref.frozenAgeGyr.toFixed(3)} billion years, ${((ref.frozenAgeGyr-earth.ageGyr)/earth.ageUncertaintyGyr).toFixed(1)} error bars above the human value. The tuned size is 1.604 Planck areas, set from the Planck satellite team’s growth rate and matter share. We handed out the instruments again and reran the swaps. The earlier results are kept in the boxes below. <a href="data/match_history.js">The new records</a></p></div></details>`;
  }

  const mode=get("forecast-mode"), selected=get("trend-n");
  const graph=get("trend-chart");
  function drawTrend() {
    const key=mode.value, n=Number(selected.value);
    const row=forecast.points.find(r=>r.level===n);
    const reference=key==="volumeM3"?null:earth[key];
    get("trend-readout").textContent=n;
    get("trend-subtitle").textContent={
      ageSeconds:"Before calibration we fitted Levels 4–8. Each new level roughly doubles the age. The dots are actual checks of that earlier model.",
      temperatureK:"Each new level cools the model sky to about 71% of its previous temperature.",
      volumeM3:"Each new level gives the same four-beacon shape about eight times the volume."
    }[key];
    get("trend-cards").innerHTML=triple(["From Levels 4–8", n===202?"Level 202 OPH Universe":"Level "+n+" receiver","Our universe"],
      [metric(key,row.prediction[key]),metric(key,row[key]),reference?metric(key,reference):"No matching survey"].map(label=>`<strong>${label}</strong>`));
    get("trend-difference").textContent= n===202 && key==="ageSeconds" ?
      "With the original settings, the Level 202 patch is 9.39 million years older than the trend predicts. Its reading falls inside the projected range of 13.42 to 14.75 billion years." :
      (n<=8?"This level helped set the trend.":"This receiver was kept out of the fit.")+
      (key==="volumeM3"?" The volume covers only the region between four beacons.":" The model supplies the physical scale and radiation source.");
    const surface=setup(graph);
    if (!surface) return;
    const {ctx,width,height}=surface;
    const v=forecast.points.map(r=>Math.log10(r[key]));
    const tick=key==="volumeM3"?40:key==="ageSeconds"?15:8;
    const min=Math.floor(Math.min(...v)/tick)*tick, max=Math.ceil(Math.max(...v)/tick)*tick;
    const x=k=>50+(width-73)*(k-4)/198;
    const y=value=>height-32-(height-50)*(value-min)/(max-min);
    ctx.font="12px system-ui";
    function line(x1,y1,x2,y2,color,weight=1) {
      ctx.beginPath();
      ctx.moveTo(x1,y1);
      ctx.lineTo(x2,y2);
      ctx.strokeStyle=color;
      ctx.lineWidth=weight;
      ctx.stroke();
    }
    ctx.textAlign="right";
    for (let log=min;log<=max;log+=tick) {
      line(x(4),y(log),x(202),y(log),"#dfe6ed");
      ctx.fillStyle="#506379";
      ctx.fillText("10"+String(log).split("").map(c=>c==="-"?"⁻":"⁰¹²³⁴⁵⁶⁷⁸⁹"[c]).join(""),44,y(log)+4);
    }
    ctx.textAlign="center";
    for (const k of [4,50,100,150,202]) ctx.fillText(k,x(k),height-11);
    get("trend-earth-key").hidden=reference===null;
    if (reference!==null) {
      ctx.setLineDash([5,4]);
      line(x(4),y(Math.log10(reference)),x(202),y(Math.log10(reference)),tones[2],1.5);
      ctx.setLineDash([]);
    }
    const curve=forecast.curve;
    line(x(4),y(Math.log10(curve[0][key])),x(202),y(Math.log10(curve.at(-1)[key])),tones[0],2);
    for (const r of forecast.points) {
      if (r.level % (width>600?5:10)===0 || [4,8,202].includes(r.level)) pen(ctx,x(r.level),y(Math.log10(r[key])),3,tones[1]);
    }
    const pointY=y(Math.log10(row[key]));
    line(x(n),pointY,x(n),y(min),"#7157bf85");
    pen(ctx,x(n),pointY,7,"white");
    pen(ctx,x(n),pointY,5,tones[1]);
    graph.setAttribute("aria-label",get("trend-subtitle").textContent+" Logarithmic "+forecast.metrics[key].unit+" against sphere level. Level "+n+" reading "+row[key].toPrecision(5));
  }
  mode.onchange=drawTrend;
  selected.oninput=drawTrend;
  get("trend-end").onclick=()=>{selected.value=202;drawTrend();};
  graph.addEventListener("click",e=>{
    selected.value=Math.round(4+198*(e.offsetX-50)/(graph.clientWidth-73));
    drawTrend();
  });
  get("trend-explanation").innerHTML=`<p>We fitted a straight line to the logarithm of each reading at Levels 4 through 8. Then we opened the other 194 receiver books. Each uses all 76 homes that can contribute to observer 0’s eighth page. You can select every integer level. The chart marks a sample of the points so you can see the line.</p>
  <p>The projected ranges include all 582 later readings. The central age forecast misses the receivers’ own narrower intervals at 174 levels. The ranges describe clock and instrument precision under the chosen ruler. Changing the area rule can change all three trends.</p>
  <p>The same supplied Einstein family, source and detector laws apply across the series. We use a modular clock resolving 1/64 tick and assign one Planck time to a tick. The Level 202 microwave source was set from our sky temperature. Agreement on that number is a calibration check.</p>
  <p><a href="data/level_forecast.js">All 199 receiver checks</a> · <a href="#bulk">Full-sphere runs</a> · <a href="#sky">Compare the sky</a></p>`;
  new ResizeObserver(drawTrend).observe(graph);

  const growth = get("grow-step");
  const growthPanels=get("growth-maps");
  function growthColumns() {
    growthPanels.className="kid-strip rows";
    growthPanels.innerHTML=Kid.ALL.map(n=>{
      const k=Kid.kind(n);
      const attrs=k==="small" ?
        ` class="ks-small${n===level?" is-picked":""}" data-kid-level="${n}" tabindex="0" role="button" aria-label="Level ${n}. Select to explore this universe in the exhibits."` :
        ` class="ks-${k}"`;
      return `<article${attrs}><h4>${Kid.name(n)}</h4><canvas class="pyramid" role="img"></canvas><strong></strong><p class="model-time"></p><p class="model-space"></p></article>`;
    }).join("");
  }
  function drawGrowth() {
    const a=Number(growth.value)/100;
    get("grow-read").textContent="Distances: "+Math.round(Number(growth.value))+"% of today’s";
    for (const b of document.querySelectorAll("[data-snap]")) b.setAttribute("aria-pressed",String(b.dataset.snap===growth.value));
    Array.from(growthPanels.children).forEach((card,i)=>{
      const n=Kid.ALL[i];
      const source=n==="earth"?null:smallBooks[n];
      const tone=tones[n==="earth"?2:n===202?1:0];
      const trajectory=source ? source.history : earth.frames;
      const j=trajectory.findIndex(row=>row.a>=a);
      const p=trajectory[j-1], q=trajectory[j];
      const age=p.ageSeconds+(a-p.a)/(q.a-p.a)*(q.ageSeconds-p.ageSeconds);
      const epochs=(source||endpoint).volumeSamples;
      const sample=source && epochs.find(row=>row.a===a);
      const ratio=sample ? sample.volumeM3/epochs[0].volumeM3 : (2*a)**3;
      const reading=(+ratio.toFixed(2))+"× the first volume";
      card.querySelector("strong").textContent=reading;
      card.querySelector(".model-time").innerHTML=(a===1?"Age today: ":"Age then: ")+
        (Kid.kind(n)==="small" ? Math.round(age/Kid.TICK).toLocaleString("en-US")+" ticks" : time(age,1));
      card.querySelector(".model-space").innerHTML=source ?
        `Pyramid volume, ${sample?"measured":"on the curve"}: <span>${number(sample?sample.volumeM3:epochs.at(-1).volumeM3*a**3)} m³</span>` : "from the best-fit model";
      const c=card.querySelector("canvas");
      const surface=setup(c);
      if (!surface) return;
      const {ctx,width,height}=surface;
      const corners=epochs.at(-1).chartCoordinates;
      const centre=corners[0].map((_,k)=>corners.reduce((s,v)=>s+v[k],0)/4);
      const scale=Math.min(width,height)*31;
      function project(p,f) {
        const [x,y,z]=p.map((v,k)=>f*(v-centre[k])*scale);
        return [width*.5+x*.87-y*.5,height*.5+x*.29+y*.5-z*.81];
      }
      function shape(f,ghost) {
        const points=corners.map(p=>project(p,f));
        ctx.strokeStyle=ghost?"#c8d2db":tone;
        ctx.lineWidth=ghost?1:1.6;
        ctx.setLineDash(ghost?[3,4]:[]);
        for (const indices of [[0,1,2],[0,2,3],[0,1,3],[1,2,3]]) {
          ctx.beginPath();
          for (const k of indices) ctx.lineTo(...points[k]);
          ctx.closePath();
          if (!ghost) {
            ctx.fillStyle=tone+"18";
            ctx.fill();
          }
          ctx.stroke();
        }
        if (!ghost) for (const p of points) pen(ctx,...p,Math.min(5,width*.03),tone);
      }
      shape(1,true);
      shape(a,false);
      c.setAttribute("aria-label",Kid.name(n)+": the pyramid has "+reading+", the volume at the first survey, when the beacons were half as far apart as today.");
    });
  }
  wirePlayer(get("grow-play"),growth,drawGrowth,"growth",7600);
  for (const b of document.querySelectorAll("[data-snap]")) b.onclick=()=>{
    growth.value=b.dataset.snap;
    growth.dispatchEvent(new Event("input"));
  };
  new ResizeObserver(drawGrowth).observe(growthPanels);

  function displays() {
    const tags=n=>n==="earth"?null:n===202?runs.endpointTags:runs.full.find(r=>r.level===n).tags;
    // Plain names for the saved detector tags. The odds are those of the detector menu in the kit.
    const plain={"Aligned":"Straight through","Orthogonal":"Side exit","Hadronic tag":"A spray of particles","Muon-pair tag":"Two muons"};
    const meaning={
      "Aligned":"the likelier exit, 3 chances in 4","Orthogonal":"the other exit, 1 chance in 4",
      "Hadronic tag":"built from quarks, 69% of the time","Muon-pair tag":"heavy cousins of the electron, 31% of the time"};
    const particle=(i,earthText,earthSub)=>n=>{
      if (n==="earth") return {html:earthText,sub:earthSub};
      const text=tags(n)[i];
      return {html:plain[text]||text.replace(/,.*$/,""),sub:i===1?text.replace(/^.*, /,"electric charge ").replace(/ e$/,"")+", 1 chance in 2":meaning[text]||""};
    };
    Kid.board(get("particle-view"),{
      columns:[
        {label:"One photon meets a filter",short:"Photon",hint:"a particle of light and a polarizing filter turned by 30°, with two exits",cell:particle(0,"Straight through 3 times in 4","measured with single photons")},
        {label:"Electron or positron?",short:"Charge",hint:"a coin flip loads an electron or its mirror twin, the positron, and the detector reads the charge",cell:particle(1,"Electrons and positrons","electric charges −1 and +1")},
        {label:"One collision",short:"Collision",hint:"an electron hits a positron and something new flies out",cell:particle(2,"Sprays and muon pairs","both kinds are observed")}],
      gap:"One roll of the dice per universe. Run it again and the dice can land differently, so compare the odds.",
      who:["The detectors, the particles and their odds, all copied from the Standard Model, and the filter and the charge standards.",
        "It carries the three sealed results from Bea’s home 3 to Ada at home 0. They arrive on page 2, unchanged.",
        "Nothing to work out here. She reads the three results off her notes."],
      note:`The three detectors sit at home 3, Bea’s home. On the screen her triangle touches Ada’s, which is why the results arrive so soon. In the space the two work out from their notes, Bea is millions of light-years away in the Level 202 OPH Universe. The answers differ from universe to universe because every detector rolls its own dice. The row for our universe lists what laboratory instruments detect. Quarks are the small pieces that protons and neutrons are made of. The 69% rests on <a href="https://doi.org/10.1103/PhysRevLett.128.062004">a number measured by the BESIII experiment</a>: at one beam energy, sprays turn up 2.233 times as often as the textbook rate for muon pairs. To turn that into odds we assumed a detector that catches both kinds equally well. So the 69% is our illustration, and BESIII never counted 69 sprays in every 100 collisions.`});
    const alpha=window.OPH_ALPHA_CALIBRATION;
    const gravity=window.OPH_SI_GRAVITY;
    const ruler=window.OPH_SI_RULER;
    const noRoom={html:'<span class="too-big">No room for the lab</span>'};
    const light=n=>{
      if (n==="earth") return {html:integer(ruler.cSI)+" m/s",sub:"exact by agreement: the metre is defined from it"};
      const bench=ruler.byLevel[n].fixedCell;
      return bench.calibratedC ? {html:integer(Math.round(bench.calibratedC))+" m/s",
        sub:"between "+bench.fittedCInterval.map(v=>integer(Math.round(v))).join(" and ")} : noRoom;
    };
    const charge=n=>{
      if (n==="earth") return {html:String(alpha.earth.inverseAlpha),sub:"known to about ten digits"};
      const book=alpha.byLevel[n], range=book.inverseAlphaBounds;
      return {html:range.map(x=>x.toFixed(n===202?4:2)).join(" to "),sub:"dial with "+book.bits+" binary digits"};
    };
    const pull=n=>{
      if (n==="earth") return {html:number(gravity.earth.value,5),sub:"m³ kg⁻¹ s⁻²"};
      const bench=gravity.byLevel[n].bench.fixedCell;
      return bench.value ? {html:number(bench.value,5),sub:"between "+bench.interval.map(v=>(v*1e11).toFixed(4)).join(" and ")+" × 10⁻¹¹"} : noRoom;
    };
    const top=ruler.byLevel[202].fixedCell, pullTop=gravity.byLevel[202].bench.fixedCell, dialTop=alpha.byLevel[202].inverseAlphaBounds;
    const within=(x,[low,high])=>low<=x&&x<=high;
    const allInside=top.calibratedC&&pullTop.value&&within(ruler.cSI,top.fittedCInterval)&&within(alpha.earth.inverseAlpha,dialTop)&&within(gravity.earth.value,pullTop.interval);
    Kid.board(get("constant-view"),{
      columns:[
        {label:"Speed of light",short:"Light",hint:"time a flash along a metre stick",cell:light},
        {label:"1/α, say “one over alpha”",short:"1/α",hint:"alpha is the strength of electric forces · compare two electrical resistances",cell:charge},
        {label:"G, the strength of gravity",short:"G",hint:"watch two masses pull on each other",cell:pull}],
      gap:"The light and gravity experiments need a lab about a metre wide. No baby universe has the room.",
      who:["The speed of light, 1/α and G, the lab instruments and the size of each dial.",
        "It carries the readings that the astronomer did not take herself to home 0. The electric check from home 3 arrives on page 2, the last gravity reading on page 8.",
        "A range for each constant, as wide as her instruments allow."],
      note:`One metre is ${number(1/smallBooks[8].particleHorizonM,2)} times the distance the Level 8 astronomer can see, so the two experiments that need a metre-wide lab stay shut in every baby universe. That follows from our size rule, and <a href="#fit-lab">with the other size rule a metre fits</a>. The electric measurement compares two resistances. It needs no ruler, so it runs everywhere. Its answer appears on a dial, a readout with a fixed number of binary digits, the 0s and 1s of a computer. Each larger universe got a dial with more digits, which narrows its answer. Handing out the dials was our choice, and the chart below shows what the extra digits buy. ${allInside?"The Level 202 astronomer has room for all three labs, and each human value lies inside her range. Her G comes from a lab bench, where a 2 kg ball pulls on a small probe. The force law and the value of G are typed in. In a control run we typed in half that value, and her answer came out half as large. ":""}The light and gravity labs were run earlier, with a triangle 1.7% larger in area than the one on the rest of the site. That matters only for whether a lab fits, and it changes none of the verdicts. <a href="${alpha.earth.source}">The constants as humans measure them</a>`});
  }

  const delivery=get("delivery-compare");
  const lastRun=runs.full.at(-1);
  delivery.innerHTML=`<div class="intro-row"><h3>Seven screens, run in full</h3></div>
    <p class="plain">A bigger screen needs more pages before the last home holds the complete survey. Each level up doubles that number. The first five screens are the baby universes. Levels 9 and 10 were run for this test only, to watch the doubling go on.</p>
    <figure class="kid-fig"><svg id="whole-chart" viewBox="0 0 700 262" role="img"></svg>
    <figcaption>Share of homes that hold the complete survey, page by page, with one curve per screen. The page axis is stretched so that every doubling takes the same width. The black line follows the slider.</figcaption></figure>
    <div class="kid-runs" id="whole-pair"></div>
    <div class="anim-controls"><button id="whole-play" type="button">Play the pages</button><input id="whole-progress" type="range" min="0" max="1000" value="700" aria-label="Page of the seven runs"><output id="whole-edition"></output></div>
    <p class="hint">The astronomer lives at home 0, among the instruments, and holds the complete survey by page 8 on every screen. She works with the notes that reach her own home, and those arrive early. <b>Pages and ticks are two separate counters.</b> A tick is one step of a home’s clock, and a page counts swaps of notes. In our computation every instrument first writes down its readings, each stamped with the time on its own home’s clock. Only then do the swaps begin, and they move finished notes. So the two waits of Level 7, which took ${Math.round(smallBooks[7].ordinaryComparison.fractional.trainingGapTicks+smallBooks[7].ordinaryComparison.fractional.observedGapTicks)} ticks on the companion’s clock, reach home 0 on page 3. There is no exchange rate between pages and ticks, and the ${Kid.sci(96*2**198,2)} pages of the Level 202 OPH Universe are no age.</p>
    <div class="intro-row"><h3>Four homes in the Level 202 OPH Universe</h3></div>
    <p class="plain">The whole Level 202 screen is too large to run, so we follow the ${integer(deep.exploredHomes)} homes around the instruments. Four of them are shown: the astronomer at home 0 and three readers further out. A note moves one home per page, so a reader ${deep.rows[2].distanceFromZero} steps away waits about ${deep.rows[2].distanceFromZero} pages. Agreement means one simple thing here: two homes that hold the same notes work out the same numbers. The line under the bars gives an example.</p>
    <div id="deep-bars"></div>
    <div class="anim-controls"><button id="deep-play" type="button">Play the Level 202 pages</button><input id="deep-progress" type="range" min="1" max="${deep.lastEdition}" value="${deep.cut}" aria-label="Page in the Level 202 patch"><output id="deep-edition"></output></div>
    <p class="hint" id="delivered-notes"></p>
    <details class="dive"><summary>When does a home have everything?</summary><div class="dive-body"><p>For Levels 4 to 10 we started with the eight homes that carry instruments and followed their readings across every triangle, until one more swap added nothing anywhere. From that page on, every home holds everything. On Level 10 the program reuses a home’s previous merged notebook when none of its inputs changed. We checked the first arrival of every reading at every home against the shortest route. On Levels 4 to 8 that covers 173 readings (83 survey readings, 85 clock readings and five scattering reports) from the same eight homes, at all 1,745,920 homes of these five screens. The Level 202 patch adds two microwave measurements. The instrument results, the model of light and the clock standards are part of the kit.</p>
    <p>At Level 202 the four histories are exact up to the page shown, for the readings listed. Nobody has counted pages in our universe. What we can compare with our own sky is the temperature observers work out from the light they receive.</p>
    <p><a href="#sky">Compare sky temperatures</a> · <a href="data/full_publication.js">All seven runs</a> · <a href="data/matched_delivery.js">Arrival checks</a> · <a href="data/deep_receivers.js">Four Level 202 histories</a></p></div></details>`;
  const page=get("whole-progress"), cut=get("deep-progress");
  const pageOf=()=>Math.max(1,Math.round(lastRun.complete**(Number(page.value)/1000)));
  // One curve per full run, on a page axis where each doubling is equally wide.
  const plot={w:700,h:262,l:46,r:16,t:26,b:40};
  const px=k=>plot.l+(plot.w-plot.l-plot.r)*Math.log(k)/Math.log(lastRun.complete);
  const py=f=>plot.h-plot.b-(plot.h-plot.b-plot.t)*f;
  const shades=["#9ad3cb","#63bdb2","#2fa094","#087c72","#065a53","#8c9bb0","#5d6f88"];
  get("whole-chart").innerHTML=
    [0,.5,1].map(f=>`<path d="M${plot.l} ${py(f)}H${plot.w-plot.r}" stroke="#dfe6ed"/><text x="${plot.l-7}" y="${py(f)+4}" text-anchor="end">${100*f}%</text>`).join("")+
    [1,10,100,1000].map(k=>`<text x="${px(k)}" y="${plot.h-plot.b+16}" text-anchor="middle">${integer(k)}</text>`).join("")+
    `<text x="${(plot.l+plot.w-plot.r)/2}" y="${plot.h-5}" text-anchor="middle">Page (one swap of notes per page)</text>
    <path d="M${px(8)} ${py(0)}V${py(1)}" stroke="#7157bf" stroke-width="1.4" stroke-dasharray="4 4"/>
    <text x="${px(8)+6}" y="${py(.78)}" style="fill:#7157bf;font-weight:600">page 8: the astronomer</text>
    <text x="${px(8)+6}" y="${py(.78)+15}" style="fill:#7157bf">(home 0) has its survey</text>`+
    runs.full.map((r,i)=>{
      const points=[];
      let prior=0;
      for (let k=0;k<=420;k++) {
        const edition=Math.min(r.complete,Math.max(1,Math.round(lastRun.complete**(k/420))));
        if (edition===prior) continue;
        prior=edition;
        points.push((points.length?"L":"M")+px(edition).toFixed(1)+" "+py(r.allCompleteByEdition[edition]/r.homes).toFixed(1));
      }
      return `<path d="${points.join("")}" fill="none" stroke="${shades[i]}" stroke-width="2.4" stroke-linejoin="round"/>
        <text x="${px(r.complete)}" y="${plot.t-9}" text-anchor="middle" style="font-weight:650;fill:${shades[i]}">L${r.level}</text>`;
    }).join("")+`<path id="whole-marker" d="" stroke="#142d43" stroke-width="1.5"/>
    <text id="whole-marker-label" y="${py(.42)}" style="fill:#142d43;font-weight:600;paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round"></text>`;
  function showCoverage() {
    const edition=pageOf();
    get("whole-edition").textContent="Page "+integer(edition);
    get("whole-marker").setAttribute("d",`M${px(edition)} ${py(0)}V${py(1)}`);
    const tag=get("whole-marker-label"), nearEdge=px(edition)>plot.w-plot.r-120;
    tag.setAttribute("x",px(edition)+(nearEdge?-7:7));
    tag.setAttribute("text-anchor",nearEdge?"end":"start");
    tag.textContent="slider: page "+integer(edition);
    get("whole-chart").setAttribute("aria-label","Share of homes holding the complete survey on page "+integer(edition)+": "+
      runs.full.map(r=>"Level "+r.level+" "+Math.round(100*r.allCompleteByEdition[Math.min(edition,r.complete)]/r.homes)+"%").join(", ")+".");
    get("whole-pair").innerHTML=`<p class="kr-cap">Share of homes that hold the complete survey on page ${integer(edition)}. Move the slider to turn the pages.</p>`+runs.full.map((r,i)=>{
      const count=r.allCompleteByEdition[Math.min(edition,r.complete)];
      const percent=count*100/r.homes;
      const text=count===r.homes?"100":count===0?"0":percent<.1?"<0.1":percent>99.9?">99.9":percent.toFixed(1);
      return `<div class="kr-row" style="--tone:${shades[i]}"><b>Level ${r.level}</b><span>${integer(r.homes)} homes</span>
        <div class="distribution"><i style="width:${percent}%"></i></div><b>${text}%</b><span>all homes by page ${integer(r.complete)}</span></div>`;
    }).join("")+`<div class="kr-row kr-big"><b>Level 202 OPH Universe</b>
      <div class="distribution"><i style="width:0%"></i></div><b>0%</b><span>${Kid.trianglesShort(202)} homes · all homes by about page ${Kid.sci(96*2**198,2)}, if the doubling goes on</span></div>`;
  }
  function showDeep() {
    const k=Number(cut.value);
    get("deep-edition").textContent="Page "+k;
    get("deep-bars").innerHTML=deep.rows.map(row=>{
      const count=row.surveyAtEdition[k-1];
      const where=row.distanceFromZero?row.distanceFromZero+" steps away":"the astronomer";
      return `<div><span>Home ${row.home}<small>${where}</small></span><div class="distribution"><i style="width:${100*count/83}%"></i></div>
      <b>${count} / 83</b><span>${k>=row.growthEdition?"Can measure how space grows":k>=row.warmBandEdition?"Can read the sky temperature":"No readings"}</span></div>`;
    }).join("");
    const r=deep.rows[2], got=r.surveyAtEdition[k-1];
    get("delivered-notes").textContent=k<r.warmBandEdition ?
      "On page "+k+" no reading has reached home "+r.home+". It sits "+r.distanceFromZero+" steps from the astronomer, and a note moves one home per page." :
      k<r.growthEdition ? "On page "+k+" home "+r.home+" holds "+got+" of the 83 readings. They are enough to work out the sky temperature, "+r.atCutBandFitK.toFixed(5)+" K. The astronomer at home 0 worked out "+deep.rows[0].atCutBandFitK.toFixed(5)+" K from her own notes. The last echo timings arrive one page later." :
      "Home "+r.home+" holds "+(got===83?"all 83":got+" of the 83")+" readings. From the echo timings it works out that the pyramid between the four beacons grew to eight times its volume. The astronomer reached the same answer on page "+deep.rows[0].growthEdition+". Its two readings of the sky’s glow give one temperature.";
  }
  wirePlayer(get("whole-play"),page,showCoverage,"bulk",9300);
  wirePlayer(get("deep-play"),cut,showDeep,"bulk",9200);
  showDeep();
  showCoverage();
  function refresh() {
    summary();
    growthColumns();
    drawGrowth();
    displays();
  }
  window.addEventListener("oph:level",event=>{level=Number(event.detail.level);refresh();});
  refresh();
  drawTrend();
  showGlobe();
})();
