(() => {
  const workshop = document.querySelector("#counter-pull .dive-body");
  if (!workshop || document.getElementById("free-pair")) return;

  const exhibit = document.createElement("details");
  exhibit.id = "free-pair";
  exhibit.innerHTML = `
    <summary>Can one extra counter make two probes drift apart?</summary>
    <p class="kid-box"><b>Short answer.</b> In the two cases shown, yes. With one extra counter the gap between two probes grew by 64 or 128 marks, and without it the gap shrank by 64. We picked both cases after looking. Of 15 pairs that qualified, 2 behaved like this.</p>
    <p>Ada releases two extra counters from two homes. Each arrival turns a hand and sets off the next payment, so two trails of payments travel on their own. These trails are her probes. She times light trips between them on a mounted clock and gets the gap in marks. Then she repeats the run after one more counter has been dropped at home 19.</p>
    <div class="ring-grid">
      <section data-screen="4"><h4>Level 4 · full sphere</h4></section>
      <section data-screen="202"><h4>Level 202 OPH Universe · one patch</h4></section>
      <section class="clock-earth"><h4>Our universe · two floating cubes</h4>
        <p><strong>38 cm apart.</strong> A laser aboard LISA Pathfinder tracked the changing gap between two freely floating cubes. This is the kind of reading Ada would need to explain in metres and seconds.</p>
        <p><a href="https://www.esa.int/Science_Exploration/Space_Science/Test_cubes_floating_freely_inside_LISA_Pathfinder">See ESA’s two cubes ↗</a></p>
      </section>
    </div>
    <p><b>How the cases were chosen.</b> We tried 32 pairs of probes, each with and without the extra counter. In 15 pairs both runs passed our checks, and in 8 of those the extra counter changed the gap. Two showed the pattern here, the same start followed by opposite drifts. We picked them after seeing their first three readings. Both use starting arrangement A. On a Level 202 patch with two other starting arrangements, probes released from the same homes as at Level 4 read <strong>512, 512, 512</strong>, with or without the extra counter.</p>
    <details><summary>Can a rule from gravity predict the fourth reading?</summary>
      <p class="kid-box"><b>Short answer.</b> No. All four forecasts missed by more than the rounding of the clock.</p>
      <p>Ada tries one idea from gravity. Two bodies that fall freely side by side drift together or apart at a rate that grows in step with the gap between them. If the probes did that, the first three readings would fix the fourth. She wrote down all four forecasts before looking.</p>
      <div class="ring-grid" data-guesses></div>
      <p>The extra counter really did change a route. One home on the way made one more payment, and a trail ended somewhere else. Whether an observer could ever read such a change as gravity is open. The light ruler and the 128 marks allowed for each move came with the apparatus.</p>
    </details>
    <p><a href="data/free-pair.json">Open the dated readings and forecasts.</a></p>`;

  // These are the same first four entries stored in data/free-pair.json.
  const cases = [
    { level: "4", initial: 512, sham: [448, 448], source: [576, 640] },
    { level: "202", initial: 576, sham: [512, 448], source: [704, 704] },
  ];
  const guesses = exhibit.querySelector("[data-guesses]");
  for (const {level, initial, sham, source} of cases) {
    const card = exhibit.querySelector(`[data-screen="${level}"]`);
    const starting = document.createElement("p");
    starting.textContent = `The gap starts at ${initial} marks and is still ${initial} at the second reading.`;
    card.append(starting);
    const forecast = document.createElement("section");
    const heading = document.createElement("h4");
    heading.textContent = level === "4" ? "Level 4 · full sphere" : "Level 202 OPH Universe · one patch";
    forecast.append(heading);
    for (const [label, [third, fourth]] of [["No extra counter", sham], ["One extra counter", source]]) {
      const distance = document.createElement("p");
      const delta = third - initial;
      const mark = document.createElement("strong");
      mark.textContent = `${third} · ${Math.abs(delta)} ${delta < 0 ? "closer" : "farther"}`;
      distance.append(`${label} → `, mark);
      card.append(distance);
      const predicted = (third + initial) * third / initial - initial;
      const bet = document.createElement("p");
      bet.textContent = `${label} → forecast ${Number(predicted.toFixed(1))}, recorded ${fourth}.`;
      forecast.append(bet);
    }
    guesses.append(forecast);
  }
  workshop.append(exhibit);
})();
