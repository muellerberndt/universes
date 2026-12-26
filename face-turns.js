(() => {
  const data = window.OPH_FACE_TURNS;
  const panel = document.getElementById("face-turns");
  if (!panel || !data) return;
  const mode = panel.querySelector("#face-mode");
  const input = panel.querySelector("#face-input");
  const letters = ["A", "B", "C"];
  const explanations = {
    bypass: "Their doors match every time. Each local notebook still looks perfectly fair.",
    merged: "Their doors match five times in nine. Grouping the two winding patterns leaves some of their old agreement.",
    full: "Their doors match one time in three. Even after the two phase readings are shared, each of the nine possible door pairs has equal odds."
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
