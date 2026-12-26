"use strict";

(() => {
  const lab = document.getElementById("laboratory");
  if (!lab) return;
  const el = id => document.getElementById(id);
  const textOf = (id, selector) => (selector ? el(id)?.querySelector(selector) : el(id))?.textContent.trim() || "";
  const selected = id => el(id)?.selectedOptions[0]?.textContent || "";
  const links = {
    lunar: ["APOLLO laser-ranging observations", "https://doi.org/10.1088/1538-3873/aceb2f"],
    ranging: ["APOLLO millimetre precision", "https://doi.org/10.1086/526428"],
    formation: ["NASA four-spacecraft formation", "https://www.nasa.gov/missions/mms/nasas-mms-achieves-closest-ever-flying-formation/"],
    grace: ["GRACE Follow-On phase measurements", "https://arxiv.org/abs/1907.00104"],
    polarimeter: ["Single-photon polarimetry", "https://arxiv.org/abs/quant-ph/0511053"],
    fringe: ["Single-photon fringe measurement", "https://doi.org/10.1209/0295-5075/1/4/004"],
    line: ["PKS 1830−211 line measurements", "https://arxiv.org/abs/1212.5625"],
    planck: ["Planck cosmological parameters", "https://arxiv.org/abs/1807.06209"],
    desi: ["DESI DR1 distance measurements, Table 1", "https://arxiv.org/html/2404.03002v3#S2.T1"],
    fall: ["LISA Pathfinder free-fall measurements", "https://ntrs.nasa.gov/citations/20170003535"],
    cold: ["Rubidium velocity measurements", "https://doi.org/10.1126/science.269.5221.198"],
    stress: ["NIST radiation-pressure measurements", "https://www.nist.gov/programs-projects/photoforce-project"],
    lep: ["LEP and SLD pole measurements", "https://arxiv.org/abs/hep-ex/0509008"],
  };

  // Insert a comparison beside the existing display. Watch only that display's
  // inputs or readouts, so refreshing the comparison cannot trigger itself.
  function compare(anchor, id, observe, read) {
    const target = lab.querySelector(anchor);
    if (!target) return;
    const aside = document.createElement("aside");
    aside.className = "our-universe";
    aside.id = "lab-universe-" + id;
    const label = document.createElement("p");
    label.className = "comparison-label";
    label.textContent = "OUR UNIVERSE";
    const body = document.createElement("p");
    aside.append(label, body);
    target.after(aside);
    let last = "";
    function refresh() {
      const [message, refs = []] = read();
      const key = message + refs.join();
      if (key === last) return;
      last = key;
      body.replaceChildren(document.createTextNode(message));
      refs.forEach((name, i) => {
        body.append(i ? " · " : " ");
        const a = document.createElement("a");
        [a.textContent, a.href] = links[name];
        body.append(a);
      });
    }
    for (const node of observe.map(el).filter(Boolean)) {
      new MutationObserver(refresh).observe(node, {childList: true, subtree: true, attributes: true});
      node.addEventListener("change", refresh);
      node.addEventListener("input", refresh);
    }
    refresh();
  }

  compare(".viewer .scene-foot", "screen", ["scene-title", "coverage-strip", "coverage-label"], () => {
    if (!el("coverage-strip").hidden) {
      return ["Coloured homes and edition counts measure how this fixed graph republishes dossiers. Earth-based instruments record source IDs, local times and arrivals. No surveyed sky or laboratory reports a physical count of these 1,280 homes, side repairs or editions."];
    }
    if (textOf("scene-title").includes("Recovered")) {
      return ["The rotating reconstruction and replay show model coordinates and the route of an identified echo. MMS uses spacecraft navigation to locate four actual vertices; in 2016 their reported separation was about 7.2 km. The screen has no measured mapping to those spacecraft or to metres.", ["formation"]];
    }
    return ["This triangulation visualizes 1,280 simulation homes. No astronomical catalogue reports these sites or their three neighbours. Homes, camera angle, highlighted endpoints and publication editions have no physical counterpart established here."];
  });

  compare("#readings", "observer", ["readings", "home-title"], () => {
    const tab = lab.querySelector("[data-tab][aria-pressed=true]")?.dataset.tab;
    if (tab === "field") return [
      "The PKS 1830−211 absorber's measured z = 0.88582 gives a frequency ratio νreceived/νrest = 0.53027. A photon polarimeter also reconstructs polarization from analyzer counts. Those observations use different sources; neither measures the particular sign pair or packet address selected here.",
      ["line", "polarimeter"]];
    if (tab === "gravity") return [
      "Planck inferred H₀ = 67.4 ± 0.5 km/s/Mpc under flat ΛCDM. LISA Pathfinder measured relative-acceleration noise of 5.2 ± 0.1 fm s⁻²/√Hz at 0.7–20 mHz. A noise spectrum, a cosmological expansion rate and the bench's de Sitter tidal eigenvalue are distinct readings. The bench needs a clock-to-seconds calibration to compare H; its Ricci scalar also depends on the assumed matter history.",
      ["planck", "fall"]];
    const pulse = selected("echo-select");
    return [
      (pulse ? pulse + ". " : "") + "APOLLO records photon send and return times about 2.5 seconds apart and has demonstrated 1 mm one-way range precision. Its lunar reflector is passive. This sphere adds a programmed dwell and reports its range, fit residual and four clock stamps in uncalibrated bench units. A pulse ID or receipt edition carries no measured time in seconds.",
      ["lunar", "ranging"]];
  });

  compare("#hilbert-readout", "hilbert", ["hilbert-readout", "hilbert-controls", "gram-figure"], () => {
    const stage = textOf("hilbert-controls", "[aria-pressed=true]");
    if (stage.includes("Gram")) return [
      "Real photon polarimetry compares analyzer counts for identically prepared states. Ling and colleagues reconstructed pure polarization states with 99.9% mean fidelity. This is an ensemble-state comparison; the experiment did not report the selected complex Gram entry for the sphere's four preparations.", ["polarimeter"]];
    if (stage.includes("Span")) return [
      "Single-photon polarimeters reconstruct Stokes coordinates in a two-level polarization description. A measured mean reconstruction fidelity of 99.9% concerns that apparatus. The sphere's exact rank, null combinations and amplitude table refer to its four declared preparations and have no experimental error bars.", ["polarimeter"]];
    if (stage.includes("Test")) return [
      "A triggered single-photon interferometer achieved fringe visibility above 98%. Visibility compares maximum and minimum count rates while scanning phase. Testing these two reserved bright counts would require this particular input pair, phase setting, exposure and acceptance on a real interferometer.", ["fringe"]];
    return ["In a triggered single-photon Mach–Zehnder experiment, varying the optical path produced fringe visibility above 98%. Its brightness counts fluctuate across exposures. The zero- and quarter-phase bars here are counts for the selected pair on the finite ticket apparatus. The published visibility supplies a comparison of phase sensitivity; it is a different statistic from a fixed-arm bright fraction.", ["fringe"]];
  });

  compare("#volume-edges", "volume", ["volume-readout", "edges"], () => [
    "Sphere epoch " + textOf("epoch-label") + ". MMS located four spacecraft about 7.2 km apart in 2016. Their six separations constrain a volume in km³. Maneuvers change it. In cosmology the observed absorber redshift 0.88582 implies V(late)/V(then) = 6.707 for an unchanged comoving region under FLRW. The sphere uses its own six measured edges and epochs.", ["formation", "line"]]);

  compare("#optical-result", "pilot", ["optical-result"], () => [
    selected("optical-campaign") + ". GRACE Follow-On tracked laser phase between spacecraft roughly 220 km apart, with range noise around 1 nm/√Hz above 100 mHz. Its apparatus measured biased range changes and required instrumental calibration. It supplies no absolute one-way range for the sphere's held-out peer, gain error, or 50-versus-48-cycle control.", ["grace"]]);

  compare("#phase-result", "phase", ["phase-result"], () => [
    selected("phase-campaign") + ". Polarimeters calibrate optical elements and count real analyzer outputs. One single-photon experiment obtained 99.9% mean fidelity for pure-state reconstruction. The displayed coefficient pair, count forecast and drifting-dial contrast refer to a registered sphere dial; its finite batch and publication pages have no matching experimental sample.", ["polarimeter"]]);

  compare("#bulk-tide", "bulk", ["bulk-forecast", "bulk-tide"], () => [
    selected("bulk-choice") + ". DESI measures transverse and radial clustering lengths in units of the sound horizon; at z = 0.510 it found D_M/r_d = 13.62 ± 0.25 and D_H/r_d = 20.98 ± 0.61. The table below compares these observations with two cosmologies. The echo, cubic clock-length volumes and coasting residual here refer to a different four-beacon test. LISA Pathfinder measures the independent free-fall observable of differential acceleration.", ["desi", "fall"]]);

  compare("#joint-forecast", "joint", ["joint-forecast"], () => [
    "Measured spectral redshifts constrain ratios of photon frequencies. Laboratory polarimeters use joint setting-and-count records. Neither cited experiment implements the sphere's programmable echo hold conditioned on the sign of that same photon. The number of enumerated policies, indexed 250-ticket batches and exact sign–time pairings are protocol statistics; a matched experimental run would need individual time tags and fresh exposures.", ["line", "polarimeter"]]);

  compare("#source-reading", "stress", ["source-reading"], () => {
    const option = selected("source-kind");
    if (option === "Radiation") return [
      "NIST measures laser momentum transfer to a mirror with a force balance and has covered optical powers of 1–140 kW. The sphere's isotropic ensemble gives P/u = 1/3 in its assumed kinetic description. The pressure of a directed laboratory beam depends on its flux and reflecting surface. A matching density and ten-component stress test would require the same angular source and SI calibration.", ["stress"]];
    return [(option.includes("rest") ? "Cold preparation. " : "Moving preparation. ") +
      "Near 170 nK, an experiment on rubidium-87 observed a narrow zero-centred velocity component and a broad thermal component. Such measured velocities distinguish cold from moving matter. The quoted sphere energy density, pressure, wall impulses and relative gravitational acceleration are for its prepared six packets. This experiment used different matter and measured no matching stress tensor or source-induced tide.", ["cold"]];
  });
  compare("#source-clock", "clock", ["source-clock"], () => [
    "Planck's flat-ΛCDM expansion-rate estimate uses physical time and length. It supplies no timed observation of this pilot's successive 1.08 crossings, interval uncertainty or the clock-10 four-beacon volume. Translating those bench quantities requires a unit calibration, a matched source and a physical epoch. A targeted field comparison exists in the next panel.", ["planck"]]);

  compare("#source-history > details", "weak", [], () => {
    const b = window.OPH_SOURCE_JOINT.muonBenchmark;
    return [`The LEP corrected muon forward–backward pole asymmetry is ${b.lepObserved.toFixed(4)} ± ${b.lepError.toFixed(4)}. The independent SLD-input forecast is ${b.predicted.toFixed(5)} ± ${b.forecastError.toFixed(5)}, about ${b.differenceInStandardErrors.toFixed(2)} combined standard errors away. These are dimensionless angular asymmetries. The selectable source's photon, delay and adaptive request are separate supplied bench operations.`, ["lep"]];
  });

  const table = el("physical-distances").closest("table");
  const physical = window.OPH_PHYSICAL.geometry.rows;
  if (table && physical && table.rows[0].cells.length === 3) {
    const titles = ["D_M/r_d measured", "D_H/r_d measured", "Correlation"];
    for (const label of titles) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = label;
      table.rows[0].append(th);
    }
    physical.forEach((row, i) => {
      for (const value of [row.transverse.toFixed(2) + " ± " + row.transverse_error.toFixed(2),
        row.radial.toFixed(2) + " ± " + row.radial_error.toFixed(2), row.correlation.toFixed(3)]) {
        table.rows[i + 1].insertCell().textContent = value;
      }
    });
    const scroll = document.createElement("div");
    scroll.className = "table-scroll";
    table.before(scroll);
    scroll.append(table);
    table.caption.textContent = "DESI DR1 measurements alongside the dust-plus-Λ and vacuum residuals (standard errors)";
  }
  compare("#joint-history > .physical-results", "external", [], () => [
    "The reactor oscillation amplitudes and the five DESI rows above are physical measurements. Each geometric residual compares the measured transverse and radial distances at that redshift, including their correlation. They test cosmological continuations; they are independent of the selected sphere home and its echo address.", ["desi"]]);
})();
