(() => {
  const panel = document.getElementById("stock-survey");
  const receipt = window.OPHStockSurvey;
  if (!panel || !receipt) return;
  const selector = panel.querySelector("#stock-layout");
  const fmt = n => n.toLocaleString("en-US");

  function compare() {
    const record = receipt.layouts[selector.value];
    for (const level of ["4", "5"]) {
      const card = panel.querySelector('[data-stock-level="' + level + '"]');
      const row = record[level];
      card.querySelector("[data-stock-count]").textContent =
        fmt(row.echoBooks.Ada.ownCount) + " homes · both observers agreed";
      card.querySelector(".stock-track i").style.width =
        (100 * row.echoBooks.Ada.ownCount / record["5"].echoBooks.Ada.ownCount) + "%";
      card.querySelector("[data-stock-ack]").textContent =
        "Ada got Bea’s confirmation on her own incoming payment " + fmt(row.echoAgreementCredit) + ".";
      card.querySelector("[data-stock-corners]").textContent =
        "Starting with exactly " + fmt(row.exactStock) + " counters, the separate traveller survey counted " +
        fmt(row.corners) + " sky junctions.";
    }
    const patch = record["202"];
    const where = patch.releaseEnd === "vacancy" ? "filled an empty home" : "left the chart";
    panel.querySelector("[data-stock-boundary]").textContent =
      "In the larger-heap experiment, " + fmt(patch.echoLeftChart) + " counters crossed the edge. With exactly " +
      fmt(patch.exactStock) + " counters, the traveller returned " + (patch.releaseReturns === 1 ? "once" : fmt(patch.releaseReturns) + " times") +
      " and then " + where + ". Ada never got the all-clear.";
    panel.querySelector("#stock-restart").textContent =
      "On Level 4 the observers also counted their starting supply. When Ada’s own pile reached " +
      fmt(record["4"].restart.requiredLocalStock) + " on her incoming payment " + fmt(record["4"].restart.AdaCredit) + ", she knew every other home held one. She released one traveller and both observers counted the same " +
      fmt(record["4"].resurveyCorners) + " junctions again.";
    panel.querySelector("#stock-piles").textContent = selector.value === "one" ?
      "Both experiments started with one pile. Changing the size of the screen changed the answer even with the same large pile." :
      "The larger-heap experiment started with " + record["4"].echoPiles + " piles. The traveller survey started with " +
      record["4"].exactPiles + ". The larger-heap experiment also changed the initial hands and who paid next. Both observers still found the same totals.";
  }
  selector.addEventListener("change", compare);
  compare();
})();
