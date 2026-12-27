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

  host.innerHTML = `<h3>Build a map of space from echoes</h3>
    <p class="kid-box"><b>Short answer.</b> Six timed echoes give Ada a pyramid. Turning its size into cubic metres takes a ruler, and the ruler comes from the fixed triangle area that we chose.</p>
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

(() => {
  const workshop = document.querySelector("#fifth-echo .dive-body");
  if (!workshop) return;
  const section = document.createElement("section");
  section.setAttribute("aria-labelledby", "late-echo-title");
  section.innerHTML = `
    <h3 id="late-echo-title">Could an echo come back too soon for a universe?</h3>
    <p class="kid-box"><b>Short answer.</b> Yes, for the two growing universes we had drawn. On a growing map two fixed places drift apart, so an echo between them should take longer and longer. Ada’s echo takes 128 marks there and back whenever she sends it. That steadiness is a setting of the stopwatch we mounted, so the outcome was never in doubt. A map that stands still fits every reading.</p>
    <p>Ada keeps the two maps that explained her early echoes. Both put her and a neighbour at fixed places on a growing grid. One grid speeds up as it stretches. The other slows down under the pull of matter. She keeps every setting of both maps, waits a long time and times another flash.</p>
    <div class="ring-toolbar" role="group" aria-label="Choose how long Ada waits">
      <button type="button" aria-pressed="true">After 274 million marks</button>
      <button type="button" aria-pressed="false">After 550 million marks</button>
    </div>
    <div class="ring-grid">
      <section><h4>Level 4 · full sphere</h4><p>Both maps fitted the early echo books here in all six runs, and in six more on Level 202 patches. The long wait was run on one Level 202 patch only.</p></section>
      <section aria-live="polite" aria-atomic="true" data-late-reading></section>
      <section class="clock-earth"><h4>Our universe · Moon echo</h4><p><strong>2.52 seconds</strong> for one laser round trip from Apache Point to the Moon and back. Repeating that measurement as Earth and Moon move tests their predicted positions. <a href="https://newapo.apo.nmsu.edu/mainpage/apollo/firstrange/">Open the observatory’s first returns ↗</a></p></section>
    </div>
    <p><b>Why the outcome was never in doubt.</b> The stopwatch charges 64 marks for a link, today and after any wait. A growing map needs more and more time for the same trip. So any growing map with fixed settings fails once Ada waits long enough. We picked the first wait ourselves. It ends in the short stretch, from about 272 to 277 million marks, where one grid has already failed and the other has not. A map that does not grow fits every reading, and so do growing maps whose settings Ada is allowed to change. The stopwatch and the waits are handed over. The number on the dial says when Ada sent the flash. It does not date her universe. <a href="data/late-flight.json">Read the two clocks’ entries.</a></p>
    <details><summary>What growing universes still fit both readings?</summary>
      <p class="kid-box"><b>Short answer.</b> Ones that grow in a direction no echo travels. Picture a stack of round sheets. Ada’s light runs across one sheet while the gaps between the sheets grow. The volume grows and every echo stays the same. We built three such universes to fit. Nothing Ada has measured picks one.</p>
      <div class="ring-grid" data-volume-fits></div>
      <p>Each bar shows how much volume the model has gained by Ada’s later flash, counted from the model’s own start. All three are exact solutions of Einstein’s equations with the same cosmological constant and the same starting rate of growth. Each reproduces the early books and every later flight, 1,024 one-way flights after the first wait and 2 after the second. They fit because the homes sit on a sheet that does not grow, and because we chose how long each relay waits. Two of the three contain a magnetic field. Nobody has measured a magnetic field here.</p>
      <p>How could Ada choose? Three observers could sight one another and add up the angles of their triangle. All three universes predict a sum above 180°, each by a different amount. The amounts are tiny, less than a millionth of a millionth of a degree. Her clocks can time a trip. Measuring such an angle needs an instrument she does not have. <a href="data/bearings.json">See the three forecasts.</a> <a href="data/product-bulk.json">Check the Einstein solutions.</a></p>
    </details>`;

  // Keep the old forecast, its timed test, and the surviving models together.
  const earlierFits = [...workshop.querySelectorAll(":scope > details")]
    .find(element => element.querySelector("summary")?.textContent.includes("Einstein"));
  if (earlierFits) earlierFits.after(section);
  else workshop.append(section);

  const reports = [
    ["274,000,000", "65,536", "512 round trips in a row",
      "That is 128 marks for each round trip, as always. On the speeding-up grid even the fastest light would now need more than 65,551.8 marks. That map misses. The slowing-down grid still fits."],
    ["550,000,000", "128", "one round trip",
      "Both grids now need more than 131 marks, even with no waiting at any relay. Both miss, as long as Ada keeps their settings."]
  ];
  const buttons = [...section.querySelectorAll("button")];
  const display = section.querySelector("[data-late-reading]");
  function read(index) {
    const [appointment, duration, journey, inference] = reports[index];
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    display.innerHTML = `<h4>Level 202 OPH Universe · one patch</h4><p>At mark ${appointment} on her mounted stopwatch, Ada times ${journey}.</p><p><strong>${duration} marks</strong> from sending to the last return.</p><p>${inference}</p>`;
  }
  buttons.forEach((button, i) => button.addEventListener("click", () => read(i)));
  read(0);

  const predictions = [
    ["Empty space", 5.96239480, "Gaps open faster."],
    ["A magnetic field", 5.65404252, "Gaps open faster, by less."],
    ["A stronger field", 5.34599871, "Gaps keep opening, but slow down."]
  ];
  section.querySelector("[data-volume-fits]").innerHTML = predictions.map(([label, growth, motion]) =>
    `<section><h4>${label}</h4><p><strong>+${growth.toFixed(2)}% volume</strong><br><meter min="0" max="6" value="${growth}" aria-label="${label}, volume gain on a zero to six percent scale">${growth.toFixed(2)}%</meter><br>${motion}</p></section>`).join("");
})();

(() => {
  const workshop = document.querySelector("#fifth-echo .dive-body");
  if (!workshop || document.getElementById("fork-clocks")) return;
  const section = document.createElement("details");
  section.id = "fork-clocks";
  section.innerHTML = `
    <summary>Can a friend wait four ticks inside a zero-tick round trip?</summary>
    <p class="kid-box"><b>Short answer.</b> Yes, and that shows this clock is no good as a clock. It counts payments from a bank that we filled with 2,700 spare counters. It ticks when the travelling counter comes by and stands still otherwise. One friend’s clock agreed with the forecast. The other counted four ticks while the sender’s clock counted none.</p>
    <p>This box is set at home 4, the worker’s home. Next door we filled a bank with 2,700 spare counters. Each time the bank has paid through its three doors in turn, one counter has come through the worker’s clock door, and the worker counts a tick. Two friends, at homes 264 and 7, have clocks of the same kind. They send messages back and forth to compare them.</p>
    <div class="ring-grid">
      <section><h4>Level 4 · full sphere</h4>
        <p><strong>Home 264 reads 11.</strong> From two earlier messages the worker forecasts 11 on the friend’s clock for the third. The friend reads exactly 11. Each echo to home 264 takes four of the worker’s ticks. Of twelve ways to place the clocks, this is the one that works.</p>
        <p><strong>Home 7 waits four ticks.</strong> Its clock counts four between getting a message and answering. The worker’s clock counts none for the whole round trip. A wait cannot be longer than the trip it sits in, so no steady rate turns the ticks of one clock into the ticks of the other.</p></section>
      <section><h4>Level 202 OPH Universe · two patches</h4>
        <p><strong>Too few messages.</strong> On one patch each friend got a single round trip. On the other, one message went out and the travelling counter came to rest before any answer. Neither book can forecast a later tick.</p></section>
      <section class="clock-earth"><h4>Our universe · two atomic clocks</h4>
        <p><strong>Raise one clock 33 cm.</strong> NIST physicists did just that. The raised clock ticked a little faster. If that difference lasted a year it would gain about 1.3 ± 0.5 billionths of a second.</p>
        <p><a href="https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=905055">Read the atomic-clock measurement ↗</a></p></section>
    </div>
    <details><summary>Who decides how fast these clocks tick?</summary>
      <p class="kid-box"><b>Short answer.</b> We do. A booking list tells each bank when it may pay, and the clocks tick at the booked pace, one for one or one for sixteen.</p>
      <p>Keep the Level 4 counters and the starting arrangement of the hands. This time each bank gets a list that says when it may pay. Choose a list and look at the last message to home 7.</p>
      <div class="ring-toolbar" role="group" aria-label="Choose the booking list">
        <button type="button" aria-pressed="true">Equal turns</button>
        <button type="button" aria-pressed="false">Slow neighbour</button>
        <button type="button" aria-pressed="false">Extra turns at 7</button>
      </div>
      <p aria-live="polite" aria-atomic="true" data-fork-reading></p>
    </details>
    <p><a href="data/fork-clocks.json">Open the clock readings from both sizes of holographic screen.</a></p>`;
  workshop.append(section);
  const buttons = [...section.querySelectorAll("button")];
  const output = section.querySelector("[data-fork-reading]");
  const readings = [
    [848, 848, "The early messages show one tick of the friend for each tick of the worker."],
    [53, 53, "The friend’s bank is booked for one tick while the worker’s gets sixteen. With this list and with the first one, the signal needs 32 of the worker’s ticks there and back, once the friend’s wait is taken out. Without a list it needed 4 or none."],
    [848, 864, "The first twelve messages are the same as with equal turns. Then the bank at home 7 is booked for sixteen extra turns before the last message arrives, and the forecast is off by sixteen."]
  ];
  function show(index) {
    const [expected, actual, explanation] = readings[index];
    output.textContent = `The worker sends at tick 832 and forecasts ${expected} on the friend’s clock. The friend reads ${actual}. ${explanation}`;
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
  }
  buttons.forEach((button, i) => button.addEventListener("click", () => show(i)));
  show(0);
})();
