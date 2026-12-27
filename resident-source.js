"use strict";

(() => {
  const exhibit = document.getElementById("retained-payment");
  if (!exhibit) return;

  const svgNS = "http://www.w3.org/2000/svg";
  function element(name, attrs, content) {
    const node = document.createElementNS(svgNS, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function frame(text) {
    const svg = element("svg", { viewBox: "0 0 320 105", role: "img", "aria-label": text });
    svg.append(element("title", {}, text));
    return svg;
  }

  function spectrum(mount, pilot, radius) {
    const svg = frame(mount.peaks.length + " peaks in the full search. " +
      mount.redCandidates.length + " red candidates. The chart covers zero to 0.10 cycles per direct payment.");
    const x = (frequency) => 12 + 290 * frequency / 0.1;
    const base = 71;
    const left = x(pilot * (1 - radius));
    const right = x(pilot * (1 + radius));
    svg.append(element("rect", {x: left, y: 18, width: right - left, height: base - 18, class: "rs-band"}),
      element("text", {x: (left + right) / 2, y: 12, "text-anchor": "middle", class: "rs-red-text"}, "Red window"),
      element("line", {x1: x(0), x2: x(0.1), y1: base, y2: base, class: "rs-axis"}));
    for (const peak of mount.peaks.filter((p) => p.frequency <= 0.1)) {
      const red = Math.abs(peak.frequency / pilot - 1) <= radius;
      const line = element("line", {x1: x(peak.frequency), x2: x(peak.frequency),
        y1: base, y2: base - 50 * peak.amplitude / 0.5, class: red ? "rs-peak rs-red" : "rs-peak"});
      line.append(element("title", {}, peak.frequency.toFixed(6) + " cycles per direct payment"));
      svg.append(line);
    }
    svg.append(element("text", {x: x(0), y: 90, class: "rs-label"}, "0"),
      element("text", {x: x(0.1), y: 90, "text-anchor": "end", class: "rs-label"}, "0.10 cycles / payment"));
    return svg;
  }

  function earthPlot(data) {
    const pixels = data.betaPixels;
    const start = pixels[0][0];
    const end = pixels.at(-1)[0];
    const fluxes = pixels.map((pixel) => pixel[1]);
    const low = Math.min(...fluxes), high = Math.max(...fluxes);
    const x = (angstrom) => 12 + 290 * (angstrom - start) / (end - start);
    const y = (flux) => 75 - 54 * (flux - low) / (high - low);
    const svg = frame(pixels.length + " measured brightness samples spanning the Hβ peak. The lamp forecast falls close to the centre.");
    const forecast = x(data.forecastHbetaAngstrom);
    svg.append(element("line", {x1: forecast, x2: forecast, y1: 17, y2: 80, class: "rs-forecast"}),
      element("line", {x1: x(start), x2: x(end), y1: 80, y2: 80, class: "rs-axis"}),
      element("text", {x: forecast, y: 12, "text-anchor": "middle", class: "rs-red-text"}, "Lamp forecast"));
    for (const [wave, flux] of pixels) {
      const dot = element("circle", {cx: x(wave), cy: y(flux), r: 2.25, class: "rs-pixel"});
      dot.append(element("title", {}, (wave / 10).toFixed(3) + " nm"));
      svg.append(dot);
    }
    for (const [wave, anchor] of [[start, "start"], [end, "end"]]) {
      svg.append(element("text", {x: x(wave), y: 97, "text-anchor": anchor, class: "rs-label"}, (wave / 10).toFixed(1) + " nm"));
    }
    return svg;
  }

  async function load() {
    const response = await fetch("data/resident-source.json");
    if (!response.ok) throw new Error("Resident-source data unavailable");
    const data = await response.json();
    const select = document.getElementById("resident-wiring");
    const verdict = document.getElementById("resident-verdict");
    const render = () => {
      const crossed = select.value === "crossed";
      for (const [arm, id] of [["fillable", "resident-filled"], ["alreadyFull", "resident-full"]]) {
        const card = document.getElementById(id);
        const record = data.runs["202/" + arm].exposures[select.value];
        const level4 = data.runs["4/" + arm].exposures[select.value];
        if (level4.spectrum !== record.spectrum) throw new Error("The two tested screens differ");
        const peaks = data.spectra[record.spectrum];
        card.querySelector(".resident-chart").replaceChildren(spectrum(peaks, data.redPilotCyclesPerDirect, data.redWindowRelativeHalfWidth));
        const number = document.createElement("b");
        number.textContent = peaks.peaks.length;
        const description = peaks.redCandidates.length ? " peaks in all · one red line" : " slow peaks in all · no red line";
        card.querySelector(".resident-result").replaceChildren(number, description);
      }
      verdict.textContent = crossed
        ? "Now the red line appears on the other side. Both notebooks still show exactly the same payments at the same times as before. We swapped which record drives the electric field."
        : "The lamp turns the extra retained counter into an attractive field. That connection is part of the apparatus. Bea sees the red line only when the field is on.";
    };
    render();
    select.addEventListener("change", render);
    exhibit.querySelector(".resident-control").hidden = false;
    document.getElementById("resident-earth-chart").replaceChildren(earthPlot(data.earth));
  }

  load().catch(() => {
    document.getElementById("resident-verdict").textContent += " The interactive charts could not load. The recorded totals above are for the calibrated connection.";
  });
})();
