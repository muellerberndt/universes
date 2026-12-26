"use strict";

(() => {
  const host = document.getElementById("build-space-from-echoes");
  const run = window.OPH_LATE_LEVELS.byLevel["7"];
  const surveys = run.volume.samples;
  const homes = surveys[2].beaconHomes;
  const originals = run.publication.openingRecords;
  const pulse = originals.filter(record => record.tag.includes("/survey-2/edge-0/"));
  const reading = Object.fromEntries(pulse.map(record => [record.stage, record.phaseCode]));
  const [sender, mirror] = pulse[0].edge;
  const local = reading.receive - reading.send;
  const wait = reading.reply - reading.arrive;
  const corners = ["First survey", "Middle survey", "Last survey"];
  const choices = ["Send a flash", "Find the corners", "Measure the space", "Compare surveys"];
  const pairs = homes.flatMap((_, i) => homes.slice(i + 1).map((__, j) => [i, i + j + 1]));
  let step = 0;
  let survey = 2;

  host.innerHTML = `<h3>Build space from echoes</h3>
    <p>Four beacons on Level 7 trade flashes. The astronomer at home 0 reads their replies and works out how much space fits between them.</p>
    <div class="echo-steps" role="group" aria-label="Build the four-beacon survey"></div>
    <div class="echo-layout"><figure><svg viewBox="0 0 380 225" role="img" aria-labelledby="echo-title echo-description"></svg><figcaption></figcaption></figure>
    <div class="echo-status"><div aria-live="polite" aria-atomic="true"></div><div class="echo-surveys" role="group" aria-label="Choose a measured survey"></div></div></div>
    <p class="echo-footer">Every triangle has a fixed area in the sketch, which makes one unit of this drawing ${power(run.epoch.vacuumRadiusM)} metres long. For the same echoes, a ruler twice that long would give eight times the volume in cubic metres. <a href="data/late_levels.js">See the six echo records and volume bounds ↗</a></p>`;
  const svg = host.querySelector("svg");
  const caption = host.querySelector("figcaption");
  const status = host.querySelector("[aria-live]");
  const surveyGroup = host.querySelector(".echo-surveys");
  const buttonGroup = host.querySelector(".echo-steps");

  function button(group, text, action) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.addEventListener("click", action);
    group.append(b);
  }
  choices.forEach((label,i) => button(buttonGroup, label, () => { step=i; survey=2; draw(); }));
  corners.forEach((label,i) => button(surveyGroup, label, () => { survey=i; draw(); }));

  function power(x, digits=3) {
    const [mantissa, exponent] = x.toExponential(digits-1).split("e");
    return mantissa + " × 10<sup>" + Number(exponent).toString().replace("-", "−") + "</sup>";
  }
  function project(xyz) {
    const [x, y, z] = xyz;
    return [186 + 7800*(x-.72*y), 143 + 7800*(.33*x+.41*y-.99*z)];
  }
  function line([a,b], xy, color, dash="") {
    return `<line x1="${xy[a][0]}" y1="${xy[a][1]}" x2="${xy[b][0]}" y2="${xy[b][1]}" stroke="${color}" stroke-width="2.4" stroke-dasharray="${dash}"/>`;
  }
  function fill(ids, xy, opacity) {
    return `<polygon points="${ids.map(i => xy[i].join(",")).join(" ")}" fill="#15816a" opacity="${opacity}"/>`;
  }
  function draw() {
    const row = surveys[survey];
    const xy = row.chartCoordinates.map(project);
    const ref = surveys[0].chartCoordinates.map(project);
    const firstPair = [homes.indexOf(sender), homes.indexOf(mirror)];
    const visible = step === 0 ? firstPair : homes.map((_,i) => i);
    const cap = step === 0 ? "One of the six measured distances." :
      step === 3 && survey > 0 ? "Dashed lines show the first survey on the same scale." :
      "The drawing uses the six measured distances. Its viewing angle is a choice.";
    const edges = step === 0 ? line(firstPair, xy, "#176751") :
      pairs.map(pair => line(pair, xy, pair[0] === 0 ? "#176751" : "#6c8580")).join("");
    const ghost = step === 3 && survey > 0 ? pairs.map(pair => line(pair, ref, "#965b26", "4 4")).join("") : "";
    const faces = step < 2 ? "" : fill([1,2,3],xy,.075)+fill([0,1,3],xy,.15)+fill([0,2,3],xy,.11);
    const labels = visible.map(i => {
      const [x,y] = xy[i];
      const labelY = y+(i===3?-12:19);
      return `<circle cx="${x}" cy="${y}" r="5.2" fill="#15594b"/><text x="${x}" y="${labelY}" text-anchor="middle">Home ${homes[i]}</text>`;
    }).join("");
    svg.innerHTML = `<title id="echo-title">${choices[step]} · Level 7</title><desc id="echo-description">${cap} The visible beacons are ${visible.map(i=>homes[i]).join(", ")}.</desc>` + faces + edges + ghost + labels;
    caption.textContent = cap;
    const content = [
      [`A flash goes from ${sender} to ${mirror} and back.`,
        `Home ${sender} counts ${local.toLocaleString("en-US")} optical phase steps between sending and receiving. Home ${mirror} counts ${wait.toLocaleString("en-US")} while it waits to reply. Subtract the wait, then halve the trip to get one-way travel.`,
        `One way: ${((local-wait)/2).toLocaleString("en-US")} phase steps on this calibrated route.`],
      ["Six lengths pin down four corners.",
        `From home ${homes[0]}, three lines reach the other beacons. The three distances between those beacons fix the angles between the lines. All four corners cannot lie on one flat sheet within the measured errors.`,
        `The astronomer has ${row.stampCount} time stamps: four per distance.`],
      ["How tiny is this pyramid?",
        `The last survey encloses <strong>${power(surveys[2].volumeM3)} m³</strong>. Picture a cube one centimetre along each edge on your kitchen table. That cube has about ${power(1e-6/surveys[2].volumeM3,3)} times the surveyed volume.`,
        "Both numbers describe a small region. Four beacons cannot tell us the volume of a whole universe."],
      [corners[survey] + ": " + power(row.volumeM3) + " m³",
        `Home 1 reads each of the three reference flashes on its own clock. The astronomer later compares the six distances from each survey. The late pyramid encloses about ${run.volume.lateToEarlyRatio.toFixed(0)} times the space of the early one.`,
        `The clock recorded three appointments. The curve of continuous expansion between them belongs to the fitted model.`]
    ][step];
    status.innerHTML = `<h4>${content[0]}</h4><p>${content[1]}</p><p class="echo-result">${content[2]}</p>`;
    Array.from(buttonGroup.children).forEach((b,i) => b.setAttribute("aria-pressed",String(i===step)));
    Array.from(surveyGroup.children).forEach((b,i) => b.setAttribute("aria-pressed",String(i===survey)));
    surveyGroup.hidden = step !== 3;
  }
  draw();
})();
