"use strict";

(() => {
  const workshop = document.querySelector("#fifth-echo .dive-body");
  if (!workshop || document.getElementById("detour-test")) return;

  // Seed 4801. These are raw receiver stamps in detour-results.json.
  const examples = [
    { level: "Small screen · Level 4", relay: 48, homes: [[12, 30], [13, 28]],
      before: [100754, 100666], after: [100786, 100666], certified: 47, oneLate: 43 },
    { level: "Level 202 patch", relay: 30, homes: [[12, 108], [13, 109]],
      before: [101440, 101419], after: [101472, 101419], certified: 45, oneLate: 39 }
  ];
  const format = number => number.toLocaleString("en-US");
  const test = document.createElement("details");
  test.id = "detour-test";
  test.innerHTML = `<summary>Can one slow relay spoil both flashes?</summary>
    <div class="dive-body"><p>Two homes send flashes to two receivers. Ada times all four possible trips. In the examples below, one pairing wins by <strong>64 clock marks</strong> when she adds the arrival times. That tells her the two winning routes never meet. If they did, the flashes could swap routes there and the other pairing would be just as quick.</p>
    <div class="ring-toolbar"><button type="button" aria-pressed="false">Add a 32-mark wait</button></div>
    <div class="ring-grid"><section data-detour-example="0"></section><section data-detour-example="1"></section>
      <section class="clock-earth"><h4>Our universe · one star, several routes</h4><p>In 2014 Hubble saw four images of the same exploding star. A foreground galaxy and its cluster bend light along different paths. Astronomers predicted another image and spotted it in 2015. They could check an unseen route by waiting for the light to arrive.</p><p><a href="https://science.nasa.gov/missions/hubble/caught-in-the-act-hubble-captures-first-ever-predicted-exploding-star/">See Hubble’s images of Supernova Refsdal ↗</a></p></section>
    </div>
    <p aria-live="polite" data-detour-status></p>
    <p>On the screens, Ada can prove that messages took separate paths using her clocks alone. To measure how space curves she also needs calibrated directions and a test of how nearby beams spread. <a href="data/detour-clocks.json">Read the original clock books.</a> <a href="data/detour-results.json">Check all 96 delays and the single-relay control.</a></p></div>`;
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
        <table><thead><tr><th scope="col">Trip</th><th scope="col">Receiver’s mark</th></tr></thead><tbody>${rows}</tbody></table>
        <p>The clocks proved two routes in ${example.certified} of 48 comparisons. Slowing one relay delayed one flash in ${example.oneLate} of those. Both arrived on time in the other ${example.certified-example.oneLate}.</p>`;
    });
    test.querySelector("[data-detour-status]").textContent = delayed
      ? "Only the upper flash ran late in these two examples. As a control, Ada booked all nine trips in a small-screen test through the same relay. All nine ran late."
      : "Ada’s prediction is sealed before the wait. For each winning pair, at least one receiver will see its flash at the original mark.";
  }
  button.addEventListener("click", () => { delayed = !delayed; draw(); });
  draw();
})();
