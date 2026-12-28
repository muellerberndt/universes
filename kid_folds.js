// One idea in view at a time. Long side stories close into boxes with a
// question for a title, and every puzzle page gets a short list of the words
// it uses. Nothing is removed: a link to anything inside a box opens the box.
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  // The first element matching the selector whose text contains the words.
  const T = (selector, words) => () => [...document.querySelectorAll(selector)].find(e => e.textContent.includes(words)) || null;
  const find = how => typeof how === "function" ? how() : document.querySelector(how);

  // [first element, where to stop, title, hide the block's own heading, short answer]
  // Where to stop: 1 = only that element, 0 = up to the end of its parent, otherwise the element to stop before.
  const PLAN = [
    // Age & size
    [T("#kid-weigh h3", "weigh a universe"), T("#kid-weigh h3", "fit real galaxy maps"), "", true],
    [T("#kid-weigh h3", "fit real galaxy maps"), 0, "", true],
    ["#match-test", 1, "", true],
    // Sky
    [T("#kid-sky-thermo h4", "How far has the old light been stretched"), 0, "", true],
    ["#sky-lesson", 1, "", true],
    ["#kid-sky-tests", 1, "Does the old light pass three harder tests?", true],
    // Expansion
    [T("#growth > header.brief > p", "For these surveys we supplied"), 1, "Where does the growth curve come from?", false],
    [T("#kid-ruler h3", "Way 1"), T("#kid-ruler aside.kid-box", "blurry ruler"), "How do scientists measure the sound ruler?", false],
    [() => { const b = document.querySelector("#kid-ruler > div > .kid-board-wrap"); return b && b.parentElement; }, 1, "How long is the sound ruler in each universe?", false],
    [T("#kid-bubble h3", "a test of the scientists"), T("#kid-bubble h3", "round or egg"), "Could the scientists spot an egg-shaped ring?", true],
    [T("#kid-bubble h3", "The same size on the sky"), "#kid-gap", "Do the rings look the same size as ours?", false],
    [T("#kid-slice h3", "Could they have guessed"), "#kid-forecast", "Could they have guessed before looking past the edge?", true],
    [() => { const b = document.querySelector("#kid-slice > div > .kid-board-wrap"); return b && b.parentElement; }, 1, "What did each universe find behind the edge?", false],
    // Gravity
    [T("#gravity-visual > header.brief > p", "In our universe the clue is a galaxy"), T("#gravity-visual > header.brief > p", "On each holographic screen four beacons"), "How do scientists on Earth spot the missing pull?", false],
    ["#gravity-gap-note", 1, "Where do the bars in this table come from?", false],
    [() => { const t = $("budget-title"); return t && t.previousElementSibling; }, () => { const n = $("budget-note"); return n && n.nextElementSibling; }, "", true],
    [T("#gravity-origin h3", "From a holographic screen to a room"), () => document.querySelector("#gravity-origin > details"), "", true],
    // Which is ours?
    [T("#kid-score > h2", "Level 202 beside Earth"), 0, "How does Level 202 look beside Earth with our textbook matter share?", true],
    // Quantum clicks
    [T("#qubit-reader > p.kf-p", "Is the square a brute fact"), "#q-collapse", "Is the square rule just a brute fact of nature?", false],
    ["#q-order", "#kid-between", "", true],
    ["#kid-between", 1, "Does the same test work on a simpler bench?", true],
    ["#q-sizes", () => { const c = $("jq-comparison"); return c && c.nextElementSibling; }, "", true],
    // Spooky pairs
    [T("#kid-pair > p.kid-note", "The set-up"), 0, "What does the lab set up, and what do the homes do?", false],
    // Two slits
    [T("#kid-slits > aside.kid-box", "What is drawn here"), 1, "What did we type in to draw this plate?", true],
    ["#kid-slit-later", 1, "", true],
    [T("#kid-slit-less > p.kf-p", "Let every home do this"), "#squares-from-yes-no", "What happens when every home does this?", false]
  ];

  const HEAD = "h2,h3,h4";
  function wrap([startHow, untilHow, title, hide, answer]) {
    const first = find(startHow);
    if (!first || first.closest(".kfold")) return false;
    let stop = null;
    if (untilHow === 1) stop = first.nextSibling;
    else if (untilHow !== 0) {
      stop = find(untilHow);
      if (stop && stop.parentNode !== first.parentNode) stop = stop.closest(".kfold");
      // The page has another shape than expected: leave it as it is.
      if (!stop || stop.parentNode !== first.parentNode) return false;
      if (!(first.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
    }
    const heading = first.matches(HEAD) ? first : first.querySelector(HEAD);
    const label = title || (heading ? heading.textContent.trim() : "");
    if (!label) return false;
    const box = document.createElement("details");
    box.className = "dive kfold";
    const summary = document.createElement("summary");
    summary.textContent = label;
    const body = document.createElement("div");
    body.className = "dive-body";
    box.append(summary, body);
    first.parentNode.insertBefore(box, first);
    for (let node = first; node && node !== stop;) { const next = node.nextSibling; body.appendChild(node); node = next; }
    if (hide && heading) heading.classList.add("kfold-dup");
    if (answer) body.insertAdjacentHTML("afterbegin", `<p class="kid-box"><b>Short answer.</b> ${answer}</p>`);
    return true;
  }

  // ---------- The words of each page ----------
  const W = {
    box: ["The box", "What Ada believes she lives in: a ready-made space and time that would be there even if nothing happened in them. Our textbooks call it spacetime."],
    screen: ["Holographic screen", "The ball of triangles on which a universe is recorded."],
    home: ["Home", "One triangle of the holographic screen. A tiny machine in it keeps a notebook and a clock."],
    page: ["Page", "A notebook after one more swap of notes with the three neighbours. A note travels one home per page."],
    tick: ["Tick", "One step of a home’s own clock. No clock counts for everybody."],
    kit: ["Lab kit", "The clocks, rulers, light and detectors of a scientist’s laboratory, built to the same standards as ours. Like the cells and the repair law, the kit is one of the premises of every universe on this site."],
    baby: ["Baby universe", "A holographic screen of Level 4 to 8, small enough for a computer to run in full."],
    l202: ["Level 202", "The size of holographic screen that fits our own universe. No computer can run it, so we follow a small part of it."],
    curve: ["Growth curve", "A rule that says how far apart things are at each reading of a clock."],
    horizon: ["Horizon", "The edge of what Ada can see, worked out with her model. No instrument reads it."],
    companion: ["Companion", "The home next to Ada’s. It holds the stopwatch and sends her its readings."],
    errbar: ["Error bar", "How unsure a measurement is. A miss of one or two error bars is ordinary luck."],
    desi: ["DESI", "A telescope in Arizona that maps millions of galaxies in our universe."],
    planck: ["Planck satellite", "A space telescope that measured the microwave glow of our sky."],
    counter: ["Counter and payment", "A counter is a token that a home holds. Handing one to a neighbour is a payment."],
    beacon: ["Beacon", "A home that sends a light signal back, like a mirror. Ada times the echo."],
    ruler: ["Sound ruler", "A length that scientists think early sound waves left in the spacing of galaxies."],
    spot: ["Spot", "A slightly warmer or cooler region of the sky’s glow. The charts sort the spots by size."],
    kelvin: ["K (kelvin)", "Degrees above the coldest possible temperature. The glow of our sky has 2.725 K."],
    forecast: ["Forecast", "The odds that Ada writes down for the next click."],
    hv: ["H and V", "The two answers of a light filter: the light swings side to side (H) or up and down (V)."],
    arrow: ["Arrow", "A drawing of a forecast. The square of its shadow on a line gives the odds."],
    square: ["Square rule", "The odds of a click are the square of an arrow’s length. Physicists call it the Born rule."],
    turn: ["Dial", "The knob that sets which way a filter is turned."],
    sheet: ["Answer sheet", "A list that fixes in advance what a particle answers at every dial position."],
    mark: ["Mark", "A small memory beside the slits that records which slit was used."],
    exposure: ["Exposure", "Everything a detector recorded while it was switched on."],
    positron: ["Positron", "The electron’s twin with a plus charge. It is antimatter."],
    digits: ["Dial", "A display with a fixed number of digits. More digits give a sharper reading."],
    ohm: ["Ohm", "The unit for how strongly something resists an electric current."],
    receipt: ["Receipt", "The arrival of one counter at a home. A home can count its receipts as a clock."],
    echo: ["Echo", "A signal sent to another home and back. Half the trip time gives a distance."],
    unit: ["Clock unit", "One step of the clocks on this small ball. It has no link to seconds."],
    note: ["Note", "One yes-or-no fact written down on the holographic screen. Scientists call it a bit of information."],
    curved: ["Curved space", "Space where the rules of flat drawings fail. The rim around a region comes out shorter or longer than on a flat sheet."],
    einstein: ["Einstein’s equation", "The law of gravity that Albert Einstein found in 1915. It says how energy bends space and time."],
    proof: ["Proof assistant", "A computer program that checks a mathematical proof step by step and accepts no gaps. Lean is one."],
    dark: ["Dark energy", "The energy that empty space seems to have. It makes the growth of distances speed up. In OPH its size is set by the number of triangles."],
    ladder: ["Distance ladder", "Distances measured step by step: geometry for nearby stars, then pulsating stars, then exploding stars in far galaxies."],
    tilt: ["Tilt", "How the strength of the earliest ripples changes from large sizes to small ones. A tilt of exactly 1 means no change."],
    stamp: ["Stamped forecast", "A forecast whose fingerprint went into the Bitcoin blockchain before the data that decide it were published."]
  };
  const WORDS = {
    history: ["box", "home", "tick", "kit", "baby", "l202", "curve", "horizon", "companion"],
    "dark-matter": ["box", "home", "kit", "baby", "l202", "curve", "companion", "counter", "errbar"],
    gravity: ["box", "screen", "note", "curved", "einstein", "proof", "home", "baby", "l202"],
    prove: ["box", "l202", "errbar", "dark", "desi", "planck", "ladder", "tilt", "stamp"],
    sky: ["box", "home", "kit", "baby", "l202", "spot", "kelvin", "planck", "errbar"],
    growth: ["box", "home", "kit", "baby", "l202", "curve", "beacon", "ruler", "desi", "errbar"],
    hilbert: ["box", "home", "page", "kit", "forecast", "hv", "arrow", "square"],
    pairs: ["box", "home", "page", "kit", "turn", "sheet"],
    quantum: ["box", "home", "kit", "baby", "arrow", "square", "mark"],
    particles: ["box", "home", "page", "kit", "counter", "exposure", "positron"],
    constants: ["box", "home", "kit", "baby", "l202", "digits", "ohm"],
    bulk: ["box", "home", "page", "tick", "kit", "counter", "receipt"],
    laboratory: ["home", "page", "kit", "echo", "unit"]
  };
  function words() {
    Object.entries(WORDS).forEach(([id, keys]) => {
      const panel = $(id);
      if (!panel || panel.querySelector(".kw-words")) return;
      const strip = panel.querySelector(".kst-thread");
      const header = panel.querySelector("header.brief");
      const after = strip || (header && (header.querySelector(".kid-box") || header.querySelector("h2")));
      if (!after) return;
      const names = keys.slice(0, 3).map(k => W[k][0].toLowerCase().replace("the box", "the box")).join(", ");
      after.insertAdjacentHTML("afterend",
        `<details class="kid-box kq-quick kw-words" id="words-${id}"><summary><b>Stuck on a word?</b><span>${names} and ${keys.length - 3} more, in one line each</span></summary>
          <dl>${keys.map(k => `<div><dt>${W[k][0]}</dt><dd>${W[k][1]}</dd></div>`).join("")}</dl>
          <p><a href="#kid-words">The full word list →</a></p></details>`);
    });
  }

  let waiting = false;
  function run() {
    waiting = false;
    let changed = false;
    PLAN.forEach(job => { try { if (wrap(job)) changed = true; } catch (error) { console.warn("kid_folds", error); } });
    words();
    // A link that points into a box we have just closed: open it again.
    const target = location.hash.length > 1 && $(decodeURIComponent(location.hash.slice(1)));
    if (changed && target && target.closest(".kfold:not([open])")) window.dispatchEvent(new Event("hashchange"));
  }
  const soon = () => { if (!waiting) { waiting = true; setTimeout(run, 350); } };
  run();
  window.addEventListener("load", soon);
  window.addEventListener("oph:tab", soon);
  const main = document.querySelector("main");
  if (main && "MutationObserver" in window) new MutationObserver(soon).observe(main, {childList: true, subtree: true});
})();
