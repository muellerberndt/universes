"use strict";

(() => {
  const host = document.getElementById("particle-primer");
  if (!host) return;

  const style = document.createElement("style");
  style.textContent = `
    #particle-primer { --pp-ink:#172e40;--pp-soft:#4c616f;--pp-line:#d8e2e4;--pp-teal:#087c72; margin:1.7rem 0; color:var(--pp-ink);font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; }
    #particle-primer *,#particle-primer *::before,#particle-primer *::after { box-sizing:border-box; }
    #particle-primer .pp-head h3 { margin:0; color:var(--pp-ink);font:650 clamp(1.35rem,2.4vw,1.9rem)/1.17 system-ui,sans-serif;letter-spacing:-.035em; }
    #particle-primer .pp-head p,#particle-primer .dive-body p { margin:.55rem 0; max-width:85ch;font:normal .97rem/1.55 system-ui,sans-serif;color:var(--pp-ink); }
    #particle-primer .pp-board { display:grid;grid-template-columns:minmax(13rem, 1fr) minmax(0,1.35fr);margin:1.05rem 0;background:#fff;border:1px solid var(--pp-line);border-radius:12px;overflow:hidden; }
    #particle-primer .pp-port { margin:0;padding:1rem clamp(.85rem,2vw,1.4rem);text-align:center; }
    #particle-primer .pp-port svg { display:block;margin:auto;width:100%;height:clamp(8rem,15vw,11rem); }
    #particle-primer .pp-port figcaption,#particle-primer .pp-group p,#particle-primer .pp-helper { font:normal .85rem/1.45 system-ui,sans-serif;margin:.4rem 0;color:var(--pp-soft); }
    #particle-primer .pp-port figcaption { min-height:2.7em; }
    #particle-primer .pp-controls,#particle-primer .pp-picks { display:flex;gap:.42rem;align-items:center;flex-wrap:wrap; }
    #particle-primer .pp-controls { justify-content:center; }
    #particle-primer button { font:600 .85rem/1.2 system-ui,sans-serif; background:#fff;color:var(--pp-ink);border:1px solid #becdd1;border-radius:6px;min-height:40px;margin:0;padding:.47rem .72rem;cursor:pointer;text-transform:none;letter-spacing:normal; }
    #particle-primer button:hover { background:#eef6f5; }
    #particle-primer button[aria-pressed=true],#particle-primer button.pp-turn { color:#fff;background:#175e58;border-color:#175e58; }
    #particle-primer button:focus-visible,#particle-primer summary:focus-visible { outline:2px solid #1c7696;outline-offset:3px; }
    #particle-primer .pp-groups { display:grid;align-content:center;padding:.6rem clamp(.8rem,2vw,1.55rem);border-left:1px solid var(--pp-line); }
    #particle-primer .pp-group { display:grid;grid-template-columns:2.9rem minmax(0,1fr);gap:.65rem;align-items:center;padding:.65rem 0; }
    #particle-primer .pp-group + .pp-group { border-top:1px solid var(--pp-line); }
    #particle-primer .pp-group svg { width:2.9rem;height:2.7rem; }
    #particle-primer .pp-group h4 { font:650 1rem/1.25 system-ui,sans-serif;text-transform:none;letter-spacing:0;color:var(--pp-ink); margin:0; }
    #particle-primer .pp-group p { margin:.2rem 0 0; }
    #particle-primer .pp-group small { display:block;margin-top:.15rem;font-size:.76rem;color:#74858f; }
    #particle-primer .pp-bridge { margin:.55rem 0 1.2rem;font:normal .94rem/1.5 system-ui,sans-serif;color:var(--pp-ink); }
    #particle-primer .pp-bridge a { color:#076f68;text-decoration:underline;text-underline-offset:2px; }
    #particle-primer .dive { margin:.55rem 0; }
    #particle-primer .pp-equation { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem;max-width:35rem;margin:.85rem 0; }
    #particle-primer .pp-equation div { border-top:2px solid var(--pp-line);padding:.42rem 0; }
    #particle-primer .pp-equation div:last-child { border-color:var(--pp-teal); }
    #particle-primer .pp-equation dt { font:normal .79rem/1.35 system-ui,sans-serif;color:var(--pp-soft); }
    #particle-primer .pp-equation dd { margin:.35rem 0 0;color:var(--pp-ink);font:650 1.45rem/1 system-ui,sans-serif; }
    #particle-primer .pp-equation div:last-child dd { color:var(--pp-teal); }
    #particle-primer .pp-live { font:normal .86rem/1.5 system-ui,sans-serif; }
    @media(max-width:570px) {
      #particle-primer .pp-board { grid-template-columns:minmax(0,1fr); }
      #particle-primer .pp-groups { border-left:0;border-top:1px solid var(--pp-line); }
      #particle-primer .pp-port figcaption { min-height:0; }
      #particle-primer .pp-group { padding:.55rem 0; }
    }`;
  document.head.append(style);

  const icon = (name, drawing) => `<svg viewBox="0 0 48 44" role="img" aria-label="${name}" fill="none" stroke-width="1.8">${drawing}</svg>`;
  const colourIcon = icon("Three dots joined in a triangle", `
    <path d="M13 31L24 9L37 31Z" stroke="#a8b8bb"/>
    <circle cx="24" cy="9" r="5" fill="#087c72"/><circle cx="12" cy="31" r="5" fill="#7157bf"/><circle cx="37" cy="31" r="5" fill="#ab5818"/>`);
  const weakIcon = icon("Two dots that can swap", `
    <path d="M10 22h28m-6-5 6 5-6 5M16 17l-6 5 6 5" stroke="#7157bf"/>
    <circle cx="8" cy="22" r="5" fill="#7157bf"/><circle cx="40" cy="22" r="5" fill="#fff" stroke="#7157bf"/>`);
  const phaseIcon = icon("One dial", `
    <circle cx="24" cy="23" r="15" stroke="#ab5818"/>
    <path d="M24 23l10-11" stroke="#ab5818"/><circle cx="24" cy="23" r="2.5" fill="#ab5818"/>`);

  host.innerHTML = `
    <header class="pp-head"><h3>Twelve ports sort like the carriers of three forces: 12 = 8 + 3 + 1</h3>
      <p>A home is a triangle that swaps pages with three neighbours. Inside every home sits a tiny cell shaped like a twenty-sided die. The die has twelve corners. Each corner is a <b>port</b>: a control where the cell can be given a small push, weak or strong, forwards or backwards. The particle forces of the Standard Model have twelve carriers too. They come in three families of 8, 3 and 1.</p>
    </header>
    <div class="pp-board">
      <figure class="pp-port">
        <svg class="pp-cell" viewBox="0 0 218 157" role="img" aria-label="Twelve ports at the corners of a twenty-sided die. The marked port changes position under a turn."></svg>
        <div class="pp-controls"><button class="pp-turn" type="button">Turn the cell by a fifth</button><button class="pp-equal" type="button" aria-pressed="false">Push all twelve ports</button></div>
        <figcaption class="pp-port-caption" aria-live="polite"></figcaption>
      </figure>
      <div class="pp-groups">
        <div class="pp-group">${colourIcon}<div><h4>8 · The strong force</h4><p>It holds quarks together inside protons and neutrons. Its eight carriers are called gluons. <small>Physicists’ code: SU(3)</small></p></div></div>
        <div class="pp-group">${weakIcon}<div><h4>3 · The weak force</h4><p>It turns one kind of particle into another. Some radioactivity works this way, and so does the first step of the Sun’s burning. Three carriers. <small>Code: SU(2)</small></p></div></div>
        <div class="pp-group">${phaseIcon}<div><h4>1 · One more dial</h4><p>A single carrier. Blended with one of the weak three it gives the photon, which carries light, electricity and magnetism. <small>Code: U(1), called hypercharge</small></p></div></div>
      </div>
    </div>
    <p class="pp-bridge"><strong>What is shown, and what is open.</strong> A theorem says that if the twelve ports of a cell pass four tests, mathematics leaves one way to sort them: <strong>8 + 3 + 1</strong>. The cell passes all four, and OPH builds every cell this way: the cell is one of the premises. Whether its twelve pushes act as forces on moving particles has to be checked with detectors, and that check is open. School counts four forces. The fourth, gravity, has <a href="#gravity">a tab of its own</a>.</p>
    <details class="dive"><summary>The four tests, and why they leave 8 + 3 + 1</summary><div class="dive-body">
      <p class="kid-box"><b>Short answer.</b> The four tests: different pushes give different readings. Every push can be undone. Two pushes done in either order differ by something that is itself a push. And the cell can be turned in all sixty ways with its own controls. One pattern survives every turn, the same push on all twelve ports, and that is the 1. For the other eleven the tests leave only blocks of 8 and 3.</p>
      <p>A Lie group is a family of smooth transformations that you can compose and undo. A wheel gives a simple example. Its Lie algebra describes the tiny changes you can make from its starting orientation. In particle physics a transformation changes the internal description. Observers using different descriptions must still predict the same detector readings.</p>
      <p>In quantum physics each way an outcome can happen gets an arrow, called an amplitude, with a length and a direction. When nobody can tell the ways apart, add the arrows. The squared length of the total arrow gives the chance of that outcome. Give each port a small signed pulse. The proof asks for a finite-dimensional quantum description and a response linear in the pulse strengths. Four properties matter. Different pulse lists have distinguishable responses. Each response is reversible without losing probabilities. The extra change from performing two small pulses in opposite orders is itself available. Finally, the device can perform all sixty proper turns of the icosahedron with its own controls.</p>
      <p>The common setting that survives every turn is an equal pulse on all twelve ports. Using the four tests, the theorem shows that this direction commutes with everything. The other eleven independent changes must come in two blocks of eight and three. Mixing three quantum arrows without losing any chance, and with no overall turn, allows eight independent small changes. Mixing two allows three. This is the local symmetry written <strong>su(3) ⊕ su(2) ⊕ u(1)</strong>.</p>
      <p>The distinction matters. Twelve separate phase dials would also give twelve reversible changes, but they could never turn one another into the relabelled dials. They fail the last test. The OPH reference actuator passes the tests, including all 144 ordered pairs of port controls and all sixty turns. Its construction supplies the actuator. The elementary detectors shown above use a supplied Standard Model response. Their outcomes alone cannot establish the actuator, a matter current or the strengths of the forces.</p>
    </div></details>
    <details class="dive"><summary>Try the charge arithmetic of electrons and quarks</summary><div class="dive-body">
      <p class="kid-box"><b>Short answer.</b> Add two labels and you get the electric charge. For the electron, −½ + (−½) = −1.</p>
      <p>The Standard Model combines a member’s position in its weak pair, <i>T</i><sub>3</sub>, with the pair’s hypercharge, <i>Y</i>. The electric charge in units of the positive elementary charge is <strong>Q = T₃ + Y</strong>. Choose a member of a left-handed pair.</p>
      <div class="pp-picks" role="group" aria-label="Choose a left-handed particle"></div>
      <dl class="pp-equation"><div><dt>Weak component T₃</dt><dd></dd></div><div><dt>Hypercharge Y</dt><dd></dd></div><div><dt>Electric charge Q</dt><dd></dd></div></dl>
      <p class="pp-live" aria-live="polite"></p>
      <p>The charges themselves are an extra input: <em>how matter responds</em>. One OPH construction gives each particle five inner slots, three for colour and two for the weak pair. Its charge assignments and allowed occupations can represent one family of quarks and leptons. Six of the combined turns do exactly the same thing to that code, so they count as one. Physicists write this as dividing by ℤ₆. Two groups can agree on every small turn and still differ as a whole. Observers would need closed transport routes and charge measurements on the same moving excitations to identify the realized group and matter assignments.</p>
      <p>After electroweak symmetry breaking, the two neutral electroweak fields mix. The photon couples to the surviving electric charge Q. Hypercharge alone is only one part of this calculation.</p>
    </div></details>
    <details class="dive"><summary>When would an observer call a signal a photon?</summary><div class="dive-body">
      <p class="kid-box"><b>Short answer.</b> When she can follow one and the same signal from sender to receiver and check its energy, its momentum, the direction of its wiggle and its speed with her own clocks and rulers. A copied note is no such check. This study borrows its particle table and detector rules from the kit.</p>
      <p>When two homes share a side, they swap dated notes, and every note keeps the address of the home that wrote it. A neighbour can learn what happened and later compare the copy with the author. The first page on which a message can arrive measures the speed of copying in neighbour steps. A physical light speed needs distances and elapsed times measured by observers.</p>
      <p>On the small optical bench an emitter changes a tagged pulse’s frequency to send a chosen bit. The receiver decodes the bit and can compare polarization. Scrambling the phase leaves the bit intact while reducing repeat polarization agreement from certainty to one half. On the map of space and time that we supplied, the tagged pulse travels exactly at the speed of light. In a separate test with fifteen events, shrinking every distance on the map by 1% keeps all 105 before-and-after answers, while the fifteen pairs that were at light speed now come out slower than light. Order by itself cannot decide which signal travels at light speed.</p>
      <p>To recognize a photon, follow the same excitation from emission to absorption and compare its energy, momentum, polarization and propagation with independent clocks and rulers. For a massive particle, use calibrated energy and momentum together to infer its rest energy. A charge tag or a persistent copied report supplies neither measurement. This sketch borrows the particle table and detector rules. In runs of the repair law one extra counter travels as a single chain of payments until a collector absorbs it, and other homes can weigh it on the way. Which pattern is the electron, and the rest energies of the Standard Model particles, are open.</p>
    </div></details>`;

  // All vertices share the same radius. Adjacent vertices have the shortest
  // nonzero chord. Five rotations of 72 degrees undo the illustrated turn.
  const vertices = [[0, 0, 1]];
  for (let ring=0; ring<2; ring++) {
    for (let k=0; k<5; k++) {
      const a=(k + ring/2)*2*Math.PI/5;
      vertices.push([2/Math.sqrt(5)*Math.cos(a), 2/Math.sqrt(5)*Math.sin(a), (1-2*ring)/Math.sqrt(5)]);
    }
  }
  vertices.push([0,0,-1]);
  const edgeSq = 2-2/Math.sqrt(5);
  const edges=[];
  for (let i=0;i<vertices.length;i++) {
    for (let j=i+1;j<vertices.length;j++) {
      if (Math.abs(vertices[i].reduce((v,x,k)=>v+(x-vertices[j][k])**2,0)-edgeSq)<1e-8) edges.push([i,j]);
    }
  }
  const surface = host.querySelector(".pp-cell");
  const caption = host.querySelector(".pp-port-caption");
  const equalButton = host.querySelector(".pp-equal");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  let turn=0, angle=0, equal=false, handle=0;
  const tiltCos = Math.cos(.34), tiltSin = Math.sin(.34);
  function diagram(rotation) {
    const azimuth=rotation+.07;
    const points=vertices.map(([x,y,z],index)=>{
      const horizontal=x*Math.cos(azimuth)-y*Math.sin(azimuth);
      const depth=x*Math.sin(azimuth)+y*Math.cos(azimuth);
      return {index,x:109+64*horizontal,y:78-65*(z*tiltCos+depth*tiltSin),depth:depth*tiltCos-z*tiltSin};
    });
    const wire=edges.map(([a,b])=>{
      const p=points[a],q=points[b],back=p.depth+q.depth<-.35;
      return `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="${back?"#bfcbd0":"#849ca6"}" stroke-width="${back?1.15:1.6}" ${back?'stroke-dasharray="3 3"':''}/>`;
    }).join("");
    const dots=[...points].sort((a,b)=>a.depth-b.depth).map(p=>{
      const lit=equal||p.index===1;
      return `<circle cx="${p.x}" cy="${p.y}" r="${lit?5.3:3.5}" fill="${lit?"#087c72":"#fff"}" stroke="${lit?"#075f59":"#697e89"}" stroke-width="1.5"/>`;
    }).join("");
    surface.innerHTML=wire+dots;
  }
  function captionText() {
    if (equal) return "All twelve ports get the same push. This pattern looks the same after every turn. It is the 1 in 8 + 3 + 1.";
    if (turn===0) return "A neighbour can turn this cell. Press the button and follow the teal port.";
    if (turn%5===0) return "Five turns bring the teal port back to where it started.";
    return "The teal port has moved "+(turn%5)+" of five places around the upper ring.";
  }
  function describe() {
    caption.textContent=captionText();
    surface.setAttribute("aria-label", "Twelve ports. "+caption.textContent);
  }
  host.querySelector(".pp-turn").addEventListener("click",()=>{
    cancelAnimationFrame(handle);
    const start=angle,end=++turn*Math.PI*2/5, began=performance.now();
    const tick=now=>{
      const t=reduce.matches?1:Math.min(1,(now-began)/360);
      angle=start+(end-start)*(t*t*(3-2*t));
      diagram(angle);
      if (t<1) handle=requestAnimationFrame(tick);
    };
    if (reduce.matches) { angle=end; diagram(angle); }
    else handle=requestAnimationFrame(tick);
    describe();
  });
  equalButton.addEventListener("click",()=>{
    equal=!equal;
    equalButton.setAttribute("aria-pressed",String(equal));
    equalButton.textContent=equal?"Push one port":"Push all twelve ports";
    diagram(angle);describe();
  });
  diagram(0);describe();

  const charges=[
    ["Electron","−½","−½","−1","The electron carries one negative unit of electric charge."],
    ["Neutrino","+½","−½","0","The two contributions cancel for the neutrino."],
    ["Up quark","+½","+⅙","+⅔","An up quark contributes two thirds of a positive charge unit."],
    ["Down quark","−½","+⅙","−⅓","A down quark contributes one third of a negative charge unit."],
  ];
  const picks=host.querySelector(".pp-picks");
  const values=[...host.querySelectorAll(".pp-equation dd")];
  const outcome=host.querySelector(".pp-live");
  function pick(index) {
    const [name,t,y,q,explanation]=charges[index];
    values.forEach((el,i)=>{el.textContent=[t,y,q][i];});
    picks.querySelectorAll("button").forEach((button,i)=>button.setAttribute("aria-pressed",String(index===i)));
    outcome.textContent=name+" · "+t+" + ("+y+") = "+q+". "+explanation;
  }
  for(const [index,[name]] of charges.entries()){
    const button=document.createElement("button");
    button.type="button";button.textContent=name;
    button.addEventListener("click",()=>pick(index));picks.append(button);
  }
  pick(0);
})();
