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
        "Bea’s confirmation reached Ada on her receipt " + fmt(row.echoAgreementCredit) + ".";
      card.querySelector("[data-stock-corners]").textContent =
        "With exactly " + fmt(row.exactStock) + " counters, the traveller’s survey counted " +
        fmt(row.corners) + " corners, the number that the building rule fixes.";
    }
    const patch = record["202"];
    const where = patch.releaseEnd === "vacancy" ? "filled an empty home" : "walked off the patch";
    panel.querySelector("[data-stock-boundary]").textContent =
      "The patch has an edge, and counters walk off it. Of the big heap, " + fmt(patch.echoLeftChart) + " did, which leaves the " +
      fmt(patch.exactStock) + " that the patch can hold. A home at the edge waits for a report from outside that never comes, so no count can finish here. With exactly " +
      fmt(patch.exactStock) + " counters, " + fmt(patch.exactLeftChart) + " had already walked off when the traveller set out. It came home " + (patch.releaseReturns === 1 ? "once" : fmt(patch.releaseReturns) + " times") +
      " and then " + where + ".";
    panel.querySelector("#stock-restart").textContent =
      "On Level 4 Ada then stopped paying and let her pile grow. A heap of 32,768 on a sphere of 5,120 homes leaves her " +
      fmt(record["4"].restart.requiredLocalStock) + " when every other home holds exactly one. Her pile reached that number on her receipt " + fmt(record["4"].restart.AdaCredit) + ". She let one traveller go, and the survey counted the same " +
      fmt(record["4"].resurveyCorners) + " corners again.";
    panel.querySelector("#stock-piles").textContent = selector.value === "one" ?
      "Both experiments started from one heap at Ada’s home. The same heap of 32,768 gave 5,120 on one sphere and 20,480 on the other, so the answer comes from the sphere and not from the heap." :
      "The big heap started as " + record["4"].echoPiles + " piles and the exact supply as " +
      record["4"].exactPiles + ". The big-heap run also changed the starting hands and who pays next. The totals did not change, and they could not: the count is the same for every order of payments.";
  }
  selector.addEventListener("change", compare);
  compare();
})();
