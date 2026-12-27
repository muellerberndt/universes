(() => {
  const root = document.getElementById("photon-result");
  const experiment = window.OPH_PHOTON_CARRIER;
  if (!root || !experiment) return;

  const append = (parent, element, text) => {
    const child = document.createElement(element);
    child.textContent = text;
    parent.append(child);
    return child;
  };
  function comparison(text, links) {
    const card = append(root, "div", "");
    card.className = "our-universe";
    append(card, "span", "OUR UNIVERSE").className = "comparison-label";
    const p = append(card, "p", text);
    for (const [title, url] of links) {
      p.append(" ");
      append(p, "a", title + " ↗").href = url;
    }
  }
  const title = append(root, "h4", "Two source choices on the selected Level 0 side path");
  title.id = "photon-bench-title";
  const label = append(root, "label", "Source bit ");
  const bit = append(label, "select", "");
  for (const value of [0,1]) {
    const option = append(bit, "option", String(value));
    option.value = value;
  }
  const outcomes = append(root, "ul", "");
  outcomes.setAttribute("aria-labelledby", title.id);
  function showBit() {
    outcomes.replaceChildren();
    for (const path of experiment.optical) {
      const bin = path.receivedBins.find(b => b.inputBit === Number(bit.value));
      append(outcomes, "li", "Home " + path.source + " emits at frequency " + bin.emitted +
        ". Home " + path.receiver + " measures " + bin.received + " and decodes " + bin.decodedBit +
        " on page " + path.editionPair[1] + ". Its confirmation reaches the emitter on page " +
        path.confirmationsAtSource + ".");
    }
  }
  bit.addEventListener("change", showBit);
  showBit();
  comparison("NASA’s Psyche spacecraft sent encoded near-infrared laser light to Palomar. The video signal took 101 seconds to reach Earth at 267 megabits per second. This is a measured source-to-receiver message. The two frequency bins and the page numbers above belong to the OPH bench alone. Laboratory spectroscopists calibrate identified lines against measured wavelengths and level differences.", [
    ["NASA optical communications", "https://www.nasa.gov/directorates/stmd/tech-demo-missions-program/deep-space-optical-communications-dsoc/nasas-tech-demo-streams-first-video-from-deep-space-via-laser/"],
    ["NIST Atomic Spectra Database", "https://www.nist.gov/pml/atomic-spectra-database"]
  ]);
  const path = experiment.optical[0];
  append(root, "p", "The calibrated repeat polarizer agrees with the first sign with probability " +
    path.repeatProbability + ". Dephasing leaves the frequency bit and its arrival intact while reducing " +
    "repeat agreement to " + path.dephasedRepeatProbability + ".");
  comparison("Heralded-photon experiments compare counts in the two ports of a polarization splitter as the analyzer turns. The aligned-port probability follows cos²θ for an ideal linear input. A fully randomized polarization in that basis gives equal expected counts. These are conditional probabilities; the experiment measures detection losses and background separately.", [
    ["FAU single-photon polarization experiment", "https://www.quantumlab.nat.fau.de/english/basis/index.html"]
  ]);
  const echoTitle = append(root, "h4", "");
  const measured = append(root, "p", "");
  comparison("NIST compared two optical clocks across a 4 km free-space link, testing two-way reciprocity to below 225 attoseconds. Forward and return readings can reveal a timing asymmetry concealed in the round-trip sum. The 3/250 pilot cycles and the equal-and-opposite delay are this simulator’s settings.", [
    ["NIST two-way clock transfer", "https://www.nist.gov/publications/femtosecond-synchronization-optical-clocks-over-free-space-links"]
  ]);
  const bound = append(root, "p", "");
  comparison("Rotating two perpendicular optical cavities constrained directional variation in the speed of light at about 10⁻¹⁷. Its observable is a change in resonance frequency with orientation. There is no measured counterpart for the six routed reports or the 105 pair classifications. Independent rulers and clocks would distinguish charts that agree only on the order of the pages.", [
    ["Rotating optical resonators", "https://arxiv.org/abs/1002.1284"]
  ]);
  function selectLevel(level) {
    echoTitle.textContent = "Two-way light travel at Level " + level;
    const echo = experiment.heldOutOptics[level];
    const fan = experiment.frontiers[level];
    if (!echo || !fan) {
      measured.textContent = "Independent late-echo receipts for this photon comparison cover Levels 4 through 8.";
      bound.textContent = "";
      return;
    }
    const [sender, mirror] = echo.endpoints;
    measured.textContent = "Homes " + sender + " and " + mirror + " use an earlier reciprocal echo to predict " +
      echo.halfRoundTripPhase + " pilot cycles per leg. On the withheld echo they measure " +
      echo.heldOutForwardPhase + " outward and " + echo.heldOutBackwardPhase + " inward. Moving " +
      echo.controlShift + " of a cycle from one leg to the other leaves the round trip unchanged " +
      "but puts each leg outside the " + echo.discrepancyBudget + "-cycle allowance, so the one-way readings catch the shift.";
    bound.textContent = "On the same level, " + fan.firstReports.length +
      " first reports go from one neighbour of home 0 to another, through home 0. They arrive on page " +
      fan.firstReports[0].firstEdition + ". On the tested map all " + fan.timelikeInConstructedChart +
      " travel slower than light. A report of a detection can arrive after the light that produced it.";
    const rival = fan.sameOrderDifferentNullPairs;
    if (rival) {
      bound.textContent += " Shortening its chart distances by 1% preserves all " + rival.pairs +
        " native order comparisons while turning all " + rival.before.null + " null pairs timelike.";
    }
  }
  window.addEventListener("oph:level", e => selectLevel(Number(e.detail.level)));
  selectLevel(window.ophTestedLevel || 7);
})();
