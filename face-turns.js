(() => {
  const data = window.OPH_FACE_TURNS;
  const panel = document.getElementById("face-turns");
  if (!panel || !data) return;
  const mode = panel.querySelector("#face-mode");
  const input = panel.querySelector("#face-input");
  const letters = ["A", "B", "C"];
  const explanations = {
    bypass: "Their doors match every time: the two triangles copy each other. Each notebook alone still looks perfectly fair.",
    merged: "Their doors match five times in nine. Grouping the two winding patterns leaves some of their old agreement.",
    full: "Their doors match one time in three, which is plain luck. Even after both readings are shared, all nine door pairs are equally likely. This needs the ideal door detector."
  };
  function showPairs() {
    const body = panel.querySelector("#face-pairs tbody");
    body.replaceChildren();
    for (const [i, values] of data.tables[mode.value].entries()) {
      const row = body.insertRow();
      const heading = document.createElement("th");
      heading.scope = "row";
      heading.textContent = letters[i];
      row.append(heading);
      for (const value of values) {
        const cell = row.insertCell();
        const [a, b = 1] = value.split("/").map(Number);
        cell.textContent = value;
        cell.style.backgroundColor = "rgba(0, 116, 108, " + (0.03 + 1.6 * a / b) + ")";
      }
    }
    panel.querySelector("#face-verdict").textContent = explanations[mode.value];
  }
  function showEarth() {
    const display = panel.querySelector("#face-earth");
    display.replaceChildren();
    const i = Number(input.value) - 1;
    for (const [j, raw] of data.earth.perThousand[i].entries()) {
      const row = document.createElement("p");
      const bar = document.createElement("meter");
      bar.min = 0;
      bar.max = 100;
      bar.value = raw / 10;
      bar.setAttribute("aria-label", "Output " + (j + 1) + " percentage");
      row.append("Output " + (j + 1) + " ", bar, " ", (raw / 10).toFixed(1) + " ± " +
        (data.earth.errorsPerThousand[i][j] / 10).toFixed(1) + "%");
      display.append(row);
    }
  }
  mode.addEventListener("change", showPairs);
  input.addEventListener("change", showEarth);
  const test = data.earth.twoPhoton;
  const interval = test.referenceInterval.map(value => (100 * value).toFixed(2) + "%");
  panel.querySelector("#face-forecast").textContent = "The one-photon calibration allows an average dip of about " +
    interval.join(" to ") + " if the photons match perfectly, the chip mixes three modes without internal loss, and the ports have their own fixed efficiencies. This range allows each reported splitting ratio to move by its printed uncertainty.";
  const showReading = ([value, error]) => (value / 100).toFixed(2) + " ± " + (error / 100).toFixed(2) + "%";
  panel.querySelector("#face-measurement").textContent = "In the laboratory the dip was " + showReading(test.readings.same) +
    " with photons from one source and " + showReading(test.readings.different) + " with photons from two sources.";
  const unseal = panel.querySelector("#face-unseal");
  unseal.addEventListener("click", () => {
    const result = panel.querySelector("#face-two");
    result.hidden = !result.hidden;
    unseal.setAttribute("aria-expanded", String(!result.hidden));
    unseal.textContent = result.hidden ? "Try predicting two photons" : "Close the two-photon comparison";
  });
  showPairs();
  showEarth();
})();

(() => {
  const display = document.getElementById("face-four");
  if (!display) return;
  const buttons = Array.from(display.querySelectorAll(".face-bead button"));
  const names = ["row", "column", "rising diagonal", "falling diagonal"];
  function place(selected) {
    const row = Number(selected.dataset.row);
    const col = Number(selected.dataset.col);
    const hits = [row === 1, col === 1, row + col === 2, row === col];
    const found = names.filter((name, index) => hits[index]);
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button === selected));
      button.textContent = button === selected ? "●" : "·";
    }
    display.querySelector("#face-lines").textContent = found.length === 4
      ? "All four lines catch the bead at the centre. It will be found every time."
      : "The " + found[0] + " catches the bead. Its chance of being found is 25%.";
  }
  for (const button of buttons) button.addEventListener("click", () => place(button));
  place(buttons[0]);
})();

(() => {
  const moves = document.getElementById("walk-steps");
  if (!moves) return;
  const reading = document.getElementById("walk-reading");
  let tally = 0;
  let stopped = false;
  moves.addEventListener("click", event => {
    const action = event.target.closest("button")?.dataset.walk;
    if (!action) return;
    if (action === "reset") {
      stopped = false;
      tally = 0;
    } else if (action === "stop") {
      stopped = true;
    } else {
      tally += action === "left" ? -1 : 1;
    }
    for (const button of moves.querySelectorAll("button")) button.disabled = stopped && button.dataset.walk !== "reset";
    reading.textContent = "Counter at " + tally + "." + (stopped ? (tally >= 0 ? " The two signs agree." : " The two signs disagree.") : "");
  });
})();
