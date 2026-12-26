"use strict";
(() => {
  const id = key => document.getElementById(key);
  const svg = (title,body) => `<svg viewBox="0 0 300 132" role="img" aria-label="${title}" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const label = (x,y,text) => `<text x="${x}" y="${y}">${text}</text>`;
  const dot = (x,y,r=5,colour="#087c72") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${colour}"/>`;
  const line = (d,colour="#087c72",w=2) => `<path d="${d}" stroke="${colour}" stroke-width="${w}"/>`;
  const lesson = (where,title,drawing,body) => {
    id(where+"-lesson").innerHTML = `<div class="illustrated"><div>${drawing}</div><div><h3>${title}</h3>${body}</div></div>`;
  };

  // Tidal changes in a freely falling frame. The second-order radial and
  // tangential displacements have the weak-field point mass ratio +2 : -1.
  id("tidal-example").innerHTML=`<div class="tides">
    <figure><figcaption>No tidal gravity</figcaption><div id="no-tide"></div></figure>
    <figure><figcaption>Near Earth</figcaption><div id="yes-tide"></div></figure>
    <div><label for="fall-time">Time since release</label><input type="range" min="0" max="100" value="95" id="fall-time">
    <p>Slide to see a fall. Distances are exaggerated for this illustration.</p></div></div>`;
  function beads(t,curved) {
    const s=curved ? .23*t*t : 0;
    const rx=73*(1+2*s),ry=42*(1-s);
    return svg(curved?"Radial gaps grow. Sideways gaps shrink.":"Beads keep their separation.",
      '<ellipse cx="150" cy="56" rx="73" ry="42" stroke="#9eb0bf" stroke-width="2" stroke-dasharray="4 5"/>'+
      line(`M${150-rx} 56h${2*rx}M150 ${56-ry}v${2*ry}`,"#9cafbe",1)+
      Array.from({length:12},(_,i)=>dot(150+rx*Math.cos(i*Math.PI/6),56+ry*Math.sin(i*Math.PI/6),6,i%6===0?"#7157bf":"#087c72")).join("")+
      label(150,125,curved?"← Toward Earth":"Same gaps"));
  }
  id("no-tide").innerHTML=beads(0,false);
  const update = () => {id("yes-tide").innerHTML=beads(id("fall-time").value/100,true);};
  id("fall-time").oninput=update;
  update();
  // The two survey axes are angles. Light travel gives the third coordinate.
  lesson("growth","How does a flat page give you depth?",
    svg("One observer, two directions and light reflected back from a beacon",
      line("M42 91L243 32L158 103Z M243 32L246 95L158 103 M42 91L246 95","#b6c8d0")+
      line("M44 86L237 28M219 23L237 28L225 44")+
      line("M242 37L47 96M66 101L47 96L58 81","#7157bf")+
      dot(42,91,7)+dot(243,32,6,"#7157bf")+dot(246,95)+dot(158,103)+label(45,119,"You")+label(230,17,"Mirror")+label(98,47,"Out")+label(170,78,"Back")),
    `<p>Measure two angles to find a direction. Time a light echo on your own clock to get a distance. Compare all six distances among four beacons. If they fit a pyramid with positive volume, a flat two-dimensional map cannot fit those same straight distances.</p>
    <p>The sketch supplies the optics and the geometry used to decode the echoes. At three sets of appointments the <a href="data/match_history.js">recorded ranges</a> give increasing volumes. Growth here means the same beacons get farther apart. Hearing from more neighbours alone would only expand the survey.</p>`);
  lesson("history","Whose clock reaches the Big Bang?",
    svg("A rotating hand with 12 sectors. A separate counter tells full turns apart.",
      '<circle cx="88" cy="64" r="51" fill="white" stroke="#c7d6de" stroke-width="2"/>'+
      Array.from({length:12},(_,i)=>dot(88+43*Math.sin(i*Math.PI/6),64-43*Math.cos(i*Math.PI/6),2.8)).join("")+
      '<g id="lesson-hand">'+line("M88 64V26","#7157bf",4)+'</g>'+dot(88,64,4,"#7157bf")+
      label(210,49,"Local clock")+'<text id="lesson-turns" x="210" y="73"></text><text id="lesson-ticks" x="210" y="97"></text>')+
      '<div class="anim-controls"><label for="clock-demo">Tick</label><input type="range" id="clock-demo" value="14" min="0" max="24"><output for="clock-demo" id="clock-demo-value"></output></div>',
    `<p>Nobody here timed the Big Bang. Observer 0 starts at its own first home record. It reads a companion’s time between two light signals, fits a rate of expansion and runs that history backwards.</p>
    <p>Each observer’s algebra is the set of questions its instruments can ask and combine. <b>Modular flow</b> changes those questions in a regular pattern. In our two-level clock it turns a hand. A counter remembers each lap. The sketch supplies both the clock mechanism and its conversion to seconds.</p>
    <p><a href="#modular-clock">See how two probe readings locate the hand</a></p>`);
  const clock=id("clock-demo");
  clock.oninput=()=>{
    const tick=Number(clock.value);
    id("lesson-hand").setAttribute("transform",`rotate(${30*tick} 88 64)`);
    id("lesson-turns").textContent=`Full turns · ${Math.floor(tick/12)}`;
    id("lesson-ticks").textContent=`Sector · ${tick%12}`;
    id("clock-demo-value").textContent=tick;
  };
  clock.oninput();

  const wave=(y,n,c) =>line(Array.from({length:241},(_,x)=>
    (x?"L":"M")+(30+x)+" "+(y-11*Math.sin(2*Math.PI*n*x/240))).join(""),c,2.3);
  lesson("sky","How much did the light stretch?",
    svg("A signal with shorter waves at emission and longer waves on arrival",
      label(150,17,"At the source")+wave(40,9,"#7157bf")+wave(87,3,"#b15722")+label(150,123,"On arrival · illustrative")),
    `<p>Match the same line in the emitter’s note and the receiver’s spectrum. Divide the first frequency by the second. The waves stretched by that factor. Subtract one to get the <b>redshift</b>.</p>
    <p>In the sketch we set the emission epoch and assume light travels freely through an expanding geometry. This stretches the waves and lowers the temperature inferred from their brightness. Observer 0 uses page 7 to predict a detector reading. Page 8 confirms it. On tiny screens the source can be far too hot for atoms. This is an ideal light experiment.</p>`);
  lesson("quantum","Why do some places stay dark?",
    svg("Two routes can add at one detector and cancel at another",
      line("M87 6V26M87 45V79M87 98V119","#879eae",5)+
      line("M18 62L87 36L255 28M18 62L87 89L255 28")+
      line("M87 36L255 99M87 89L255 99","#7157bf")+
      dot(18,62)+dot(255,28,11,"#efa933")+'<circle cx="255" cy="99" r="10" stroke="#405568" stroke-width="2"/>'+
      label(179,17,"Add")+label(168,120,"Cancel")),
    `<p>For each place a detector can click, draw one little arrow per route. Add the arrows, then square the length. Opposite arrows cancel. An instrument that leaves a different record for each route can erase the stripes, even if nobody reads the route.</p>
    <p>We supply those wave and detector rules. The repair delivers distinct launches and keeps repeated copies from inflating the count. A different rule can also make stripes. Testing the number of hits at one chosen spot helps tell them apart. <a href="#hilbert">Why square the length?</a></p>`);
  lesson("bulk","One event, two routes, one fact",
    svg("One note reaches a reader along two paths and is counted just once",
      line("M43 67L142 25L256 67L142 106Z")+
      [dot(43,67,9),dot(142,25),dot(142,106),dot(256,67,9,"#7157bf")].join("")+
      label(43,46,"Write")+label(257,46,"Read")+label(143,72,"Same ID")+label(257,95,"1 note")),
    `<p>A note has an author and an address. Combining two books is like crossing duplicate names off a guest list. The union is the same whichever book comes first. One exchange moves a note at most one edge. That forces the earliest possible arrival under this rule.</p>
    <p>Matching copies gives one shared event. Linking each reply to the note it used gives an order. Only after comparing clocks, directions and echoes can observers try to draw a common spacetime. <a href="#consensus-observatory">Watch the shared events appear</a></p>`);

  document.querySelectorAll("#history>.dive,#growth>.dive,#gravity>.dive,#sky>.dive").forEach(d=>{
    const body=d.querySelector(".dive-body");
    if (!body || d.dataset.current !== undefined || d.querySelector("#consensus-observatory")) return;
    const note=document.createElement("p");
    note.className="branch-note";
    note.textContent="Earlier experiment · Run with the first triangle size, 1.631 Planck areas instead of 1.604. Its ages and distances come out about 0.9% above the numbers on the boards.";
    body.prepend(note);
  });
})();
