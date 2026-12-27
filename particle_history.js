"use strict";

(() => {
  const view = document.getElementById("particle-spectrum-view");
  const data = window.OPH_PARTICLE_HISTORY;
  if (!view || !data) return;

  view.innerHTML = `
    <div class="campaign-input">
      <label for="particle-epoch">Observer's epoch</label><select id="particle-epoch"></select>
      <span>Fixed OPH triangle area</span>
    </div>
    <p id="particle-status" aria-live="polite"></p>
    <div class="our-universe"><span class="comparison-label">OUR UNIVERSE</span><p><span id="particle-earth-epoch"></span> The CMB is a radiation background. Its temperature alone does not specify conditions inside a prepared particle detector. <a href="https://arxiv.org/abs/0911.1955">CMB thermometry ↗</a> · <a href="https://arxiv.org/abs/1807.06209">Planck reconstruction ↗</a></p></div>
    <table><caption>Supplied effective detector responses</caption>
      <thead><tr><th>Sector</th><th>Preparation</th><th>Observer's conditional reading</th><th class="comparison-label">OUR UNIVERSE</th></tr></thead>
      <tbody id="particle-menu"></tbody></table>
    <p id="particle-lab"></p>
    <div class="our-universe"><span class="comparison-label">OUR UNIVERSE</span><p>CERN’s LHC has a circumference of about 27 km and cools its superconducting magnets to 1.9 K. These are measured laboratory dimensions and operating temperatures. A sphere level is a model choice. <a href="https://home.cern/science/accelerators/large-hadron-collider/">CERN accelerator and cryogenics ↗</a></p></div>
    <details id="particle-book" class="more"><summary>A late book at home 0 · three illustrative copies</summary>
      <p id="particle-book-route"></p>
      <table><thead><tr><th>Authored setting and tag</th><th>Ticket and exact response law</th><th>Copied reading</th><th class="comparison-label">OUR UNIVERSE</th></tr></thead>
      <tbody id="particle-copies"></tbody></table>
      <p>The renderer draws no new event when the selection changes. The saved examples use a seeded sampler
      with uniform integer tickets under the supplied law. The charge ticket chooses an electron or positron
      cartridge. For the hadronic ticket, the illustration grants two accepted channels, equal acceptance
      and a pointlike Born muon reference intensity. These assumptions give 2233/3233 for a hadronic tag and
      1000/3233 for a muon-pair tag. This separate follow-up adds nothing to the 83 survey readings.</p>
      <div class="our-universe"><span class="comparison-label">OUR UNIVERSE</span><p>CMS lets different analysts retrieve one collision by its run, luminosity section and event number. A saved OPH ticket, the transfer from page 1 to page 2 and the count of 83 survey readings belong to this simulation. Detector trials supply sample counts, charged tracks and background estimates. <a href="https://opendata.cern.ch/visualise/events/CMS">CMS public event records ↗</a></p></div>
    </details>
    <details class="more"><summary>How the gauge groups label these sectors</summary>
      <p class="kid-box"><b>Short answer.</b> Each particle carries one label for each of three force families, and its electric charge follows from two of them: Q = T₃ + Y.</p>
      <p>The assumed Standard Model uses SU(3) colour, SU(2) weak isospin and U(1) hypercharge.
      The broken-phase electric charge satisfies Q = T₃ + Y. The photon is the electromagnetic
      combination of the weak W³ and hypercharge B fields. Each generation uses the representations below.</p>
      <table><thead><tr><th>Field</th><th>SU(3) colour</th><th>SU(2) weak</th><th>Y</th><th class="comparison-label">OUR UNIVERSE · electric charge Q/e</th></tr></thead>
      <tbody id="particle-gauge-rows"></tbody></table>
      <div class="our-universe"><span class="comparison-label">OUR UNIVERSE</span><p>The final column applies Q = T₃ + Y to each multiplet. Gauge representations and the W³–B mixing description organize measurements. For example, LEP and SLD inferred sin²θ<sub>eff</sub><sup>lept</sup> = 0.23153 ± 0.00016 from Z-pole data. SLD also measured parity asymmetries using tagged charm and bottom final states and polarized beams. A detector records rates and directions; it does not read out a bare hypercharge or an isolated color triplet. <a href="https://arxiv.org/abs/hep-ex/0509008">LEP/SLD electroweak measurements ↗</a> · <a href="https://arxiv.org/abs/hep-ex/0410042">SLD quark response ↗</a> · <a href="https://pdg.lbl.gov/2024/reviews/rpp2024-rev-standard-model.pdf">PDG gauge conventions ↗</a></p></div>
      <div class="our-universe"><span class="comparison-label">OUR UNIVERSE · particle mass and lifetime references</span><p>The charged-lepton labels are electron, muon and tau. The three charged-lepton reference
      masses are approximately 0.511, 105.658 and 1776.93 MeV/c². The electron is stable on laboratory
      timescales. The muon and tau have mean proper lifetimes of 2.197 μs and 290.3 fs. This menu
      calibrates electron and muon charge responses. It stipulates no dedicated tau measurement.</p>
      <p>The reference quark flavors are u, d, s, c, b and t. In ordinary matter the observer compares
      color-singlet hadronic records. Quark mass estimates use specified conventions. For example, the
      2024 MS-bar u, d and s masses at 2 GeV are 2.16, 4.70 and 93.5 MeV. The inclusive channel
      neither weighs an isolated quark nor identifies its flavor. The tau, heavier quarks and
      further interaction channels belong to the supplied wider theory.</p>
      <p>These mass figures are external references. A way to measure rest energy using the native
      repair-law records remains open.</p>
      <p id="particle-sources"></p></div>
    </details>
    <details class="more"><summary>Calibration and persistence between epochs</summary>
      <p class="kid-box"><b>Short answer.</b> Each epoch gets a fresh preparation and the same detector rules, which we supplied. Nobody has followed one particle from one epoch to the next.</p>
      <ul id="particle-calibrations"></ul>
      <p>Every epoch has a fresh preparation and a local measurement address. We gave the
      detector the same rules at all three epochs, so it is only an assumption that a particle lasts from one epoch to the next.
      Following one particular photon or lepton from the emitting epoch to late reception
      would require successive detections that identify that same excitation. The menu assigns
      no ambient particle abundance or individual survival history.</p>
      <p>The table registers conditional response addresses. The separate late example shows a
      particular copy history under those responses.</p>
      <div class="our-universe"><span class="comparison-label">OUR UNIVERSE</span><p>ESPRESSO compared quasar absorption lines at redshift 1.1508 with laboratory standards, finding Δα/α = 1.3 ± 1.3 (statistical) ± 0.4 (systematic) parts per million. This checks one electromagnetic number in light that astronomers date to an earlier epoch. Uniform particle response throughout all three displayed epochs is a model input. <a href="https://www.aanda.org/articles/aa/pdf/2022/02/aa42257-21.pdf">ESPRESSO spectroscopy ↗</a></p></div>
      <a href="data/particle_history.js">Inspect the effective response dictionary ↗</a>
    </details>`;

  const epoch = document.getElementById("particle-epoch");
  for (const item of data.epochs) epoch.append(new Option(item.label, item.id));
  epoch.value = "late";
  const menu = document.getElementById("particle-menu");
  const calibrations = document.getElementById("particle-calibrations");
  const labels = { photon: "Photon", leptons: "Charged leptons", hadrons: "Quarks through hadrons" };
  const comparisons = {
    photon: ["Heralded photon counts follow Malus’ law. At 30°, the ideal aligned fraction is cos²(30°) = 0.75. A finite run measures its own counts and losses.", "Single-photon laboratory", "https://www.quantumlab.nat.fau.de/english/basis/index.html"],
    leptons: ["CMS infers the sign of charge from tracks in a magnetic field. Negative electrons and muons carry −e, their antiparticles +e. Particle identification needs additional detector information.", "CMS track and charge reconstruction", "https://cms.cern/news/enhancing-muon-compact-muon-solenoid"],
    hadrons: ["At 2.8 GeV BESIII measured R = 2.233 ± 0.008 (stat.) ± 0.055 (syst.). The central value calibrates this row. Its reported hadronic efficiency was 72.25%.", "BESIII Table II", "https://arxiv.org/pdf/2112.11728#page=7"]
  };
  const sampleComparisons = {
    photon: "A laboratory would match the herald to one output click and compare the aligned fraction across fresh trials. A single ticket has no measured frequency.",
    leptons: "A selected electron or positron leaves a signed track. The 50:50 cartridge mixture is a preparation choice, independent of its measured charge sign.",
    hadrons: "BESIII corrected event counts for luminosity, efficiency and backgrounds. The 2233/3233 split additionally assumes two equally accepted channels. It is not a measured event fraction."
  };

  function addRow(table, values) {
    const tr = document.createElement("tr");
    values.forEach((value, index) => {
      const cell = document.createElement(index === 0 ? "th" : "td");
      if (index === 0) cell.scope = "row";
      cell.dataset.column = table.closest("table").tHead.rows[0].cells[index].textContent;
      cell.textContent = value;
      tr.append(cell);
    });
    table.append(tr);
    return tr;
  }
  function addComparison(row, text, linkText, url) {
    const cell = document.createElement("td");
    cell.dataset.column = "OUR UNIVERSE";
    cell.append(text, " ");
    const link = document.createElement("a");
    link.textContent = linkText + " ↗";
    link.href = url;
    cell.append(link);
    row.append(cell);
  }
  for (const [name, response] of Object.entries(data.menu)) {
    const row = addRow(menu, [labels[name], response.preparation, response.response]);
    addComparison(row, ...comparisons[name]);
    const li = document.createElement("li");
    li.textContent = response.calibration;
    calibrations.append(li);
  }
  const gauge = document.getElementById("particle-gauge-rows");
  const componentCharges = ["ν: 0, ℓ: −1", "ℓ: −1", "up type: +2/3, down type: −1/3", "up type: +2/3", "down type: −1/3"];
  data.gauge.reps.forEach((values, i) => addRow(gauge, [...values, componentCharges[i]]));
  const sources = document.getElementById("particle-sources");
  data.sources.forEach(([name, url], i) => {
    if (i) sources.append(" · ");
    const link = document.createElement("a");
    link.href = url;
    link.textContent = name;
    sources.append(link);
  });

  let level = Number(window.ophTestedLevel) || 7;
  function render() {
    const row = data.rows.find(item => item.level === level && item.epoch === epoch.value && item.branch === "fixedCell");
    if (!row) return;
    const label = data.epochs.find(item => item.id === row.epoch).label;
    const temperature = Number(row.ambientK.toPrecision(4)).toLocaleString("en", {
      maximumSignificantDigits: 4, notation: row.ambientK > 1e6 ? "scientific" : "standard",
    });
    document.getElementById("particle-status").textContent =
      `Home 0 · Level ${level} · ${label}. We assume that the same Standard Model detector rules hold here too.`;
    const observedTemperature = 2.72548;
    const scale = data.epochs.find(item => item.id === row.epoch).scale;
    const terrestrialEpoch = row.epoch === "late"
      ? "Today’s combined microwave thermometry gives 2.72548 ± 0.00057 K."
      : "At this scale factor, standard cosmological cooling T = T₀/a gives " +
        Number((observedTemperature / scale).toPrecision(5)).toLocaleString("en") + " K from today’s measured mean. This earlier value is a reconstruction.";
    document.getElementById("particle-earth-epoch").textContent = terrestrialEpoch;
    document.getElementById("particle-lab").textContent = row.ordinaryLabFits
      ? `Could an ordinary lab fit? The macroscopic size and assigned ambient ${temperature} K allow the stipulated insulated laboratory in this comparison. Its construction by the repair law remains open.`
      : `Could an ordinary lab fit? On the vacuum map we fitted, this sphere’s radius is smaller than the kilometre-long apparatus. The same map gives a formal temperature of ${temperature} K, hotter than the point where the weak and electromagnetic forces merge. So nothing shows that a cold Earth-style detector could work here. The detector answers above hold only in the ideal description.`;
    const sample = data.lateSamples.find(item => item.level === level);
    const book = document.getElementById("particle-book");
    book.hidden = row.epoch !== "late";
    if (!book.hidden) {
      document.getElementById("particle-book-route").textContent =
        `Home ${sample.author} seals three example detector results on its page 1. They reach home 0 unchanged on page 2, across side ${sample.receiverSide} of its triangle. Page numbers count the swaps in home 0’s notebook. The effective detector outputs are supplied; the side-copy rule transports their exact contents.`;
      const copies = document.getElementById("particle-copies");
      copies.replaceChildren();
      sample.receiverCopies.forEach(record => {
        const line = addRow(copies, [
          record.setting + " · " + record.tag,
          `Ticket ${record.ticket} on 0…${record.ticketCount - 1}. Below ${record.firstIfBelow} gives ${record.outcomes[0]} (${record.firstProbability}); otherwise ${record.outcomes[1]} (${record.secondProbability}).`,
          record.observed,
        ]);
        const name = record.tag.split("/").at(-1);
        addComparison(line, sampleComparisons[name], comparisons[name][1], comparisons[name][2]);
      });
    }
  }
  epoch.addEventListener("change", render);
  window.addEventListener("oph:level", event => {
    level = Number(event.detail.level);
    render();
  });
  render();
})();
