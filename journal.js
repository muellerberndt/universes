"use strict";
(() => {
  const books=window.OPH_JOURNAL_QUBIT.byLevel;
  const get=id=>document.getElementById(id);
  const sign=v=>v==="Mperp"?"M⊥":v;
  const percent=x=>Math.round(100*x)+"%";
  let level=window.ophTestedLevel,step=0,timer;
  const marks=Array.from({length:12},(_,i)=>
    `<circle cx="60" cy="12" r="2.6" fill="#7895a1" transform="rotate(${i*30} 60 60)"/>`).join("");
  const first=books[level].sequence;
  // How many of the first clicks H (or V) answered “slanted” to the last question.
  const returned=f=>first.paths.find(p=>p.first===f&&p.last==="M").count;
  get("qubit-reader").innerHTML=`
    <nav class="kf-jump" aria-label="On this page"><span>On this page</span><a href="#q-click">One click</a><a href="#q-arrow">A forecast is an arrow</a><a href="#q-collapse">What collapses?</a><a href="#q-pair">Spooky action?</a><a href="#q-sizes">Every universe</a><a href="#q-words">Three spooky words</a></nav>
    <details class="kid-box kq-quick" id="q-quick"><summary><b>Quick words</b><span>holographic screen, home, page, the kit and five more, in one line each</span></summary>
      <dl>
        <div><dt>Holographic screen</dt><dd>The sphere of triangles that a universe is written on.</dd></div>
        <div><dt>Home</dt><dd>One triangle of the holographic screen, with a notebook and a clock. Its number is its address: Ada lives at home 0, Bea at home 3.</dd></div>
        <div><dt>Page</dt><dd>A notebook after one more swap with the neighbours. Page 3 means three swaps.</dd></div>
        <div><dt>The sharing rule</dt><dd>Each home swaps pages with its three neighbours and keeps every original note once. A note travels one home per page.</dd></div>
        <div><dt>Counter and payment</dt><dd>A counter is a token that a home holds. Handing one to a neighbour is a payment.</dd></div>
        <div><dt>Hand</dt><dd>Every home has a hand. It points at the neighbour that is paid next and moves on by one neighbour after each payment.</dd></div>
        <div><dt>The kit</dt><dd>Everything we hand to an experiment: the equipment and the physics that goes with it. The quantum rules for detectors are part of it. Ada’s H/V kit holds the prepared light, an ideal filter and the odds, which we set.</dd></div>
        <div><dt>Archive</dt><dd>The saved notebooks of the universes we ran. Links marked ↗ open them.</dd></div>
        <div><dt>Baby universe</dt><dd>A small universe, Level 4 to 8, that a computer can run in full. The Level 202 OPH Universe is the size of ours.</dd></div>
      </dl>
      <p><a href="#kid-words">The full word list →</a></p></details>
    <h3 class="kid-h" id="q-click">One particle of light, one click</h3>
    <p class="kid-lead">Physicists picture light as vibrating in a direction, called its polarisation. A polarising filter asks one particle of light a yes-or-no question: do you vibrate my way? Ada prepares light that vibrates on a slant, which we call M. Her filter asks: horizontal (H) or vertical (V)? Each particle gives one click. Bea lives next door and learns the answer when Ada’s note arrives.</p>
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
    <p class="hint">These are saved outcomes. Pick another trial in the menu to see a different run. Ada writes one new line per tick of her clock. Bea keeps her own time. In the last test Ada asks “slanted?” again: M means yes, and M⊥ means no, the slant at right angles to M.</p>

    <h3 class="kid-h" id="q-arrow">Where does Ada keep her forecast? In an arrow</h3>
    <div class="illustrated"><div>
      <svg viewBox="0 0 232 155" role="img" aria-label="The slanted M arrow has a shadow of three fifths on the H line and four fifths on the V line.">
        <path d="M34 12V128H205" stroke="#a6bac6" stroke-width="2" fill="none"/>
        <path d="M34 128H106V32" stroke="#7157bf" stroke-width="2" stroke-dasharray="4 4" fill="none"/>
        <path d="M34 128L106 32L103 48M106 32L91 40" stroke="#087c72" stroke-width="4" fill="none"/>
        <text x="124" y="29">M</text><text x="69" y="148">3/5</text><text x="130" y="84">4/5</text>
        <text x="209" y="148">H</text><text x="15" y="24">V</text>
      </svg></div><div>
      <p>Before the click, no notebook holds an answer. Ada has odds. Physicists store such odds in an arrow. The arrow for slanted light leans between the H line and the V line. Its shadow on the H line is 3/5 long. Its shadow on the V line is 4/5 long.</p>
      <p>A <b>Hilbert space</b> is the sheet these arrows are drawn on, together with the rules for adding arrows and measuring shadows. It is a map of what an observer expects: one line for each possible answer. For polarized light the sheet happens to look like the room, because the arrow points the way the light vibrates. That is a lucky case for drawing. On the next tab the two lines stand for the answers “slit A” and “slit B”, and the right angle between them is no angle in any room.</p></div></div>

    <h3 class="kid-h" id="q-square">Why square the arrow?</h3>
    <p class="kid-box"><b>Short answer.</b> Squared shadows always add up to one, as chances must. And a theorem by Paul Busch shows that no other rule passes three fair demands.</p>
    <p class="kf-p">The chance of an answer is the square of its shadow. For H that is 3/5 × 3/5 = 9/25. For V it is 4/5 × 4/5 = 16/25. Physicists call this the <b>Born rule</b>.</p>
    <div class="jq-squares" role="img" aria-label="9 horizontal and 16 vertical out of 25 equally weighted possibilities">${Array.from({length:25},(_,i)=>`<i class="${i<9?"h":"v"}"></i>`).join("")}</div>
    <p class="hint">Green · 9 of 25 · 36% H &nbsp; &nbsp; Purple · 16 of 25 · 64% V</p>
    <p class="kf-p">Squares suit the job. By Pythagoras, the squared shadows of an arrow of length one always add up to one, as chances must: 9/25 + 16/25 = 1. The plain shadows add up to 7/5.</p>
    <div class="kid-measure"><b>Check it at home.</b> Hold two polarized sunglasses lenses behind each other and turn one of them by 53°, the lean of Ada’s arrow. About 36% of the light that passed the first lens gets through the second. Étienne-Louis Malus published that law for bright beams in 1809. One particle of light cannot send 36% of itself through. It clicks H or it clicks V, and 36% becomes its odds. <a href="https://en.wikipedia.org/wiki/Polarizer#Malus's_law_and_other_properties">Malus’s law ↗</a></div>
    <p class="kf-p">Is the square a brute fact of nature? OPH says no. Take any table of odds for detector questions and make three demands. The same question gets the same odds however the detector is built. The odds of answers that exclude each other add up. All the answers together get 100%. A <a href="https://arxiv.org/abs/quant-ph/9909073">theorem by Paul Busch</a> shows that only the square rule passes, provided the demands hold for every detector question. That includes fuzzy questions, asked through a filter so leaky that it sometimes stops the very light it was built to pass. A computer has <a href="readings.html#source-operationalbornbridge-208-239-f0c6de97">checked the proof</a>.</p>
    <p class="kf-p">Our universes take a shortcut. The square rule is built into every detector on this site, so the scientists find it because we put it there. Ada’s H/V kit starts with the exact odds. The detector of the <a href="#nine-lamps">nine-lamp lab</a> counts pairs of arrivals, which is the square rule again, and Ada’s notebooks can only confirm it. The <a href="#tour-clicks">courier with two bookmarks</a> in the workshop further down takes those shares as given and rearranges which clicks are paired. Nobody has yet shown that detectors built by the homes’ own rule alone, the repair law, meet the three demands. The same proof file shows why that is hard: plain records by themselves answer only questions that never disturb each other, and the theorem needs the other kind as well.</p>

    <h3 class="kid-h" id="q-collapse">What collapses? A forecast</h3>
    <p class="kid-lead">Physicists call Ada’s arrow a wave function. A click changes her next forecast: after an H, the same question asked again straight away gives H for certain. That jump of the arrow is the famous collapse of the wave function. Here it is a change of forecast, and Bea can use it too once Ada’s note has reached her. Follow one click through both notebooks.</p>
    <div id="kid-collapse"></div>

    <h3 class="kid-h" id="q-order">Was the answer there all along?</h3>
    <p class="kid-box"><b>Short answer.</b> Not as a card that the filter merely reads. An H/V question in between changes the later answers, and a card would not.</p>
    <p class="kf-p">Suppose the light carried its answer the whole time and the H/V filter only uncovered it. Then slanted light would come out of the question as slanted as it went in. Ada tests that. She asks “slanted?” straight away. Then she asks it again with an H/V question in between.</p>
    <div id="jq-order"></div>
    <p class="kf-p">With nothing in between, slanted light says “slanted” every time. After an H/V question only ${first.returnMCount} of ${first.total} do. The question was an event. It wrote an answer and left a new forecast behind. A card with the answer already written on it, which the detector merely reads, would say “slanted” every time in both tests.</p>
    <p class="kf-p"><b>Why ${first.returnMCount}?</b> After the click, Ada’s arrow lies on the H line or on the V line. The shadow of the H arrow on the slanted line is 3/5 long, so light that clicked H says “slanted” with a chance of 3/5 × 3/5 = 36%. That gives ${returned("H")} of the ${first.firstCounts.H} H clicks. For light that clicked V the shadow is 4/5 and the chance 64%. That gives ${returned("V")} of the ${first.firstCounts.V} V clicks. Together: ${returned("H") + returned("V")}.</p>
    <p class="hint">Reading a note is different. Notes can be read in any order and as often as you like, and they never change. Physicists say that such readings <b>commute</b>: the order makes no difference. For the H/V question and the “slanted?” question the order matters. Ask “slanted?” first and the answer is always yes.</p>

    <div id="kid-between"></div>

    <div id="kid-pair"></div>

    <h3 class="kid-h" id="q-sizes">Do the quantum rules depend on the size of the universe?</h3>
    <p class="kid-box"><b>Short answer.</b> No. Ada’s polarisation test gives the same odds of 36% and 64% at every level, because every level gets the same kit.</p>
    <p class="kid-lead">The rules for clicks never mention the size of the sphere. What a small universe runs short of is time to collect clicks.</p>
    <div id="jq-comparison"></div>

    <div id="kid-quantum-sum"></div>

    <h2 class="kid-h">More to explore</h2>
    <details class="dive" id="q-proofs"><summary>What OPH proves about notebooks, and what this sketch types in</summary><div class="dive-body">
    <p class="kid-box"><b>Short answer.</b> Five rules for records hold as theorems with stated demands. This sketch types in the square rule, the ideal filter, the two separate laboratories and the pair, so it does not show the homes making them by themselves.</p>
    <p>OPH proves five rules for records. Each is a theorem with stated demands, and a computer has checked the proofs.</p>
    <ol class="kq-rules">
      <li><b>The square rule.</b> Demands, for a system that can give only a fixed number of distinct sharp answers (Ada’s light has two): every answer that any detector can give has exact odds. Those odds depend only on what the answer amounts to, however the detector is built. The odds of answers that exclude each other add up. Whenever two answers could belong to one experiment, there is an experiment that offers both. All of this has to hold for every question that can be asked, fuzzy ones included. Then a single table of odds covers every detector, and for Ada’s pure light and sharp filter it is the squared shadow. <a href="readings.html#source-operationalbornbridge-208-239-f0c6de97">Proof passage</a></li>
      <li><b>The update.</b> Demand: light that was certain to give an answer comes out of an ideal detector unchanged. Then the forecast after a click is the one in the textbooks, called Lüders’ rule. <a href="readings.html#source-instrumentselectionbycertainstates-831-856-f0c6de97">Proof passage</a></li>
      <li><b>Notes keep.</b> Lines in a notebook can be read in any order and read again with the same result.</li>
      <li><b>No message.</b> Describe two laboratories as separate parts. Whatever one of them does, the odds in the other stay the same. <a href="readings.html#source-slotlocalitysurface-143-201-f0c6de97">Proof passage</a></li>
      <li><b>The pair limit.</b> Two lists written beforehand fit the pair pattern in at most 75% of the rounds. Questions that disturb each other can reach 85.4% and no more. <a href="readings.html#source-tsirelsonsaturation-618-669-f0c6de97">Proof passage</a></li>
    </ol>
    <p>The sketch types in the square rule for every detector, the ideal filter with its odds, the two laboratories as separate parts and the prepared pair. Cleo can turn her dial as she likes, and the odds of Dan’s own clicks stay the same. The pattern shows only when the two bring their records together. Nothing on this page shows that the repair law makes such a pair or meets the demands by itself. That is open work. <a href="readings.html#source-from-observer-consensus-to-standard-physics-1076-1140-f0c6de97">The theorem and its proof</a></p></div></details>
    <details class="dive"><summary>Build the arrows from the recorded counts</summary><div class="dive-body" id="jq-build"></div></details>
    <details class="dive"><summary>What is the observer’s algebra? What does the clock do?</summary><div class="dive-body">
    <p class="kid-box"><b>Short answer.</b> The algebra is the list of questions Ada can ask and the rules for combining them. The clock turns those questions by a fixed amount per tick without changing which questions disturb each other.</p>
    <p>An algebra describes questions you can combine, including doing one operation after another. Ada’s model has a two-level system for the light, a clock and a journal. Each saved history labels its own block of possible next questions. A yes or no check on the history selects whole blocks. Those checks commute.</p>
    <p>The clock uses two weights, ¾ and ¼. Their ratio is 3. After <i>s</i> units of this clock, a clock question has turned by an angle of <i>s</i> ln 3. Physicists call this kind of turning modular flow. Two probes read the phase and a counter remembers full laps. We call a 30° advance one tick.</p>
    <p>Turning the clock never changes whether two questions disturb each other. In symbols, [σ(A), σ(B)] = σ([A, B]). Our detector writes each answer into a <em>new</em> record. Asking H/V and asking “slanted?” disturb each other. Reading the notes they left does not. Writing one line at each tick is an extra rule of this apparatus.</p>
    <p>For the ideal sharp instrument the recorded answer has its proper weight, and every preparation certain to give that answer is left unchanged. Under these conditions the forecast after the click is fixed: keep only the part of the old forecast that fits the answer, then scale it so the chances add up to one again. In symbols that is PρP divided by its trace, where P picks the answer and ρ is the forecast before the click. This is Lüders’ update. Copying notes alone cannot pin down how the detector behaves.</p>
    <p><a href="https://arxiv.org/abs/quant-ph/9909073">Busch’s probability theorem</a> · <a href="#modular-clock">Try the clock</a> · <a href="data/journal_qubit.js">Detector and journal records</a></p></div></details>
    <details class="dive"><summary>Which parts were supplied, and what could have gone differently?</summary><div class="dive-body" id="jq-scope"></div></details>`;
  // The word box starts open where there is room for it. A link to it opens it anywhere.
  get("q-quick").open=matchMedia("(min-width:721px)").matches;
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
    get("jq-question").textContent=["Ada’s forecast · H or V?","Ada’s forecast · the same test again","Ada’s forecast · back to the slanted test","Ada’s forecast · the last test again","Ada’s forecast · the last test again"][step];
    get("jq-left").style.width=percent(odds[keys[0]]);
    get("jq-odds").innerHTML=keys.map(k=>`<span>${sign(k)} · ${percent(odds[k])}</span>`).join("");
    get("jq-story").textContent=[
      "Ada prepares slanted light. She knows the odds. Neither notebook contains a click.",
      "Ada records "+trial.first+". Her forecast for an immediate repeat jumps to certainty. Bea has received nothing.",
      "The repeat agrees. Bea can read the same first click in her copy. Changing the filter brings uncertainty back.",
      "The final test says "+sign(trial.last)+". Both earlier answers stay in Ada’s book. Bea sends confirmation of the first click.",
      "Ada receives Bea’s reply. They can compare the same original click. Two copies count as one observation."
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
    const orderRow=(label,count)=>`<div><span>${label}</span><div class="distribution"><i style="width:${100*count/seq.total}%"></i></div><b>${count} of ${seq.total} say “slanted”</b></div>`;
    get("jq-order").innerHTML=orderRow("Prepare slanted light → ask “slanted?”",book.controls.bypass.returnM)+orderRow("Prepare slanted light → ask H/V → ask “slanted?”",seq.returnMCount);
    const Kid=window.Kid,bell=window.OPH_BELL_PAIRS;
    const plan=n=>books[n].sequence.tickSchedule;
    const share=(a,b)=>(100*a/b).toFixed(1)+"%";
    const oddsBar=h=>`<span class="kq-odds" role="img" aria-label="${h}% H, ${100-h}% V"><i><s style="width:${h}%"></s></i><em>${h}% H · ${100-h}% V</em></span>`;
    const pairCell=n=>{
      if(n==="earth")return {html:"80% and 84%",sub:"Delft 2015 · Innsbruck 1998",chip:"measured"};
      // The six pair notebooks load after this script. Until they are there, use the older two.
      const six=window.OPH_OPTICAL_APPOINTMENTS&&window.OPH_OPTICAL_APPOINTMENTS.pairs[n];
      const run=six?six.syntheticRepeatedPreparations:bell&&bell.byLevel[n];
      return run ? {html:share(run.wins,run.trials),sub:run.wins.toLocaleString("en-US")+" of "+run.trials.toLocaleString("en-US")+" rounds",chip:"recorded"} :
        {html:"85%",sub:"the forecast of the same kit",chip:"no run at this level",ok:false};
    };
    Kid.board(get("jq-comparison"),{
      columns:[
        {label:"First click: H or V?",short:"First click",hint:"odds for one particle of slanted light",cell:n=>n==="earth" ?
          {html:oddsBar(36),sub:"the square rule · Malus’s law, one particle at a time"} :
          {html:oddsBar(Math.round(100*plan(n).firstCounts.H/plan(n).trials))}},
        {label:"The same question again",short:"Repeat",hint:"ideal filter, nothing in between",cell:n=>n==="earth" ?
          {html:"100%",sub:"for an ideal filter"} :
          {html:percent(plan(n).matchedRepeats/plan(n).trials),sub:plan(n).matchedRepeats+" of "+plan(n).trials+" repeats agreed"}},
        {label:"The far-apart pair",short:"Pairs",hint:"rounds that fit the pattern · answer sheets stop at 75%",cell:pairCell},
        {label:"Is there time for 625 tries?",short:"Time",hint:"5 notebook lines per try, one line per tick: "+plan(4).entries.toLocaleString("en-US")+" ticks",cell:n=>n==="earth" ?
          {html:Kid.sci(plan(4).bookedDurationSeconds,2)+" s",sub:"the same ticks counted in our seconds"} :
          n===202 ? {html:Kid.sci(plan(n).bookedDurationToLateAge,2),sub:"of the age of its universe"} :
          {html:plan(n).bookedDurationToLateAge.toFixed(1)+" times",sub:"the age of its universe"}}],
      gap:"Every level gets the same detector, with the same odds, set by us.",
      note:`<b>Why exactly 36% and 64%?</b> We built the square rule into this detector. Each try uses two rolls of a 25-sided die, one for the first click and one for the last question. In the <a href="#nine-lamps">nine-lamp experiment</a>, Ada can instead work out the square rule for her instrument from the clicks in two notebooks. In the workshop, on a different, twelve-part set of odds, <a href="#first-bell">the hands of five homes count out which gate goes first</a>, and what Ada can forecast there depends on how much she knows about the hands at the start. For this run the computer did not roll at all. It went through all 625 pairs of rolls once each, like dealing a whole deck in order. So the counts come out at exactly ${plan(4).firstCounts.H} H and ${plan(4).firstCounts.V} V, and equal answers come in tidy blocks of 25 or more. With fresh independent rolls, a batch averages 225 H, give or take about 12. The pair experiment above uses fresh rolls, and its counts scatter.</p>
        <p class="kid-note"><b>Is the die an answer sheet?</b> No. A roll is one number. It becomes a click only together with the question and with the forecast of that moment, and the forecast jumps after every click. The die sits in our computer, outside the universe it computes. No notebook on a holographic screen holds a line before the click.</p>
        <p class="kid-note"><b>Too young for the experiment.</b> Each try fills five lines of Ada’s notebook, one per tick: prepare, first click, repeat, last question, Bea confirms. A baby universe is far younger than ${plan(4).entries.toLocaleString("en-US")} ticks. Level 4 is about ${Math.round(plan(4).entries/plan(4).bookedDurationToLateAge)} ticks old on its scientist’s “today”. So we let the clocks and the apparatus run on past that “today”, and the table shows what the longer run recorded. In the Level 202 OPH Universe and in ours, ${plan(4).entries.toLocaleString("en-US")} ticks are over in far less than a blink.`});
    get("jq-comparison").insertAdjacentHTML("beforeend",`<div class="kid-measure"><p style="margin:0"><b>What did real laboratories measure?</b> Real filters leak a little, and a detector usually destroys the particle of light it reads. That makes “the same question again” hard to ask. In a <a href="https://arxiv.org/pdf/quant-ph/0312048#page=3">2004 experiment, Pryde and colleagues</a> read a photon’s polarization with a second, helper photon and left the first one intact. Then they put the same question to the first photon directly. The two answers agreed in 88 ± 5% of the events they kept, averaged over six kinds of prepared light. An ideal filter would give 100%. The number describes their instrument, and nobody has run that instrument on a holographic screen.</p><p style="margin:.6rem 0 0">For pairs, physicists quote a score S. Answer sheets reach 2 at most and the quantum rules 2.83. The share of rounds that fit the pattern is 1/2 + S/8. A <a href="https://arxiv.org/abs/1508.05949">2015 experiment in Delft</a> found S = 2.42 ± 0.20 in 245 rounds and a <a href="https://arxiv.org/abs/quant-ph/9810080">1998 experiment in Innsbruck</a> S = 2.73 ± 0.02. Their dials sat at other angles than Cleo’s and Dan’s.</p></div>`);
    const cmp=rec.phaseCounts,held=rec.heldOut;
    get("jq-build").innerHTML=`<p class="kid-box"><b>Short answer.</b> Ada and Bea turn 32 counts of bright flashes into arrows. The arrows then forecast ${held.forecast} bright for a comparison nobody had made yet, and ${held.bright} out of ${held.total} came in.</p>
    <p>Ada and Bea compare four kinds of prepared light in pairs. They count bright flashes at two settings, giving 32 recorded counts. A comparing device that we tuned beforehand turns each share of bright flashes into a number between −1 and 1, which says how far the two arrows point the same way: double the share and take away one.</p>
    <p>For H against M the result is ${cmp[0][2].zero.bright}/50 bright, giving 0.6. For V against M it is ${cmp[1][2].zero.bright}/50, giving 0.8. That draws the slanted arrow. A second setting, a quarter turn later, detects a phase that the first misses. It distinguishes M = (0.6, 0.8) from Q = (0.6, 0.8i). The i marks a quarter-turn.</p>
    <p>Put all the overlaps in a grid and two columns are enough to rebuild every other column (mathematicians say the grid has rank ${rec.rank}). So arrows in two directions, with the quarter-turn i allowed, can draw every preparation. Physicists call that sheet a two-dimensional complex Hilbert space. It describes probabilities for possible results. The journal stores the results that happened.</p>
    <p>On page ${held.forecastEdition} Ada predicted ${held.forecast} bright for a new comparison. On page ${held.home0FirstSeen} she received ${held.bright} out of ${held.total}. Turn the quarter-turn the other way in the preparation and the first settings stay as they were, but the answer for the new comparison changes to ${rec.conjugateControl.forecast}. <a href="#hilbert-lab">Inspect the overlap table of a smaller Level 3 sphere</a></p>`;
    get("jq-scope").innerHTML=`<p class="kid-box"><b>Short answer.</b> We supplied the light, the filters, the detector and its odds. The homes carried the notes. Swap in fresh light before the repeat and ${book.controls.nonrepeatable.mismatches} repeats disagree, so repeating a test is different from reading a saved answer.</p>
      <p>The preparations, phase controls, sharp output channels and the equivalence of the two measuring arrangements were supplied. The computer went through all 625 pairs of die rolls once each, where a laboratory would roll afresh. The optical calibration and a fair choice between the two equivalent arrangements fix the odds, and the detector computes them from that equivalence. The sharing rule carried every original note unchanged, and Bea at home 3 ended up with ${book.publication.tickCadence.matchingSingleCopies} matching copies. Serving the neighbours in the opposite order gave the same notebooks.</p>
      <p>Replace the selected beam with freshly prepared M before repeating. The first results stay the same, but ${book.controls.nonrepeatable.mismatches} repeats disagree. Reading a saved answer and repeating a physical test are different operations.</p>
      <p>Ada wrote ${cal.entries.toLocaleString("en-US")} lines, one per tick. At Level ${level}, the full run spans ${cal.bookedDurationToLateAge.toFixed(1)} times the age the scientist infers. We extend the clock and the ideal apparatus beyond that age by assumption. Whether a real laboratory could last that long on such a young sphere, these runs cannot say.</p>`;
  }
  window.addEventListener("oph:level",e=>{level=Number(e.detail.level);refresh();});
  refresh();
  // Draw the comparison again once the later data files have run.
  if(!window.OPH_OPTICAL_APPOINTMENTS)document.addEventListener("DOMContentLoaded",()=>{if(window.OPH_OPTICAL_APPOINTMENTS)refresh();},{once:true});
})();
