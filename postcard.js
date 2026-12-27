"use strict";

(() => {
  const host = document.getElementById("cosmic-postcard");
  const data = window.OPH_POSTCARD;
  host.innerHTML = `<header><h3 id="postcard-heading">Wish you were here. Bring a smaller ruler.</h3>
    <p>Four beacons mark the corners of the astronomer’s survey. Make a postcard with its longest edge ten centimetres across. Then print it again using the scale of a real NASA space map.</p></header>
    <div class="postcard-controls"><label>Observing book <select id="postcard-level"></select></label>
    <label>Which survey? <select id="postcard-epoch"><option>First</option><option>Middle</option><option selected>Late</option></select></label>
    <button type="button" id="postcard-play" aria-pressed="false">Play the three surveys</button></div>
    <div class="postcard-pair"><figure><div class="postcard-paper"><div class="postcard-address" id="postcard-address"></div>
    <canvas id="postcard-oph" role="img"></canvas></div><figcaption id="postcard-oph-label"></figcaption></figure>
    <figure><div class="postcard-paper earth-card"><div class="postcard-address">OUR UNIVERSE · Earth orbit</div>
    <canvas id="postcard-earth" role="img"></canvas></div><figcaption id="postcard-earth-label"></figcaption></figure></div>
    <div class="postcard-print"><div role="group" aria-label="Choose the print scale"><button type="button" data-paper="own">Fit each map to its card</button><button type="button" data-paper="earth">Print both at NASA scale</button></div>
    <p id="postcard-result" aria-live="polite" aria-atomic="true"></p></div>
    <details><summary>Whose ruler did the printer use?</summary><p class="kid-box"><b>Short answer.</b> Ours. The echo times are Ada’s readings. Turning them into metres uses the triangle size and the flat space we supplied, and a different ruler would print a different size.</p><p id="postcard-evidence"></p>
    <p>NASA’s MMS mission supplies one real snapshot. The four positions share a time and coordinate system. Subtract one spacecraft’s position from the other three to get the three edges that determine the volume. Both maps rotate their longest edge to face you. <a href="https://www.nasa.gov/missions/mms/nasas-mms-achieves-closest-ever-flying-formation/">Meet the MMS spacecraft</a></p><p id="postcard-sources">Positions in kilometres · </p></details>`;
  const level = host.querySelector("#postcard-level");
  const epoch = host.querySelector("#postcard-epoch");
  const play = host.querySelector("#postcard-play");
  const choices = Array.from(host.querySelectorAll("[data-paper]"));
  const earth = data.earth;
  const paper = data.paperEdgeM;
  let scale = "own";
  let timer = null;

  for (const n of Object.keys(data.levels)) level.add(new Option(n === "202" ? "Level 202 OPH Universe" : "Level " + n, n));
  level.value = "7";
  earth.sources.forEach((url, i) => {
    const link = document.createElement("a");
    link.href = url;
    link.textContent = earth.homes[i];
    if (i) host.querySelector("#postcard-sources").append(" · ");
    host.querySelector("#postcard-sources").append(link);
  });
  function power(n, digits = 3) {
    const [m, exp] = n.toExponential(digits - 1).split("e");
    return m + " × 10<sup>" + Number(exp).toString().replace("-", "−") + "</sup>";
  }
  function drawMap(canvas, model, printedRatio, labels, ink) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    const width = rect.width, height = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    const unit = Math.min(width * 0.71, height * 1.02);
    const rulerWidth = unit / 2;
    ctx.font = "12px system-ui";
    ctx.textAlign = "center";
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    const rulerX = (width - rulerWidth) / 2;
    ctx.beginPath();
    ctx.moveTo(rulerX, height - 21);
    ctx.lineTo(rulerX + rulerWidth, height - 21);
    for (let i = 0; i <= 5; i++) {
      const x = rulerX + i * rulerWidth / 5;
      ctx.moveTo(x, height - 21);
      ctx.lineTo(x, height - 21 - (i % 5 ? 3 : 6));
    }
    ctx.stroke();
    ctx.fillText("5 cm on the printed card", width / 2, height - 5);
    const printedWidth = unit * printedRatio;
    if (printedWidth < 1 || printedWidth > width * 4) {
      let message;
      if (printedWidth < 1) {
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeRect(width / 2 - 12, height * .42 - 12, 24, 24);
        ctx.restore();
        message = "All four corners land inside one pixel.";
      } else {
        ctx.fillText("←", width * .11, height * .40);
        ctx.fillText("→", width * .89, height * .40);
        message = "The longest edge runs off both sides.";
      }
      ctx.fillText(message, width / 2, height * .68);
      canvas.setAttribute("aria-label", message + " The scale bar marks five printed centimetres.");
      return;
    }
    const px = model.xy.map(([x, y]) => [x * printedWidth, -y * printedWidth]);
    const centre = [0, 1].map(axis => (Math.min(...px.map(p => p[axis])) + Math.max(...px.map(p => p[axis]))) / 2);
    const points = px.map(([x,y])=>[width / 2 + x - centre[0], (height - 30) / 2 + y - centre[1]]);
    ctx.beginPath();
    for (const [a, b] of [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]]) {
      ctx.moveTo(...points[a]);
      ctx.lineTo(...points[b]);
    }
    ctx.stroke();
    ctx.font = "bold 12px system-ui";
    points.forEach(([x,y], i) => {
      ctx.beginPath();
      ctx.arc(x,y,4,0,Math.PI*2);
      ctx.fill();
      const dy = y < (height-30)/2 ? -9 : 16;
      ctx.fillText(labels[i], x, y + dy);
    });
    const ends = model.ends.map(i=>labels[i]).join(" and ");
    canvas.setAttribute("aria-label", "Four corners joined by six reconstructed edges. The longest edge joins " + ends + ".");
  }
  function paint() {
    const row = data.levels[level.value][epoch.selectedIndex];
    const ratio = row.edgeM / earth.edgeM;
    const printerRatio = scale === "own" ? 1 : ratio;
    choices.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.paper === scale)));
    host.querySelector("#postcard-address").textContent = `Level ${level.value} · ${epoch.value} survey`;
    drawMap(host.querySelector("#postcard-oph"), row, printerRatio, row.homes.map(h => "H" + h), "#135861");
    drawMap(host.querySelector("#postcard-earth"), earth, 1, earth.homes, "#65432e");
    host.querySelector("#postcard-oph-label").innerHTML = `Longest edge <b>${power(row.edgeM)} m</b><br>Space between the four beacons <b>${power(row.volumeM3)} m³</b>`;
    host.querySelector("#postcard-earth-label").innerHTML = `Longest edge <b>${(earth.edgeM/1000).toFixed(2)} km</b><br>Space between four spacecraft <b>${(earth.volumeM3/1e9).toFixed(1)} km³</b>`;
    const enlarge = row.edgeM < paper;
    const factor = enlarge ? paper / row.edgeM : row.edgeM / paper;
    const text = scale === "own"
      ? `To print this Level ${level.value} survey, ${enlarge ? "enlarge" : "shrink"} every length by <strong>${power(factor)}</strong>. NASA’s printer shrinks its flight formation ${Math.round(earth.edgeM/paper).toLocaleString("en-US")} times.`
      : `At NASA’s scale the longest Level ${level.value} edge prints <strong>${power(printerRatio * paper)} metres</strong> long. ${printerRatio < 1 ? "Our printer would lose the entire map inside a single dot." : "You would need a much bigger piece of paper."}`;
    host.querySelector("#postcard-result").innerHTML = text;
    const receipt = level.value === "202" ? "late_202_slice" : "late_levels";
    host.querySelector("#postcard-evidence").innerHTML = `Ada, at home 0, receives ${row.stamps} clock readings for six echo routes. Our fixed triangle size and the assumption of flat space turn the edges she works out into metres. The echo precision gives a volume between ${power(row.boundsM3[0],6)} and ${power(row.boundsM3[1],6)} m³ on that calibration. A different ruler rescales the printed map. It covers only the region these four beacons surveyed. <a href="data/${receipt}.js">Read the survey</a>. The Earth card uses the MMS ephemerides at noon UTC on 15 October 2016.`;
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    play.setAttribute("aria-pressed", "false");
    play.textContent = "Play the three surveys";
  }
  function change() { stop(); paint(); }
  play.addEventListener("click", () => {
    if (timer !== null) { stop(); return; }
    epoch.selectedIndex = 0;
    paint();
    play.setAttribute("aria-pressed", "true");
    play.textContent = "Pause surveys";
    timer = setInterval(() => {
      epoch.selectedIndex++;
      paint();
      if (epoch.selectedIndex === 2) stop();
    }, 1400);
  });
  epoch.addEventListener("change", change);
  level.addEventListener("change", () => {
    change();
    if (Number(level.value) !== 202) window.dispatchEvent(new CustomEvent("oph:level", {detail:{level:Number(level.value)}}));
  });
  window.addEventListener("oph:level", e => { if (data.levels[e.detail.level]) { level.value = String(e.detail.level); change(); } });
  window.addEventListener("oph:tab", e => { if (e.detail.panel !== "growth") stop(); });
  choices.forEach(button => button.addEventListener("click", () => { scale = button.dataset.paper; paint(); }));
  const observer = new ResizeObserver(paint);
  observer.observe(host.querySelector(".postcard-pair"));
  paint();
})();
