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
    <figure><figcaption>Far from any planet</figcaption><div id="no-tide"></div></figure>
    <figure><figcaption>Near Earth</figcaption><div id="yes-tide"></div></figure>
    <div><label for="fall-time">Time since release</label><input type="range" min="0" max="100" value="95" id="fall-time">
    <p>Slide to let both rings fall. The dashed outline is the ring at release. The stretch is exaggerated so you can see it.</p></div></div>`;
  function beads(t,curved) {
    const s=curved ? .23*t*t : 0;
    const rx=73*(1+2*s),ry=42*(1-s);
    return svg(curved?"Radial gaps grow. Sideways gaps shrink.":"Beads keep their separation.",
      '<ellipse cx="150" cy="56" rx="73" ry="42" stroke="#9eb0bf" stroke-width="2" stroke-dasharray="4 5"/>'+
      line(`M${150-rx} 56h${2*rx}M150 ${56-ry}v${2*ry}`,"#9cafbe",1)+
      Array.from({length:12},(_,i)=>dot(150+rx*Math.cos(i*Math.PI/6),56+ry*Math.sin(i*Math.PI/6),6,i%6===0?"#7157bf":"#087c72")).join("")+
      label(150,125,curved?"← Toward Earth · stretched":"Same gaps"));
  }
  id("no-tide").innerHTML=beads(0,false);
  const update = () => {id("yes-tide").innerHTML=beads(id("fall-time").value/100,true);};
  id("fall-time").oninput=update;
  update();
  // The two survey axes are angles. Light travel gives the third coordinate.
  lesson("growth","Growing, or just seeing farther?",
    svg("One observer, two directions and light reflected back from a beacon",
      line("M42 91L243 32L158 103Z M243 32L246 95L158 103 M42 91L246 95","#b6c8d0")+
      line("M44 86L237 28M219 23L237 28L225 44")+
      line("M242 37L47 96M66 101L47 96L58 81","#7157bf")+
      dot(42,91,7)+dot(243,32,6,"#7157bf")+dot(246,95)+dot(158,103)+label(45,119,"You")+label(230,17,"Beacon")+label(98,47,"Out")+label(170,78,"Back")),
    `<p>A light echo gives a distance. Flash a light at a beacon and time its return on your clock. Half the trip time, multiplied by the speed of light, is the distance. Six distances between four beacons fix one pyramid, and a pyramid has a volume.</p>
    <p>At each of the three surveys the pyramid is bigger. That is growth: the same four beacons have moved apart. Seeing farther would not count. Light from more distant places keeps arriving in a universe that stands still, too. We typed in how light travels and how echo times turn into distances. The <a href="data/match_history.js">recorded distances</a> come from the beacons’ own echo timings. <a href="#gravity-origin">How echoes turn a flat screen into a room →</a></p>`);
  lesson("history","Whose clock reaches the Big Bang?",
    svg("A rotating hand with 12 sectors. A separate counter tells full turns apart.",
      '<circle cx="88" cy="64" r="51" fill="white" stroke="#c7d6de" stroke-width="2"/>'+
      Array.from({length:12},(_,i)=>dot(88+43*Math.sin(i*Math.PI/6),64-43*Math.cos(i*Math.PI/6),2.8)).join("")+
      '<g id="lesson-hand">'+line("M88 64V26","#7157bf",4)+'</g>'+dot(88,64,4,"#7157bf")+
      label(210,49,"One home’s clock")+'<text id="lesson-turns" x="210" y="73"></text><text id="lesson-ticks" x="210" y="97"></text>')+
      '<div class="anim-controls"><label for="clock-demo">Tick</label><input type="range" id="clock-demo" value="14" min="0" max="24"><output for="clock-demo" id="clock-demo-value"></output></div>',
    `<p>Nobody’s. Every clock on this page starts late. The two waits in the curve were timed by a companion at home 1, who sent the readings to Ada, the astronomer at home 0. The echo in the board was timed by Ada on her own clock. Everything before the first reading is worked out from Einstein’s growth curve.</p>
    <p>A clock here is a hand that turns in steps. One step is one tick, and twelve ticks make a lap. A counter keeps the number of laps, so the same position of the hand is never mistaken for an earlier one. Move the slider to try it. The clock also reads fractions of a tick, in two ways. Its plain display shows sixty-fourths of a tick. Its two fine hands, which this picture leaves out, read a tick to better than a ten-millionth, the way a stopwatch splits a second. In OPH the turning of the hand has a name, <b>modular flow</b>. In this study the clock and its conversion to seconds are part of the kit.</p>
    <p><a href="#modular-clock">See how two readings find the hand between ticks</a></p>`);
  const clock=id("clock-demo");
  clock.oninput=()=>{
    const tick=Number(clock.value);
    id("lesson-hand").setAttribute("transform",`rotate(${30*tick} 88 64)`);
    id("lesson-turns").textContent=`Laps counted · ${Math.floor(tick/12)}`;
    id("lesson-ticks").textContent=`Hand at step ${tick%12} of 12`;
    id("clock-demo-value").textContent=tick;
  };
  clock.oninput();

  const wave=(y,n,c) =>line(Array.from({length:241},(_,x)=>
    (x?"L":"M")+(30+x)+" "+(y-11*Math.sin(2*Math.PI*n*x/240))).join(""),c,2.3);
  lesson("sky","How much did the light stretch?",
    svg("A signal with shorter waves at the source and longer waves on arrival",
      label(150,17,"At the source")+wave(40,9,"#7157bf")+wave(87,3,"#b15722")+label(150,123,"On arrival · illustrative")),
    `<p>The source writes down how fast its light wiggles when it sets out. That is the light’s frequency. The astronomer measures the frequency on arrival. Divide the first number by the second. The answer says how many times longer the waves became. Subtract one to get the <b>redshift</b>.</p>
    <p>In our simulation we chose when the light set out and let it fly through growing space. The stretch lowers the temperature of the glow by the same factor. The astronomer forecasts a detector reading before the note with the answer arrives, and the reading matches. On tiny screens the source is far too hot for atoms, so this is a simplified light experiment.</p>`);
  lesson("bulk","One event, two routes, one fact",
    svg("One note reaches a reader along two paths and is counted just once",
      line("M43 67L142 25L256 67L142 106Z")+
      [dot(43,67,9),dot(142,25),dot(142,106),dot(256,67,9,"#7157bf")].join("")+
      label(43,46,"Write")+label(257,46,"Read")+label(143,72,"Same ID")+label(257,95,"1 note")),
    `<p>Every note carries the name of its author and an ID number, so two copies of one note are easy to spot. Merging two notebooks is like merging two guest lists and crossing off the duplicates. The merged list is the same whichever notebook comes first. A note moves at most one neighbour per page, so nothing arrives sooner than its distance in steps.</p>
    <p>Two copies that match are one shared event, however many routes they took. A reply names the note it answers, and that puts events in order: first the note, then the reply. Clocks, directions and echoes come on top. With them observers can draw a shared map of where and when things happened. Physicists call such a map spacetime. <a href="#consensus-observatory">Watch the shared events appear</a></p>`);

  document.querySelectorAll("#history>.dive,#growth>.dive,#gravity>.dive,#sky>.dive").forEach(d=>{
    const body=d.querySelector(".dive-body");
    if (!body || d.dataset.current !== undefined || d.querySelector("#consensus-observatory")) return;
    const note=document.createElement("p");
    note.className="branch-note";
    note.textContent="An earlier run · Made with a slightly larger triangle: 1.631 Planck areas, where the rest of the site uses 1.604. Its ages and distances come out about 0.9% above the numbers on the boards. Where a baby clock is read in whole ticks the gap is a little larger, about 1.4% at Level 7.";
    // A short answer stays the first line of its box.
    const first=body.firstElementChild;
    if (first && first.matches("p.kid-box")) first.after(note); else body.prepend(note);
  });
})();
