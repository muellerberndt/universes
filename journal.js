"use strict";
(() => {
  const books=window.OPH_JOURNAL_QUBIT.byLevel;
  const get=id=>document.getElementById(id);
  const sign=v=>v==="Mperp"?"M⊥":v;
  const percent=x=>Math.round(100*x)+"%";
  let level=window.ophTestedLevel,step=0,timer;
  const marks=Array.from({length:12},(_,i)=>
    `<circle cx="60" cy="12" r="2.6" fill="#7895a1" transform="rotate(${i*30} 60 60)"/>`).join("");
  get("qubit-reader").innerHTML=`
    <p class="plain">The first filter asks about polarization, the direction in which light vibrates. H means horizontal and V means vertical. M is the slanted direction Ada prepared.</p>
    <div class="intro-row"><h3 id="journal-title"></h3><label>Replay <select id="journal-trial"></select></label></div>
    <div class="journal-stage">
      <div class="jq-clock"><b>Ada’s clock</b>
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" fill="white" stroke="#c9d9de" stroke-width="2"/>${marks}
          <path id="jq-hand" d="M60 60V20" stroke="#087c72" stroke-linecap="round" stroke-width="5"/><circle cx="60" cy="60" r="6" fill="#087c72"/></svg>
        <strong id="jq-tick"></strong><small id="jq-laps"></small></div>
      <div class="jq-sheet"><b>Ada · home 0</b><ol id="jq-log"></ol></div>
      <div class="jq-peer"><b>Bea · home 3</b><div id="jq-wire" aria-hidden="true"><span></span></div><strong id="jq-peer-result"></strong><small id="jq-peer-time"></small></div>
    </div>
    <div class="jq-forecast"><div><b id="jq-question"></b><div class="jq-prob"><i id="jq-left"></i></div><div class="globe-readout" id="jq-odds"></div></div>
      <p aria-live="polite" id="jq-story"></p></div>
    <div class="anim-controls"><button type="button" id="journal-play">Play trial</button><input type="range" value="0" min="0" max="4" step="1" aria-label="Step through Ada’s recorded ticks" id="journal-step"><button type="button" id="journal-next">Next tick</button></div>
    <p class="hint">These are saved outcomes. Replay a different trial to see another path. We schedule one new entry per tick. Bea keeps her own time. The replay follows which notes reached whom.</p>
    <div class="illustrated"><div>
      <svg viewBox="0 0 232 155" role="img" aria-label="The slanted M arrow has horizontal length three fifths and vertical length four fifths.">
        <path d="M34 12V128H205" stroke="#a6bac6" stroke-width="2" fill="none"/>
        <path d="M34 128H106V32" stroke="#7157bf" stroke-width="2" stroke-dasharray="4 4" fill="none"/>
        <path d="M34 128L106 32L103 48M106 32L91 40" stroke="#087c72" stroke-width="4" fill="none"/>
        <text x="124" y="29">M</text><text x="69" y="148">3/5</text><text x="130" y="84">4/5</text>
        <text x="209" y="148">H</text><text x="15" y="24">V</text>
      </svg></div><div>
      <h3>What is a Hilbert space?</h3>
      <p>Picture a map of possible preparations. Each is an arrow. You can add arrows, measure their lengths and ask how much one points along another. A Hilbert space gives precise rules for doing this, even for arrows whose components carry a wave’s phase.</p>
      <p>The arrow describes the observer’s predictions. Here two coordinates reproduce the comparisons in the journal. H and V are independent directions for predictions. They say nothing about where the light is in a room.</p></div></div>
    <div class="intro-row"><h3>Why square the arrow?</h3></div>
    <p class="plain">Ada’s M arrow casts shadows of 3/5 and 4/5 along H and V. The <b>Born rule</b> squares each length. The two chances are 9/25 and 16/25. Together they make one.</p>
    <div class="jq-squares" role="img" aria-label="9 horizontal and 16 vertical out of 25 equally weighted possibilities">${Array.from({length:25},(_,i)=>`<i class="${i<9?"h":"v"}"></i>`).join("")}</div>
    <p class="hint">Green · 36% H &nbsp; &nbsp; Purple · 64% V. The demonstration uses a complete set of weighted trials. Those weights are supplied.</p>
    <p class="plain">OPH asks that the same detector question get the same odds however you build it. Grouping distinct outcomes must add their chances, and all possibilities together must add to one. If these rules hold for <em>every</em> quantum detector question, including fuzzy ones, they force the Born rule. The experiment checks a finite set of questions. Establishing the full set from repair is still open.</p>
    <div class="intro-row"><h3>What collapses?</h3></div>
    <p class="plain">Ada learns one answer. She keeps the part of the prediction that fits that answer and scales its chance back to one. That update is called collapse. In OPH there is no wave sweeping across a pre-existing room to change Bea’s notebook. Bea needs the message.</p>
    <div class="intro-row"><h3>Can you change the answer by asking first?</h3></div>
    <div id="jq-order"></div>
    <p class="hint">Two operations <b>commute</b> when swapping their order makes no difference. Asking H or V can change the next M result. Reading the two saved notes in either order leaves both answers intact. Some questions are compatible even before measurement.</p>
    <div class="intro-row"><h3>Does every universe get the same quantum rules?</h3></div>
    <p class="plain">Each astronomer runs Ada’s experiment 625 times and keeps count.</p>
    <div id="jq-comparison"></div>
    <details class="dive"><summary>Build the arrows from the recorded counts</summary><div class="dive-body" id="jq-build"></div></details>
    <details class="dive"><summary>What is the observer’s algebra? What does the clock do?</summary><div class="dive-body">
    <p>An algebra describes questions you can combine, including doing one operation after another. Ada’s model has a two-level system for the light, a clock and a journal. Each saved history labels its own block of possible next questions. A yes or no check on the history selects whole blocks. Those checks commute.</p>
    <p>The clock uses two weights, ¾ and ¼. Modular flow rotates a clock question by an angle of <i>s</i> ln 3 after <i>s</i> modular units. Two probes read the phase and a counter remembers full laps. We call a 30° advance one tick.</p>
    <p>During that rotation the order of two questions still matters exactly when it did before. In symbols, [σ(A), σ(B)] = σ([A, B]). Our detector couples a question to a <em>new</em> record. The projections for H and M still fail to commute. Checks on their recorded outcomes now commute. Booking one write at each tick is an extra law of this apparatus.</p>
    <p>For the ideal sharp instrument the recorded answer has its proper weight, and every preparation certain to give that answer is left unchanged. For a quantum operation satisfying these conditions the selected state must be PρP divided by its trace. Here P selects the answer and ρ summarizes expectations before the click. This is Lüders’ update. Merely copying notes cannot fix the instrument.</p>
    <p><a href="https://arxiv.org/abs/quant-ph/9909073">Busch’s probability theorem</a> · <a href="#modular-clock">Try the clock</a> · <a href="data/journal_qubit.js">Detector and journal records</a></p></div></details>
    <details class="dive"><summary>Which parts were supplied, and what could have gone differently?</summary><div class="dive-body" id="jq-scope"></div></details>`;
  const select=get("journal-trial"),scrub=get("journal-step"),play=get("journal-play");
  const current=()=>books[level].sequence.tickExamples[Number(select.value)];
  const steps=["Prepare light","First click","Repeat H/V","Test M again","Bea confirms"];
  function draw() {
    const seq=books[level].sequence;
    const trial=current(),copy=trial.sharedCopy,entries=trial.tickEntries;
    const item=entries[step],stamp=item.clock;
    get("journal-title").textContent="Level "+level+" · "+steps[step];
    get("jq-tick").textContent="Tick "+stamp.ticks;
    get("jq-laps").textContent=stamp.windings+" full turns";
    get("jq-hand").style.transform="rotate("+(30*Number(stamp.ticks))+"deg)";
    get("jq-log").innerHTML=entries.map((e,i)=>`<li class="${step===i?"active":i>step?"future":""}"><span>${i<=step?e.tick:"·"}</span> ${steps[i]} <b>${i<=step?sign(e.outcome):"—"}</b></li>`).join("");
    const delivered=step>=2;
    get("jq-wire").dataset.progress=["empty","sent","arrived","reply","done"][step];
    get("jq-wire").firstElementChild.textContent=step===0?"":step>=3?"✓":trial.first;
    get("jq-peer-result").textContent=delivered?"Same click · "+copy.outcome:step?"Note on the way":"Waiting for Ada";
    get("jq-peer-time").textContent=step<2?"No click received":step===2?"Received at her tick "+copy.peerReceiptClock.ticks:"Confirmed at her tick "+copy.clock.ticks;
    const odds=[seq.initialProbabilities,seq.repeatConditional[trial.first],seq.returnConditional[trial.first]][step]||{[trial.last]:1,[trial.last==="M"?"Mperp":"M"]:0};
    const keys=Object.keys(odds);
    get("jq-question").textContent=["Next · H or V?","Repeat the same test","Return to the original direction","Reread the last test","Reread the last test"][step];
    get("jq-left").style.width=percent(odds[keys[0]]);
    get("jq-odds").innerHTML=keys.map(k=>`<span>${sign(k)} · ${percent(odds[k])}</span>`).join("");
    get("jq-story").textContent=[
      "Ada prepares slanted light. She knows the odds. Neither notebook contains a click yet.",
      "Ada records "+trial.first+". Her prediction for an immediate repeat jumps to certainty. Bea has yet to receive that reading.",
      "The repeat agrees. Bea can now read the same first click. Changing the filter brings uncertainty back.",
      "The final test says "+sign(trial.last)+". Both earlier answers stay in Ada’s book. Bea sends confirmation of the first click.",
      "Ada receives Bea’s reply. They can compare the same original click. Two copies still count as one observation."
    ][step];
    scrub.value=step;
    scrub.setAttribute("aria-valuetext",steps[step]+", Ada’s tick "+stamp.ticks);
    get("journal-next").textContent=step===4?"Restart":"Next tick";
  }
  function pause(){
    clearInterval(timer);timer=null;
    play.textContent=step===4?"Replay":"Play trial";
    play.setAttribute("aria-pressed","false");
  }
  function move(n){step=n;pause();draw();}
  play.onclick=()=>{
    if(timer){pause();return;}
    if(step===4)move(0);
    play.textContent="Pause";
    play.setAttribute("aria-pressed","true");
    timer=setInterval(()=>{step++;draw();if(step===4)pause();},2350);
  };
  get("journal-next").onclick=()=>move((step+1)%5);
  select.onchange=()=>move(0);
  scrub.oninput=()=>move(Number(scrub.value));
  window.addEventListener("oph:tab",()=>pause());
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
  function refresh(){
    const book=books[level],seq=book.sequence,rec=book.reconstruction;
    const cal=seq.tickSchedule;
    select.replaceChildren(...seq.tickExamples.map((t,i)=>new Option("Trial "+t.id,i)));
    move(0);
    const orderRow=(label,count)=>`<div><span>${label}</span><div class="distribution"><i style="width:${100*count/seq.total}%"></i></div><b>${count} / ${seq.total} M</b></div>`;
    get("jq-order").innerHTML=orderRow("Prepare M → ask M",book.controls.bypass.returnM)+orderRow("Prepare M → ask H/V twice → ask M",seq.returnMCount);
    const Kid=window.Kid;
    const plan=n=>books[n].sequence.tickSchedule;
    Kid.board(get("jq-comparison"),{
      columns:[
        {label:"First test: H or V?",short:"First test",hint:"the Born rule says 36% and 64%",cell:n=>n==="earth" ?
          {html:"36% H · 64% V",sub:"the Born rule, checked in many laboratories"} :
          {pair:[{value:plan(n).firstCounts.H,label:plan(n).firstCounts.H+" H"},{value:plan(n).firstCounts.V,label:plan(n).firstCounts.V+" V"}]}},
        {label:"Ask the same question again",short:"Repeat",hint:"does the answer repeat?",cell:n=>n==="earth" ?
          {html:"88 ± 5%",sub:"a real filter is a little leaky"} :
          {html:plan(n).matchedRepeats+" of "+plan(n).trials,sub:"same answer every time"}},
        {label:"Length of the experiment",short:"Duration",hint:plan(4).entries.toLocaleString("en-US")+" notebook entries, one per tick",cell:n=>n==="earth" ?
          {html:Kid.sci(plan(4).bookedDurationSeconds,2)+" s",sub:"if a human lab could count single ticks"} :
          n===202 ? {html:Kid.sci(plan(n).bookedDurationToLateAge,2),sub:"of the age of its universe"} :
          {html:plan(n).bookedDurationToLateAge.toFixed(1)+" times",sub:"the age of its universe"}}],
      gap:"The same counts at every size. The odds are part of the kit.",
      note:`The baby universes are so young that the experiment outlasts them. We let the clocks and the apparatus run on past the astronomer’s “today”. The row for our universe uses the average agreement between a meter and the output photon in a <a href="https://arxiv.org/pdf/quant-ph/0312048#page=3">laboratory study by Pryde and colleagues</a>. That apparatus used different inputs and selected successful runs. The sketch assumes a perfect filter and enumerates a complete set of weighted trials, so its counts are exact.`});
    const cmp=rec.phaseCounts,held=rec.heldOut;
    get("jq-build").innerHTML=`<p>Ada and Bea compare four preparations in pairs. They count bright flashes at two settings, giving 32 recorded counts. The calibrated comparator turns each bright fraction into a signed overlap by doubling it and subtracting one.</p>
    <p>For H against M the result is ${cmp[0][2].zero.bright}/50 bright, giving 0.6. For V against M it is ${cmp[1][2].zero.bright}/50, giving 0.8. That draws the slanted arrow. A second setting, a quarter turn later, detects a phase that the first misses. It distinguishes M = (0.6, 0.8) from Q = (0.6, 0.8i). The i marks a quarter-turn.</p>
    <p>Putting all the overlaps in a grid gives a table of rank ${rec.rank}. Two independent columns reproduce the rest. That is why a two-dimensional complex Hilbert space fits these questions. It describes probabilities for possible results. The journal stores the results that happened.</p>
    <p>On page ${held.forecastEdition} Ada predicted ${held.forecast} bright for a new comparison. On page ${held.home0FirstSeen} she received ${held.bright} out of ${held.total}. Reversing the phase convention in the preparation keeps the first settings but changes that answer to ${rec.conjugateControl.forecast}. <a href="#hilbert-lab">Inspect a Level 3 overlap table</a></p>`;
    get("jq-scope").innerHTML=`<p>The detector, preparations, phases, probability weights and sharp output channels were supplied. We enumerated all 625 pairs of tickets. The exact percentages follow from those weights. The repair delivered each original and preserved its identity, including ${book.publication.tickCadence.matchingSingleCopies} matching copies at home 3. Reversing neighbour priority gave the same records.</p>
      <p>Replace the selected beam with freshly prepared M before repeating. The first results stay the same, but ${book.controls.nonrepeatable.mismatches} repeats now disagree. Reading a saved answer and repeating a physical test are different operations.</p>
      <p>We booked ${cal.entries.toLocaleString("en-US")} entries at consecutive ticks. At Level ${level}, the full run spans ${cal.bookedDurationToLateAge.toFixed(1)} times the age inferred at the late gate. We extend the clock and ideal apparatus beyond that gate by assumption. These small screens do not establish that a real laboratory could survive the experiment.</p>`;
  }
  window.addEventListener("oph:level",e=>{level=Number(e.detail.level);refresh();});
  refresh();
})();
