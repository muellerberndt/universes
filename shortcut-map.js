"use strict";

(() => {
  const workshop = document.getElementById("click-mail");
  const readings = window.shortcutSurvey;
  if (!workshop || !readings) return;
  const shape = workshop.querySelector("#shortcut-shape");
  const route = workshop.querySelector("#shortcut-route");
  const play = workshop.querySelector("#shortcut-play");
  const verdict = workshop.querySelector("#shortcut-verdict");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function pathThrough(points) {
    return points.map(([x, y], i) => (i ? "L" : "M") + x + " " + y).join(" ");
  }

  function homeMap(record, animate) {
    const folded = shape.value === "folded";
    const direct = route.value === "direct";
    const source = folded ? record.after : record.before;
    const points = Object.fromEntries(Object.entries(source).map(([k, [x, y]]) =>
      [k, [Math.round(154 + 25 * x), Math.round(87 - 25 * y)]]
    ));
    const ink = record.level === 4 ? "#087569" : "#6951a4";
    const trip = direct ? record.openedRoute : record.longRoute;
    const line = pathThrough(trip.map(k => points[k]));
    const returnLine = pathThrough(trip.concat(trip.slice(0, -1).reverse()).map(k => points[k]));
    const marks = Number(Object.keys(record.times[direct ? "heldContact" : "contactClosed"])[0]);
    const background = record.oldEdges.map(([a, b]) =>
      `<path d="${pathThrough([points[a], points[b]])}"/>`
    ).join("");
    const nodes = Object.values(points).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3"/>`).join("");
    const endpoints = [["1", "send"], ["3", "echo"]].map(([k, action]) => {
      const [x, y] = points[k];
      const dy = k === "3" && folded ? -10 : 16;
      return `<circle cx="${x}" cy="${y}" r="5" fill="white" stroke="${ink}" stroke-width="2.5"/>
        <text x="${x}" y="${y + dy}" text-anchor="middle">${k} · ${action}</text>`;
    }).join("");
    // The extra hypothetical link on the old drawing is not a physical
    // null path in that witness. Dashes mark the observed network shortcut.
    const dash = direct && !folded ? 'stroke-dasharray="5 4"' : "";
    const pulse = animate && !reducedMotion.matches
      ? `<circle r="4" fill="#d16c19"><animateMotion dur="${direct ? 0.6 : 3}s" path="${returnLine}" repeatCount="1" fill="freeze"/></circle>`
      : "";
    const desc = `${folded ? "The redrawn map" : "Our first map"}. ${direct ? "One link" : "Five links"} each way between home 1 and home 3.`;
    const out = workshop.querySelector(`[data-shortcut-screen="${record.level}"]`);
    out.innerHTML = `<svg viewBox="0 0 250 125" width="100%" style="display:block;max-width:25rem" role="img" aria-label="${desc}">
      <g fill="none" stroke="#9aa8b3" stroke-width="2">${background}</g>
      <path d="${line}" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" ${dash}/>
      <g fill="#61717d">${nodes}</g><g font-family="system-ui,sans-serif" font-size="10" font-weight="600" fill="#222c38">${endpoints}</g>${pulse}
      </svg><strong>${marks} marks</strong><p>${direct ? "One link out and one back, at 64 marks a link." : "Five links out and five back, at 64 marks a link."} Every digit of every report took exactly this long.</p>`;
  }

  function earth(animate) {
    const pulse = animate && !reducedMotion.matches
      ? '<circle r="4" fill="#c25318"><animateMotion dur="2.5s" path="M47 65 L180 55 L47 65" repeatCount="1" fill="freeze"/></circle>'
      : "";
    workshop.querySelector("#shortcut-earth").innerHTML = `<svg viewBox="0 0 250 125" width="100%" style="display:block;max-width:25rem" role="img" aria-label="A laser leaves Earth's telescope, bounces off a lunar reflector, and returns to Earth.">
      <circle cx="31" cy="66" r="18" fill="#538983"/><path d="M15 61q9 -10 16 -9l5 4 -6 3 1 5 -6 3 -3 8 -5 -4z" fill="#bdd4ac"/>
      <circle cx="189" cy="55" r="10" fill="#b9afa0"/><circle cx="185" cy="51" r="2.2" fill="#948b80"/>
      <path d="M48 64L179 53 M179 57L48 69" fill="none" stroke="#995221" stroke-width="1.7"/>${pulse}
      <g font-family="system-ui,sans-serif" font-size="11" fill="#342c23" text-anchor="middle"><text x="31" y="99">Earth</text><text x="189" y="82">Moon</text></g></svg>`;
  }

  function draw(animate = false) {
    readings.forEach(r => homeMap(r, animate));
    earth(animate);
    const folded = shape.value === "folded";
    const direct = route.value === "direct";
    const result = [
      "The long way round takes 640 marks. Our first map allows that, so this route alone could not catch the mistake.",
      "On our first map even light needs about 587 marks there and back. The echo took 128. Homes 1 and 3 cannot be where we drew them.",
      "The redrawn map keeps the long route of five links. It still takes 640 marks.",
      "The redrawn map puts homes 1 and 3 next door, so 128 marks fit. Every other link keeps its 64 marks."
    ];
    verdict.textContent = result[2 * Number(folded) + Number(direct)];
  }

  shape.addEventListener("change", () => draw());
  route.addEventListener("change", () => draw());
  play.addEventListener("click", () => draw(true));
  draw();
})();
