(() => {
  "use strict";
  function start(){
    const host=document.getElementById("sky-comparison");
    const levels=window.OPH_LATE_LEVELS?.byLevel, sky=window.OPH_SKY_LEVELS;
    const slice=window.OPH_LATE_202_SLICE, earth=window.OPH_OUR_UNIVERSE;
    if(!host||host.dataset.ready||!levels||!sky||!slice||!earth)return;
    host.dataset.ready="true";
    const el=(tag,cls,text)=>{const v=document.createElement(tag);if(cls)v.className=cls;if(text!==undefined)v.textContent=text;return v;};
    const link=(label,url)=>{const a=el("a","",label);a.href=url;return a;};
    const scientific=x=>{
      const [m,p]=Number(x).toExponential(2).split("e");
      const sup="⁰¹²³⁴⁵⁶⁷⁸⁹";
      return m+" × 10"+Array.from(String(Number(p)),c=>c==="-"?"⁻":sup[Number(c)]).join("");
    };
    const palettes={n:"#087c72",slice:"#7157bf",earth:"#ab5818"};
    let n=levels[window.ophTestedLevel]?Number(window.ophTestedLevel):7;
    const heading=el("h2","ts-heading","The first camera");
    const intro=el("p","ts-intro","How warm is the background light, and what could each observer see?");
    const grid=el("div","ts-grid");
    const cards={};
    for(const [key,label] of [["n","Level "+n],["slice","Level 202 OPH Universe"],["earth","Our universe"]]){
      const card=el("article","ts-card ts-"+key);
      card.style.setProperty("--sky-series",palettes[key]);
      const title=el("h3","ts-col-title",label);
      const reading=el("p","ts-reading");
      const track=el("div","ts-track");
      track.setAttribute("aria-hidden","true");
      const dot=el("span","ts-dot");track.append(dot);
      const labelText=el("p","ts-observation");
      const fig=el("figure","ts-figure");
      let graphic;
      if(key==="earth"){
        graphic=el("img","ts-wmap");graphic.src="figures/our-sky-wmap.png";
        graphic.alt="Nine-year WMAP map of the microwave sky, with small warmer and cooler patches across the sky.";
        graphic.width=2048;graphic.height=1024;graphic.loading="lazy";
      }else{graphic=el("canvas","ts-map");graphic.setAttribute("role","img");}
      const caption=el("figcaption","ts-caption");
      fig.append(graphic,caption);
      card.append(title,reading,track,labelText,fig);
      cards[key]={title,reading,dot,labelText,graphic,caption};grid.append(card);
    }
    const scale=el("p","ts-scale","Temperature dots use the same scale in all three columns. From left to right: 1 to 10³¹ kelvins, increasing by powers of ten.");
    const details=el("details","ts-details");details.append(el("summary","","What went into these pictures?"));
    const shortAnswer=el("p","kid-box");shortAnswer.append(el("b","","Short answer.")," Seven pointings at Level 7, three colour bands at Level 202 and NASA’s map for our sky. The source of the glow and the sky’s pattern come from us.");details.append(shortAnswer);
    const evidence=el("div","ts-evidence");details.append(evidence);
    host.replaceChildren(heading,intro,grid,scale,details);
    function thermo(card,t,label){
      card.reading.textContent=label+" K";
      card.dot.style.left=(100*Math.log10(t)/31).toFixed(5)+"%";
    }
    function surface(canvas){
      const rect=canvas.getBoundingClientRect();
      if(!rect.width||!rect.height)return null;
      const d=Math.min(2,window.devicePixelRatio||1);
      canvas.width=Math.round(rect.width*d);canvas.height=Math.round(rect.height*d);
      const ctx=canvas.getContext("2d");ctx.setTransform(d,0,0,d,0,0);
      return [ctx,rect.width,rect.height];
    }
    function mollweide(v){
      const lat=Math.asin(Math.max(-1,Math.min(1,v[2]))), lon=Math.atan2(v[1],v[0]);
      let t=lat;
      if(Math.abs(Math.abs(lat)-Math.PI/2)>1e-8){
        for(let j=0;j<10;j++)t-=(2*t+Math.sin(2*t)-Math.PI*Math.sin(lat))/(2+2*Math.cos(2*t));
      }
      return [lon*Math.cos(t)/Math.PI,Math.sin(t)];
    }
    function makeMap(row){
      const canvas=document.createElement("canvas");canvas.width=440;canvas.height=220;
      const ctx=canvas.getContext("2d"), image=ctx.createImageData(canvas.width,canvas.height), Q=row.reconstructed.quadrupole;
      // Mollweide longitude and latitude for each pixel within the full-sky ellipse.
      for(let ii=0;ii<canvas.height;ii++){
        const y=1-2*(ii+.5)/canvas.height,t=Math.asin(y),ct=Math.cos(t);
        const lat=Math.asin((2*t+Math.sin(2*t))/Math.PI),cl=Math.cos(lat);
        for(let j=0;j<canvas.width;j++){
          const x=2*(j+.5)/canvas.width-1;
          if(x*x+y*y>1)continue;
          const lon=Math.PI*x/ct,v=[cl*Math.cos(lon),cl*Math.sin(lon),Math.sin(lat)];
          let temp=0;
          for(let a=0;a<3;a++) for(let b=0;b<3;b++)temp+=v[a]*Q[a][b]*v[b];
          const f=Math.max(0,Math.min(1,(temp*1e6+10)/20));
          const off=(ii*canvas.width+j)*4;
          image.data[off]=Math.round(240-232*f);image.data[off+1]=Math.round(248-124*f);
          image.data[off+2]=Math.round(245-131*f);image.data[off+3]=255;
        }
      }
      ctx.putImageData(image,0,0);return canvas;
    }
    let mapImage=null,current=null;
    function map(){
      const s=surface(cards.n.graphic);if(!s||!mapImage)return;
      const [c,w,h]=s;
      const mw=Math.min(w-5,2*(h-8)),mh=mw/2,x=(w-mw)/2,y=(h-mh)/2;
      c.drawImage(mapImage,x,y,mw,mh);
      for(const p of current.pointings){
        const [u,v]=mollweide(p.direction),px=x+(1+u)*mw/2,py=y+(1-v)*mh/2;
        const held=p.role==="held out",r=w<160?2:3.3;
        c.beginPath();
        if(held){c.moveTo(px,py-r-1);c.lineTo(px+r+1,py);c.lineTo(px,py+r+1);c.lineTo(px-r-1,py);c.closePath();}
        else c.arc(px,py,r,0,2*Math.PI);
        c.fillStyle=held?"white":"#123b40";c.fill();c.strokeStyle=held?"#123b40":"white";c.lineWidth=1;c.stroke();
      }
    }
    const bands=[slice.thermal.training,slice.fixedBand.local,slice.thermal.reserved].map(r=>({ghz:r.frequencyHz/1e9,occ:r.occupationCode/1e9}));
    function spectrum(){
      const s=surface(cards.slice.graphic);if(!s)return;
      const [c,w,h]=s;const rim=w<150?8:18,left=rim,right=w-rim,top=9,bottom=h-18;
      const yy=x=>bottom-(bottom-top)*x/.18;
      const xx=ghz=>left+(right-left)*(ghz-89)/222;
      c.lineWidth=1;c.strokeStyle="#cfd5dd";
      c.beginPath();c.moveTo(left,bottom);c.lineTo(right,bottom);c.stroke();
      for(const b of bands){
        const x=xx(b.ghz),y=yy(b.occ);
        c.beginPath();c.moveTo(x,bottom);c.lineTo(x,y);c.strokeStyle="#bcb0da";c.lineWidth=2;c.stroke();
        c.beginPath();c.arc(x,y,w<140?2.8:4,0,Math.PI*2);c.fillStyle=palettes.slice;c.fill();
        c.fillStyle="#3a4353";c.font=(w<130?"9":"11")+"px system-ui, sans-serif";
        c.textAlign="center";c.fillText(String(Math.round(b.ghz)),x,bottom+13);
      }
    }
    function update(){
      current=sky.find(s=>s.level===n);if(!current)return;
      const book=levels[n],t=book.thermal.fit.TfitK,t202=slice.fixedBand.measuredTemperatureK;
      cards.n.title.textContent="Level "+n;
      thermo(cards.n,t,scientific(t));thermo(cards.slice,t202,t202.toFixed(5));thermo(cards.earth,earth.temperatureK,earth.temperatureK.toFixed(5));
      cards.n.labelText.textContent="Smooth fit to six pointings";
      cards.slice.labelText.textContent="Source set to our sky’s temperature";
      cards.earth.labelText.textContent="Measured background";
      cards.n.caption.textContent="Six pointings fit this smooth pattern. A seventh, the diamond, checks it.";
      cards.slice.caption.textContent="Three frequency bands (GHz). This first survey took no angular map at Level 202.";
      cards.earth.caption.textContent="WMAP’s nine-year map of small temperature differences.";
      cards.n.graphic.setAttribute("aria-label","Level "+n+" sky pattern reconstructed from six measured directions. The seventh reading differed from the mean by "+current.heldOut.observedPPM.toFixed(3)+" parts per million.");
      cards.slice.graphic.setAttribute("aria-label","Average photons per mode in the three archived Level 202 frequency bands: "+bands.map(b=>Math.round(b.ghz)+" GHz, "+b.occ.toPrecision(3)).join("; ")+".");
      const first=el("p","");
      first.append("For Level "+n+", dots mark the six measured directions used for the fit. Darker teal is warmer. The independent seventh reading was "+current.heldOut.observedPPM.toFixed(3)+" parts per million relative to the mean. The fixed-area model supplies the thermal source and angular pattern. ",
        link("Directional records","data/sky_levels.js"));
      const second=el("p","");
      second.append("Level 202 has temperature and frequency records. Bar height is the average number of light particles (photons) in one detector channel. From left to right the three bands read "+bands.map(b=>b.occ.toPrecision(3)).join(", ")+". One of them is the fixed reading at 160 GHz. ",
        link("Observer 0’s Level 202 readings","data/late_202_slice.js"));
      const third=el("p","");
      third.append("Our sky’s mean temperature is "+earth.temperatureK.toFixed(5)+" ± "+earth.temperatureErrorK.toFixed(5)+" K. The map comes from NASA’s WMAP team and uses its own temperature colours. ",
        link("Earth temperature measurement","https://doi.org/10.1088/0004-637X/707/2/916")," · ",link("NASA / LAMBDA map archive","https://lambda.gsfc.nasa.gov/product/wmap/current/m_images.html"));
      evidence.replaceChildren(first,second,third);
      mapImage=makeMap(current);map();spectrum();
    }
    const resize=new ResizeObserver(()=>{map();spectrum();});
    resize.observe(cards.n.graphic);resize.observe(cards.slice.graphic);
    window.addEventListener("oph:level",evt=>{const next=Number(evt.detail?.level);if(levels[next]&&next!==n){n=next;update();}});
    update();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
