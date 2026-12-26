(() => {
  const workshop = document.querySelector("#weigh-a-counter .dive-body");
  if (!workshop || document.getElementById("free-pair")) return;

  const exhibit = document.createElement("details");
  exhibit.id = "free-pair";
  exhibit.innerHTML = `
    <summary>Can one extra counter make two probes drift apart?</summary>
    <p>Ada releases two extra counters from separate homes. Each arrival sets off the next hand, so the two disturbances travel on their own. Ada times light trips on her clock to find how far apart their trails are. Then she repeats the experiment after dropping one counter at home 19.</p>
    <div class="ring-grid">
      <section data-screen="4"><h4>Level 4 · whole screen</h4></section>
      <section data-screen="202"><h4>Level 202 · local patch</h4></section>
      <section class="clock-earth"><h4>Our universe · two floating cubes</h4>
        <p><strong>38 cm apart.</strong> A laser aboard LISA Pathfinder tracked the changing gap between two freely floating cubes. This is the kind of reading Ada would need to explain in metres and seconds.</p>
        <p><a href="https://www.esa.int/Science_Exploration/Space_Science/Test_cubes_floating_freely_inside_LISA_Pathfinder">See ESA’s two cubes ↗</a></p>
      </section>
    </div>
    <p>Ada picked these examples after seeing the first three readings. She then tried the same release sites in other openings. On two Level 202 patches the sites from her Level 4 experiment gave <strong>512, 512, 512</strong> either way.</p>
    <details><summary>Predict the fourth reading</summary>
      <p>Ada tries one idea from gravity. Suppose nearby probes move along one straight line and each extra division between them adds the same amount of relative acceleration. The first three readings then predict the fourth. She writes down all four bets before looking.</p>
      <div class="ring-grid" data-guesses></div>
      <p>All four misses exceed the clock’s rounding error. The extra counter really did change a route. Ada still needs to show which changes an observer could identify as gravity. Her light ruler and the 128 clock divisions allowed for each move came with the apparatus.</p>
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
    starting.textContent = `The gap starts at ${initial} clock divisions and stays at ${initial} on the second reading.`;
    card.append(starting);
    const forecast = document.createElement("section");
    const heading = document.createElement("h4");
    heading.textContent = `Level ${level} · fourth reading`;
    forecast.append(heading);
    for (const [label, [third, fourth]] of [["No deposit", sham], ["One deposit", source]]) {
      const distance = document.createElement("p");
      const delta = third - initial;
      const mark = document.createElement("strong");
      mark.textContent = `${third} · ${Math.abs(delta)} ${delta < 0 ? "closer" : "farther"}`;
      distance.append(`${label} → `, mark);
      card.append(distance);
      const predicted = (third + initial) * third / initial - initial;
      const bet = document.createElement("p");
      bet.textContent = `${label} → predicted ${Number(predicted.toFixed(1))}, recorded ${fourth}.`;
      forecast.append(bet);
    }
    guesses.append(forecast);
  }
  workshop.append(exhibit);
})();
