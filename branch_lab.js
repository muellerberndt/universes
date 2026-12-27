(() => {
  "use strict";
  function start() {
    const host = document.getElementById("branch-lab"), data = window.OPH_BRANCH_LAB;
    if (!host || !data || host.dataset.ready) return;
    host.dataset.ready = "true";
    const el = (tag,cls,text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text!==undefined) n.textContent=text;
      return n;
    };
    const btn = (name, cls) => {const b=el("button",cls,name);b.type="button";return b;};
    const link = (name,url) => {const a=el("a","",name);a.href=url;return a;};
    const labelSelect = (name,items) => {
      const field=el("label","bl-select",name),select=el("select");
      select.setAttribute("aria-label",name);
      for (const [id,label] of items) {const o=el("option","",label);o.value=id;select.append(o);}
      field.append(select);return [field,select];
    };
    const top=el("header","bl-header");
    top.append(el("h2","","Follow a detector click"),
      el("p","","Send one numbered packet through the switches. Can you work out which detector will light up?"));
    const [lvField,lv]=labelSelect("Sphere level",data.levels.map(n=>[String(n),"Level "+n]));
    const [wField,w]=labelSelect("Connect the wires",data.settings.map(s=>[s.id,s.label]));
    w.value="fork";
    lv.value=data.levels.includes(Number(window.ophTestedLevel))?String(window.ophTestedLevel):"7";
    const controls=el("div","bl-controls");controls.append(lvField,wField);
    const board=el("div","bl-board"), fig=el("figure","bl-diagram");
    const canvas=el("canvas");canvas.setAttribute("role","img");
    const caption=el("figcaption","bl-caption");
    fig.append(canvas,caption);
    const play=el("div","bl-play");
    const settingInfo=el("p","bl-wiring");
    const choose=el("div","bl-packet"), packetTitle=el("span","bl-packet-title");
    const prev=btn("‹","bl-arrow"), next=btn("›","bl-arrow");
    prev.setAttribute("aria-label","Previous switch card");next.setAttribute("aria-label","Next switch card");
    choose.append(prev,packetTitle,next);
    const turnCards=el("div","bl-turns"), question=el("p","bl-question","Where will this packet finish?");
    const answerButtons=el("div","bl-guesses");
    const verdict=el("div","bl-verdict");verdict.setAttribute("role","status");verdict.setAttribute("aria-live","polite");
    play.append(settingInfo,choose,turnCards,question,answerButtons,verdict);
    board.append(fig,play);
    const books=el("details","bl-books");
    books.append(el("summary","","Open the observers’ notebooks"));
    const bookContent=el("div","bl-book-content");books.append(bookContent);
    const foot=el("div","bl-earth");
    foot.append(el("b","","OUR UNIVERSE"),el("p","","In a real photon experiment, Grangier and colleagues put detectors on both sides of a beam splitter. They measured far fewer double clicks than independent detector readings would predict. The measured coincidence ratio was 0.18 ± 0.06, where independent readings give 1."));
    const earthSource=el("p","bl-source");
    earthSource.append(document.createTextNode("The switches and the packets are ours. Whether real photons behave like these packets is a job for more experiments. "),
      link("Read the photon experiment",data.earth.doi));
    foot.append(earthSource);
    host.replaceChildren(top,controls,board,books,foot);
    const settings=new Map(data.settings.map(s=>[s.id,s]));
    const points={root:[.09,.48],R:[.36,.20],C:[.36,.71],A:[.63,.55],B:[.63,.89],D:[.90,.38],E:[.90,.73]};
    const connectors=[["root","R"],["root","C"],["C","A"],["C","B"],["A","D"],["A","E"]];
    let trialIndex=4, revealed=false, winning="", guess="";
    function row(){return data.byLevel[lv.value];}
    function scene(){return row().scenes[w.value];}
    function selected(){return scene().launches[trialIndex];}
    function activeEdges(){return connectors.slice(0,settings.get(w.value).scheme==="bare"?2:settings.get(w.value).scheme==="fork"?4:6);}
    function ends(){return settings.get(w.value).scheme==="bare"?["R","C"]:settings.get(w.value).scheme==="fork"?["R","A","B"]:["R","B","D","E"];}
    function outputName(k){return k==="none"?"No detector":k==="AB"?"A and B":k;}
    function paint(){
      const r=canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const ratio=Math.min(window.devicePixelRatio||1,2);
      canvas.width=Math.round(r.width*ratio);canvas.height=Math.round(r.height*ratio);
      const ctx=canvas.getContext("2d");ctx.setTransform(ratio,0,0,ratio,0,0);
      const X=p=>points[p][0]*r.width,Y=p=>points[p][1]*r.height;
      const active=new Set(revealed?selected().trail:[]);
      const leaves=new Set(ends());
      activeEdges().forEach(([from,to])=>{
        ctx.beginPath();ctx.moveTo(X(from),Y(from));ctx.lineTo(X(to),Y(to));
        ctx.lineWidth=active.has(to)?5:2;
        ctx.strokeStyle=active.has(to)?"#a8eabb":"#6e8c8d";
        ctx.setLineDash(w.value==="drop" && to==="A" ? [4,6]:[]);
        ctx.stroke();ctx.setLineDash([]);
      });
      const nodes=new Set(activeEdges().flat());
      for (const p of nodes){
        const x=X(p),y=Y(p); const terminal=leaves.has(p), lit=revealed&&selected().terminals.includes(p);
        ctx.save();ctx.translate(x,y);ctx.beginPath();
        if(p==="root"){ctx.moveTo(-9,-11);ctx.lineTo(10,0);ctx.lineTo(-9,11);ctx.closePath();}
        else if(terminal){ctx.arc(0,0,14,0,Math.PI*2);}
        else{ctx.moveTo(0,-13);ctx.lineTo(13,0);ctx.lineTo(0,13);ctx.lineTo(-13,0);ctx.closePath();}
        ctx.fillStyle=lit?"#ffcf83":active.has(p)?"#abeac1":terminal?"#233c40":"#c3d6c9";ctx.fill();
        ctx.strokeStyle=lit?"#ffcf83":"#b2c8bd";ctx.lineWidth=1.6;ctx.stroke();
        if(p!=="root"){ctx.fillStyle=(terminal&&!lit)?"#fbf7e9":"#183333";ctx.font="bold 13px system-ui, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(p,0,0);}
        ctx.restore();
      }
      ctx.fillStyle="#c4d7cb";ctx.font="12px system-ui, sans-serif";ctx.textAlign="center";ctx.fillText("Send",X("root"),Y("root")+26);
      canvas.setAttribute("aria-label",caption.textContent+(revealed?" Recorded detectors: "+outputName(winning)+".":""));
    }
    function notebook(){
      const s=settings.get(w.value), model=row(), cases=scene();
      const h=el("h3","","All eight switch cards");
      const table=el("table","bl-tally"), head=el("thead"), tr=el("tr");
      ["Detector","Final clicks"].forEach(t=>tr.append(el("th","",t)));head.append(tr);table.append(head);
      const tb=el("tbody");
      for (const port of ends()){const rl=el("tr"),th=el("th","",port);th.scope="row";rl.append(th,el("td","",String(cases.counts[port]||0)));tb.append(rl);}
      table.append(tb);
      let text="These eight launches try every switch-card pattern once. An observer counts final detector records, keeping their original packet numbers.";
      if (w.value==="drop") text+=" Two numbers have no final detection even though the middle switch received them.";
      if (w.value==="duplicate") text+=" Two numbers reach two detectors each. Ten clicks belong to eight launched packets.";
      if (w.value==="pairwiseFair") text+=" D never lights. With independent switches one of the eight cards reaches D.";
      const scope=el("p","",text);
      const fresh=el("p","",w.value==="drop"||w.value==="duplicate"||w.value==="pairwiseFair" ?
        "The broken or linked wiring was tested on the eight switch-card preparations." :
        "A different trial used "+model.freshN+" fresh random launches at Level "+lv.value+". The detectors counted "+
        ends().map(p=>p+" "+model.fresh[s.scheme][p]).join(", ")+".");
      const principle=el("p","", "When every switch has two equally likely exits, one fork passes half the packets down each branch. A second passes a quarter to each new tip. A separate test of the arrows finds that each fork shrinks an arrow to 1/√2 of its length. Squared, that is one half per fork. On a tree whose paths never meet again, fair coins give the same halves and quarters.");
      const readings=el("div","bl-trace");
      if(revealed){
        readings.append(el("h3","","Packet "+selected().id+" on observer 0’s pages"));
        const list=el("ol");
        for (const r of selected().receipts){
          const word=r.kind==="terminal"?"detected at "+r.port:r.kind==="receive"?"received at "+r.port:"found the "+r.port+" wire disconnected";
          const entry=el("li"), home=el("span","",r.author.length>12 ? r.author.slice(0,4)+"…"+r.author.slice(-4) : r.author);
          home.title="Full home address "+r.author;
          entry.append("Home ",home," "+word+". Observer 0 has that record on page "+r.firstHere+".");
          list.append(entry);
        }
        readings.append(list);
      }
      const refs=el("p","bl-source");refs.append(link("Open the switch-card records","data/branch_lab.js"));
      bookContent.replaceChildren(h,table,scope,fresh,principle,readings,refs);
    }
    function reset(){
      revealed=false;guess="";winning=selected().terminals.join("")||"none";
      settingInfo.textContent=settings.get(w.value).description;
      packetTitle.textContent="Switch card "+(trialIndex+1)+" of 8";
      turnCards.replaceChildren(...selected().turns.map((t,i)=>el("span","", "Turn "+(i+1)+" · "+(t?"lower":"upper"))));
      const buttons=[...ends()];
      if (w.value==="drop") buttons.push("none");
      if(w.value==="duplicate") buttons.push("AB");
      answerButtons.replaceChildren(...buttons.map(key=>{
        const b=btn(outputName(key),"bl-answer-btn");b.setAttribute("aria-pressed","false");b.dataset.code=key;
        b.addEventListener("click",()=>reveal(key));
        return b;
      }));
      const rules=activeEdges().filter((edge,i)=>i%2===0).map(([from,up],i)=>{
        const down=activeEdges()[2*i+1][1];
        return (from==="root"?"Source":from)+" sends upper to "+up+", lower to "+down;
      });
      caption.textContent=rules.join(". ")+".";
      verdict.textContent="";verdict.classList.remove("is-shown");notebook();paint();
    }
    function reveal(key){
      revealed=true;guess=key;
      const correct=guess===winning;
      for(const b of answerButtons.children)b.setAttribute("aria-pressed",String(b.dataset.code===key));
      let report;
      if(winning==="none") report="The packet reached C, but the loose wire left no final click.";
      else if(winning==="AB") report="Both A and B recorded packet "+selected().id+". The switch sent it twice.";
      else report="Detector "+winning+" recorded packet "+selected().id+".";
      verdict.textContent=(correct?"You traced it! ":"Open the notebook. ")+report;
      verdict.classList.add("is-shown");notebook();paint();
    }
    prev.addEventListener("click",()=>{trialIndex=(trialIndex+7)%8;reset();});
    next.addEventListener("click",()=>{trialIndex=(trialIndex+1)%8;reset();});
    w.addEventListener("change",reset);lv.addEventListener("change",reset);
    window.addEventListener("oph:level",e=>{if(data.levels.includes(Number(e.detail?.level))){lv.value=String(e.detail.level);reset();}});
    const observer=new ResizeObserver(paint);observer.observe(canvas);
    reset();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
