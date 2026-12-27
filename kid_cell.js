"use strict";

// Start page: what is inside a home. The address (one triangle with three sides) and the
// cell that sits on it (twelve ports, three of them gateways), with the wiring of the
// kit's cell. Sphere lab: the address and the three gateways of the selected home.
(() => {
  const Kid = window.Kid;
  const get = id => document.getElementById(id);

  // The twelve ports of the kit's cell in the kit's own numbering, seen along the axis of
  // the face whose corners are the three gateways. RING[i] lists the five ports around
  // port i in the order of the cell's orientation. A push on port i shifts RING[i] by one
  // seat and the ring around the opposite port by two seats, the second 1.618 times as
  // strongly, and couples every port to one shared slot.
  const BASE = [[.3322, .5081, .7947], [-.6061, .0337, .7947], [.6061, -.0337, -.7947], [-.3322, -.5081, -.7947],
    [-.2739, .5418, -.7947], [-.4432, .8766, .1876], [.4432, -.8766, -.1876], [.2739, -.5418, .7947],
    [-.5375, -.8221, .1876], [-.9807, .0545, -.1876], [.9807, -.0545, .1876], [.5375, .8221, -.1876]];
  const RING = [[1, 7, 10, 11, 5], [0, 5, 9, 8, 7], [3, 4, 11, 10, 6], [2, 6, 8, 9, 4], [2, 3, 9, 5, 11], [0, 11, 4, 9, 1],
    [2, 10, 7, 8, 3], [0, 1, 8, 6, 10], [1, 9, 3, 6, 7], [1, 5, 4, 3, 8], [0, 7, 6, 2, 11], [0, 10, 2, 4, 5]];
  const OPPOSITE = [3, 2, 1, 0, 7, 6, 5, 4, 11, 10, 9, 8];
  const GATEWAYS = [0, 1, 7];
  const TEAL = "#0f766e", INK = "#203038", NEAR = "#d9771c", FAR = "#7157bf", GOLD = "#f2b441";

  const W = 300, C = W / 2, R = 104;
  const f1 = v => v.toFixed(1);
  // The view turns the cell: view[i] is where port i points, x to the right, y up, z to the reader.
  const turned = (m, p) => [0, 1, 2].map(r => m[r][0] * p[0] + m[r][1] * p[1] + m[r][2] * p[2]);
  const times = (a, b) => a.map(row => [0, 1, 2].map(c => row[0] * b[0][c] + row[1] * b[1][c] + row[2] * b[2][c]));
  const HOME_VIEW = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  // A turn by an angle about an axis of length one (Rodrigues).
  function turnAbout([x, y, z], angle) {
    const c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
    return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]];
  }
  // A pushed port turns towards the reader, a little off the middle so that the shared slot stays in view.
  const AIM = [-.2112, .1772, .9613];
  const edges = [], faces = [];
  for (let i = 0; i < 12; i++) {
    RING[i].forEach((j, k) => {
      const l = RING[i][(k + 1) % 5];
      if (i < j) edges.push([i, j]);
      if (i < j && i < l) faces.push([i, j, l]);
    });
  }

  // A line from port a to port b that stops short of both, with an arrowhead at b.
  function arrow(X, Y, a, b, colour, tip) {
    const dx = X(b) - X(a), dy = Y(b) - Y(a), len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    return `<path d="M${f1(X(a) + 15 * ux)} ${f1(Y(a) + 15 * uy)}L${f1(X(b) - 19 * ux)} ${f1(Y(b) - 19 * uy)}" stroke="${colour}" stroke-width="3" stroke-linecap="round" fill="none" marker-end="url(#${tip})"/>`;
  }

  function cellSvg(sel, interactive, view = HOME_VIEW) {
    const PORT = BASE.map(p => turned(view, p));
    const X = i => C + R * PORT[i][0], Y = i => C - R * PORT[i][1];
    const frontEdge = new Set();
    let tint = "";
    for (const [a, b, c] of faces) {
      const depth = (PORT[a][2] + PORT[b][2] + PORT[c][2]) / 3;
      if (depth <= 0) continue;
      for (const [i, j] of [[a, b], [b, c], [a, c]]) frontEdge.add(Math.min(i, j) * 12 + Math.max(i, j));
      tint += `<path d="M${f1(X(a))} ${f1(Y(a))}L${f1(X(b))} ${f1(Y(b))}L${f1(X(c))} ${f1(Y(c))}Z" fill="${TEAL}" opacity="${(.03 + .1 * depth).toFixed(2)}"/>`;
    }
    let back = "", front = "";
    for (const [i, j] of edges) {
      const line = `<path d="M${f1(X(i))} ${f1(Y(i))}L${f1(X(j))} ${f1(Y(j))}"/>`;
      if (frontEdge.has(i * 12 + j)) front += line; else back += line;
    }
    const near = sel === null ? [] : RING[sel], far = near.map(j => OPPOSITE[j]);
    let over = "";
    near.forEach((p, k) => { over += arrow(X, Y, p, near[(k + 1) % 5], NEAR, "kc-tip-near"); });
    far.forEach((p, k) => { over += arrow(X, Y, p, far[(k + 2) % 5], FAR, "kc-tip-far"); });
    const order = PORT.map((p, i) => i).sort((a, b) => PORT[a][2] - PORT[b][2]);
    let ports = "";
    for (const i of order) {
      const isFront = PORT[i][2] > 0, gate = GATEWAYS.includes(i), picked = i === sel;
      const r = isFront ? 11.5 : 9.5;
      const ringOf = near.includes(i) ? NEAR : far.includes(i) ? FAR : null;
      const fill = picked ? GOLD : gate ? TEAL : isFront ? "#fff" : "#edf2f4";
      const stroke = picked ? INK : gate ? "#0b5a54" : isFront ? INK : "#8fa3ad";
      const ink = gate && !picked ? "#fff" : isFront || picked ? INK : "#5d7480";
      const halo = ringOf ? `<circle r="${r + 3.2}" fill="none" stroke="${ringOf}" stroke-width="2.4"/>`
        : sel !== null && OPPOSITE[sel] === i ? `<circle r="${r + 4}" fill="none" stroke="#8fa3ad" stroke-width="1.5" stroke-dasharray="3 3"/>` : "";
      const name = `Port ${i}${gate ? ", a gateway" : ""}`;
      ports += `<g transform="translate(${f1(X(i))} ${f1(Y(i))})"${interactive ? ` class="kc-port" role="button" tabindex="0" data-port="${i}" aria-label="${name}" aria-pressed="${picked}"` : ""}>` +
        (interactive ? '<circle r="19" fill="transparent"/>' : "") + halo +
        `<circle class="kc-dot" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${picked ? 2.2 : 1.5}"/>` +
        `<text y="3.7" text-anchor="middle" font-size="${isFront ? 10.5 : 9.5}" font-weight="700" fill="${ink}">${i}</text></g>`;
    }
    const tips = interactive ? `<defs><marker id="kc-tip-near" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto"><path d="M0 0 10 5 0 10z" fill="${NEAR}"/></marker>
      <marker id="kc-tip-far" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto"><path d="M0 0 10 5 0 10z" fill="${FAR}"/></marker></defs>` : "";
    const slot = `<rect x="${C - 6}" y="${C - 6}" width="12" height="12" rx="2.5" transform="rotate(45 ${C} ${C})" fill="${sel === null ? "#fff" : GOLD}" stroke="${sel === null ? "#8fa3ad" : INK}" stroke-width="1.4"/>`;
    const label = "The cell: an icosahedron with a port at each of its twelve corners. Ports 0, 1 and 7 are the gateways. A small square in the middle marks the slot that all ports share.";
    return `<svg viewBox="0 24 ${W} 252" role="${interactive ? "group" : "img"}" aria-label="${label}">${tips}
      <g fill="none" stroke="#a9bfc7" stroke-width="1.1" stroke-dasharray="3 3">${back}</g>${tint}
      <g fill="none" stroke="#51707a" stroke-width="1.5" stroke-linecap="round">${front}</g>${slot}${over}${ports}</svg>`;
  }

  // One triangle of the holographic screen with the three triangles across its sides.
  // labels: the text in each neighbour. go: home numbers, which turn the neighbours into buttons.
  function addressSvg({labels, go}) {
    const mid = "kc-door-" + (addressSvg.n = (addressSvg.n || 0) + 1);
    const A = [150, 71], B = [90, 175], D = [210, 175], G = [150, 140.3];
    const across = (p, q, r) => [p[0] + q[0] - r[0], p[1] + q[1] - r[1]];
    const path = (...pts) => "M" + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join("L") + "Z";
    const sides = [[A, B, D], [A, D, B], [B, D, A]];
    let far = "", nearby = "", doors = "";
    sides.forEach(([p, q, r], k) => {
      const n = across(p, q, r);
      far += `<path d="${path(p, n, across(p, n, q))}"/><path d="${path(q, n, across(q, n, p))}"/>`;
      const cx = (p[0] + q[0] + n[0]) / 3, cy = (p[1] + q[1] + n[1]) / 3;
      const body = `<path d="${path(p, q, n)}" fill="#e3f3f0" stroke="#7fb0a8" stroke-width="1.3" stroke-linejoin="round"/>
        <text x="${f1(cx)}" y="${f1(cy + 4)}" text-anchor="middle" font-size="12" font-weight="${go ? 700 : 500}" fill="#2c6e66">${labels[k]}</text>`;
      nearby += go ? `<g class="kc-nb" role="button" tabindex="0" data-go="${go[k]}" aria-label="Step through the gateway to home ${go[k]}">${body}</g>` : body;
      // the door: a gap in the side and a double arrow through it
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, len = Math.hypot(mx - G[0], my - G[1]);
      const ux = (mx - G[0]) / len, uy = (my - G[1]) / len, sx = (q[0] - p[0]) / 120, sy = (q[1] - p[1]) / 120;
      doors += `<path d="M${f1(mx - 9 * sx)} ${f1(my - 9 * sy)}L${f1(mx + 9 * sx)} ${f1(my + 9 * sy)}" stroke="#fffaf0" stroke-width="5" pointer-events="none"/>
        <path d="M${f1(mx - 13 * ux)} ${f1(my - 13 * uy)}L${f1(mx + 13 * ux)} ${f1(my + 13 * uy)}" stroke="${TEAL}" stroke-width="2.2" fill="none" pointer-events="none" marker-start="url(#${mid})" marker-end="url(#${mid})"/>`;
    });
    // the cell that sits at the address, drawn small
    // (a hexagon, the front face inside it, and the edges from that face to the rim)
    const at = (radius, turn) => [G[0] + radius * Math.cos(Math.PI / 2 + turn * Math.PI / 3), G[1] - 4 - radius * Math.sin(Math.PI / 2 + turn * Math.PI / 3)];
    const hex = [0, 1, 2, 3, 4, 5].map(k => at(17, k)), inner = [0, 2, 4].map(k => at(8.5, k));
    const spokes = inner.map((q, j) => [2 * j, 2 * j + 1, 2 * j + 5].map(k => `M${f1(q[0])} ${f1(q[1])}L${f1(hex[k % 6][0])} ${f1(hex[k % 6][1])}`).join("")).join("");
    const label = go ? `The selected home and the three homes across its sides: ${go.join(", ")}.` : "One triangle of the holographic screen with a small cell on it. A door in each of its three sides leads to a neighbouring triangle.";
    return `<svg viewBox="0 38 300 252" role="${go ? "group" : "img"}" aria-label="${label}">
      <defs><marker id="${mid}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="${TEAL}"/></marker></defs>
      <g fill="#f4f9f8" stroke="#c9dcd8" stroke-width="1" stroke-linejoin="round">${far}</g>${nearby}
      <path d="${path(A, B, D)}" fill="#fffaf0" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>${doors}
      <path d="${path(...hex)}" fill="#fff" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="${path(...inner)}${spokes}" fill="none" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/></svg>`;
  }

  // ---------- Start: what is inside a home ----------
  const host = get("inside-a-home");
  if (host) {
    const icon = body => `<svg viewBox="0 0 26 26" fill="none" stroke="#076f68" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
    const parts = [
      ["A notebook", icon('<rect x="6" y="3.5" width="14" height="19" rx="2"/><path d="M10 9h6M10 13h6M10 17h4"/>'),
        "Every page names its author, carries a stamp from the author’s own clock and lists the pages it was built on. The cell keeps each original once. It never erases a page and never rewrites one."],
      ["A clock", icon('<circle cx="13" cy="13" r="9.5"/><path d="M13 7.5V13l4 2.5"/>'),
        "A hand of its own, which moves when something happens at this cell. No clock rules them all."],
      ["Three gateways", icon('<path d="M13 3l10 17H3z"/><path d="M7 12l-4.5-2M19 12l4.5-2M13 20v4"/>'),
        "One for each neighbour. The cell notes which gateway every note used."],
      ["Twelve ports and their wiring", icon('<path d="M13 2.5l9 5.2v10.6l-9 5.2-9-5.2V7.7z"/><path d="M13 8l4.5 7.5h-9zM13 8V2.5M17.5 15.5l4.5 2.8M8.5 15.5L4 18.3"/>'),
        "The controls of the cell. The cell of our kit holds thirteen numbers inside, and a push on one port shifts those at two rings of five other ports. Try it in the picture."]
    ];
    host.innerHTML = `<h2 class="kid-h">What is inside a home, and how does it compute?</h2>
      <p class="kid-lead">The triangle of a home is its <b>address</b> on the holographic screen. Its three sides say who the three neighbours are. At that address sits a <b>cell</b>, a tiny machine. OPH calls it a native observer, the smallest kind of observer there is, and calls its shape an <b>echosahedron</b>. The cells are the processors of the holographic screen, and their design is unlike any chip in a laptop. Each has twelve <b>ports</b>, arranged like the twelve corners of an icosahedron, the solid with twenty triangular faces.</p>
      <p class="kid-lead">Three of the twelve ports are <b>gateways</b>, the doors of the story. Each faces one side of the triangle, and notes cross to a neighbour there and nowhere else. All twelve ports are also controls. A push on a port turns the inside of the cell a little, and the same push backwards undoes it. So three and twelve do different jobs. The three sides settle who talks to whom. The twelve ports settle what a cell can do.</p>
      <div class="kc-fig">
        <figure>${addressSvg({labels: ["neighbour", "neighbour", "neighbour"]})}<figcaption><b>The address.</b> One triangle of the holographic screen. A door in each side leads to a neighbour.</figcaption></figure>
        <figure><div data-kc-cell></div><figcaption><b>The cell at that address.</b> Twelve ports, numbered as in our kit. The three gateways are teal.</figcaption></figure>
        <p class="kf-verdict" data-kc-out aria-live="polite"></p>
      </div>
      <h3 class="kc-sub">What a cell holds</h3>
      <div class="kid-cards">${parts.map(([title, picture, text]) => `<article class="kid-card"><h4>${picture}${title}</h4><p>${text}</p></article>`).join("")}</div>
      <h3 class="kc-sub" id="cell-step">One step of the sharing rule, seen from inside a cell</h3>
      <ol class="kid-steps">
        <li><b>Look.</b> The cell reads the last page of its own notebook and the pages that its three neighbours show at the gateways.</li>
        <li><b>Compare.</b> Does a neighbour hold an original that this notebook lacks? Has everything arrived that the cell’s own next measurement waits for?</li>
        <li><b>Write.</b> The cell copies every missing original once. If a measurement of its own is due, it writes down the result, stamps it with its own clock and seals it. What the instrument reads comes from the starter kit.</li>
        <li><b>Pass on.</b> The new page stands at the gateways, where the neighbours find it on their next step.</li>
      </ol>
      <p class="kid-lead">Before such a step a neighbour knew something that this cell did not. After it their notebooks agree on that point. A disagreement has been repaired, and that is why OPH calls its rule a repair. A cell cannot think. It knows nothing beyond its own notebook and its three gateways. No master clock tells the cells when to act. A cell acts when the pages it waits for have arrived, and the computer behind this site runs the cells one at a time.</p>
      <p class="kid-note"><b>And the ports?</b> While the cells of our baby universes swap plain notes, no port is pushed. A cell only notes which gateway a note used. The ports are tested on benches of their own. On one of them Ada has two push-buttons, each wired to a gateway, and a button works only when a real payment goes through its door. <a href="#cell-status">See what that means for the forces Ada measures.</a></p>
      <h3 class="kc-sub" id="cell-compute">How can so simple a machine compute anything?</h3>
      <p class="kid-lead">A cell can remember, compare, copy and count, and nothing more. A transistor in a phone can do less: it switches on or off. A phone plays films because billions of transistors switch billions of times a second. A holographic screen works by the same trick of sheer numbers. The largest baby universe on this site has ${Kid.grouped(Kid.triangles(8))} cells, and the holographic screen of our universe has a number of cells with ${String(Kid.triangles(202)).length} digits. Space, time and particles are what the scientists read out of all those notebooks together.</p>
      <details class="dive" id="cell-twelve"><summary>Why twelve ports?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> Twelve ports are the fairest way to look around in three dimensions. And twelve well-behaved controls can only produce the pattern of forces that scientists know from their Standard Model.</p>
        <p><b>Six lines of sight.</b> A lump in space, such as an egg, takes six numbers to describe: three lengths and three tilts. A cell that is to notice every change of such a shape needs at least six lines of sight. If it is to notice each change equally well, any two of the six lines must meet at the same angle. Six lines can be placed like that in one way only. Each line has two ends, and the twelve ends are the corners of an icosahedron. OPH gives this as the reason for the shape of its cell.</p>
        <p><b>Twelve controls, three families.</b> The Standard Model of the scientists has twelve force carriers: the photon, three carriers of the weak force called W<sup>+</sup>, W<sup>−</sup> and Z, and eight gluons. Behind them stands a pattern of three families with 1, 3 and 8 members. OPH has a theorem about that pattern. Suppose the twelve pushes of a cell meet four demands.</p>
        <ol class="kid-steps">
          <li>Different pushes do different things.</li>
          <li>Every push can be undone.</li>
          <li>Where the order of two pushes makes a difference, that difference can itself be made with pushes.</li>
          <li>Each of the sixty ways to turn the whole cell can be made with pushes.</li>
        </ol>
        <p>Then the pushes split into three families of 1, 3 and 8, with the same mathematical pattern as the forces of the Standard Model. No other pattern is possible.</p>
        <p>The numbers 1, 3 and 8 count kinds of push. Physicists call them the generators of a symmetry. Calling one of them a photon or a gluon takes more: matter that feels the push and a detector that clicks. On the holographic screen that link is open.</p>
      </div></details>
      <details class="dive" id="cell-wiring"><summary>Is there special wiring inside a cell?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> Yes. Every port is wired to two rings of five other ports, and one number in that wiring is the golden ratio.</p>
        <p>Inside, the cell of our kit holds thirteen numbers: one for each port, and one in the middle that all ports share. A push mixes them. Click a port in the picture above. The push shifts the numbers of the five ports around it a little way round their ring. It shifts the numbers of the five ports around the opposite port along a five-pointed star, 1.618 times as strongly. Every push also stirs the middle number together with all twelve port numbers, in the same way whichever port is pushed.</p>
        <p>That 1.618 is the golden ratio, (1 + √5)/2, and nobody tuned it. In this wiring, demand 3 of the theorem holds for one positive strength only, and that strength is the golden ratio. With equal strengths for both rings, two pushes in two orders differ by something that no push can make.</p>
        <p>The wiring has a second talent. Push one port forwards and the opposite port backwards for the right length of time, and the ten numbers in the two rings have each moved two seats on. The whole inside of the cell has turned by two fifths of a full turn about the line through the two ports. The six lines of a cell give all sixty turns of demand 4.</p>
        <p>The three gateways are ports 0, 1 and 7, the corners of one face. When the page opens, that face looks straight at you.</p>
      </div></details>
      <details class="dive" id="cell-status"><summary>What do the ports do in the baby universes?</summary><div class="dive-body">
        <p class="kid-box"><b>Short answer.</b> They are installed and tested. During plain note swapping nobody pushes them, and on a test bench a payment through a gateway can push one. The forces that Ada measures come out of the starter kit.</p>
        <p><b>Tested on a bench.</b> The cell of our kit has the wiring of the picture, and it meets all four demands of the theorem. Its twelve pushes are all different. Each can be undone. All 144 pairs of pushes combine as demand 3 asks. All sixty turns of the cell can be made from pushes. The pushes split into families of 1, 3 and 8. Two gateways are enough to reach all twelve kinds of push, provided they can deliver fine pulses and their reverses. The test can fail: two ports on opposite sides of the cell reach two kinds only.</p>
        <p><b>Three gateways, twelve ports.</b> A cell meets its neighbours through three ports only. Could a fault at one of the other nine go unnoticed? A port can be wired like any of the eleven others, which makes 132 possible mix-ups. A test through one face of the cell leaves 99 of them untested. Mounting the same cell on four well-chosen faces tests all 132. On the bench we do the remounting and supply a steady reference signal. No holographic screen has run the four mountings.</p>
        <p><b>Elsewhere on this site.</b> In one workshop two neighbours point at nearby ports and compare signs. They agree 72.36% of the time, which is the quantum rule for two directions as far apart as two neighbouring ports. <a href="#clock-counter">Try it with a counter.</a></p>
        <p><b>Open.</b> While the cells of a baby universe swap plain notes, no port is pushed, so the theorem has no grip on Ada’s detectors there. On the benches the pushes act on a probe that we mounted. The forces she measures are handed over in the <a href="#kit">starter kit</a>. The theorem fixes the pattern of the forces. Their strengths, the charges of the particles and the link between a push and the matter that Ada detects are open questions.</p>
      </div></details>`;

    const stage = host.querySelector("[data-kc-cell]"), out = host.querySelector("[data-kc-out]");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let sel = null, view = HOME_VIEW, frame = 0;
    const say = k => k === null
      ? "Twelve ports, three of them gateways. Click a port to push it and see what the push does."
      : `${GATEWAYS.includes(k) ? `Port ${k} is a gateway. ` : ""}A push on port ${k} shifts what sits at the five ports around it, ringed in orange, a little way round their ring. It shifts what sits at the five ports around the opposite port, port ${OPPOSITE[k]}, ringed in purple, along a five-pointed star and 1.618 times as strongly. The slot in the middle, shared by all twelve ports, takes part in every push.`;
    const draw = () => { stage.innerHTML = cellSvg(sel, true, view); };
    // Turn the pushed port to the front by the shortest way, then hand the focus back.
    function turnTo(k, focus) {
      const from = view, a = turned(from, BASE[k]);
      let axis = [a[1] * AIM[2] - a[2] * AIM[1], a[2] * AIM[0] - a[0] * AIM[2], a[0] * AIM[1] - a[1] * AIM[0]];
      let size = Math.hypot(...axis);
      if (size < 1e-6) { axis = [a[1], -a[0], 0]; size = Math.hypot(...axis) || 1; }   // straight behind: any axis across
      axis = axis.map(x => x / size);
      const angle = Math.acos(Math.max(-1, Math.min(1, a[0] * AIM[0] + a[1] * AIM[1] + a[2] * AIM[2])));
      const began = performance.now(), length = calm ? 0 : 260 + 180 * angle;
      cancelAnimationFrame(frame);
      const step = now => {
        const t = length ? Math.min(1, (now - began) / length) : 1, eased = t * t * (3 - 2 * t);
        view = times(turnAbout(axis, angle * eased), from);
        draw();
        // every frame draws the cell anew, so a keyboard user gets the focus back each time
        if (focus) stage.querySelector(`[data-port="${k}"]`)?.focus({preventScroll: true});
        if (t < 1) frame = requestAnimationFrame(step);
      };
      step(began);
    }
    const pick = (el, keyboard) => {
      const k = Number(el.dataset.port);
      sel = sel === k ? null : k;
      out.textContent = say(sel);
      if (sel === null) { cancelAnimationFrame(frame); draw(); if (keyboard) stage.querySelector(`[data-port="${k}"]`)?.focus({preventScroll: true}); }
      else turnTo(k, keyboard);
    };
    stage.addEventListener("click", e => { const p = e.target.closest("[data-port]"); if (p) pick(p, false); });
    stage.addEventListener("keydown", e => {
      const p = e.target.closest("[data-port]");
      if (p && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(p, true); }
    });
    out.textContent = say(null);
    draw();
  }

  // ---------- Sphere lab: the address and the gateways of the selected home ----------
  const lab = get("instrument"), level3 = window.OPH_LEVEL3, title = get("home-title"), form = get("home-form"), input = get("home-input");
  if (lab && level3 && title && form && input) {
    const strip = document.createElement("section");
    strip.id = "lab-cell";
    strip.className = "kc-lab";
    strip.setAttribute("aria-label", "The address and the gateways of the selected home");
    lab.insertAdjacentElement("afterend", strip);
    let shown = null;
    const show = () => {
      const id = Number(input.value), home = level3.homes[id];
      if (!home || id === shown) return;
      shown = id;
      const [a, b, c] = home.neighbors;
      strip.innerHTML = `<div class="kc-lab-fig">${addressSvg({labels: home.neighbors.map(n => "home " + n), go: home.neighbors})}</div>
        <div><h3 class="kc-sub">Inside home ${id}</h3>
        <p class="kf-p">The triangle is the address of this home, and a cell sits on it. The cell keeps the notebook in the panel. Its three gateways lead to homes ${a}, ${b} and ${c}, and every note from another home came in through one of them. Click a neighbour to step through a gateway.</p>
        <p class="kf-p"><a href="#inside-a-home">What is inside a home, and how does it compute? →</a></p></div>`;
    };
    const go = el => { input.value = el.dataset.go; form.requestSubmit(); };
    strip.addEventListener("click", e => { const n = e.target.closest("[data-go]"); if (n) go(n); });
    strip.addEventListener("keydown", e => {
      const n = e.target.closest("[data-go]");
      if (n && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); go(n); strip.querySelector("[data-go]")?.focus(); }
    });
    new MutationObserver(show).observe(title, {childList: true, characterData: true, subtree: true});
    show();
  }
})();
