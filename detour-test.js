"use strict";

(() => {
  const workshop = document.querySelector("#fifth-echo .dive-body");
  if (!workshop || document.getElementById("detour-test")) return;

  // Seed 4801. These are raw receiver stamps in detour-results.json.
  const examples = [
    { level: "Level 4 · full sphere", relay: 48, homes: [[12, 30], [13, 28]],
      before: [100754, 100666], after: [100786, 100666], certified: 47, oneLate: 43 },
    { level: "Level 202 OPH Universe · one patch", relay: 30, homes: [[12, 108], [13, 109]],
      before: [101440, 101419], after: [101472, 101419], certified: 45, oneLate: 39 }
  ];
  const format = number => number.toLocaleString("en-US");
  const test = document.createElement("details");
  test.id = "detour-test";
  test.innerHTML = `<summary>Can one slow relay spoil both flashes?</summary>
    <div class="dive-body"><p class="kid-box"><b>Short answer.</b> Not when the two flashes travel on separate routes, and arrival times alone can show that they do. In 92 of 96 tests the times proved two separate routes. Slowing one relay then delayed one flash 82 times, neither flash 10 times and both never. The relays, their fixed delays and the common pace of the clocks are handed over.</p>
    <p>Two homes each send a flash to two receivers. There are two ways to pair senders with receivers. For each pairing, add up its two arrival times. In the examples below, one pairing wins by <strong>64 marks</strong>. Then its two routes never meet. If they shared a home, the flashes could swap routes there, and the other pairing would be just as quick.</p>
    <p>The argument needs three things that we handed over. A link always takes the same time. A relay passes on the first copy that reaches it. And all clocks tick at one pace.</p>
    <div class="ring-toolbar"><button type="button" aria-pressed="false">Add a 32-mark wait</button></div>
    <div class="ring-grid"><section data-detour-example="0"></section><section data-detour-example="1"></section>
      <section class="clock-earth"><h4>Our universe · one star, several routes</h4><p>In 2014 Hubble saw four images of the same exploding star. Astronomers explain them with a foreground galaxy and its cluster bending light along different paths. With that explanation they predicted another image and spotted it in 2015. They could check an unseen route by waiting for the light to arrive.</p><p><a href="https://science.nasa.gov/missions/hubble/caught-in-the-act-hubble-captures-first-ever-predicted-exploding-star/">See Hubble’s images of Supernova Refsdal ↗</a></p></section>
    </div>
    <p aria-live="polite" data-detour-status></p>
    <p>Two separate routes do not make space three-dimensional. A plain ring has them too. To learn how space curves, Ada would need directions and a way to watch neighbouring rays spread apart. We tried to read that out of these same books, and it did not work. <a href="data/detour-clocks.json">Read the original clock books.</a> <a href="data/detour-results.json">Check all 96 tests and the single-relay control.</a></p></div>`;
  workshop.append(test);

  const button = test.querySelector("button");
  let delayed = false;

  function diagram(example) {
    const rows = example.homes.map(([from, to], i) => {
      const y = 25 + 44 * i;
      const station = i === 0 ? `<circle cx="91" cy="${y}" r="7" fill="${delayed ? "#b7552c" : "#637b82"}"/>` : "";
      return `<path d="M 35 ${y} H 150" fill="none" stroke="${i ? "#25746b" : "#5572a0"}" stroke-width="4"/>
        ${station}<circle cx="33" cy="${y}" r="5" fill="#173e46"/><circle cx="152" cy="${y}" r="5" fill="#173e46"/>
        <text x="21" y="${y+4}" text-anchor="end">${from}</text><text x="164" y="${y+4}">${to}</text>
        <text x="91" y="${y+17}" text-anchor="middle" font-size="10">${i ? "separate route" : "relay "+example.relay}</text>`;
    }).join("");
    return `<svg viewBox="0 0 200 92" width="200" height="92" role="img" aria-label="Two distinct winning routes. Only the upper one visits relay ${example.relay}." font-family="system-ui, sans-serif" font-size="13" fill="#254251">${rows}</svg>`;
  }

  function draw() {
    button.setAttribute("aria-pressed", String(delayed));
    button.textContent = delayed ? "Remove the wait" : "Add a 32-mark wait";
    examples.forEach((example, i) => {
      const marks = delayed ? example.after : example.before;
      const rows = example.homes.map(([from, to], j) =>
        `<tr><th scope="row">${from} → ${to}</th><td>${format(marks[j])}${delayed ? (marks[j] === example.before[j] ? " · on time" : " · 32 late") : ""}</td></tr>`
      ).join("");
      test.querySelector(`[data-detour-example="${i}"]`).innerHTML = `<h4>${example.level}</h4>${diagram(example)}
        <table><thead><tr><th scope="col">Trip</th><th scope="col">Arrival on the receiver’s clock</th></tr></thead><tbody>${rows}</tbody></table>
        <p>Arrival times proved two separate routes in ${example.certified} of 48 tests. Slowing one relay then delayed one flash in ${example.oneLate} of them. In the other ${example.certified-example.oneLate} both arrived on time.</p>`;
    });
    test.querySelector("[data-detour-status]").textContent = delayed
      ? "Only the upper flash ran late in these two examples. As a control we sent all nine flashes of one Level 4 test through a single relay. All nine ran late."
      : "The forecast was written down before the wait was added. For each winning pair, at least one flash arrives at its old mark.";
  }
  button.addEventListener("click", () => { delayed = !delayed; draw(); });
  draw();
})();
