(() => {
  const panel = document.getElementById("two-arm-readout");
  const data = window.OPHTwoArmReadout;
  if (!panel || !data) return;
  const input = panel.querySelector("#arm-source");
  const number = new Intl.NumberFormat("en-US");
  function update() {
    for (const card of panel.querySelectorAll("[data-arm-level]")) {
      const trial = data.levels[card.dataset.armLevel][input.value];
      card.querySelector("[data-first]").textContent =
        "X back first in " + number.format(trial.xFirst) + " of " + number.format(trial.trials) + " races";
      const bar = card.querySelector("[data-arm-bar]");
      bar.value = trial.xFirst;
      const [x, y] = trial.transferCounts;
      const way = n => n + (n === 1 ? " payment" : " payments");
      card.querySelector("[data-trips]").textContent = "Way home: " + way(x) + " for the X reply, " + way(y) + " for the Y reply.";
      const side = value => value < 0 ? "earlier" : "later";
      const sum = Math.abs(trial.exactMean) < 0.0005 ? "a tie" : Math.abs(trial.exactMean).toFixed(3) + " marks " + side(trial.exactMean);
      card.querySelector("[data-clock]").textContent =
        "On Ada’s clock the X reply was back " + Math.abs(trial.mean).toFixed(3) + " marks " + side(trial.mean) +
        " than the Y reply on average. The sum for fair draws gives " + sum + ". An average of " + number.format(trial.trials) +
        " races lands within " + (1.96 * trial.se).toFixed(3) + " marks of that sum 19 times in 20.";
    }
  }
  input.addEventListener("change", update);
  update();
})();
