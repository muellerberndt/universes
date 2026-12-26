"use strict";
(() => {
  const data = window.OPH_PAIR_COMPARISON;
  const byId = id => document.getElementById(id);
  if (!data || !byId("paired-notebooks")) return;
  const earth = data.earth;
  const menus = ["Read paths", "Mix 1", "Mix 2", "Mix 3"];
  const rules = [
    ["the exits match", "Ada is one door behind Bea"],
    ["the exits match", "Ada is one door ahead of Bea"],
    ["Ada is one door behind Bea", "the exits match"],
    ["the exits match", "Ada is one door behind Bea"]
  ];
  function fraction(value) {
    const [n, d="1"] = value.split("/");
    return Number(n) / Number(d);
  }
  function bar(p, err) {
    return '<td><b>' + (100*p).toFixed(2) + '%</b><span class="pair-track"><i style="width:' +
      (100*p) + '%"></i></span>' + (err ? '<small>± ' + (100*err).toFixed(2) + ' points</small>' : '') + '</td>';
  }
  function chip() {
    const ctx = Number(byId("pair-context").value);
    const mode = byId("pair-model").value;
    const noisy = mode === "calibrated";
    const plotted = mode === "plotted";
    const convention = byId("pair-orientation").value;
    byId("pair-chart-convention").hidden = !plotted;
    const reference = mode === "reference";
    byId("pair-rule").textContent = "The first rule counts pairs where " + rules[ctx][0] +
      ". The second counts pairs where " + rules[ctx][1] + ". Door C wraps around to A.";
    let rows = "";
    for (const [n, label] of [["4","Level 4"],["202","Level 202 patch"]]) {
      const record = earth.screens[n]["7"];
      const offsets = [[0,2],[0,1],[2,0],[0,2]][ctx];
      const target = data.referenceChannel.levels[n][ctx].offsetTargets;
      const chipSource = window.OPH_CHIP_SOURCE.screens[n][convention];
      const pp = plotted ? chipSource.readings.slice(2*ctx,2*ctx+2).map(v=>v[0]) : reference ? offsets.map(i => fraction(target[i])) : noisy ? record.calibratedReadings.slice(ctx*2,ctx*2+2) : record.beforeNoise.map(fraction);
      rows += '<tr><th scope="row">' + label + '</th>' + pp.map(v=>bar(v)).join("") + '</tr>';
    }
    rows += '<tr><th scope="row">Our universe</th>' + earth.readings.slice(ctx*2,ctx*2+2)
      .map(([p,e])=>bar(p/10000,e/10000)).join("") + '</tr>';
    byId("pair-readings").innerHTML = rows;
    const screen = earth.screens["4"]["7"];
    const score = reference ? fraction(data.referenceChannel.total) : noisy ? screen.calibratedScore : fraction(screen.native);
    if (plotted) {
      const book = window.OPH_CHIP_SOURCE.screens["4"][convention];
      const diff = 100*book.difference22Minus11[0];
      byId("pair-verdict").textContent = "With this reading of the source plot, the predicted score is " + book.score[0].toFixed(4) +
        ". The lab reported 2.7307 ± 0.0142. The predicted change in matching exits from 1·1 to 2·2 is " +
        (diff >= 0 ? "+" : "−") + Math.abs(diff).toFixed(2) + " percentage points. Earth’s chip recorded +3.47.";
      return;
    }
    if (reference) {
      const altered = 100*fraction(data.referenceChannel.levels["4"][ctx].changeFraction);
      byId("pair-verdict").textContent = "Here we supplied the answers. Compared with the simple noise model, the reporting rule changes " +
        altered.toFixed(2) + "% of the pairs at this setting. It reproduces all eight printed readings and the chip’s score of " +
        score.toFixed(4) + ". Switch models to see what the screen can predict on its own with the installed apparatus.";
      return;
    }
    byId("pair-verdict").textContent = "Add the four first-rule shares and subtract the four second-rule shares. " +
      "The screens give " + score.toFixed(4) + (noisy ? " ± " + screen.calibratedScoreSE.toFixed(4) + " from the preparation calibration" : " with clean counters") +
      ". The chip gives " + earth.reportedBell[0] + " ± " + earth.reportedBell[1] + ".";
  }
  function grid(book, level) {
    const n = book.counts.flat().reduce((a,b)=>a+b,0);
    const names = ["A","B","C"];
    const rgb = level === "4" ? "32,121,111" : "115,89,166";
    let s = '<table class="pair-grid" aria-label="Paired exits"><thead><tr><th scope="col">↘</th>' +
      names.map(x=>'<th scope="col">'+x+'</th>').join("") + '</tr></thead><tbody>';
    for (const [j,row] of book.counts.entries()) {
      s += '<tr><th scope="row">'+names[j]+'</th>' + row.map(v=>'<td style="background:rgba('+rgb+','+
        (v ? (0.12 + 0.83*v/n) : 0.03)+')">'+(v ? (100*v/n).toFixed(1)+'%' : '0%')+'</td>').join("") + '</tr>';
    }
    s += '</tbody></table>';
    if (book.first.length) {
      const [[a,b], t] = book.first[0];
      s += "<small>One recorded run rang "+names[a]+" / "+names[b]+" on visit "+t+".</small>";
    }
    return s;
  }
  function pairs() {
    const source = byId("pair-source").value;
    const i = 4*Number(byId("pair-ada").value) + Number(byId("pair-bea").value);
    for (const n of ["4","202"]) {
      byId("pair-grid"+n).innerHTML = grid(data.screens[n].panels[source][i],n);
    }
    byId("pair-inference").textContent = {
      signed:"Across all sixteen pairs of questions, even the best matching answer sheets can cover only seven ninths of these records. Ada alone still sees each door one third of the time.",
      coherent:"Give the two envelopes the same four independently chosen door labels. Asking the same question gives the same door. Different questions give independent doors. These envelopes explain all sixteen tables.",
      marked:"A label follows each path to a separate counter. The two observers can now explain every table with local answer sheets.",
      signedMarked:"Once each path carries its label through the counter, turning one path makes no difference to these tables. Compare with the unlabelled source."
    }[source];
  }
  for (const id of ["pair-ada","pair-bea"]) {
    for (const [i,name] of menus.entries()) byId(id).add(new Option(name,i));
    byId(id).value = id==="pair-ada" ? "1" : "3";
  }
  for (const id of ["pair-context","pair-model","pair-orientation"]) byId(id).addEventListener("change",chip);
  for (const id of ["pair-source","pair-ada","pair-bea"]) byId(id).addEventListener("change",pairs);
  chip(); pairs();
})();
