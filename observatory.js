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
  const worldNames = () => ["Level " + level, "Level 202 slice", "Our universe"];

  function number(value, digits=3) {
    const [m,e] = value.toExponential(digits-1).split("e");
    return m + " × 10<sup>" + Number(e).toString().replace("-","−") + "</sup>";
  }
  function time(seconds, precision=3) {
    if (seconds < 1) return number(seconds,precision) + " s";
    if (seconds < billionYears/10) return (seconds/31557600).toLocaleString("en-US",{maximumSignificantDigits:4}) + " years";
    return (seconds/billionYears).toFixed(precision) + " Gyr";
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
    const books=[row,endpoint,earth];
    get("quick-numbers").innerHTML=triple(worldNames(),books.map(r=>
      `<p class="mini-caption">Inferred age</p><strong>${time(r.ageSeconds)}</strong>
      <p class="mini-caption">Sky temperature</p><strong>${metric("temperatureK",r.temperatureK)}</strong>`));
    const radii=[row.particleHorizonM,endpoint.particleHorizonM,earth.particleRadiusM];
    const chart=triple(worldNames(),books.map(({ageSeconds:age},i)=>
      `<p class="mini-caption">Inferred age</p><strong>${time(age)}</strong>
      <div class="age-track"><span style="width:${100*Math.max(0,(Math.log10(age)+44)/62)}%"></span></div>
      <p class="mini-caption">Observable radius</p><strong>${number(radii[i],4)} m</strong>
      <div class="age-track"><span style="width:${100*(Math.log10(radii[i])+36)/64}%"></span></div>`));
    get("age-comparison").innerHTML=chart+
      `<p class="hint">Gyr means billion years. Each equal step on a bar multiplies the value by ten. Age runs from 10⁻⁴⁴ to 10¹⁸ seconds, radius from 10⁻³⁶ to 10²⁸ metres. The radius is the model’s particle horizon, the farthest a signal could have travelled since the inferred beginning, in today’s distance units.</p>
      <p class="takeaway">“A proton from your lab has a charge radius <b>${number(8.4e-16/row.particleHorizonM)} times my whole observable radius</b>. Good thing nobody asked me to pack one.”</p>`;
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
    get("trend-cards").innerHTML=triple(["From Levels 4–8", "Level "+n+(n===202?" slice":" receiver"),"Our universe"],
      [metric(key,row.prediction[key]),metric(key,row[key]),reference?metric(key,reference):"No matching survey"].map(label=>`<strong>${label}</strong>`));
    get("trend-difference").textContent= n===202 && key==="ageSeconds" ?
      "With the original settings, the slice is 9.39 million years older than the trend predicts. Its reading falls inside the projected range of 13.42 to 14.75 billion years." :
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
    growthPanels.innerHTML=worldNames().map((name,i)=>
      `<article><h4>${name}</h4><canvas class="pyramid" role="img"></canvas><strong></strong><p class="model-time"></p><p class="model-space"></p></article>`).join("");
  }
  function drawGrowth() {
    const a=Number(growth.value)/100;
    const run=smallBooks[level];
    get("grow-read").textContent=Number(growth.value)+"% of late";
    for (const b of document.querySelectorAll("[data-snap]")) b.setAttribute("aria-pressed",String(b.dataset.snap===growth.value));
    Array.from(growthPanels.children).forEach((card,i)=>{
      const source=[run,endpoint,null][i];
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
        ctx.strokeStyle=ghost?"#c8d2db":tones[i];
        ctx.lineWidth=ghost?1:1.6;
        ctx.setLineDash(ghost?[3,4]:[]);
        for (const indices of [[0,1,2],[0,2,3],[0,1,3],[1,2,3]]) {
          ctx.beginPath();
          for (const k of indices) ctx.lineTo(...points[k]);
          ctx.closePath();
          if (!ghost) {
            ctx.fillStyle=tones[i]+"18";
            ctx.fill();
          }
          ctx.stroke();
        }
        if (!ghost) for (const p of points) pen(ctx,...p,Math.min(5,width*.03),tones[i]);
      }
      shape(1,true);
      shape(a,false);
      c.setAttribute("aria-label",reading+" relative to the first survey at half the final separation.");
    });
  }
  wirePlayer(get("grow-play"),growth,drawGrowth,"growth",7600);
  for (const b of document.querySelectorAll("[data-snap]")) b.onclick=()=>{
    growth.value=b.dataset.snap;
    growth.dispatchEvent(new Event("input"));
  };
  new ResizeObserver(drawGrowth).observe(growthPanels);

  function displays() {
    const sample = runs.full.find(s=>s.level===level);
    const particles=[sample.tags,runs.endpointTags,["Polarization","Charge ±1 e","Hadrons observed"]];
    const tests=["Photon filter","Lepton charge","Collision"];
    get("particle-view").innerHTML=triple(worldNames(),particles.map(rows=>
      rows.map((text,i)=>`<p class="mini-caption">${tests[i]}</p><strong>${text}</strong>`).join("")))+
      `<p class="hint">Our universe lists what the instruments can detect. The two simulated observers each receive three original notes from home 3, including one trial with a 30° photon filter. Matching tags can happen by chance. The filter, charge standards and collision rates are supplied. <a href="https://doi.org/10.1103/PhysRevLett.128.062004">BESIII measurements</a></p>`;
    const alpha=window.OPH_ALPHA_CALIBRATION;
    const gravity=window.OPH_SI_GRAVITY;
    const ruler=window.OPH_SI_RULER;
    const metrics=[level,202,null].map(n=>{
      const speed=n?ruler.byLevel[n].fixedCell.calibratedC:ruler.cSI;
      const force=n?gravity.byLevel[n].bench.fixedCell.value:gravity.earth.value;
      const range=n?alpha.byLevel[n].inverseAlphaBounds:null;
      const charge=range?range.map(x=>x.toFixed(n===202?4:2)).join(" – "):String(alpha.earth.inverseAlpha);
      const tooBig='<span class="too-big">Lab too large</span>';
      return `<p class="mini-caption">Light · m/s</p><strong>${speed?integer(Math.round(speed)):tooBig}</strong>
        <p class="mini-caption">Inverse α</p><strong>${charge}</strong>
        <p class="mini-caption">Gravity · G</p><strong>${force?number(force,5):tooBig}</strong>`;
    });
    get("constant-view").innerHTML=triple(worldNames(),metrics)+
      `<p class="hint">In this separate experiment the ruler and mass apparatus exceed the small sphere’s assigned reach. The electric comparison measures a ratio, so it can still run in the sketch. These are extra calibrated experiments. G uses m³ kg⁻¹ s⁻². Our light speed defines the metre. <a href="${alpha.earth.source}">SI constants</a></p>`;
  }

  const delivery=get("delivery-compare");
  delivery.innerHTML=`<div class="intro-row"><h3>Full spheres</h3><label>Compare with Level 10 <select id="whole-level"></select></label></div>
    <div class="delivery-pair" id="whole-pair"></div>
    <div class="anim-controls"><button id="whole-play" type="button">Play deliveries</button><input id="whole-progress" type="range" min="1" max="${runs.full.at(-1).complete}" value="768" aria-label="Shared publication edition"><output id="whole-edition"></output></div>
    <p class="hint">Each line shows the fraction of homes that have the whole survey. Observer 0 has it by page 8 in every run. Page number measures progress in sharing notes, independent of clock time.</p>
    <div class="intro-row"><h3>Four observers on Level 202</h3></div>
    <p class="plain">Here we can follow ${integer(deep.exploredHomes)} homes around the instruments. See which observers have enough notes to reconstruct growth.</p>
    <div id="deep-bars"></div>
    <div class="anim-controls"><button id="deep-play">Play the slice</button><input id="deep-progress" type="range" min="1" max="${deep.lastEdition}" value="${deep.cut}" aria-label="Level 202 edition"><output id="deep-edition"></output></div>
    <p class="hint" id="delivered-notes"></p>
    <details class="dive"><summary>What counts as a full settlement?</summary><div class="dive-body"><p>For Levels 4–10 we started with eight authors and followed their records across every triangle until one more exchange added nothing anywhere. On Level 10, a home reuses the previous union if all of its inputs stayed the same. We checked every record’s first delivery at every home against the shortest route. With the new calibration, all 173 originals (83 survey, 85 clock and five scattering reports) use those same eight sender routes on Levels 4–8. We verified all 1,745,920 homes on these five spheres. The Level 202 local survey adds two microwave measurements. The instrument outcomes, light model and clock standards are supplied.</p>
    <p>At Level 202 these are exact local histories up to the stated page for the specified sources. Our universe has no measured publication count. The comparison we can make with our own sky is the temperature observers infer from the light they receive.</p>
    <p><a href="#sky">Compare sky temperatures</a> · <a href="data/full_publication.js">All seven settlements</a> · <a href="data/matched_delivery.js">Calibrated delivery checks</a> · <a href="data/deep_receivers.js">Four Level 202 histories</a></p></div></details>`;
  const whole=get("whole-level"), page=get("whole-progress"), cut=get("deep-progress");
  for (const item of runs.full.slice(0,-1)) whole.add(new Option("Level "+item.level,item.level));
  whole.value="7";
  function showCoverage() {
    const edition=Number(page.value);
    get("whole-edition").textContent="Page "+edition;
    get("whole-pair").innerHTML=[runs.full.find(r=>r.level===Number(whole.value)),runs.full.at(-1)].map(r=>{
      const count=r.allCompleteByEdition[Math.min(edition,r.complete)];
      const percent=count*100/r.homes;
      return `<article><h4>Level ${r.level}</h4><strong>${count===r.homes?"100":count===0?"0":percent<.1?"<0.1":percent>99.9?">99.9":percent.toFixed(1)}% complete</strong>
        <div class="distribution"><i style="width:${percent}%"></i></div>
        <p>${integer(count)} of ${integer(r.homes)} homes</p><p class="hint">Last delivery on page ${integer(r.complete)}</p></article>`;
    }).join("");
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
  whole.onchange=showCoverage;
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
