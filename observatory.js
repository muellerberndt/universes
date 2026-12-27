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
    const row=smallBooks[level], ref=matched.comparison, cal=matched.calibration;
    const oxygen=window.OPH_REWIND.oxygen;
    const isLarge=n=>n===202 || n==="earth";
    const ageCell=n=>{
      const s=Kid.age(n);
      const sub=n==="earth" ? "worked out from the microwave sky, ± 0.023 billion years"
        : n===202 ? "worked out from two timed waits" : "worked out: "+Math.round(s/Kid.TICK)+" ticks";
      return {html:isLarge(n)?Kid.time(s):Kid.sci(s)+" s", bar:isLarge(n)?undefined:100*s/Kid.age(8), sub};
    };
    const sizeCell=n=>({html:Kid.length(Kid.radius(n)), sub:n==="earth"?"the horizon in the Planck team’s fit":"the horizon in her fitted curve"});
    const skyCell=n=>({html:Kid.kelvin(Kid.temperature(n)), sub:n==="earth"?"the microwave glow, measured at many colours":n===202?"the kit sets this one to match ours":"read by the kit’s detector at several colours"});
    const redshiftCell=n=>{
      if(n==="earth") return {html:(Number(oxygen.restGHz)/Number(oxygen.skyGHz)-1).toFixed(4)+" ± 0.0007",sub:"ALMA · oxygen line in galaxy JADES-GS-z14-0"};
      return {html:smallBooks[n].thermal.redshift.toFixed(2),sub:"set by the kit, the same on every holographic screen"};
    };
    Kid.board(get("quick-numbers"),{
      columns:[
        {kind:"measured",label:"Redshift of a line",short:"Redshift",hint:"one colour, sent and received",cell:redshiftCell},
        {kind:"measured",label:"Sky temperature",short:"Sky",hint:"a thermometer for the glow of the sky",cell:skyCell},
        {kind:"concluded",label:"Age of the universe",short:"Age",hint:"what each astronomer works out with her model",cell:ageCell}],
      gap:"Every holographic screen gets the same test line from the kit. Earth’s row is a real galaxy.",
      note:`<b>How to read the board.</b> A spectral line is a colour of light that atoms always send at the same frequency. Divide the frequency it was sent at by the frequency that arrives, subtract one, and you have its redshift. That is a measurement. On our holographic screens the kit sets it. On Earth the ALMA telescope caught an oxygen line at ${oxygen.skyGHz} ± ${oxygen.quotedErrorGHz} GHz that atoms send near 3,393 GHz. The sky temperature is a measurement too. The age is a conclusion: each astronomer feeds her readings into the model of a growing space and reads off where the film would start. <a href="https://doi.org/10.3847/1538-4357/adbf1b">ALMA observation</a> · <a href="#kit">What the kit supplies</a>`});
    Kid.board(get("age-comparison"),{
      columns:[
        {kind:"measured",label:"First wait on a clock",short:"Clock reading",hint:"timed by the companion at home 1",cell:n=>n==="earth"?{html:"A different instrument",sub:"the Planck satellite mapped the microwave sky"}:{html:(n===202?Kid.sci(Number(smallBooks[n].receipts.calibratedGapsTicks[0])):Kid.num(Number(smallBooks[n].receipts.calibratedGapsTicks[0])))+" ticks",sub:"between the first two signals that reach home 1"}},
        {kind:"concluded",label:"Age of the universe",short:"Age",hint:"where her growth curve starts",cell:ageCell},
        {kind:"concluded",label:"How far she thinks she can see",short:"Horizon",hint:"the horizon in her model",cell:sizeCell}],
      gap:"With the triangle size fixed, each level up has four times as many triangles, so the whole holographic screen has four times the area. In the astronomers’ round-horizon model that doubles the radius.",
      who:["We hand over the textbook growth curve (astronomers call it flat ΛCDM), its matter share and the rule that one tick is one Planck time.","The companion at home 1 dates two waits and sends its records to home 0.","The astronomer finds the age and horizon radius in the model that fits those records."],
      note:`A clock can time the gap between two arrivals. To infer a Big Bang age, the astronomer extends a fitted history back before either signal was sent. A horizon radius describes how far a signal could have travelled in that history. Each triangle on the holographic screen covers ${cal.areaPerHomePlanckSquared.toFixed(3)} Planck areas. How big is the horizon in Ada’s curve, next to something you know? <a href="#fit-lab">Hold a familiar length up to it.</a> Or ask her:`});
    get("age-comparison").insertAdjacentHTML("beforeend",Kid.say(level,
      `<p>“A proton from your lab is <b>${number(8.4e-16/row.particleHorizonM)} times wider than the horizon in my fit</b>. Good thing nobody asked me to pack one.”</p><p class="kb-sub">The Level ${level} astronomer’s inferred age is ${Math.round(row.ageSeconds/Kid.TICK)} local ticks.</p>`));

    const glyPerGpc=3.2615638;
    function gauge(name,value,centre,error,digits,unit) {
      const z=(value-centre)/error;
      const range=Math.max(2,Math.ceil(Math.abs(z))+1);
      const halfBand=50/range;
      return `<section><h4>${name}</h4><strong>${value.toFixed(digits)} ${unit}</strong>
        <div class="sigma-scale" style="--band-start:${50-halfBand}%;--band-end:${50+halfBand}%" aria-hidden="true"><i style="left:${50+z*halfBand}%"></i></div>
        <p>Earth fit · ${centre.toFixed(digits)} ± ${error.toFixed(digits)} ${unit}</p>
        <b>${Math.abs(z).toFixed(2)} Planck fit uncertainties ${z<0?"below":"above"} its centre</b></section>`;
    }
    get("match-test").innerHTML=`<div class="intro-row"><h3>What ages do the two astronomers infer?</h3></div>
      <p class="kid-box"><b>Short answer.</b> Ada at Level 202 works out ${endpoint.ageGyr.toFixed(2)} billion years. Human astronomers work out ${earth.ageGyr.toFixed(3)} billion years. Both are ages read off a fitted curve.</p>
      <p class="plain">Ada, at home 0, draws a growth curve through her timed signals. On Earth the Planck team matched the textbook curve (flat ΛCDM) to the spots and the polarisation of the microwave sky. Both ages come from models. The shaded band on each ruler is the uncertainty quoted for the Earth fit.</p>
      <div class="sigma-pair">${gauge("Age · Level 202 fit",endpoint.ageGyr,earth.ageGyr,earth.ageUncertaintyGyr,3,"billion years")}
      ${gauge("Present distance to last scattering · Level 202 fit",ref.sourceComovingDistanceGpc*glyPerGpc,ref.planckComovingDistanceGpc*glyPerGpc,ref.planckComovingDistanceErrorGpc*glyPerGpc,2,"billion light-years")}</div>
      <p class="hint">The triangle area stays at ${cal.areaPerHomePlanckSquared.toFixed(3)} Planck areas and our reference holographic screen stays at Level 202. With the stated matter mix, the history gives H₀ = ${cal.h0KmPerSecondPerMpc.toFixed(2)} km/s/Mpc. H₀ is today’s expansion rate in that curve. No detector reads it directly: detectors record frequencies and arrival times. <a href="${ref.planckSource}">Planck parameter estimates</a></p>
      <details class="dive"><summary>What does the Level 202 fit assume?</summary><div class="dive-body">
      <p class="kid-box"><b>Short answer.</b> The textbook growth curve with ${(100*cal.omegaMatter).toFixed(2)}% matter, a sky temperature of ${cal.endpointTemperatureK} K and one Planck time per tick.</p>
      <p>Treating the horizon as round turns the holographic screen’s area into a length. The curve is the textbook one (flat ΛCDM) with ${(100*cal.omegaMatter).toFixed(2)}% matter. The sky temperature is set to ${cal.endpointTemperatureK} K, and the glow’s light is chosen to set out at redshift z = ${cal.emissionRedshift}. Each home has its own clock, and calling one tick a Planck time turns ticks into years.</p>
      <p>The instrument’s timing and unit intervals allow ages from ${ref.measuredAgeIntervalGyr.map(v=>v.toFixed(5)).join(" to ")} billion years within this model. The two plotted offsets use only Planck’s quoted uncertainties. They compare fitted parameters and carry no independent detection significance. <a href="data/match_history.js">Observer readings and fit inputs</a></p></div></details>`;
  }

  const mode=get("forecast-mode"), selected=get("trend-n");
  const graph=get("trend-chart");
  function drawTrend() {
    const key=mode.value, n=Number(selected.value);
    const row=forecast.points.find(r=>r.level===n);
    const reference=key==="volumeM3"?null:earth[key];
    get("trend-readout").textContent=n;
    get("trend-subtitle").textContent={
      ageSeconds:"In this separate run with its original matter and source settings, each new level roughly doubles the fitted age. The dots mark receiver checks.",
      temperatureK:"Each new level cools the model sky to about 71% of its previous temperature.",
      volumeM3:"Each new level gives the same four-beacon shape about eight times the volume."
    }[key];
    get("trend-cards").innerHTML=triple(["From Levels 4–8", n===202?"Level 202 OPH Universe":"Level "+n+" receiver","Our universe"],
      [metric(key,row.prediction[key]),metric(key,row[key]),reference?metric(key,reference):"No matching survey"].map(label=>`<strong>${label}</strong>`));
    get("trend-difference").textContent= n===202 && key==="ageSeconds" ?
      "With this run’s matter and source settings, the Level 202 fitted age is 9.39 million years above the trend. Its reading falls inside the projected range of 13.42 to 14.75 billion years." :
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
  get("trend-explanation").innerHTML=`<p class="kid-box"><b>Short answer.</b> The ranges held: all 582 later readings landed inside them. The single best guess did worse: at 174 levels it misses the narrower range the astronomer’s own clock gives.</p>
  <p>We fitted a straight line to the logarithm of each reading at Levels 4 through 8. Then we opened the other 194 receiver books. Each uses all 76 homes that can contribute to observer 0’s eighth page. You can select every integer level. The chart marks a sample of the points so you can see the line.</p>
  <p>The projected ranges include all 582 later readings. The single best guess for the age misses the astronomers’ own, tighter ranges at 174 levels. The wide ranges come from how finely the clocks and instruments read, with the ruler we chose. Changing the area rule can change all three trends.</p>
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
      card.querySelector(".model-time").innerHTML=(n==="earth"?"Age humans work out":"Age she works out")+(a===1?" today: ":" then: ")+
        (Kid.kind(n)==="small" ? Math.round(age/Kid.TICK).toLocaleString("en-US")+" ticks" : time(age,1));
      card.querySelector(".model-space").innerHTML=source ?
        `Pyramid volume, ${sample?"from echo timings":"interpolated fit"}: <span>${number(sample?sample.volumeM3:epochs.at(-1).volumeM3*a**3)} m³</span>` : "four points drawn on the textbook curve, never measured";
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
    const {photon, charge: chargeTest, collision} = window.OPH_PARTICLE_REFERENCE;
    const photonBooks = new Map(photon.closedBooks.map(book => [book.level, book]));
    const chargeBooks = new Map(chargeTest.byLevel.map(book => [book.level, book]));
    const colliderBooks = new Map(collision.closedBooks.map(book => [book.level, book]));
    const signedCharge = value => value === -1 ? "−e" : value === 1 ? "+e" : value + "e";
    const chargePair = signs => signs.map(signedCharge).join(" / ");
    const references = collision.earth;
    Kid.board(get("particle-view"), {
      smallGroup:"Small holographic screens · Ada’s local detector records",
      columns: [
        {label:"Light through a 30° filter", short:"Photon",
          hint:"Count transmitted clicks paired with a flash from the source, per second.",
          cell:n => ({html:integer(n === "earth" ? photon.earth.rateAt30Hz : photonBooks.get(n).matchedRateHz) + " / s",
            sub:n === "earth" ? "FAU laboratory · measured at +30°" : "Published rate supplied to Bea’s detector"})},
        {label:"Charge of each beam", short:"Charge",
          hint:"Load an electron, then a positron. Read the charge in each test.",
          cell:n => {
            const signs = n === "earth" ? [chargeTest.earth.referenceChargeE.electron, chargeTest.earth.referenceChargeE.positron] :
              chargeBooks.get(n).settings.filter(row => row.polarity === 1).map(row => row.chargeE);
            return {html:chargePair(signs), sub:n === "earth" ? "Electron / positron · laboratory signs" :
              "Known electron · positron inferred from antiatom"};
          }},
        {label:"Collisions at 2.8 GeV", short:"Collisions",
          hint:"Count events that pass the BESIII selection for particles made of quarks.",
          cell:n => ({html:integer(n === "earth" ? references.observedCandidates : colliderBooks.get(n).observedCandidates),
            sub:n === "earth" ? "Selected candidates · estimated background " + integer(references.estimatedBackground) :
              "Selected candidates · published exposure replayed"})}
      ],
      gap:"Every level uses the same three laboratory references.",
      who:["The measured light rate, the tagged beams, the electron standard, the antiatom and antiproton calibrations, and the collision exposure. The sketch assumes that constituent charges add.",
        "Bea writes the readings at home 3. Ada receives the original values at home 0 on her second notebook page.",
        "The calibrated apparatus infers the positron charge. Ada can check the pointer in either direction and recover the collision rate from the corrected counts."],
      note:`At each level we settled the neighbourhood whose pages can reach Ada within five editions. The +e reading follows at the whole-charge precision shown here. Explaining why the antiatom and the antiproton have their measured charges still needs a particle model. <a href="data/particle-reference.js">Reference inputs, returned readings and controls</a>.`
    });
    const sampleName = {"Aligned":"Straight through", "Orthogonal":"Side exit", "Hadronic tag":"Hadrons", "Muon-pair tag":"Muon pair"};
    const tagRows = runs.full.filter(row => row.level >= 4 && row.level <= 8)
      .map(row => [row.level, row.tags]).concat([[202, runs.endpointTags]]);
    get("particle-ticket-list").innerHTML = '<table><caption>One recorded outcome for each setting</caption><thead><tr><th scope="col">Holographic screen</th><th scope="col">Filter exit</th><th scope="col">Loaded charge</th><th scope="col">Collision tag</th></tr></thead><tbody>' +
      tagRows.map(([n, tags]) => `<tr><th scope="row">Level ${n}</th><td>${sampleName[tags[0]]}</td><td>${tags[1].split(",")[0]}</td><td>${sampleName[tags[2]]}</td></tr>`).join("") +
      "</tbody></table>";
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
      note:`One metre is ${number(1/smallBooks[8].particleHorizonM,2)} times the Level 8 horizon that our fitted map gives, so the two experiments that need a metre-wide lab stay shut in every baby universe. The area of one triangle is fixed, so each level up gives the holographic screen four times the area. <a href="#fit-lab">Try other laboratory lengths.</a> The electric measurement compares two resistances. It needs no ruler, so it runs everywhere. Its answer appears on a dial, a readout with a fixed number of binary digits, the 0s and 1s of a computer. Each larger universe got a dial with more digits, which narrows its answer. Handing out the dials was our choice, and the chart below shows what the extra digits buy. ${allInside?"The Level 202 astronomer has room for all three labs, and each human value lies inside her range. Her G comes from a lab bench, where a 2 kg ball pulls on a small probe. The force law and the value of G are typed in. In a control run we typed in half that value, and her answer came out half as large. ":""}The light and gravity labs were run earlier, with a triangle 1.7% larger in area than the one on the rest of the site. That matters only for whether a lab fits, and it changes none of the verdicts. <a href="${alpha.earth.source}">The constants as humans measure them</a>`});
  }

  const delivery=get("delivery-compare");
  const lastRun=runs.full.at(-1);
  delivery.innerHTML=`<div class="intro-row"><h3>Seven holographic screens, run in full</h3></div>
    <p class="plain">A bigger holographic screen needs more pages before the last home holds the complete survey. Each level up doubles that number. The first five holographic screens are the baby universes. Levels 9 and 10 were run for this test only, to watch the doubling go on.</p>
    <figure class="kid-fig"><svg id="whole-chart" viewBox="0 0 700 262" role="img"></svg>
    <figcaption>Share of homes that hold the complete survey, page by page, with one curve per holographic screen. The page axis is stretched so that every doubling takes the same width. The black line follows the slider.</figcaption></figure>
    <div class="kid-runs" id="whole-pair"></div>
    <div class="anim-controls"><button id="whole-play" type="button">Play the pages</button><input id="whole-progress" type="range" min="0" max="1000" value="700" aria-label="Page of the seven runs"><output id="whole-edition"></output></div>
    <p class="hint">The astronomer lives at home 0, among the instruments, and holds the complete survey by page 8 on every holographic screen. She works with the notes that reach her own home, and those arrive early. <b>Pages and ticks are two separate counters.</b> A tick is one step of a home’s clock, and a page counts swaps of notes. In our computation every instrument first writes down its readings, each stamped with the time on its own home’s clock. Only then do the swaps begin, and they move finished notes. So the two waits of Level 7, which took ${Math.round(smallBooks[7].ordinaryComparison.fractional.trainingGapTicks+smallBooks[7].ordinaryComparison.fractional.observedGapTicks)} ticks in all on the clock of the companion at home 1, reach home 0 on page 3. There is no exchange rate between pages and ticks, and the ${Kid.sci(96*2**198,2)} pages of the Level 202 OPH Universe are no age.</p>
    <div class="intro-row"><h3>Four homes in the Level 202 OPH Universe</h3></div>
    <p class="plain">The whole Level 202 holographic screen is too large to run, so we follow the ${integer(deep.exploredHomes)} homes around the instruments. Four of them are shown: the astronomer at home 0 and three readers further out. A note moves one home per page, so a reader ${deep.rows[2].distanceFromZero} steps away waits about ${deep.rows[2].distanceFromZero} pages. Agreement means one simple thing here: two homes that hold the same notes work out the same numbers. The line under the bars gives an example.</p>
    <div id="deep-bars"></div>
    <div class="anim-controls"><button id="deep-play" type="button">Play the Level 202 pages</button><input id="deep-progress" type="range" min="1" max="${deep.lastEdition}" value="${deep.cut}" aria-label="Page in the Level 202 patch"><output id="deep-edition"></output></div>
    <p class="hint" id="delivered-notes"></p>
    <details class="dive"><summary>When does a home have everything?</summary><div class="dive-body"><p class="kid-box"><b>Short answer.</b> From the page on which one more swap adds nothing anywhere.</p><p>For Levels 4 to 10 we started with the eight homes that carry instruments and followed their readings across every triangle, until one more swap added nothing anywhere. From that page on, every home holds everything. On Level 10 the program reuses a home’s previous merged notebook when none of its inputs changed. We checked the first arrival of every reading at every home against the shortest route. On Levels 4 to 8 that covers 173 readings (83 survey readings, 85 clock readings and five scattering reports) from the same eight homes, at all 1,745,920 homes of these five holographic screens. The Level 202 patch adds two microwave measurements. The instrument results, the model of light and the clock standards are part of the kit.</p>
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
