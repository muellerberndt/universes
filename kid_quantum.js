"use strict";

// Quantum clicks: what collapses, the far-apart pair and three spooky words.
// journal.js lays out the tab and leaves three empty boxes for this file.
(() => {
  const F = window.KidFig, B = window.OPH_BELL_PAIRS;
  const $ = id => document.getElementById(id);
  if (!F) return;
  const {txt, seg, dot, frame, figure, INK, MUTED, LINE} = F;
  const TEAL = "#087c72", PURPLE = "#7157bf", EARTH = "#ab5818";
  const pct = (a, b, d = 0) => (100 * a / b).toFixed(d) + "%";
  const nice = n => n.toLocaleString("en-US");

  // ---- 1 · What collapses? ---------------------------------------------------
  function collapse() {
    const host = $("kid-collapse");
    if (!host) return;
    const odds = h => `<span class="kq-odds" role="img" aria-label="${h}% H, ${100 - h}% V"><i><s style="width:${h}%"></s></i><em>${h === 0 ? "V for certain" : h === 100 ? "H for certain" : h + "% H · " + (100 - h) + "% V"}</em></span>`;
    const book = line => `<span class="kq-book${line ? "" : " empty"}">${line || "no line"}</span>`;
    const cell = (who, h, line, tag) => `<div class="kq-cell${tag ? " " + tag[0] : ""}"><h5>${who}</h5><small>Forecast</small>${odds(h)}<small>Notebook</small>${book(line)}${tag ? `<span class="kq-tag">${tag[1]}</span>` : ""}</div>`;
    const row = (n, when, ada, bea, say) => `<div class="kq-row"><div class="kq-when"><b>${n}</b><span>${when}</span></div>${ada}${bea}<p class="kq-say">${say}</p></div>`;
    host.innerHTML = '<div class="kq-collapse">' +
      row(1, "Before the click", cell("Ada · home 0", 36, ""), cell("Bea · home 3", 36, ""),
        "Two observers with the same information. Both forecasts read 36 to 64. Neither notebook holds an answer.") +
      row(2, "Ada’s detector clicks V", cell("Ada · home 0", 0, "click: V", ["hot", "jumped"]), cell("Bea · home 3", 36, "", ["cold", "unchanged"]),
        "Ada’s forecast jumps. Bea’s stays where it was, and Bea is right to keep it. Nothing has reached her, and with only her notebook to go on, 36 to 64 is the best forecast anyone could make.") +
      row(3, "One page later, Ada’s note arrives", cell("Ada · home 0", 0, "click: V"), cell("Bea · home 3", 0, "Ada’s click: V", ["hot", "jumped"]),
        "Bea reads the note and her forecast jumps too. Both notebooks hold the same line. From here on it is a shared fact.") +
      `</div>
      <p class="kf-p">Told as a story about a wave that fills space, the jump is alarming. How would a wave that is everywhere hear about one click at once? Told as a story about notebooks, it is bookkeeping. A forecast belongs to whoever keeps it. Ada’s changes when Ada learns something. Bea’s changes when the note reaches Bea.</p>
      <aside class="kid-box"><h3>Like opening an envelope? Almost</h3><p>Your forecast for an exam result collapses, too, when you open the envelope. One difference matters. The exam result sat in the envelope the whole time. Ada’s answer was written nowhere before the click. The click wrote it. The next experiment shows how she can tell.</p></aside>`;
  }

  // ---- 2 · The far-apart pair ---------------------------------------------------
  function pair() {
    const host = $("kid-pair");
    if (!host || !B) return;
    const NAME = {Z: "upright", X: "slanted", "tilt+": "leaning right", "tilt-": "leaning left"};
    const DEG = B.dialAnglesDegrees;
    const IDEAL = [80, 80, 90, 90];
    const books = window.OPH_OPTICAL_APPOINTMENTS.pairs;
    const levels = Object.keys(books).map(Number).sort((a, b) => a - b);
    // Angle between the two dial directions in box s of the 2 × 2 grid.
    const apart = s => { const [a, b] = books[202].syntheticRepeatedPreparations.settingOrder[s]; return Math.round(Math.abs(DEG[a] - DEG[b])); };
    let level = 202;
    const sheet = {Z: 1, X: 1, "tilt+": 1, "tilt-": 1};

    // One digit per round: the dial pair (settingOrder) and the two signs
    // (signOrder: Cleo's sign first, Dan's second).
    function tally(n) {
      const rec = books[n].syntheticRepeatedPreparations, S = rec.settings, O = rec.outcomes;
      const cells = [0, 1, 2, 3].map(() => ({n: 0, same: 0}));
      const cleo = {right: [0, 0], left: [0, 0]}, dan = {upright: [0, 0], slanted: [0, 0]};
      let fits = 0;
      for (let i = 0; i < S.length; i++) {
        const s = Number(S[i]), o = Number(O[i]), a = o >> 1, b = o & 1, same = a === b;
        cells[s].n++;
        if (same) cells[s].same++;
        if (same !== (s === 3)) fits++;
        const c = s === 0 || s === 2 ? cleo.right : cleo.left;
        c[1]++; c[0] += a;
        const d = s < 2 ? dan.upright : dan.slanted;
        d[1]++; d[0] += b;
      }
      return {cells, cleo, dan, fits, total: S.length};
    }
    const runs = Object.fromEntries(levels.map(n => [n, tally(n)]));
    for (const n of levels) if (runs[n].fits !== books[n].syntheticRepeatedPreparations.wins) console.warn("pair recount differs at Level " + n);
    // Scores in level order, the long-run limit of the quantum rules (1/2 + √2/4), how far
    // luck moves one notebook, and the notebooks that landed above the limit by luck.
    const rounds = runs[202].total, scores = levels.map(n => runs[n].fits), shares = scores.map(f => 100 * f / rounds);
    const limit = 50 + 100 * Math.SQRT2 / 4, spread = 100 * Math.sqrt(.85 * .15 / rounds);
    const over = levels.filter((n, i) => shares[i] > limit);
    const above = [Math.round(Math.min(...shares) - 75), Math.round(Math.max(...shares) - 75)];
    const crossing = shares.every(p => Math.abs(p - limit) < 2 * spread);
    const called = n => n === 202 ? "the Level 202 OPH Universe" : "Level " + n;
    const listed = names => names.length < 3 ? names.join(" and ") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
    const capital = s => s[0].toUpperCase() + s.slice(1);
    const COUNT = ["no", "one", "two", "three", "four", "five", "six"], best = Math.max(...shares).toFixed(1) + "%";
    const beat = over.length > 1 ? `<b>Did ${COUNT[over.length] || over.length} notebooks just beat the limit?</b> ${capital(listed(over.map(called)))} landed above the 85.4% line, the highest at ${best}. That is luck. The line limits the long-run share. `
      : over.length ? `<b>Did ${called(over[0])} just beat the limit?</b> It landed at ${best}, a little above the 85.4% line. That is luck. The line limits the long-run share. ` : "";

    host.innerHTML = `
      <p class="kid-lead">This is the experiment behind the most famous complaint about quantum mechanics. A source prepares particles of light two at a time. One flies to a scientist called Cleo and its partner to one called Dan, in laboratories far apart. Each has a filter with a dial. For every pair, a coin in each laboratory picks one of two dial positions, too late for news of it to reach the other laboratory before its own click. Each detector writes + in its notebook when the particle passes the filter and − when it does not.</p>
      <div class="kid-fig" data-fig="setup"></div>
      <div class="kd-jumps kq-level" role="group" aria-label="Choose a universe"><span>Notebooks from</span>${levels.map(n => `<button type="button" data-kq-level="${n}" aria-pressed="${n === level}">Level ${n}${n === 202 ? " OPH Universe" : ""}</button>`).join("")}</div>
      <div class="kq-steps">
        <section><h4><b>1</b>One notebook alone: coin flips</h4><div data-part="coins"></div></section>
        <section><h4><b>2</b>Two notebooks side by side: a pattern</h4><div data-part="grid"></div></section>
        <section><h4><b>3</b>Did each particle carry an answer sheet?</h4><div data-part="sheet"></div></section>
        <section><h4><b>4</b>What the notebooks say</h4><div class="kid-fig" data-fig="ruler"></div>
          <p class="kq-take">Each notebook holds ${nice(rounds)} rounds. Between ${nice(Math.min(...scores))} and ${nice(Math.max(...scores))} of them fit the pattern. That puts every notebook ${above[0] === above[1] ? "about " + above[0] : above[0] + " to " + above[1]} points above anything an answer sheet can do. For these dial positions the quantum rules forecast 85% in the long run. With the best possible dial positions they reach 85.4% in the long run, and no more.</p>
          <p class="kq-take">${beat}A notebook of ${nice(rounds)} rounds lands about one point to either side of its forecast, and more than one notebook in three lands above the line. The whisker of each notebook reaches two such points to either side${crossing ? ", and " + (levels.length === 2 ? "both" : "all " + (COUNT[levels.length] || levels.length)) + " cross the line" : ""}. The two Earth whiskers are the error bars their authors published.</p>
          <p class="kq-take">Laboratories on Earth used different apparatus, and they too came out above anything an answer sheet can do. A <a href="https://arxiv.org/abs/1508.05949">2015 experiment in Delft</a> with laboratories 1.3 km apart came out near 80%. A <a href="https://arxiv.org/abs/quant-ph/9810080">1998 experiment in Innsbruck</a> came out near 84%. The <a href="https://www.nobelprize.org/prizes/physics/2022/popular-information/">2022 Nobel Prize in Physics</a> went to experiments of this kind. No sheet of answers written beforehand can do that. In OPH, the answers are written when the detectors click.</p></section>
      </div>
      <h4 class="kq-h">So does something travel faster than light?</h4>
      <p class="kid-box"><b>Short answer.</b> No message does. Nothing either laboratory sees depends on the other’s dial, and the match appears only where the two lists meet. Whether that feels spooky depends on the story you tell.</p>
      <div class="kq-tell">
        <article class="spooky"><h5>The spooky telling</h5>
          <p>Picture each particle as a little thing that carries its own answers. Then the pattern is impossible, unless Cleo’s particle tells Dan’s which question it was asked. The news would have to cross the gap at once. Einstein called that “spooky action at a distance” and refused to believe it.</p></article>
        <article class="oph"><h5>The notebook telling</h5>
          <p><b>One forecast for the pair.</b> No little things are carrying answers. There is one forecast, and it is about the pair: a table that says how often the two notes will match for each pair of dial positions. It cannot be cut into one forecast for Cleo’s particle and another for Dan’s. Physicists call such a pair <b>entangled</b>.</p>
          <p><b>One line per click.</b> A click writes one line, in the laboratory where it happens. Cleo’s click lets Cleo sharpen her forecast of Dan’s note. That is collapse again, and it happens in Cleo’s bookkeeping. In Dan’s laboratory nothing changes, as step 1 showed.</p>
          <p><b>The match is a fact where the notebooks meet.</b> In OPH a fact is a line that observers can compare and agree on. “They matched” is written for the first time at Ada’s home, when the second list arrives on her page ${books[202].nativePublication.firstSharedAtHome0}. Both lists travelled there page by page, like any other note.</p>
          <p><b>So how do the clicks know to match?</b> Each notebook alone shows coin flips, whatever the other dial did. The test is in the two lists together. In this simulation we give the source a quantum rule for the pair. It predicts the matches before Ada sees either list. Copying the two lists lets her check that prediction.</p>
          <p><b>Still strange?</b> You are in good company. The forecast predicts the match. It tells no story about one click informing the other, and no notebook holds such a story.</p></article>
      </div>
      <p class="kf-p">Would the scientists who live on the holographic screen find the pattern spooky? Very likely. Their notes add up to a picture of particles, laboratories and distances, and inside that picture the pattern looks as uncanny to them as it did to Einstein. On the holographic screen itself nothing uncanny happened. Every line was written in one home, and every comparison waited for the notes to arrive. OPH says that our universe works the same way: a pattern that looks spooky from inside the picture, and nothing uncanny on the holographic screen.</p>
      <p class="kid-note"><b>What we typed in.</b> The source of pairs, the place where each particle waits for its detector, the coins that set the dials, the timing that keeps each laboratory out of reach of the other’s news, and the square rule for clicks. So the 85% comes out of the kit. How a holographic screen that only passes notes along comes by such pairs is open work.</p>
      <p class="kid-note"><b>Two shortcuts of our computer.</b> It writes the two signs of a round together, straight from the forecast for the pair, with both dial positions in hand. No particle in a laboratory could know the far dial, and nobody on the holographic screen can use the trick to send a message: each notebook alone stays a list of coin flips. And it replays the round ${nice(rounds)} times at the same two places and moments, with fresh coins and fresh luck each time. A scientist would run her rounds one after another, and her tally would scatter the same way.</p>
      <p class="kid-note"><b>What the universes did themselves.</b> On each of the six holographic screens the sharing rule carried both lists to Ada, and she compared them. <b>What OPH proves.</b> One laboratory’s choice never changes the other’s odds, and in the long run no pair fits the pattern in more than 85.4% of the rounds. <a href="#q-proofs">What is proved and what is typed in</a> · <a href="data/optical-appointments.js">All 6,144 recorded rounds ↗</a></p>
      <details class="dive" data-current id="delft-forecast"><summary>Could earlier tests have forecast Delft’s score?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> Nearly. Two warm-up tests of the Delft detectors forecast 192.6 fitting pairs out of 245 for the first experiment and 233.5 out of 300 for the second. Delft recorded 196 and 237.</p>
        <p><b>The warm-up.</b> Before the famous test, the Delft scientists set both dials the same way and counted how often the two signs came out as expected. Along one axis that happened in 75 of 80 pairs, along the other in 54 of 63. Those two counts say how good the detectors are.</p>
        <p><b>The forecast.</b> From those two counts and the dial angles Delft published, the detector we hand our holographic screens forecasts the score of the real test. For the 2015 experiment it forecasts 192.6 of 245 pairs, with a range of 156 to 217, and Delft recorded 196. For the 2016 experiment it forecasts 233.5 of 300, with a range of 190 to 262, and Delft recorded 237. A second check runs from one experiment to the other: the 2015 score alone forecasts 240 of 300 for 2016.</p>
        <figure class="kid-fig" style="max-width:52rem;margin:1rem 0"><img src="figures/paired-detectors.svg" width="1229" height="523" loading="lazy" style="width:100%;height:auto" alt="Four panels. On the whole Level 3 holographic screen and on the patch of Level 202 the forecast is 83 percent for the first two dial settings and 73 percent for the other two. Two Earth panels compare that forecast with the pairs recorded in Delft in 2015 and 2016, each with a 95 percent interval."><figcaption>Diamonds are forecasts from the warm-up counts. Orange dots are Delft’s measurements, with their 95% ranges. 00, 01, 10 and 11 are the two laboratories’ dial choices.</figcaption></figure>
        <p><b>A fair warning.</b> Both Delft results were published before we made the forecast, and it needs one choice of ours: that the detector’s errors along the two axes are unrelated. So it checks the detector carefully and is no blind prediction.</p>
        <p><b>What the holographic screens add.</b> On Level 3 and on the patch of Level 202 two observers make real choices and write real replies in their own notebooks. On Level 202 home 1 replies with a payment to home 4 at its count 1,913 or to home 6 at 1,914, and home 63 replies to home 40 or home 88 at its count 1,932. Each notebook alone looks like coin flips. The pattern shows only when the two are compared.</p>
        <p class="kid-note"><b>Supplied for this test.</b> The source of pairs and its odds, calibrated on the warm-up counts. <b>From the holographic screens.</b> The choices, the replies and the notebooks that carry them. <a href="https://doi.org/10.1038/nature15759">First Delft experiment ↗</a> · <a href="https://doi.org/10.1038/srep30289">Second Delft experiment ↗</a></p>
      </div></details>
      <details class="dive" data-current id="home-made-pairs"><summary>Can the homes make such pairs themselves?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> The source they can run themselves misses. It hands both sides a card of written answers, and written answers stop at the limit.</p>
        <p><b>The try.</b> Two groups of four homes sit far apart on the holographic screen. In every round each group picks one of three dial positions, pays one counter and seals its book. Ada compares the two books when both are closed. A sealed book reads the same, letter for letter, whatever the far group picked.</p>
        <p><b>The card.</b> The pairs come from a source built from the homes’ own parts: one hidden hand that both groups share. For every round it fixes three signs, one for each dial position. That is an answer sheet, the very thing Einstein had in mind.</p>
        <p><b>A rule for answer sheets.</b> Take three lists of written answers, one for each dial position. If the first differs from the second in 16 places and the second from the third in 16 places, the first and the third differ in 32 places at most. The quantum rule asks for 16, 16 and 48 of 64. That is 16 too many for any answer sheet.</p>
        <div class="kv-tablewrap"><table class="kv-table"><thead><tr><th>Who</th><th>Rounds of 64 that differ with the dials at 60° and 120°</th><th>Score of the three-dial test</th></tr></thead><tbody>
          <tr><td>The quantum rule</td><td>16</td><td>−0.125</td></tr>
          <tr><td>A laboratory in Vienna, with pairs of light particles</td><td></td><td>−0.112 ± 0.014</td></tr>
          <tr><td>Any answer sheet that gets the other two pairs of dials right</td><td>32 or more</td><td>0 or more</td></tr>
          <tr><td>The homes’ own card</td><td>32</td><td>0</td></tr>
        </tbody></table></div>
        <p class="kid-note">The score adds up three shares of rounds. Answer sheets cannot push it below 0. <a href="https://arxiv.org/abs/quant-ph/9912117">The Vienna experiment ↗</a></p>
        <p><b>Two separate facts.</b> Pairs on Earth beat the rule for answer sheets. The homes’ own card does not. So the source of pairs stays in the kit, and a source that the holographic screen makes for itself is open work.</p>
        <p><b>One assumption Ada and Bea could drop.</b> In another experiment they built two detectors that lose part of the light. At the same exit, a calibration input gave them a positive result in 5 of 16 slots on one setup and 1 of 16 on the other. From those readings they predicted a different input would give 1 in 8 and 13 in 40. Both forecasts checked out on whole Level 4 and on the Level 202 patch. The light inputs and the way their waves combine were supplied. Testing a real detector on Earth this way takes a calibration at its own exit.</p>
        <p class="kid-note"><b>Typed in for this try.</b> The light and the wiring of the shared hand.</p>
      </div></details>
      <details class="dive" data-current id="bobs-bet"><summary>What would Bob bet after reading his first ticket?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> With this detector, Bob can bet everything he owns. His ticket lets him predict what the detector will do next.</p>
        <p>Bob’s detector hands him a ticket: a sign and an address. He keeps the same light and asks again with the dial turned by 120°. Before he reads the ticket, a fair bet is that the sign changes 3 times in 4.</p>
        <p><b>After reading it.</b> Three kinds of ticket are always followed by a change and the fourth kind never is. Asking the first question again returns the whole first ticket, in 8 tries of 8. In the ideal experiment with a freshly prepared input, each earlier ticket leaves the chance of a change at 3 in 4.</p>
        <p><b>What that shows.</b> This detector keeps a slip with the second answer on it. Four slips are enough to explain every ticket, and Bob can catch the slip from his own notes. When the homes serve the same light afresh, the bet is back at 3 in 4 for every ticket. The page on quantum clicks shows <a href="#detector-memory">how a detector on Earth was checked for a memory</a>.</p>
        <p class="kid-note"><b>Typed in.</b> The dials, the order of the tickets and equal turns for the four ways the homes can serve the light.</p>
      </div></details>
      <details class="dive" data-current id="odds-out"><summary>What happens when the odds are taken out of the kit?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> Every click arrives. Bob can tell from the sequence that this source remembers its earlier choices.</p>
        <p><b>Delivery.</b> Bob’s tickets travel by ordinary payments. All 64 arrive, and every copy that another scientist holds matches his. The sharing rule does this with no help.</p>
        <p><b>The homes’ own choice.</b> Somebody has to decide which ticket comes next. In the kit a fair draw does it. Take the draw out and the waiting line of the homes decides. With the dial at 120° Bob’s sign then changes in 63 rounds of 64 on the Level 202 patch, and in 56 of 64 when the waiting line starts in reverse order. On the full Level 4 holographic screen it is 64 of 64 both ways.</p>
        <p><b>The quantum forecast for an ideal Earth experiment.</b> With fresh independent trials, a 3-in-4 chance means <em>on average</em> 48 changes in 64 tries. A real notebook can land above or below 48. We checked all 6,426 possible starts of this waiting line on the patch. Every start gave at least 51 changes, so even mixing the starts cannot bring the average down to 48.</p>
        <p class="kid-note"><b>Typed in.</b> The light, the list of offers for each dial and the starting order of the waiting line.</p>
      </div></details>
      <details class="dive" data-current id="wait-for-a-payment"><summary>Can Bob predict the next click just by reading the first one?</summary><div class="dive-body">
        <p>Two helpers prepare each ticket. We gave both the same instruction. Wait for a payment from a particular neighbour before replying. Next time that helper is asked during the same round, wait for the neighbour one door clockwise. The order of the replies picks Bob’s ticket. We tried all nine starting directions of the two helpers on each holographic screen.</p>
        <p>On every trial Bob compares his detector sign with the sign on the prepared input. Call it <b>R</b> if it repeats that sign and <b>C</b> if it changes it. Here are the first four results in order.</p>
        <div class="kv-tablewrap"><table class="kv-table"><thead><tr><th scope="col">Observer</th><th scope="col">First four tickets</th><th scope="col">If the first says R</th></tr></thead><tbody>
          <tr><th scope="row">Whole Level 4</th><td>C C C C in eight runs, C R R C in one</td><td>No run started with R</td></tr>
          <tr><th scope="row">Level 202 patch</th><td>R R R R or C C C C</td><td>Every second ticket also said R</td></tr>
          <tr><th scope="row">Our universe · ideal quantum forecast</th><td>All 16 sequences are possible</td><td>The next trial still has a ¾ chance of C</td></tr>
        </tbody></table></div>
        <p>Seven Level 202 starts looked identical to Bob and the three homes keeping his records, right up to the first notice on Bob’s clock. Two then produced R and five produced C. That gives Bob a genuine choice of possible results. The nine starts were tests we selected, so their counts do not tell him the odds. Once he sees the first sign, he can predict the second in every tested run. A fresh quantum source would give a mixed first pair, R C or C R, in 3 of every 8 pairs on average.</p>
        <p><b>Give Bob one extra unit to spend.</b> On the Level 202 patch, two of those sources still looked identical to all four record keepers through Bob’s first notice. It arrived at 46,102 on his credit clock in both runs. One source then gave him R at 65,514 and the other gave him C at 69,409. The extra unit did change later tickets. For the second source, Bob counted 38 changes in 64 tries, up from 31. In all nine funded starts the first two tickets still read either R R or C C. <a href="data/receiver-funding.json">Compare Bob’s tickets with and without the extra unit</a>.</p>
        <p class="kid-note"><b>Supplied for this test.</b> The prepared light, the detector at 120°, the helpers’ starting directions and the waiting instruction. The payments, the signs that arrived and the order in Bob’s notebook came from the runs. <a href="data/waiting-detector.json">Read the recorded tickets</a>.</p>
      </div></details>
      <details class="dive" data-current id="chamber-grant"><summary>Would Bob notice 48 missing units?</summary><div class="dive-body">
        <p>Bob’s ticket office usually gets 48 extra units to spend. On a Level 202 patch we took that grant out. A neighbour paid the office 245 units before its first turn. All 64 tickets arrived in each of eleven trials.</p>
        <p>In the original setup Bob counted 63 changes. With the grant removed he also counted 63. But his fifth notice arrived at a different reading on his clock, and the tickets for rounds 11, 13 and 15 had different details. He could tell the runs apart. The grant can go if the question is whether Bob gets all his tickets. His full notebook still records the difference.</p>
        <p class="kid-note">These are funds in a simulated ticket office. The Earth comparison is the ideal detector’s chance of a sign change in the table above. <a href="data/waiting-detector.json">Matched readings</a>.</p>
      </div></details>
      <details class="dive" data-current id="bobs-next-ticket"><summary>If Bob asks for the second ticket himself, can he predict it?</summary><div class="dive-body">
        <p>Bob now sends a signed acknowledgment of his first ticket. The helpers wait for it before starting the second round. Call a sign <b>R</b> if it repeats the prepared sign and <b>C</b> if it changes it.</p>
        <div class="kv-tablewrap"><table class="kv-table"><thead><tr><th scope="col">Where?</th><th scope="col">What can follow the first ticket?</th></tr></thead><tbody>
          <tr><th scope="row">Whole Level 4</th><td>With the helpers choosing their next doors from their own payment counts, three of nine starts gave C R and six gave C C.</td></tr>
          <tr><th scope="row">Level 202 patch</th><td>Bob and three neighbours had identical notebooks through the second notice. With the very same detector settings and first C ticket, the next ticket could say R or C.</td></tr>
          <tr><th scope="row">Our universe · ideal independent trials</th><td>If each freshly prepared trial changes sign with a ¾ chance, R R, R C, C R and C C are all possible at one fixed setting.</td></tr>
        </tbody></table></div>
        <p>On the patch Bob received that same first ticket on credit 69,407 and the same second notice on 107,477. Two different starts for the helpers gave him R on 117,898 or C on 120,046. Nothing in the four notebooks before the answer told him which it would be.</p>
        <p>Across nine choices of helper settings, both mixed pairs, R C and C R, appeared. Each fixed setting produced at most three of the four possible pairs across its nine tested starts. The census tells Bob which outcomes occurred. To turn those possibilities into odds he needs an independent account of how often each preparation occurs. <a href="data/bobs-second-ticket.json">Compare the signed results</a>.</p>
        <h4>Can one bet predict two clicks?</h4>
        <p>On the Level 202 patch we mixed the helper settings. All four hidden knobs had the same two allowed positions. We used each combination once. Of the three possible pairs of positions, only 1 and 2 gave the first click its expected ¾ chance of C. At that setting of the stops, the tilted detector gave <b>1 R R, 3 R C, 3 C R and 9 C C</b> in 16 pairs. Those fractions match the quantum prediction for two fresh, independent trials in an ideal Earth experiment.</p>
        <p>We then gave Bob one extra unit and repeated the 16 combinations with those same stops. The counts matched again. In each set of 16, grouping the trials by the entire notebook Bob held just after his first ticket gave 6 of 8, 3 of 4 and 3 of 4 second clicks marked C. His best bet at that moment was ¾ whichever notebook he held.</p>
        <p>Bob could learn more by waiting. When his next notice arrived, one notebook gave C in 1 of 2 trials and another gave C in 2 of 2. Suppose you shuffle how often the old settings get a turn, keeping Bob’s earlier notebook totals and his first-ticket odds. Grouped by the wait on his own clock, the smallest average gap from ¾ is <b>5/32</b>, about 15.6 percentage points. <a href="data/two-click-bet.json">First-ticket counts</a>.</p>
        <h4>What if Bob asks for a fresh preparation?</h4>
        <p>In the next experiment, Bob sees the notice <em>first</em>. Only then can his request reach the helpers and start the second preparation. On the Level 202 patch we gave one helper four turns on a preset menu for each of four starting positions. Every notebook at the notice gave a second change in <b>3 of 4</b> trials or <b>6 of 8</b>. Giving Bob one extra unit to spend preserved all those fractions. The menu and its equal turns are still supplied.</p>
        <p><b>What if Bob keeps the same notebook open?</b> Four helpers each earned a coupon through an actual payment. We assigned their coupons the settings 0, 1, 2 and 2. Across four starts, Bob recorded <b>15 changes in 16</b> successive tilted readings. Restarting for each appointment had given 12 in 16. All 16 aligned readings repeated the prepared sign. Predicting the whole continuing sequence is still open.</p>
        <h4>What can Bob learn by saving two ticket codes?</h4>
        <p>In a separate Level 202 experiment, each ticket carried one of four codes. Bob used its code to call one of four payment counters for his next ticket. With either starting set of door positions, all 16 pairs of codes appeared exactly twice in 32 successive pairs after warm-up.</p>
        <div class="kv-tablewrap"><table class="kv-table"><thead><tr><th scope="col">Tilted sign</th><th scope="col">Next repeats</th><th scope="col">Next changes</th></tr></thead><tbody>
          <tr><th scope="row">First repeats</th><td>2</td><td>6</td></tr><tr><th scope="row">First changes</th><td>6</td><td>18</td></tr>
        </tbody></table></div>
        <p>With either first sign, ¾ of the next readings changed, just as an ideal fresh Earth trial would predict. But Bob could learn the 16-step pattern from his own notebook. On each tested start, the last <b>two codes predicted the next sign every time</b>. We supplied the funding, the feedback to the four counters and the optical calibration. <a href="data/two-click-timing.json">Four-counter results</a>.</p>
        <p><b>Can the rare sign come up three times in a row?</b> Once Bob’s counter repeats its 16-step cycle, it can’t. Only one code gives the rare sign, and three in a row would use the same pair of codes twice. Each pair appears only once per cycle. Three independent draws with a ¼ chance each would give that triple a 1-in-64 chance.</p>
        <p><b>Our universe · three clicks at Bristol.</b> The later halves of six recordings contained 7,003,488 windows of three consecutive heralds. Only 259 windows had exactly one output arm click at each herald. Of those, <b>60 read B B B and 17 read D D D</b>. Assign either arm to Bob’s rare sign and the lab still records a triple his counter cannot give if it advances once per herald. Bristol used a splitter with its own odds. The other windows include a missed or double-arm reading. <a href="data/two-click-timing.json">All eight click sequences</a> · <a href="https://doi.org/10.5523/bris.250jeya5avudl2pdsgf6tmq7cj">Barreto, Faruque and Burridge’s Bristol recordings</a>.</p>
        <p>We gave homes 0 and 3 the Bristol readings, with the totals left blank. Each independently counted 60 triples at B and 17 at D. Erasing one B click made both counts of B triples fall to 59. The clicks themselves came from Bristol.</p>
        <p><b>Cal can change what the source does.</b> Across two starts, Bob had five chances to follow two rare signs with a third. One or two extra source payments never produced it. With three, Cal’s first receipt told Bob where to send the last one. She recorded all three extra services, and he got his triple on all five tries.</p>
        <p><b>Can Bob get the triple without Cal?</b> Yes. Let the donor spend its spare stock before it funds Bob’s next ticket. His rare sign arrived three times running, at 603, 621 and 623 on his own credit clock. No extra services had to be bought. After practising on 128 tickets, Bob guessed the next complete code correctly <b>73 times in 128</b> on one start and <b>56 in 128</b> on the other. Four equally likely, independent codes would give an average of 32 correct guesses. The donor’s spending instruction, mail funding and optical settings came from the kit. Looking back at 259 Bristol triples with one readable arm at each gate, we tried both donor starts and both ways of naming the arms. All four predictions scored worse than the lab’s own earlier frequencies. The best donor error score was 0.257, against 0.231 for the lab (lower is better). The instruments used different preparations, and silent gates fall outside this comparison. <a href="data/two-click-timing.json">See the predictions and scores</a>.</p>
        <p><b>Reading a saved ticket twice.</b> Cal also tried two answer sheets on 32 saved tickets. The aligned sheet always said “plus”. Asked first, the tilted sheet had to say “plus” for code 2 and “minus” for code 0. The ink already settled both answers. Turning a real light filter asks a new physical question about the light. <a href="data/two-click-timing.json">Compare the detector and notebook tests</a>.</p>
        <div class="kv-tablewrap"><table class="kv-table"><thead><tr><th scope="col">Who is waiting?</th><th scope="col">What could the clock tell them?</th></tr></thead><tbody>
          <tr><th scope="row">Bob · Level 202 patch</th><td>By 33,000 incoming credits after the notice, all four repeats had arrived. All 12 tickets still on the way turned out to be changes.</td></tr>
          <tr><th scope="row">Our universe · Bristol laboratory</th><td>After a first click at output B, another B followed about 59.4% of short waits and 59.8% of long waits in one run. The 0.4-point difference was about one standard error.</td></tr>
        </tbody></table></div>
        <p>In Bristol the clock ran from the herald confirming the first result to the <em>next</em> herald. Short meant under 5 microseconds. Both possible later output clicks were still in the future. Across both first outputs and both recordings, the differences stayed within one standard error. The lab counted outlets of a splitter. Bob counted sign changes on a tilted detector. Comparing their numerical odds would require matching those preparations and clocks. <a href="data/two-click-timing.json">Compare all the timing counts</a> · <a href="https://doi.org/10.5523/bris.250jeya5avudl2pdsgf6tmq7cj">Bristol experiment data</a>.</p>
      </div></details>`;
    const part = key => host.querySelector(`[data-part="${key}"]`), fig = key => host.querySelector(`[data-fig="${key}"]`);

    // The two laboratories, the source and the home where the lists meet.
    figure(fig("setup"), w => {
      const narrow = w < 600, h = narrow ? 268 : 244, xc = w / 2, xl = narrow ? 44 : w * .16, xr = w - xl, y = 50, r = narrow ? 26 : 32;
      const pages = books[level].nativePublication.firstAtHome0ByAuthor;
      const dial = (cx, a1, a2, tone) => {
        const end = (deg, k) => [cx + k * r * Math.sin(deg * Math.PI / 180), y - k * r * Math.cos(deg * Math.PI / 180)];
        const line = (deg, dash) => { const p = end(deg, .82), q = end(deg, -.82); return seg(p[0], p[1], q[0], q[1], {stroke: tone, width: 4, cap: true, dash}); };
        return dot(cx, y, r, "#fff", {stroke: "#c9d6de", width: 2}) + line(a2, "2 7") + line(a1);
      };
      const edge = narrow ? 2 : null;
      const label = (cx, lines, side) => lines.map((s, i) => txt(edge === null ? cx : side < 0 ? edge : w - edge, y + r + 18 + i * 15, s,
        {anchor: edge === null ? "middle" : side < 0 ? "start" : "end", size: i ? 11.5 : 13, weight: i ? 400 : 680, fill: i ? MUTED : INK})).join("");
      const noteY = y + r + 56, noteW = narrow ? 84 : 104;
      const adaW = narrow ? 158 : 190, adaY = h - 52;
      const lx = edge === null ? xl : edge + noteW / 2, rx = edge === null ? xr : w - edge - noteW / 2;
      const arrow = (x0, x1, text, left) => {
        const ya = noteY + 28, yb = adaY + 20, mx = (x0 + x1) / 2;
        return `<path d="M${x0.toFixed(1)} ${ya} Q${x0.toFixed(1)} ${yb} ${x1.toFixed(1)} ${yb}" fill="none" stroke="#8ea1b1" stroke-width="1.8" stroke-dasharray="5 5"/>` +
          `<path d="M${(x1 - (left ? 8 : -8)).toFixed(1)} ${yb - 5}L${x1.toFixed(1)} ${yb}L${(x1 - (left ? 8 : -8)).toFixed(1)} ${yb + 5}" fill="none" stroke="#8ea1b1" stroke-width="1.8"/>` +
          (narrow ? txt(left ? x0 + 8 : x0 - 8, ya + 16, text, {anchor: left ? "start" : "end", size: 11.5, halo: true})
            : txt(mx + (left ? 14 : -14), yb - 8, text, {anchor: "middle", size: 11.5, halo: true}));
      };
      let s = "";
      // flight paths
      s += seg(xl + r + 6, y, xc - 48, y, {stroke: "#8ea1b1", width: 1.8, dash: "3 6"}) + seg(xc + 48, y, xr - r - 6, y, {stroke: "#8ea1b1", width: 1.8, dash: "3 6"});
      s += dot((xl + r + xc - 48) / 2, y, 5, "#d38846") + dot((xc + 48 + xr - r) / 2, y, 5, "#d38846");
      s += `<rect x="${(xc - 46).toFixed(1)}" y="${y - 17}" width="92" height="34" rx="9" fill="#fff7ec" stroke="#d38846" stroke-width="1.8"/>` + txt(xc, y + 5, narrow ? "source" : "pair source", {anchor: "middle", size: 12.5, weight: 650, fill: INK});
      s += dial(xl, DEG.Z, DEG.X, TEAL) + dial(xr, DEG["tilt+"], DEG["tilt-"], PURPLE);
      s += label(xl, ["Cleo · home 1", narrow ? "upright or slanted" : "dial: upright or slanted"], -1) + label(xr, ["Dan · home 12", narrow ? "leaning right or left" : "dial: leaning right or left"], 1);
      const boxes = [[lx, "+ − − + −"], [rx, "− − + + −"]].map(([cx, signs]) => {
        const x0 = cx - noteW / 2;
        return `<rect x="${x0.toFixed(1)}" y="${noteY}" width="${noteW}" height="26" rx="5" fill="#fff" stroke="#c9d6de" stroke-width="1.5"/>` +
          txt(cx, noteY + 18, signs + " …", {anchor: "middle", size: 12.5, weight: 650, fill: INK});
      }).join("");
      s += boxes;
      s += arrow(lx, xc - adaW / 2 - 4, (narrow ? "page " : "arrives on her page ") + pages["1"], true) + arrow(rx, xc + adaW / 2 + 4, (narrow ? "page " : "arrives on her page ") + pages["12"], false);
      s += `<rect x="${(xc - adaW / 2).toFixed(1)}" y="${adaY}" width="${adaW}" height="40" rx="9" fill="#f4f8fa" stroke="#c9d6de" stroke-width="1.5"/>` +
        txt(xc, adaY + 17, "Ada · home 0", {anchor: "middle", size: 13, weight: 680, fill: INK}) + txt(xc, adaY + 32, narrow ? "compares the two lists" : "lays the two lists side by side", {anchor: "middle", size: 11.5});
      return frame(w, h, s, "A source sends one particle to Cleo at home 1 and its partner to Dan at home 12. Each laboratory has a dial with two positions and writes a list of plus and minus signs. Cleo’s list reaches Ada at home 0 on page " + pages["1"] + " and Dan’s on page " + pages["12"] + ".");
    });

    // Luck moves a count of about 1,000 rounds by about one point; the whisker is two of those.
    figure(fig("ruler"), w => {
      const narrow = w < 600, left = narrow ? 18 : 214, right = 46, top = 46, gap = narrow ? 46 : 34;
      const sd = 100 * Math.sqrt(.85 * .15 / 1024);
      const rows = [
        ...levels.map(n => ({
          label: n === 202 ? "Level 202 OPH Universe" : "Level " + n,
          sub: nice(runs[n].fits) + " of " + nice(runs[n].total) + " rounds",
          p: 100 * runs[n].fits / runs[n].total, e: 2 * sd, c: n === 202 ? PURPLE : TEAL
        })),
        {label: "Our universe · Delft 2015", sub: "245 rounds", p: 50 + 100 * 2.42 / 8, e: 100 * .20 / 8, c: EARTH},
        {label: "Our universe · Innsbruck 1998", sub: "", p: 50 + 100 * 2.73 / 8, e: 100 * .02 / 8, c: EARTH}];
      const bottom = top + gap * rows.length + (narrow ? 10 : 6), h = bottom + 44;
      const x = p => left + (w - left - right) * (p - 50) / 50;
      const ceiling = 50 + 100 * Math.SQRT2 / 4;
      let s = `<rect x="${x(50).toFixed(1)}" y="${top - 8}" width="${(x(75) - x(50)).toFixed(1)}" height="${bottom - top + 8}" fill="#eef1f4"/>`;
      s += txt((x(50) + x(75)) / 2, bottom - 6, narrow ? "answer sheets" : "within reach of answer sheets", {anchor: "middle", size: 11, fill: "#7b8c9a"});
      for (let p = 50; p <= 100; p += 10) s += seg(x(p), bottom, x(p), bottom + 5, {stroke: "#8ea1b1"}) + txt(x(p), bottom + 19, p + "%", {anchor: "middle", size: 11.5});
      s += seg(x(50), bottom, x(100), bottom, {stroke: "#8ea1b1"}) + txt((x(50) + x(100)) / 2, bottom + 38, "Share of rounds that fit the pattern", {anchor: "middle", size: 12, fill: INK});
      s += seg(x(75), top - 16, x(75), bottom, {stroke: INK, width: 2}) + txt(x(75) - 6, top - 22, narrow ? "sheets stop at 75%" : "answer sheets stop at 75%", {anchor: "end", size: 12, weight: 650, fill: INK});
      s += seg(x(ceiling), top - 16, x(ceiling), bottom, {stroke: PURPLE, width: 2, dash: "5 4"}) + txt(Math.min(x(ceiling) + 6, w - 2), top - (narrow ? 36 : 22), narrow ? "quantum mean ≤ 85.4%" : "the quantum mean ≤ 85.4%", {anchor: narrow ? "end" : "start", size: 12, weight: 650, fill: PURPLE});
      rows.forEach((row, i) => {
        const y = top + gap * i + (narrow ? 22 : 12);
        if (narrow) s += txt(left, y - 11, row.label + (row.sub ? " · " + row.sub : ""), {size: 11.5, fill: INK, halo: true});
        else s += txt(0, y + 1, row.label, {size: 12.5, weight: 650, fill: INK}) + (row.sub ? txt(0, y + 15, row.sub, {size: 11}) : "");
        s += seg(x(row.p - row.e), y, x(row.p + row.e), y, {stroke: row.c, width: 3, cap: true}) + dot(x(row.p), y, 6, row.c, {stroke: "#fff", width: 2});
        const clash = x(row.p + row.e) < x(ceiling) && x(row.p + row.e) + 52 > x(ceiling);
        s += txt(clash ? x(row.p - row.e) - 8 : x(row.p + row.e) + 8, y + 4, row.p.toFixed(1) + "%", {anchor: clash ? "end" : "start", size: 12, weight: 650, fill: row.c, halo: true});
      });
      return frame(w, h, s, "Share of rounds that fit the pattern. " + rows.map(row => row.label + " " + row.p.toFixed(1) + " percent").join(", ") + ". The long-run ceiling is 75 percent for local answer sheets and about 85.4 percent for quantum pairs.");
    });

    const coin = (label, c) => `<div><span>${label}</span><i class="kq-half"><s style="width:${(100 * c[0] / c[1]).toFixed(1)}%"></s></i><b>${pct(c[0], c[1])}</b><small>${c[0]} of ${c[1]} rounds</small></div>`;
    function sheetHtml() {
      const fit = [["Z", "tilt+", false], ["Z", "tilt-", false], ["X", "tilt+", false], ["X", "tilt-", true]].map(([a, b, differ]) => (sheet[a] === sheet[b]) !== differ);
      const n = fit.filter(Boolean).length;
      const flip = key => `<button type="button" class="kq-flip ${sheet[key] > 0 ? "plus" : "minus"}" data-kq-flip="${key}" aria-label="Answer if the dial is ${NAME[key]}: ${sheet[key] > 0 ? "plus" : "minus"}. Press to flip it.">${sheet[key] > 0 ? "+" : "−"}</button>`;
      const mark = (i, want) => `<td class="${fit[i] ? "ok" : "bad"}"><span>should be ${want}</span><b>${fit[i] ? "✓ fits" : "✗ misses"}</b></td>`;
      return `<p class="kf-p">The obvious explanation: at the source, each pair gets a hidden answer sheet with one answer for every dial position. Then nothing has to travel between the laboratories. Fill in a sheet. Press an answer to flip it, and try to make all four boxes fit.</p>
        <div class="kq-sheet">
          <div class="kq-card"><h5>Cleo’s particle answers</h5><label>if her dial is upright ${flip("Z")}</label><label>if her dial is slanted ${flip("X")}</label></div>
          <div class="kq-card"><h5>Dan’s particle answers</h5><label>if his dial is leaning right ${flip("tilt+")}</label><label>if his dial is leaning left ${flip("tilt-")}</label></div>
          <table class="kq-grid mini"><thead><tr><td></td><th scope="col">leaning right</th><th scope="col">leaning left</th></tr></thead><tbody>
            <tr><th scope="row">upright</th>${mark(0, "the same")}${mark(1, "the same")}</tr><tr><th scope="row">slanted</th>${mark(2, "the same")}${mark(3, "different")}</tr></tbody></table>
        </div>
        <p class="kq-score" aria-live="polite"><b>This sheet fits ${n} of the 4 boxes.</b> ${n === 3 ? "No sheet does better." : "One flip raises it to 3."}</p>
        <p class="kq-take">No sheet fits all four. The first three boxes force all four answers to be equal, and the fourth box wants two of them to differ. The coins pick each box equally often, so particles with answer sheets fit the pattern in at most 3 rounds out of 4. That is 75%. Mixing different sheets cannot beat the best one.</p>`;
    }
    function render() {
      const t = runs[level];
      host.querySelectorAll("[data-kq-level]").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.kqLevel) === level)));
      part("coins").innerHTML = `<p class="kf-p">Take one laboratory’s notebook and ignore the other. How often did it write +?</p>
        <div class="kq-coins">${coin("Cleo wrote + when Dan’s dial was leaning right", t.cleo.right)}${coin("Cleo wrote + when Dan’s dial was leaning left", t.cleo.left)}${coin("Dan wrote + when Cleo’s dial was upright", t.dan.upright)}${coin("Dan wrote + when Cleo’s dial was slanted", t.dan.slanted)}</div>
        <p class="kq-take">Half and half, whatever the other laboratory’s dial did. Dan cannot tell from his notebook what Cleo chose, and Cleo cannot tell what Dan chose. Nothing that happens in one laboratory shows up in the other. The few percent of scatter are the luck of about 500 coin flips.</p>`;
      const box = s => {
        const c = t.cells[s], differ = s === 3, k = differ ? c.n - c.same : c.same;
        return `<td class="${differ ? "diff" : "same"}"><b>${pct(k, c.n)}</b> ${differ ? "different answers" : "the same answer"}<i class="kq-meter"><s style="width:${(100 * k / c.n).toFixed(1)}%"></s></i><small>${k} of ${c.n} rounds · forecast ${IDEAL[s]}%</small></td>`;
      };
      part("grid").innerHTML = `<p class="kf-p">Lay the two lists side by side, round by round, and sort the rounds by the two dial positions.</p>
        <div class="kq-gridwrap"><table class="kq-grid"><thead><tr><td></td><th scope="col">Dan’s dial<br><b>leaning right</b></th><th scope="col">Dan’s dial<br><b>leaning left</b></th></tr></thead>
          <tbody><tr><th scope="row">Cleo’s dial<br><b>upright</b></th>${box(0)}${box(1)}</tr><tr><th scope="row">Cleo’s dial<br><b>slanted</b></th>${box(2)}${box(3)}</tr></tbody></table></div>
        <p class="kq-take">A pattern appears that neither notebook shows alone. The answers agree in three of the boxes and disagree in the fourth. A round <b>fits the pattern</b> when it does what its box says. The forecast comes from the square rule again. The closer the two dial directions are, the more often the answers agree. The dials are ${apart(0)}° apart in both top boxes, ${apart(2)}° apart in the bottom left box and ${apart(3)}° apart in the bottom right one.</p>`;
    }
    part("sheet").innerHTML = sheetHtml();
    host.addEventListener("click", e => {
      const pick = e.target.closest("[data-kq-level]"), flip = e.target.closest("[data-kq-flip]");
      if (pick) { level = Number(pick.dataset.kqLevel); render(); }
      if (flip) {
        const key = flip.dataset.kqFlip;
        sheet[key] = -sheet[key];
        part("sheet").innerHTML = sheetHtml();
        host.querySelector(`[data-kq-flip="${key}"]`).focus();
      }
    });
    render();
  }

  // ---- 3 · Three spooky words ---------------------------------------------------
  function words() {
    const host = $("kid-quantum-sum");
    if (!host) return;
    const row = (word, spooky, plain) => `<div class="kq-wrow" role="row"><h5 role="rowheader">${word}</h5><p role="cell">${spooky}</p><p role="cell">${plain}</p></div>`;
    host.innerHTML = `<h3 class="kid-h" id="q-words">Three spooky words in a universe of notebooks</h3>
      <div class="kq-words" role="table" aria-label="Three quantum words, told two ways">
        <div class="kq-wrow head" role="row"><span role="columnheader">The word</span><b role="columnheader">The spooky telling</b><b role="columnheader">The notebook telling</b></div>` +
      row("Collapse of the wave function", "A wave that fills space vanishes everywhere at once, the instant somebody looks.", "An observer reads a line and updates her own forecast. Everyone else keeps theirs until a note arrives.") +
      row("Entanglement", "Two particles stay mysteriously linked, however far apart they fly.", "One forecast about two future notes. It cannot be cut into two separate forecasts.") +
      row("Spooky action at a distance", "Measuring a particle here changes its partner over there, faster than light.", "A click writes a line here. Over there the odds stay as they were. The pattern appears where the two notebooks are compared.") +
      `</div>
      <p class="kf-p">The scientists on every holographic screen meet these effects with the same odds as our laboratories, because the rules for clicks are in the kit. Their physicists would argue about them for a century, as ours have. Most of the trouble comes from one picture: a room full of little things that carry their properties around with them. OPH starts from notebooks. A fact is a line that observers can compare, and a universe is the history they agree on. The workshop further down tries to take the odds out of the kit. In the <a href="#first-bell">five-home detector</a>, every home has a hand, a pointer that turns to the next neighbour after each payment, and the hands count the trials. A home that knows where the hands started can forecast a click that surprises a home with a shorter notebook. The kit still picks which gate goes first. Where chance comes in is what that workshop is trying to pin down.</p>
      <p class="kid-note">Read on at this level, starting with the spooky telling, told well: <a href="https://www.quantamagazine.org/how-bells-theorem-proved-spooky-action-at-a-distance-is-real-20210720/">How Bell’s theorem proved “spooky action at a distance” is real ↗</a> (Quanta Magazine) · <a href="https://www.youtube.com/watch?v=zcqZHYo7ONs">Bell’s theorem in 17 minutes ↗</a> (minutephysics, video) · <a href="https://www.youtube.com/watch?v=ZuvK-od647c">Entanglement in 9 minutes ↗</a> (Veritasium, video) · <a href="https://www.nobelprize.org/prizes/physics/2022/popular-information/">The 2022 Nobel Prize in plain words ↗</a> · <a href="#q-proofs">What OPH proves</a></p>`;
  }

  // ---- 4 · The counting game: let chance play ----------------------------------
  // index.html holds the game and face-turns.js moves the counter by hand. This
  // adds the rounds that chance plays: left, right and stop with equal chances.
  function counter() {
    const reading = $("walk-reading");
    if (!reading) return;
    const SPAN = 4, BATCH = 1000;
    reading.insertAdjacentHTML("afterend", `<div class="kq-auto">
      <p class="kq-auto-bar"><button type="button" id="walk-auto">Let chance play ${nice(BATCH)} rounds</button><button type="button" id="walk-auto-clear" hidden>Start the count again</button></p>
      <div class="kq-auto-hist" id="walk-auto-hist" hidden></div>
      <p id="walk-auto-out" aria-live="polite">Too slow by hand? Let your browser roll a fair three-sided die for every move: left, right or stop.</p>
      <p class="kq-auto-in">One thing is typed in: the die is fair. A die that stops half the time would give 78.9%.</p>
    </div>`);
    const out = $("walk-auto-out"), hist = $("walk-auto-hist"), clear = $("walk-auto-clear");
    const first = out.textContent;
    let rounds = 0, agree = 0, ends = new Array(2 * SPAN + 1).fill(0);
    const draw = () => {
      const top = Math.max(...ends, 1);
      hist.innerHTML = ends.map((n, i) => {
        const k = i - SPAN;
        const label = k === -SPAN ? "≤ −" + SPAN : k === SPAN ? "≥ " + SPAN : k < 0 ? "−" + -k : String(k);
        return `<div class="${k >= 0 ? "yes" : "no"}"><span>${(100 * n / rounds).toFixed(1)}%</span><i style="height:${Math.round(108 * n / top)}px"></i><b>${label}</b></div>`;
      }).join("");
      hist.setAttribute("role", "img");
      hist.setAttribute("aria-label", `Where the counter stopped in ${nice(rounds)} rounds. It stopped on zero in ${(100 * ends[SPAN] / rounds).toFixed(1)}% of them.`);
    };
    $("walk-auto").addEventListener("click", () => {
      let a = 0;
      for (let i = 0; i < BATCH; i++) {
        let t = 0;
        for (;;) {
          const die = Math.floor(3 * Math.random());
          if (die === 0) break;
          t += die === 1 ? -1 : 1;
        }
        if (t >= 0) a++;
        ends[Math.max(-SPAN, Math.min(SPAN, t)) + SPAN]++;
      }
      rounds += BATCH; agree += a;
      hist.hidden = false; clear.hidden = false;
      draw();
      out.innerHTML = `<b>${nice(a)} of ${nice(BATCH)}</b> rounds in this batch ended in agreement. All ${nice(rounds)} rounds so far: <b>${(100 * agree / rounds).toFixed(2)}%</b> agree. Counting every possible game gives 72.36%. A batch of ${nice(BATCH)} wobbles by a point or two, so keep pressing. The bars show where the counter stopped. Teal bars vote for agreement, grey bars against. Left and right balance, and the tall bar at zero tips the vote.`;
    });
    clear.addEventListener("click", () => {
      rounds = 0; agree = 0; ends = ends.map(() => 0);
      hist.hidden = true; clear.hidden = true; hist.innerHTML = "";
      out.textContent = first;
    });
  }

  collapse();
  pair();
  words();
  counter();
})();
