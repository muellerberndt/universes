"use strict";

(() => {
  const lab = document.getElementById("shared-clue");
  const band = window.OPH_LATE_LEVELS.byLevel[7].thermal;
  const book = window.OPH_LATE_LEVELS.byLevel[7];
  const observed = band.reserved.occupationCode * book.calibration.occupationQuantum;
  const steps = [
    ["Catch one colour of sky light.", "Home " + band.reserved.home + " points a light meter at a band the astronomer has saved for a test. The meter reads " + observed.toFixed(9) + " on its light scale, about seven thousandths. It writes the band, its own clock reading and the instrument’s address on one note."],
    ["Keep the address on the note.", "Each home swaps its last notebook page with three neighbours and keeps one copy of each original. At edition " + band.heldAccessEdition + ", home 0 can read home " + band.reserved.home + "’s band " + band.reserved.band + " result. The page number tells us which notes have arrived. Two copies still count as one observation."],
    ["Did the astronomer guess right?", "At edition " + band.forecastEdition + ", home 0 already had its own sky reading in band " + band.training.band + ". From that glow it predicted " + band.fit.predictedOccupation.toFixed(7) + " for the other band. The later meter reads " + observed.toFixed(7) + " when rounded the same way. The sky model passed this check. A new colour of light could still surprise it."],
  ];
  const buttons=Array.from(lab.querySelectorAll("[data-clue-step]"));
  function show(i) {
    lab.querySelector(".clue-stage").dataset.step=String(i);
    for(const b of buttons)b.setAttribute("aria-pressed", String(Number(b.dataset.clueStep)===i));
    document.getElementById("clue-title").textContent=steps[i][0];
    document.getElementById("clue-copy").textContent=steps[i][1];
  }
  buttons.forEach((button,i)=>button.addEventListener("click",()=>show(i)));
  show(0);
})();
