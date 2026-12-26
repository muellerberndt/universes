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
    get("globe-count").textContent=count+" of 1,280 homes heard from";
    get("globe-page").textContent="Page "+edition;
    globe.setAttribute("aria-label",`Page ${edition}. Observer 0 has notes from ${count} homes, with the newest ones in gold.`);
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
        sub:n==="earth"?"Planck satellite fit, ± 0.023":
          n===202?Kid.sci(s/Kid.TICK,3)+" clock ticks":Math.round(s/Kid.TICK)+" clock ticks"};
    };
    const sizeCell=n=>{
      const r=Kid.radius(n);
      return {html:Kid.length(r), bar:share(n,r,Kid.radius(8)),
        sub:star(n)?(r/Kid.LIGHT_YEAR/1e9).toFixed(1)+" billion light-years"+(n==="earth"?", from the Planck fit":""):""};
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
      note:`Select a baby universe to explore it in the exhibits. The Level 202 values match ours because we set the size of a triangle and the early sky from our own measurements. <a href="#kit">See what we handed the observers.</a>`});
    Kid.board(get("age-comparison"),{
      columns:[
        {label:"Age",hint:"from the astronomer’s clock and Einstein’s expansion curve",cell:ageCell},
        {label:"Observable radius",short:"Size",hint:"the farthest a light signal could have come",cell:sizeCell}],
      gap:"One level up, twice the age and twice the size. 194 doublings separate Level 8 from Level 202.",
      note:"The bars compare the baby universes with each other: each is twice as long as the one above. A tick is the shortest step of the observer’s clock, one Planck time. The radius is the particle horizon of the fitted model, in today’s distance units."});
    get("age-comparison").insertAdjacentHTML("beforeend",Kid.say(level,
      `<p>“A proton from your lab is <b>${number(8.4e-16/row.particleHorizonM)} times wider than everything I can see</b>. Good thing nobody asked me to pack one.”</p><p class="kb-sub">The astronomer of Level ${level}, whose universe is ${Math.round(row.ageSeconds/Kid.TICK)} clock ticks old.</p>`));
    const gauge=(name,x,centre,error,unit)=>{
      const z=(x-centre)/error;
      return `<section><h4>${name}</h4><strong>${x.toFixed(3)} ${unit}</strong>
        <div class="sigma-scale" aria-hidden="true"><i style="left:${50+z*25}%"></i></div>
        <p>Planck &nbsp;${centre} ± ${error} ${unit}</p><b>${Math.abs(z).toFixed(2)} σ ${z<0?"below":"above"} centre</b></section>`;
    };
    get("match-test").innerHTML=`<div class="intro-row"><h3>How close is Level 202?</h3></div>
      <p class="plain">The shaded band spans one quoted uncertainty (σ) either side of <a href="${ref.planckSource}">Planck’s fit</a>. The purple dot is observer 0’s answer.</p>
      <div class="sigma-pair">${gauge("Age",endpoint.ageGyr,earth.ageGyr,earth.ageUncertaintyGyr,"Gyr")}
      ${gauge("Distance to the microwave source",ref.sourceComovingDistanceGpc,ref.planckComovingDistanceGpc,ref.planckComovingDistanceErrorGpc,"Gpc")}</div>
      <p class="hint">The redshift and fitted expansion give the distance in today’s coordinates. One gigaparsec (Gpc) is about 3.26 billion light-years. Both checks share inputs with Planck, so the agreement shows consistency with the calibration.</p>
      <details class="dive"><summary>Which answers did we put in?</summary><div class="dive-body">
      <p>We used the expansion rate (67.36 km/s per megaparsec), matter share (31.53%), microwave temperature (2.72548 K) and redshift of last scattering (1089.92). These fix the radius scale and the source of the light in a flat expanding model with matter, radiation and dark energy. A source at that redshift is a choice. We have yet to produce a transparent early universe from the repair alone.</p>
      <p>Each observer has a local clock. We give its rotating hand an ideal counter, read it to 1/64 of a tick and assign each tick one Planck time. The observer times an expansion interval and uses the fitted history to infer the age. The uncertainty from the instrument and time standard alone spans ${ref.measuredAgeIntervalGyr.map(v=>v.toFixed(5)).join(" to ")} Gyr. The two purple dots show offsets in units of the published errors, with no claim of separate statistical evidence.</p>
      <p>The old area was 1.631 Planck areas per triangle. It gave ${ref.frozenAgeGyr.toFixed(3)} Gyr, ${((ref.frozenAgeGyr-earth.ageGyr)/earth.ageUncertaintyGyr).toFixed(1)} σ high. The new area is 1.604. We reissued the instruments and ran the local exchanges again, keeping the earlier results below. <a href="data/match_history.js">New receiver records</a></p></div></details>`;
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
    get("grow-read").textContent=Number(growth.value)+"% of late";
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
      const reading=(+ratio.toFixed(2))+"× volume";
      card.querySelector("strong").textContent=reading;
      card.querySelector(".model-time").innerHTML="Age "+time(age,2);
      card.querySelector(".model-space").innerHTML=source ?
        `${sample?"Survey":"Model"} · ${number(sample?sample.volumeM3:epochs.at(-1).volumeM3*a**3)} m³` : "ΛCDM model";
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
      c.setAttribute("aria-label",Kid.name(n)+": "+reading+" relative to the first survey at half the final separation.");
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
    const meaning={
      "Aligned":"the likelier exit, 3 chances in 4","Orthogonal":"the other exit, 1 chance in 4",
      "Hadronic tag":"a spray of hadrons, 69% of the time","Muon-pair tag":"a pair of muons, 31% of the time"};
    const particle=(i,earthText,earthSub)=>n=>{
      if (n==="earth") return {html:earthText,sub:earthSub};
      const text=tags(n)[i];
      return {html:text.replace(/,.*$/,""),sub:i===1?text.replace(/^.*, /,"charge "):meaning[text]||""};
    };
    Kid.board(get("particle-view"),{
      columns:[
        {label:"One photon meets a filter",short:"Photon",hint:"a polarizer turned by 30° with two exits",cell:particle(0,"Aligned 3 times in 4","measured with single photons")},
        {label:"One charged lepton",short:"Lepton",hint:"is it an electron or its antiparticle?",cell:particle(1,"Electrons and positrons","charges −1 e and +1 e")},
        {label:"One collision",short:"Collision",hint:"an electron meets a positron",cell:particle(2,"Hadrons and muon pairs","both kinds are observed")}],
      gap:"One saved outcome per universe. Run it again and the dice can land differently.",
      note:`Each simulated astronomer receives three original notes from home 3. The answers differ from universe to universe because every detector rolls its own dice, with odds from the Standard Model. The filter, the charge standards and the collision rates are part of the kit. The row for our universe lists what laboratory instruments detect. <a href="https://doi.org/10.1103/PhysRevLett.128.062004">BESIII measurements</a>`});
    const alpha=window.OPH_ALPHA_CALIBRATION;
    const gravity=window.OPH_SI_GRAVITY;
    const ruler=window.OPH_SI_RULER;
    const noRoom={html:'<span class="too-big">No room for the lab</span>'};
    const light=n=>{
      if (n==="earth") return {html:integer(ruler.cSI)+" m/s",sub:"exact: this number defines the metre"};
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
    Kid.board(get("constant-view"),{
      columns:[
        {label:"Speed of light",short:"Light",hint:"time a flash along a metre stick",cell:light},
        {label:"1/α, the strength of electric forces",short:"1/α",hint:"compare two electrical resistances",cell:charge},
        {label:"G, the strength of gravity",short:"G",hint:"watch two masses pull on each other",cell:pull}],
      gap:"The light and gravity experiments need a lab about a metre wide. No baby universe has the room.",
      note:`One metre is ${number(1/smallBooks[8].particleHorizonM,2)} times the distance the Level 8 astronomer can see. The electric measurement compares two resistances. That needs no ruler, so it runs in every universe. We gave the larger universes a dial with more digits, so their answer is narrower. The three values are part of the kit. The astronomers read them back within the precision of their instruments. The light and gravity benches come from an earlier experiment with the first triangle size (1.631 Planck areas instead of 1.604). Whether a bench fits is the only thing that depends on it. <a href="${alpha.earth.source}">SI constants</a>`});
  }

  const delivery=get("delivery-compare");
  const lastRun=runs.full.at(-1);
  delivery.innerHTML=`<div class="intro-row"><h3>Seven screens, run in full</h3></div>
    <p class="plain">Once per page, every home hands its notes to three neighbours. A bigger screen needs more pages before the last home holds the whole survey. Each level up doubles the count.</p>
    <figure class="kid-fig"><svg id="whole-chart" viewBox="0 0 700 262" role="img"></svg>
    <figcaption>Share of homes that hold the complete survey, page by page. The page axis is stretched so that every doubling takes the same width.</figcaption></figure>
    <div class="kid-runs" id="whole-pair"></div>
    <div class="anim-controls"><button id="whole-play" type="button">Play deliveries</button><input id="whole-progress" type="range" min="0" max="1000" value="700" aria-label="Shared publication edition"><output id="whole-edition"></output></div>
    <p class="hint">Observer 0 holds the complete survey by page 8 on every screen. An astronomer needs the notes that reach its own home, and those arrive early. A page number counts rounds of sharing. It is no clock time.</p>
    <div class="intro-row"><h3>Four observers in the Level 202 OPH Universe</h3></div>
    <p class="plain">The whole Level 202 screen is out of reach, so we follow the ${integer(deep.exploredHomes)} homes around the instruments. See which observers have enough notes to reconstruct growth.</p>
    <div id="deep-bars"></div>
    <div class="anim-controls"><button id="deep-play" type="button">Play the Level 202 patch</button><input id="deep-progress" type="range" min="1" max="${deep.lastEdition}" value="${deep.cut}" aria-label="Level 202 edition"><output id="deep-edition"></output></div>
    <p class="hint" id="delivered-notes"></p>
    <details class="dive"><summary>What counts as a full settlement?</summary><div class="dive-body"><p>For Levels 4–10 we started with eight authors and followed their records across every triangle until one more exchange added nothing anywhere. On Level 10, a home reuses the previous union if all of its inputs stayed the same. We checked every record’s first delivery at every home against the shortest route. With the new calibration, all 173 originals (83 survey, 85 clock and five scattering reports) use those same eight sender routes on Levels 4–8. We verified all 1,745,920 homes on these five spheres. The Level 202 local survey adds two microwave measurements. The instrument outcomes, light model and clock standards are supplied.</p>
    <p>At Level 202 these are exact local histories up to the stated page for the specified sources. Our universe has no measured publication count. The comparison we can make with our own sky is the temperature observers infer from the light they receive.</p>
    <p><a href="#sky">Compare sky temperatures</a> · <a href="data/full_publication.js">All seven settlements</a> · <a href="data/matched_delivery.js">Calibrated delivery checks</a> · <a href="data/deep_receivers.js">Four Level 202 histories</a></p></div></details>`;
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
    `<text x="${(plot.l+plot.w-plot.r)/2}" y="${plot.h-5}" text-anchor="middle">Page (rounds of sharing)</text>
    <path d="M${px(8)} ${py(0)}V${py(1)}" stroke="#7157bf" stroke-width="1.4" stroke-dasharray="4 4"/>
    <text x="${px(8)+6}" y="${py(.78)}" style="fill:#7157bf;font-weight:600">page 8: observer 0</text>
    <text x="${px(8)+6}" y="${py(.78)+15}" style="fill:#7157bf">has its survey</text>`+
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
    }).join("")+`<path id="whole-marker" d="" stroke="#142d43" stroke-width="1.5"/>`;
  function showCoverage() {
    const edition=pageOf();
    get("whole-edition").textContent="Page "+integer(edition);
    get("whole-marker").setAttribute("d",`M${px(edition)} ${py(0)}V${py(1)}`);
    get("whole-chart").setAttribute("aria-label","Share of homes holding the complete survey on page "+integer(edition)+": "+
      runs.full.map(r=>"Level "+r.level+" "+Math.round(100*r.allCompleteByEdition[Math.min(edition,r.complete)]/r.homes)+"%").join(", ")+".");
    get("whole-pair").innerHTML=runs.full.map((r,i)=>{
      const count=r.allCompleteByEdition[Math.min(edition,r.complete)];
      const percent=count*100/r.homes;
      const text=count===r.homes?"100":count===0?"0":percent<.1?"<0.1":percent>99.9?">99.9":percent.toFixed(1);
      return `<div class="kr-row" style="--tone:${shades[i]}"><b>Level ${r.level}</b><span>${integer(r.homes)} homes</span>
        <div class="distribution"><i style="width:${percent}%"></i></div><b>${text}%</b><span>last home on page ${integer(r.complete)}</span></div>`;
    }).join("")+`<div class="kr-row kr-big"><b>Level 202 OPH Universe</b>
      <div class="distribution"><i style="width:0%"></i></div><b>0%</b><span>${Kid.trianglesShort(202)} homes · about ${Kid.sci(96*2**198,2)} pages by the same doubling</span></div>`;
  }
  function showDeep() {
    const k=Number(cut.value);
    get("deep-edition").textContent="Page "+k;
    get("deep-bars").innerHTML=deep.rows.map(row=>{
      const count=row.surveyAtEdition[k-1];
      return `<div><span>Home ${row.home}</span><div class="distribution"><i style="width:${100*count/83}%"></i></div>
      <b>${count} / 83</b><span>${k>=row.growthEdition?"Growth known":k>=row.warmBandEdition?"Sky known":"Waiting"}</span></div>`;
    }).join("");
    const r=deep.rows[2];
    get("delivered-notes").textContent=k<r.warmBandEdition ?
      "The signal from the telescope has yet to reach home "+r.home+"." :
      k<r.growthEdition ? "Home "+r.home+" can already infer 2.72548 K from the light. Advance one page to complete the range survey." :
      "Home "+r.home+" can infer eightfold volume growth. Its two sky readings agree on the temperature.";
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
