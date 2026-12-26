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
        "X got back first in " + number.format(trial.xFirst) + " of " + number.format(trial.trials) + " races";
      const bar = card.querySelector("[data-arm-bar]");
      bar.value = trial.xFirst;
      const [x, y] = trial.transferCounts;
      card.querySelector("[data-trips]").textContent = "The X reply counted " + x + (x === 1 ? " onward payment" : " onward payments") + " and Y counted " + y + ".";
      const word = trial.mean < 0 ? "earlier" : "later";
      card.querySelector("[data-clock]").textContent =
        "On Ada’s clock, X came back " + Math.abs(trial.mean).toFixed(2) + " marks " + word +
        " on average (± " + trial.se.toFixed(2) + " standard error).";
    }
  }
  input.addEventListener("change", update);
  update();
})();
