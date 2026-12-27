"use strict";

// Start page: the standard model of the universe told as release notes.
// Each release adds one patch to a box, and a bar shows how much of the
// box's contents anybody has seen. The four dispatches of the press office
// further down the page tell each patch at length.
(() => {
  const host = document.getElementById("kid-patches");
  if (!host) return;

  // The same Earth fit supplies two different denominators.
  const earth = window.OPH_PARALLAX_HISTORY.earth, baryons = window.OPH_ACOUSTIC_RULER.earth.omegaB;
  const baryonFraction = baryons / (earth.h0KmSecMpc / 100) ** 2;
  const baryonicPart = Math.round(100 * baryonFraction / earth.matterFraction);
  const matterBudget = [baryonicPart, 100 - baryonicPart, 0];
  const atoms = Math.round(100 * baryonFraction), dark = Math.round(100 * (earth.matterFraction - baryonFraction));
  const energyBudget = [atoms, dark, 100 - atoms - dark];
  const RELEASES = [
    {tag: "v1.0", year: "1929", title: "Space is a box, and the box is growing",
      report: "Edwin Hubble compares how far away galaxies seem to be with the colour of their light. The farther a galaxy seems, the redder its light arrives.",
      logic: "Space is a container with galaxies in it, and the container is growing. Run the film backwards on one clock for the whole box, and everything starts in a single point.",
      patch: "None needed. Yet.",
      side: "The film now has a first frame. Someone will ask what came before it. Note the one clock for the whole box. It comes back in the known issues.",
      bar: [100, 0, 0], sticker: null, office: ["rewind", "The Big Rewind"]},
    {tag: "v1.1", year: "1933 and 1970", title: "Hotfix: galaxies are too fast",
      report: "Fritz Zwicky clocks the galaxies of the Coma cluster. Vera Rubin and Kent Ford clock the outer parts of the Andromeda galaxy. Both are too fast for the gravity of everything that shines.",
      logic: "Gravity works. So the box must hold more matter than we can see.",
      patch: "Added <b>dark matter</b>, about five times as much as all atoms together.",
      side: "The speeds are measured. The invisible matter is the conclusion. No laboratory has caught a particle of it so far.",
      bar: matterBudget, sticker: "matter", office: ["pull", "Missing matter"]},
    {tag: "v1.2", year: "1981", title: "Hotfix: the sky is too even",
      report: "The microwave sky has almost exactly the same temperature in every direction.",
      logic: "In the film of the box, light from one side of the sky has only just reached us. It has not had time to reach the other side, and nothing travels faster than light. So the two sides never traded heat, and still they agree. They must have been neighbours once.",
      patch: "Added <b>inflation</b>: in the first fraction of a second, space blew up by a factor of 10²⁶.",
      side: "What drove it, and what switched it off, is unknown.",
      bar: matterBudget, sticker: "inflation", office: ["sky", "Inflation"]},
    {tag: "v1.3", year: "1998", title: "Hotfix: the growth is speeding up",
      report: "Two teams measure exploding stars in far-away galaxies. The stars look fainter than the box allows.",
      logic: "So they are farther away than expected. The growth of the box must be speeding up. Something in the box is pushing.",
      patch: "Added <b>dark energy</b>: an energy of empty space that pushes.",
      side: "Nobody knows what it is. It has a name and a number. It also quietened an older complaint. In 1994 the box had come out younger than its oldest stars. <a href='#age-crisis'>The stars that were too old →</a>",
      bar: energyBudget, sticker: "energy", office: ["push", "Dark energy"]},
    {tag: "today", year: "", title: "Known issues",
      bar: energyBudget, sticker: null, office: null}
  ];
  const STICKERS = {
    matter: {x: 24, y: 176, turn: -7, text: "dark matter"},
    inflation: {x: 104, y: 44, turn: 6, text: "inflation"},
    energy: {x: 152, y: 172, turn: 11, text: "dark energy"}
  };
  let at = 0;

  const plaster = (key, fresh) => {
    const s = STICKERS[key];
    return `<g transform="translate(${s.x} ${s.y}) rotate(${s.turn})" class="kp-plaster${fresh ? " fresh" : ""}">
      <rect x="0" y="0" width="118" height="30" rx="15" fill="#f3dcb4" stroke="#c89b58"/>
      <rect x="36" y="4" width="46" height="22" rx="4" fill="#fbefd6" stroke="#dcb87a" stroke-width=".8"/>
      ${[10, 18, 26, 92, 100, 108].map(x => `<circle cx="${x}" cy="10" r="1.1" fill="#c89b58"/><circle cx="${x}" cy="20" r="1.1" fill="#c89b58"/>`).join("")}
      <text x="59" y="19" text-anchor="middle" font-size="9.5" font-weight="700" fill="#6b4a17">${s.text}</text></g>`;
  };
  function box() {
    const on = RELEASES.slice(0, at + 1).map(r => r.sticker).filter(Boolean), fresh = RELEASES[at].sticker;
    return `<svg viewBox="0 0 300 250" role="img" aria-label="A cardboard box labelled The Universe${on.length ? ", with patches reading " + on.map(k => STICKERS[k].text).join(", ") : ", with no patch on it"}">
      <path d="M40 78 96 40h170l-52 38z" fill="#e9d2a8" stroke="#b98f52" stroke-linejoin="round"/>
      <path d="M214 78 266 40v130l-52 44z" fill="#d6b987" stroke="#b98f52" stroke-linejoin="round"/>
      <rect x="40" y="78" width="174" height="136" fill="#e2c697" stroke="#b98f52"/>
      <path d="M127 78v30M40 108h174" stroke="#c7a56b" stroke-dasharray="5 4" fill="none"/>
      <text x="127" y="140" text-anchor="middle" font-size="15" font-weight="800" fill="#6b4a17" letter-spacing=".06em">THE UNIVERSE</text>
      <text x="127" y="158" text-anchor="middle" font-size="9.5" fill="#8a6a36">contents: see invoice</text>
      <path d="M232 92l14-11M232 104l14-11" stroke="#b98f52" stroke-width="1.4"/>
      ${on.map(k => plaster(k, k === fresh)).join("")}</svg>`;
  }
  function bar() {
    const r = RELEASES[at], [atoms, matter, energy] = r.bar;
    const part = (cls, share, label) => `<span class="${cls}${share ? "" : " zero"}${share && share < 8 ? " slim" : ""}" style="flex-basis:${share}%"${share ? "" : ' aria-hidden="true"'}><b>${share}%</b><i>${label}</i></span>`;
    return `<p class="kp-count"><strong>${atoms}%</strong> of the box is atoms, says the model</p>
      <div class="kp-bar" role="img" aria-label="${atoms}% atoms${matter ? `, ${matter}% dark matter` : ""}${energy ? `, ${energy}% dark energy` : ""}">
        ${part("atoms", atoms, "atoms")}${part("matter", matter, "dark matter")}${part("energy", energy, "dark energy")}</div>
      <p class="kp-key">${at === 0 ? "Release 1.0: everything in the box is made of atoms." : at < 3 ? "The whole bar is the matter in the box. The shares come from today’s best fit of the model to the microwave sky. They are conclusions: nobody has weighed the dark part." : "Now the whole bar is everything the model needs in the box today. The new slice is dark energy. Light is too small a share to show."}${at === 2 ? " Inflation adds no slice. It adds a chapter before the first frame." : ""}</p>`;
  }
  function note() {
    const r = RELEASES[at];
    if (at < RELEASES.length - 1) return `<h3><span>${r.tag} · ${r.year}</span>${r.title}</h3>
      <dl><dt>Bug report <small>measured</small></dt><dd>${r.report}</dd><dt>Box logic <small>concluded</small></dt><dd>${r.logic}</dd><dt>Patch <small>added to the model</small></dt><dd>${r.patch}</dd><dt>Side effects</dt><dd>${r.side}</dd></dl>
      <p class="kp-more"><a href="#tiny-press-office" data-office="${r.office[0]}">Ada’s press office on this one: ${r.office[1]} →</a></p>`;
    return `<h3><span>today</span>${r.title}</h3>
      <dl><dt>Works</dt><dd>The patched box fits the microwave sky and the galaxy maps in fine detail, and the patches have passed tests they were never designed for.</dd>
      <dt>Open</dt><dd>Nobody has seen ${100 - atoms}% of the invoice. And two ways of working out how fast the box grows give two answers: one from the pattern of the microwave sky, one from the brightness of stars. <a href="#ruler-test">Ada has to borrow one of them →</a></dd>
      <dt>Was it silly?</dt><dd>No. If you live in a box, every patch was the careful move. We gave the astronomers on our holographic screens the same sky, and they reach for the same patches. <a href="#gravity">Watch them weigh the atoms →</a></dd>
      <dt>OPH’s bet</dt><dd>The box is the bug. In OPH, space is a picture that observers draw from the notes they share. The film of the universe is that picture run backwards. Nothing makes it the past of a container with one clock. If that is right, each patch stands in for something the box leaves out.</dd></dl>
      <ul class="kp-bets">
        <li><b>Instead of dark matter</b><span>Gravity from shared notes. A list of what shines leaves out the notes that neighbouring regions share. OPH proves, under stated conditions, that those pull like matter. With one fitted number its forecasts for other galaxies typically land within a factor of 1.4 of the measured pull, about as close as other simple formulas get. Several dwarf galaxies come out about twice too fast.</span></li>
        <li><b>Instead of dark energy</b><span>The size of the holographic screen. In Ada’s model a holographic screen of fixed area acts like an energy of empty space, and the area says how much. There is no knob to turn. With a sky like ours she then concludes an age and an expansion rate within one error bar of our textbooks, and her galaxy map fits a little worse. <a href="#level-202">How close is that? →</a></span></li>
        <li><b>Instead of inflation</b><span>No burst needed for the two sides of the sky to agree. On a holographic screen, today’s sky traces back to repairs of the whole screen, made before any astronomer existed. The ripples in the sky are the hard part. OPH has a first guess at their pattern and nothing yet that produces it.</span></li>
      </ul>
      <p class="kp-status">None of the three has been shown on a holographic screen. Our astronomers still get the box (Einstein’s expanding space) and all three patches typed in. The plan is to take them out one at a time.</p>`;
  }
  function draw() {
    host.querySelector("[data-box]").innerHTML = box();
    host.querySelector("[data-bar]").innerHTML = bar();
    host.querySelector("[data-note]").innerHTML = note();
    for (const b of host.querySelectorAll("[data-release]")) b.setAttribute("aria-pressed", String(Number(b.dataset.release) === at));
    const next = host.querySelector("[data-next]");
    next.textContent = at === RELEASES.length - 1 ? "Start again" : at === RELEASES.length - 2 ? "Read the known issues →" : "Install the next patch →";
  }
  host.innerHTML = `<h2 class="kid-h">Patch notes for a universe in a box</h2>
    <p class="kid-lead">Astronomers picture the universe as a box of space with everything inside it. Each time a telescope measured something the box could not explain, they stuck a patch on the box. Every patch was the sensible move. Click through the release notes. Each one says what was measured and what was concluded from it.</p>
    <div class="kp-stage">
      <figure class="kp-box" data-box></figure>
      <div class="kp-side"><div data-bar></div>
        <div class="kd-jumps kp-steps" role="group" aria-label="Choose a release">${RELEASES.map((r, i) => `<button type="button" data-release="${i}">${r.year ? r.year.split(" ")[0] : "today"}</button>`).join("")}<button type="button" class="kp-next" data-next></button></div>
      </div>
      <article class="kp-note" data-note aria-live="polite"></article>
    </div>
    <p class="hint">Sources: <a href="https://ui.adsabs.harvard.edu/abs/1929PNAS...15..168H/abstract">Hubble, 1929 ↗</a> · <a href="https://www.aps.org/apsnews/2023/05/vera-rubin-paper-dark-matter">Rubin and Ford, 1970, told by APS News ↗</a> · <a href="https://arxiv.org/abs/1605.04909">a history of dark matter, Zwicky included ↗</a> · <a href="https://doi.org/10.1103/PhysRevD.23.347">Guth, 1981 ↗</a> · <a href="https://imagine.gsfc.nasa.gov/educators/programs/cosmictimes/educators/guide/1993/inflation.html">NASA on inflation ↗</a> · <a href="https://arxiv.org/abs/astro-ph/9504003">the age puzzle of 1995 ↗</a> · <a href="https://www.nobelprize.org/prizes/physics/2011/popular-information/">the 1998 discovery, Nobel Prize 2011 ↗</a> · <a href="https://arxiv.org/abs/2112.04510">Riess and colleagues on the two growth rates ↗</a> · <a href="https://science.nasa.gov/universe/overview/building-blocks/">NASA on what the universe is made of ↗</a></p>`;
  host.addEventListener("click", e => {
    const release = e.target.closest("[data-release]"), next = e.target.closest("[data-next]"), office = e.target.closest("[data-office]");
    if (release) at = Number(release.dataset.release);
    else if (next) at = (at + 1) % RELEASES.length;
    else if (office) {
      // Open the matching dispatch of the press office before the link scrolls there.
      const button = document.querySelector(`[data-rw-case="${office.dataset.office}"]`);
      if (button) button.click();
      return;
    } else return;
    draw();
  });
  draw();
})();
