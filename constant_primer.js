(() => {
  "use strict";
  const pictures = {
    speed: `
      <title id="cp-speed-title">Timing a light echo</title>
      <desc id="cp-speed-desc">A pulse leaves the clock at the upper left, reaches a mirror at the right, then returns to the same clock later. A separate ruler measures the gap.</desc>
      <g class="cp-notation"><text x="35" y="14">clock</text><text x="173" y="14">mirror</text></g>
      <path class="cp-guide" d="M35 25V74 M173 25V74"/>
      <path class="cp-line" d="M35 28L173 48L35 68 M157 42L172 48L157 51 M50 62L35 68L50 70"/>
      <circle class="cp-node" cx="35" cy="28" r="3.5"/><circle class="cp-node" cx="35" cy="68" r="3.5"/>
      <path class="cp-rule" d="M35 85H173 M35 81V89 M173 81V89"/>
      <text class="cp-small" x="104" y="99">measured distance</text>`,
    gravity: `
      <title id="cp-gravity-title">Switching the source mass from one side to the other</title>
      <desc id="cp-gravity-desc">In two separate trials, the source mass is on opposite sides of a small probe. The probe accelerates toward the source in each trial.</desc>
      <path class="cp-guide" d="M110 16V86"/>
      <g class="cp-notation"><text x="57" y="16">first trial</text><text x="163" y="16">second trial</text></g>
      <circle class="cp-source" cx="30" cy="50" r="12"/><circle class="cp-probe" cx="81" cy="50" r="5"/>
      <path class="cp-line" d="M73 50H48 M56 46L48 50L56 54"/>
      <circle class="cp-probe" cx="138" cy="50" r="5"/><circle class="cp-source" cx="190" cy="50" r="12"/>
      <path class="cp-line" d="M146 50H172 M164 46L172 50L164 54"/>
      <g class="cp-small"><text x="30" y="78">source</text><text x="81" y="78">probe</text><text x="138" y="78">probe</text><text x="190" y="78">source</text></g>`,
    alpha: `
      <title id="cp-alpha-title">Comparing two electrical standards</title>
      <desc id="cp-alpha-desc">The resistance of empty space and that of a quantum Hall chip feed a comparison meter. Adjusting a dial brings its signed reading to zero.</desc>
      <g class="cp-notation"><text x="50" y="26">empty space</text><text x="50" y="76">Hall chip</text></g>
      <path class="cp-line" d="M13 34H87L110 50H137 M13 64H87L110 50"/>
      <path class="cp-rule" d="M137 60A28 28 0 0 1 193 60"/>
      <path class="cp-line" d="M165 60V38"/><circle class="cp-node" cx="165" cy="60" r="3.5"/>
      <g class="cp-small"><text x="134" y="78">−</text><text x="165" y="29">0</text><text x="195" y="78">+</text></g>`
  };
  const cards = [
    {
      id:"speed", title:"c · Speed of light", colour:"#087c72",
      sentence:"The sharing rule moves a note at most one home per page, so news on the holographic screen has a top speed. A page is one swap of notes between neighbours. Whether that top speed is the speed of light is open. In the lab the speed of light comes from the kit, and observers measure it by timing a flash to a mirror and back across a measured distance.",
      summary:"What sets the speed?",
      short:"On the holographic screen, the sharing rule: a note moves at most one home per page. In the lab, the speed of light is typed into the kit. Whether the two top speeds are the same is open.",
      detail:"The sharing rule puts a limit on how fast news can spread from neighbour to neighbour. Turning that limit into a speed takes a clock and a ruler. In the model’s lab, a separate rod gives the distance and a calibrated clock gives the round-trip time. The SI definition assigns vacuum light exactly 299,792,458 metres per second. Showing that every observer and every kind of signal shares the same limiting speed remains open."
    },
    {
      id:"gravity", title:"G · Strength of gravity", colour:"#7157bf",
      sentence:"Observers first find the mass of a heavy ball without using gravity: they push it and watch how it recoils. Then they move the ball and watch how a small probe nearby speeds up towards it.",
      summary:"Why compare mass and motion?",
      short:"Gravity’s pull depends on the mass of the ball, so the mass has to be found first and without gravity: from the recoil. In the lab the force law and the value of G are typed in. Getting gravity out of the sharing rule is open.",
      detail:"The proof connects measured energy to curvature when changes in information and boundary area balance in regions of fixed volume, checked in enough directions. Establishing that balance on this repair remains open. In the model’s lab, observers find the source mass from recoil and compare probe motion at two distances. The lab supplies the force law and Earth’s coupling. Its readings recover an effective G for this source and probe. A common value for all materials still needs an independent test."
    },
    {
      id:"alpha", title:"α · Alpha, the fine-structure constant", colour:"#ab5818",
      sentence:"Observers balance two electrical resistances against each other: that of empty space, 377 ohms, and that of a quantum Hall chip, 25,813 ohms. Twice the chip’s value divided by the value of empty space gives about 137. That is 1/α, a pure number with no units.",
      summary:"Where does the number come from?",
      short:"From us. Both electrical responses are typed in, so the dial only narrows down a value we supplied. Getting 137 out of the sharing rule is open.",
      detail:"The dial compares the vacuum’s electrical impedance with a quantum Hall resistance standard. Half their ratio is α, about 1/137 in our universe. The model supplies both electrical responses, so the signed readings narrow the allowed value. Deriving it from the repair requires establishing how charges respond and screen one another. Counting possible charge states alone leaves that strength undetermined."
    }
  ];
  const styles = `
    #constant-primer{margin:1.6rem 0 2rem;color:#19283d;font-family:var(--sans,system-ui,sans-serif)}
    #constant-primer .cp-heading{margin:0 0 .8rem;font:650 clamp(1.2rem,2.4vw,1.55rem)/1.15 var(--sans,system-ui,sans-serif);letter-spacing:-.035em}
    #constant-primer .cp-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-block:1px solid #d0d7dc}
    #constant-primer article{min-width:0;padding:.85rem clamp(.5rem,1.7vw,1.2rem);border-inline-start:1px solid #dce1e5}
    #constant-primer article:first-child{border:0;padding-inline-start:0}
    #constant-primer article:last-child{padding-inline-end:0}
    #constant-primer h3{margin:0;color:var(--cp-accent);font:650 clamp(.9rem,1.8vw,1.12rem)/1.25 var(--sans,system-ui,sans-serif)}
    #constant-primer svg{display:block;width:100%;height:108px;margin:.4rem 0 .55rem;max-width:270px}
    #constant-primer svg text{text-anchor:middle;font-family:var(--sans,system-ui,sans-serif);fill:#344253}
    #constant-primer .cp-notation{font-size:12px;font-weight:600}
    #constant-primer .cp-small{font-size:10.5px}
    #constant-primer svg path{fill:none;stroke-linejoin:round;stroke-linecap:round}
    #constant-primer .cp-guide{stroke:#acb7c0;stroke-dasharray:3 4}
    #constant-primer .cp-line{stroke:var(--cp-accent);stroke-width:2}
    #constant-primer .cp-rule{stroke:#607383;stroke-width:1.3}
    #constant-primer .cp-node,#constant-primer .cp-source{fill:var(--cp-accent)}
    #constant-primer .cp-probe{stroke:#263f4a;stroke-width:1.6;fill:white}
    #constant-primer article p{margin:0;font-size:.9rem;line-height:1.45}
    #constant-primer .dive{margin:.45rem 0 0;padding:0;border:0}
    #constant-primer .dive summary{cursor:pointer;color:#415268;font-weight:600;font-size:.82rem;padding:.27rem 0;min-height:30px}
    #constant-primer .dive-body{margin:.25rem 0;padding:0;color:#3e4d60;font-size:.84rem;line-height:1.46}
    #constant-primer summary:focus-visible{outline:2px solid var(--cp-accent);outline-offset:3px}
    @media(max-width:650px){
      #constant-primer .cp-grid{grid-template-columns:1fr}
      #constant-primer article,#constant-primer article:first-child{padding:.8rem 0;border-inline-start:0}
      #constant-primer article+article{border-top:1px solid #dce1e5}
      #constant-primer svg{height:auto;max-width:300px;margin:.4rem auto .5rem}
      #constant-primer article p{margin-top:.25rem;font-size:.9rem}
    }`;
  function mount(){
    const host=document.getElementById("constant-primer");
    if(!host||host.dataset.ready)return;
    host.dataset.ready="true";
    const style=document.createElement("style");style.textContent=styles;document.head.append(style);
    const title=document.createElement("h2");title.className="cp-heading";title.textContent="How would an observer measure them?";
    const grid=document.createElement("div");grid.className="cp-grid";
    for(const card of cards){
      const article=document.createElement("article");
      article.style.setProperty("--cp-accent",card.colour);
      const head=document.createElement("h3");head.textContent=card.title;
      const picture=document.createElementNS("http://www.w3.org/2000/svg","svg");
      picture.setAttribute("viewBox","0 0 220 102");picture.setAttribute("role","img");
      picture.setAttribute("aria-labelledby","cp-"+card.id+"-title");
      picture.setAttribute("aria-describedby","cp-"+card.id+"-desc");
      picture.innerHTML=pictures[card.id];
      const intro=document.createElement("p");intro.textContent=card.sentence;
      const more=document.createElement("details");more.className="dive";
      const question=document.createElement("summary");question.textContent=card.summary;
      const detail=document.createElement("div");detail.className="dive-body";
      if(card.short){const box=document.createElement("p"),lead=document.createElement("b");box.className="kid-box";lead.textContent="Short answer.";box.append(lead," "+card.short);detail.append(box);}
      detail.append(card.detail);
      more.append(question,detail);article.append(head,picture,intro,more);grid.append(article);
    }
    host.replaceChildren(title,grid);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();
