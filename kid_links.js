"use strict";

// Where OPH meets fields with a long literature.
// Start page: three worlds grown from one rule, running side by side.
// Related ideas tab: the fields, sorted by the steps of the recipe on the
// Start page, with four things to try. Other tabs get one line that points here.
(() => {
  const $ = id => document.getElementById(id);
  const F = window.KidFig, M = window.OPH_MATCH_HISTORY;
  const INK = "#142d43", MUTED = "#506579", LINE = "#d7e1e7", GREY = "#8ea1b1";
  const TEAL = "#087c72", GOLD = "#e2a93b", PURPLE = "#7157bf", BLUE = "#3b78b8", ORANGE = "#c9741f";
  const still = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const whole = n => Math.round(n).toLocaleString("en-US");
  const sup = n => String(n).replace(/[0-9-]/g, c => "⁰¹²³⁴⁵⁶⁷⁸⁹"[c] || "⁻");

  // A small repeatable random source, so that a picture can be replayed.
  const dice = seed => { let s = (seed >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
  const rgb = c => c[0] === "#" ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c.match(/\d+/g).slice(0, 3).map(Number);
  const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join(",")})`; };

  // Size a canvas to its box. Returns a context that draws in CSS pixels.
  function fit(canvas) {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) return null;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return {ctx, w, h};
  }

  // ---- One clock for every moving picture ------------------------------------
  // A picture runs only while it is on screen, in the open tab.
  const actors = [];
  let raf = 0, last = 0;
  const watcher = "IntersectionObserver" in window ? new IntersectionObserver(list => {
    for (const e of list) { const a = actors.find(a => a.host === e.target); if (a) a.seen = e.isIntersecting; }
    kick();
  }, {rootMargin: "120px"}) : null;
  function frame(now) {
    raf = 0;
    const dt = Math.min(.08, Math.max(0, (now - last) / 1000));
    last = now;
    let busy = false;
    for (const a of actors) {
      if (!a.seen || a.host.offsetParent === null) continue;
      const on = a.playing();
      if (on) { a.step(dt); busy = true; }
      if (on || a.dirty) { a.draw(); a.dirty = false; }
    }
    if (busy) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function actor(host, o) {
    const a = Object.assign({host, seen: !watcher, dirty: true}, o);
    actors.push(a);
    if (watcher) watcher.observe(host);
    return a;
  }
  const redrawAll = () => { for (const a of actors) a.dirty = true; kick(); };
  window.addEventListener("resize", redrawAll);
  window.addEventListener("oph:tab", redrawAll);

  // ---- Tooltips ---------------------------------------------------------------
  const TIPS = {
    irreducible: {title: "Computational irreducibility", text: "Some rules have no shortcut. To learn what they do at step one million you have to carry out every step before it. Stephen Wolfram gave the idea its name in the 1980s.", more: ["#related-complexity", "When there is no shortcut"]},
    invariance: {title: "Causal invariance", text: "A rule has it when the web of causes and effects comes out the same, whichever order the updates are done in. Nobody inside such a world can tell which order was used.", more: ["#related-wolfram", "Wolfram’s rewriting networks"]},
    abelian: {title: "Abelian", text: "The mathematicians’ word for “the order does not matter”, as in 2 + 3 = 3 + 2. It honours Niels Henrik Abel, a Norwegian who died in 1829 at the age of 26.", more: ["#related-sandpiles", "Try the sandpile"]},
    hypergraph: {title: "Hypergraph", text: "A network in which one link may join more than two points. An ordinary link joins exactly two."},
    universal: {title: "Universal computer", text: "A system that can carry out any computation a laptop can, given enough room and time. The Game of Life is one. So is Rule 110."},
    entropy: {title: "Entropy", text: "A count of how many hidden arrangements fit what you can see. One bit of entropy is one yes-or-no question whose answer you lack."},
    horizon: {title: "Horizon", text: "A limit on the light an observer can receive. If accelerated expansion continues fast enough forever, some signals sent today will never reach that observer. A model is needed to infer that future limit."},
    planck: {title: "Planck length", text: "1.6 × 10⁻³⁵ metres, the length at which gravity and quantum physics matter equally. A proton is a hundred billion billion times larger."}
  };
  const tip = (key, label) => `<button type="button" class="kid-tip" data-tip="${key}" aria-expanded="false">${label}</button>`;
  function tips() {
    const box = document.createElement("div");
    box.className = "kid-tipbox";
    box.id = "kid-tipbox";
    box.setAttribute("role", "tooltip");
    box.hidden = true;
    document.body.appendChild(box);
    let owner = null, pinned = false, timer = 0;
    function place() {
      const r = owner.getBoundingClientRect(), bw = box.offsetWidth, bh = box.offsetHeight, page = document.documentElement.clientWidth;
      const x = Math.max(10, Math.min(page - bw - 10, r.left + r.width / 2 - bw / 2));
      const above = r.top > bh + 14;
      box.style.left = x + window.scrollX + "px";
      box.style.top = (above ? r.top - bh - 9 : r.bottom + 9) + window.scrollY + "px";
    }
    function close() {
      clearTimeout(timer);
      if (!owner) return;
      owner.setAttribute("aria-expanded", "false");
      owner.removeAttribute("aria-describedby");
      owner = null;
      pinned = false;
      box.hidden = true;
    }
    const later = () => { clearTimeout(timer); timer = setTimeout(close, 200); };
    function show(el, pin) {
      const t = TIPS[el.dataset.tip];
      if (!t) return;
      if (owner && owner !== el) close();
      clearTimeout(timer);
      owner = el;
      pinned = pin;
      box.innerHTML = `<b>${t.title}</b>${t.text}${t.more ? ` <a href="${t.more[0]}">${t.more[1]} →</a>` : ""}`;
      box.hidden = false;
      el.setAttribute("aria-expanded", "true");
      el.setAttribute("aria-describedby", "kid-tipbox");
      place();
    }
    document.addEventListener("click", e => {
      const el = e.target.closest(".kid-tip");
      if (el) { if (owner === el && pinned) close(); else show(el, true); return; }
      if (owner && (!e.target.closest(".kid-tipbox") || e.target.closest("a"))) close();
    });
    document.addEventListener("mouseover", e => {
      const el = e.target.closest(".kid-tip");
      if (el) { if (!pinned) show(el, false); } else if (e.target.closest(".kid-tipbox")) clearTimeout(timer);
    });
    document.addEventListener("mouseout", e => { if (owner && !pinned && e.target.closest(".kid-tip,.kid-tipbox")) later(); });
    document.addEventListener("focusin", e => { const el = e.target.closest(".kid-tip"); if (el && !pinned) show(el, false); });
    document.addEventListener("focusout", e => { if (owner && !pinned && e.target.closest(".kid-tip")) later(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && owner) { const o = owner; close(); o.focus(); } });
    window.addEventListener("resize", () => { if (owner) place(); });
    window.addEventListener("oph:tab", close);
  }

  // ---- Start page: three worlds from one rule ---------------------------------
  // World 1. A cellular automaton with one clock: the Game of Life on a grid
  // that wraps around. A fresh blob is dropped in when the grid goes quiet.
  function lifeWorld(canvas, live) {
    const C = 40, R = 25, rnd = dice(20261226);
    let a = new Uint8Array(C * R), b = new Uint8Array(C * R), tick = 0, wait = 0, quiet = 0, before = -1;
    const blob = () => {
      const cx = Math.floor(rnd() * C), cy = Math.floor(rnd() * R);
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (rnd() < .45) a[((cy + y + R) % R) * C + (cx + x + C) % C] = 1;
    };
    for (let i = 0; i < a.length; i++) a[i] = rnd() < .3 ? 1 : 0;
    function step() {
      let alive = 0;
      for (let y = 0; y < R; y++) {
        const up = ((y + R - 1) % R) * C, mid = y * C, down = ((y + 1) % R) * C;
        for (let x = 0; x < C; x++) {
          const l = (x + C - 1) % C, r = (x + 1) % C;
          const n = a[up + l] + a[up + x] + a[up + r] + a[mid + l] + a[mid + r] + a[down + l] + a[down + x] + a[down + r];
          const v = n === 3 || (n === 2 && a[mid + x]) ? 1 : 0;
          b[mid + x] = v;
          alive += v;
        }
      }
      [a, b] = [b, a];
      tick++;
      quiet = alive === before ? quiet + 1 : 0;
      before = alive;
      if (quiet > 14 || alive < 12) { blob(); quiet = 0; }
    }
    return {
      step(dt) { wait += dt; while (wait > .13) { wait -= .13; step(); } },
      draw() {
        const f = fit(canvas);
        if (!f) return;
        const {ctx, w, h} = f, s = w / C;
        ctx.fillStyle = "#f1f6f8";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = INK;
        for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (a[y * C + x]) ctx.fillRect(x * s + .7, y * s + .7, s - 1.4, s - 1.4);
        live.textContent = `tick ${whole(tick)} · every square updates on the same tick`;
      }
    };
  }

  // World 2. A rewriting network: wherever two links leave the same point,
  // swap them for four links and one new point. One swap at a time.
  function rewriteWorld(canvas, live) {
    const rnd = dice(137);
    let nodes, edges, swaps, pick, wait, rest, view = null;
    function reset() {
      nodes = [[0, -.5], [-.6, .45], [.6, .45]].map(([x, y]) => ({x, y, vx: 0, vy: 0, age: 1}));
      edges = [[0, 1, 1], [0, 2, 1]];
      swaps = 0; pick = null; wait = 0; rest = 0;
    }
    reset();
    function matches() {
      const from = new Map(), out = [];
      edges.forEach((e, i) => { if (!from.has(e[0])) from.set(e[0], []); from.get(e[0]).push(i); });
      for (const list of from.values()) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) out.push([list[i], list[j]]);
      return out;
    }
    function swap() {
      const [i, j] = pick, x = edges[i][0], y = edges[i][1], z = edges[j][1], w = nodes.length;
      const px = (nodes[y].x + nodes[z].x) / 2, py = (nodes[y].y + nodes[z].y) / 2, away = Math.hypot(px - nodes[x].x, py - nodes[x].y) || 1;
      nodes.push({x: px + (px - nodes[x].x) / away * .35 + (rnd() - .5) * .2, y: py + (py - nodes[x].y) / away * .35 + (rnd() - .5) * .2, vx: 0, vy: 0, age: 0});
      edges = edges.filter((_, k) => k !== i && k !== j);
      edges.push([x, z, 0], [x, w, 0], [y, w, 0], [z, w, 0]);
      swaps++;
      pick = null;
    }
    function relax(dt) {
      const n = nodes.length, k = .8;
      for (const p of nodes) { p.fx = -p.x * .08; p.fy = -p.y * .08; }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const a = nodes[i], b = nodes[j];
        let dx = a.x - b.x, dy = a.y - b.y;
        const f = k * k / (dx * dx + dy * dy + .02);
        dx *= f; dy *= f;
        a.fx += dx; a.fy += dy; b.fx -= dx; b.fy -= dy;
      }
      for (const [u, v] of edges) {
        const a = nodes[u], b = nodes[v];
        let dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) + .001, f = (d - k * .7) * 1.5 / d;
        dx *= f; dy *= f;
        a.fx += dx; a.fy += dy; b.fx -= dx; b.fy -= dy;
      }
      for (const p of nodes) {
        p.vx = (p.vx + p.fx * dt * 7) * .8;
        p.vy = (p.vy + p.fy * dt * 7) * .8;
        const s = Math.hypot(p.vx, p.vy);
        if (s > 3) { p.vx *= 3 / s; p.vy *= 3 / s; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.age = Math.min(1, p.age + dt * 2.2);
      }
      for (const e of edges) e[2] = Math.min(1, e[2] + dt * 1.6);
    }
    return {
      step(dt) {
        relax(dt);
        if (rest > 0) { rest -= dt; if (rest <= 0) reset(); return; }
        wait += dt;
        if (!pick && wait > .34) { const m = matches(); pick = m[Math.floor(rnd() * m.length)]; wait = 0; }
        else if (pick && wait > .22) { swap(); wait = 0; if (nodes.length >= 42) rest = 2.2; }
      },
      draw() {
        const f = fit(canvas);
        if (!f) return;
        const {ctx, w, h} = f;
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const p of nodes) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
        const want = {cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, s: Math.min((w - 36) / Math.max(.8, x1 - x0), (h - 36) / Math.max(.8, y1 - y0))};
        view = view ? {cx: view.cx + (want.cx - view.cx) * .1, cy: view.cy + (want.cy - view.cy) * .1, s: view.s + (want.s - view.s) * .1} : want;
        const X = p => w / 2 + (p.x - view.cx) * view.s, Y = p => h / 2 + (p.y - view.cy) * view.s;
        ctx.fillStyle = "#f1f6f8";
        ctx.fillRect(0, 0, w, h);
        ctx.lineCap = "round";
        edges.forEach((e, i) => {
          const hot = pick && (pick[0] === i || pick[1] === i);
          ctx.strokeStyle = hot ? ORANGE : mix(TEAL, "#7d8fa0", e[2]);
          ctx.lineWidth = hot ? 3 : 1.2 + (1 - e[2]) * 1.6;
          ctx.beginPath();
          ctx.moveTo(X(nodes[e[0]]), Y(nodes[e[0]]));
          ctx.lineTo(X(nodes[e[1]]), Y(nodes[e[1]]));
          ctx.stroke();
        });
        for (const p of nodes) {
          ctx.fillStyle = mix(TEAL, INK, p.age);
          ctx.beginPath();
          ctx.arc(X(p), Y(p), 2.6 + (1 - p.age) * 3, 0, 7);
          ctx.fill();
        }
        live.textContent = `swap ${swaps} · one at a time, wherever the pattern fits`;
      }
    };
  }

  // World 3. A Level 1 screen of 80 homes. A home may write its next page when
  // its three neighbours have written the page before. The computer serves the
  // homes that are ready in a random order.
  function screenWorld(canvas, live) {
    const t = (1 + Math.sqrt(5)) / 2;
    const unit = p => { const r = Math.hypot(...p); return p.map(v => v / r); };
    const V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(unit);
    const big = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const halfway = new Map();
    const mid = (a, b) => {
      const key = a < b ? a + "-" + b : b + "-" + a;
      if (!halfway.has(key)) { halfway.set(key, V.length); V.push(unit(V[a].map((v, i) => v + V[b][i]))); }
      return halfway.get(key);
    };
    const faces = [];
    for (const [a, b, c] of big) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); faces.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); }
    const N = faces.length, sides = new Map(), next = faces.map(() => []);
    faces.forEach((f, i) => f.forEach((a, k) => {
      const b = f[(k + 1) % 3], key = a < b ? a + "-" + b : b + "-" + a;
      if (sides.has(key)) { const j = sides.get(key); next[i].push(j); next[j].push(i); } else sides.set(key, i);
    }));
    const centre = faces.map(f => unit([0, 1, 2].map(k => V[f[0]][k] + V[f[1]][k] + V[f[2]][k])));
    const ALL = (1n << BigInt(N)) - 1n;
    const count = x => { let n = 0; while (x) { n += Number(x & 1n); x >>= 1n; } return n; };

    let rnd = dice(202), book, heard, flash, visits, wait, rest, turn = 0, before = null, verdict = "", say = 0, line = "";
    function reset() {
      book = faces.map((_, i) => [1n << BigInt(i)]);
      heard = new Float32Array(N).fill(1 / N);
      flash = new Float32Array(N);
      visits = 0; wait = 0; rest = 0; verdict = "";
    }
    reset();
    const full = h => book[h][book[h].length - 1] === ALL;
    const ready = h => !full(h) && next[h].every(n => book[n].length >= book[h].length);
    function serve() {
      const list = [];
      for (let h = 0; h < N; h++) if (ready(h)) list.push(h);
      if (!list.length) return false;
      const h = list[Math.floor(rnd() * list.length)], k = book[h].length - 1;
      let page = book[h][k];
      for (const n of next[h]) page |= book[n][k];
      book[h].push(page);
      heard[h] = count(page) / N;
      flash[h] = 1;
      visits++;
      return true;
    }
    function finish() {
      const now = book.map(b => b.map(p => p.toString(36)).join(",")).join("|");
      verdict = before === null ? `Every home has heard from all ${N}. The computer made ${whole(visits)} visits in a random order.`
        : `Every home has heard from all ${N} after ${whole(visits)} visits in a new order. Compared with the last run, page for page: ${now === before ? "identical notebooks" : "different notebooks"}.`;
      before = now;
      rest = 4.5;
    }
    return {
      again() { reset(); },
      step(dt) {
        turn += dt * .32;
        for (let h = 0; h < N; h++) flash[h] = Math.max(0, flash[h] - dt * 3.2);
        if (rest > 0) { rest -= dt; if (rest <= 0) reset(); return; }
        wait += dt * 105;
        while (wait >= 1) { wait -= 1; if (!serve()) { finish(); break; } }
        say -= dt;
      },
      draw() {
        const f = fit(canvas);
        if (!f) return;
        const {ctx, w, h} = f, r = Math.min(w, h) * .45, cx = w / 2, cy = h / 2;
        const ca = Math.cos(turn), sa = Math.sin(turn), cb = Math.cos(.42), sb = Math.sin(.42);
        const spin = p => { const x = p[0] * ca + p[2] * sa, z = -p[0] * sa + p[2] * ca; return [x, p[1] * cb - z * sb, p[1] * sb + z * cb]; };
        const P = V.map(spin);
        ctx.fillStyle = "#f1f6f8";
        ctx.fillRect(0, 0, w, h);
        ctx.lineJoin = "round";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `600 ${Math.max(8, r * .085).toFixed(1)}px ui-sans-serif,system-ui,sans-serif`;
        let low = null, high = null;
        for (let i = 0; i < N; i++) {
          const c = spin(centre[i]);
          if (c[2] <= .02) continue;
          const [a, b, d] = faces[i];
          ctx.beginPath();
          ctx.moveTo(cx + P[a][0] * r, cy - P[a][1] * r);
          ctx.lineTo(cx + P[b][0] * r, cy - P[b][1] * r);
          ctx.lineTo(cx + P[d][0] * r, cy - P[d][1] * r);
          ctx.closePath();
          ctx.fillStyle = flash[i] > .02 ? mix(mix("#e4f0ee", TEAL, heard[i]), GOLD, flash[i]) : mix("#e4f0ee", TEAL, heard[i]);
          ctx.fill();
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 1;
          ctx.stroke();
          if (c[2] > .6) {
            ctx.fillStyle = heard[i] > .5 ? "#fff" : INK;
            ctx.fillText(String(book[i].length), cx + c[0] * r, cy - c[1] * r);
            if (low === null || book[i].length < book[low].length) low = i;
            if (high === null || book[i].length > book[high].length) high = i;
          }
        }
        if (verdict) line = verdict;
        else if (say <= 0 && low !== null) { say = .6; line = book[high].length === book[low].length ? `every home in view is on page ${book[low].length}` : `home ${high} is on page ${book[high].length} · home ${low} is on page ${book[low].length}`; }
        live.textContent = line;
      }
    };
  }

  function rules() {
    const host = $("kid-rules");
    if (!host) return;
    const world = (key, title, when, mark, facts) => `<article class="kw-world${mark ? " ours" : ""}">
        <header><h3>${title}</h3><span>${when}</span></header>
        <div class="kw-stage"><canvas class="kid-canvas" data-world="${key}" role="img" aria-label="${title}, running"></canvas></div>
        <p class="kw-live" data-live="${key}" aria-hidden="true"></p>
        ${facts.map(([k, v]) => `<div class="kw-fact"><span>${k}</span><p>${v}</p></div>`).join("")}</article>`;
    host.innerHTML = `<h2 class="kid-h">Is this like the Game of Life?</h2>
      <p class="kid-lead">A little. People have tried for decades to grow a whole world from one small rule. Here are three such worlds, running side by side. The third is the kind this site is about.</p>
      <div class="kw-row">
        ${world("life", "A cellular automaton", "the Game of Life, 1970", false, [
          ["Made of", "squares on a grid, each on or off"],
          ["The rule", "count your eight neighbours: with three you switch on, with two you stay as you are, otherwise you switch off"],
          ["Who keeps time", "one clock for the whole grid"],
          ["The world is", "the grid, seen from outside"]])}
        ${world("rewrite", "A rewriting network", "Wolfram Physics Project, 2020", false, [
          ["Made of", "points and links, nothing else"],
          ["The rule", "find a small pattern of links and swap it for another. Here two links that leave the same point become four"],
          ["Who keeps time", "nobody. Only cause and effect count"],
          ["The world is", "the network. It is space itself, and it keeps growing"]])}
        ${world("screen", "An OPH holographic screen", "this site", true, [
          ["Made of", "cells on the triangles of a ball. Each cell has a notebook, a clock and twelve ports"],
          ["The rule", "copy what is new from the last page of your three neighbours. A gold flash is a home writing a page. The greener a home, the more homes it has heard from"],
          ["Who keeps time", "every observer has a clock of its own. The computer picks one home at a time, so homes can be on different pages. The number on a triangle says how many pages it has written"],
          ["The world is", "what the observers inside can record and agree on"]])}
      </div>
      <p class="kw-swipe">Swipe sideways for the other two worlds.</p>
      <div class="kd-jumps kw-buttons"><button type="button" data-kw="play" aria-pressed="${!still}">${still ? "Play" : "Pause"}</button><button type="button" data-kw="again">Pick the homes in a new order</button></div>
      <p class="kf-p">In the third world the computer picks the next home at random. Run it twice and every notebook still comes out the same, page for page, so nobody inside can tell which order was used. Wolfram looks for the same property in his networks and calls it ${tip("invariance", "causal invariance")}.</p>
      <p class="kf-p">All three worlds share one nuisance. For most rules of this kind there is no shortcut: to find out what happens you have to run every step. That is ${tip("irreducible", "computational irreducibility")}. The Level 202 holographic screen has far too many steps to run. So we run small holographic screens step by step, follow one patch of the big one, and use a shortcut only where we have one, such as the doubling rule for size. <a href="#related">Who else works on ideas like these? →</a></p>`;
    let playing = !still;
    const live = key => host.querySelector(`[data-live="${key}"]`), stage = key => host.querySelector(`[data-world="${key}"]`);
    const worlds = {life: lifeWorld(stage("life"), live("life")), rewrite: rewriteWorld(stage("rewrite"), live("rewrite")), screen: screenWorld(stage("screen"), live("screen"))};
    for (const key in worlds) actor(stage(key), {playing: () => playing, step: worlds[key].step, draw: worlds[key].draw});
    host.addEventListener("click", e => {
      const b = e.target.closest("[data-kw]");
      if (!b) return;
      if (b.dataset.kw === "play") { playing = !playing; b.textContent = playing ? "Pause" : "Play"; b.setAttribute("aria-pressed", String(playing)); }
      else { worlds.screen.again(); playing = true; const p = host.querySelector('[data-kw="play"]'); p.textContent = "Pause"; p.setAttribute("aria-pressed", "true"); }
      redrawAll();
    });
  }

  // ---- Related ideas: four things to try ---------------------------------------
  // 1. Events and their order. Time runs up, light travels along the diagonals.
  function orderDemo(host) {
    const N = 60;
    let seed = 4, wide = 0, pts = [], links = [], up = [], down = [], sel = 0, box = null;
    host.innerHTML = `<div class="kr-fig" data-fig></div>
      <div class="kd-jumps kr-buttons"><button type="button" data-go="-1">← Earlier event</button><button type="button" data-go="1">Later event →</button><button type="button" data-go="new">Sprinkle new events</button></div>
      <p class="kf-verdict" data-out aria-live="polite"></p>`;
    const fig = host.querySelector("[data-fig]"), out = host.querySelector("[data-out]");
    const reaches = (a, b) => b.t - a.t > Math.abs(b.x - a.x);
    function sprinkle() {
      const r = dice(seed * 7919);
      pts = Array.from({length: N}, () => ({x: r() * wide, t: r()})).sort((a, b) => a.t - b.t);
      links = [];
      up = pts.map(() => ({n: 0, via: -1}));
      down = pts.map(() => ({n: 0, via: -1}));
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (reaches(pts[i], pts[j])) {
        if (up[i].n + 1 > up[j].n) up[j] = {n: up[i].n + 1, via: i};
        let direct = true;
        for (let k = i + 1; k < j && direct; k++) if (reaches(pts[i], pts[k]) && reaches(pts[k], pts[j])) direct = false;
        if (direct) links.push([i, j]);
      }
      for (let i = N - 1; i >= 0; i--) for (let j = i + 1; j < N; j++) if (reaches(pts[i], pts[j]) && down[j].n + 1 > down[i].n) down[i] = {n: down[j].n + 1, via: j};
      sel = pts.reduce((best, p, i) => Math.hypot(p.x - wide / 2, p.t - .5) < Math.hypot(pts[best].x - wide / 2, pts[best].t - .5) ? i : best, 0);
    }
    const draw = w => {
      const shape = w < 520 ? 1.15 : 1.9;
      if (shape !== wide) { wide = shape; sprinkle(); }
      const L = 30, T = 10, B = 26, pw = w - L - 8, ph = pw / wide, h = T + ph + B;
      const X = x => L + x / wide * pw, Y = t => T + (1 - t) * ph;
      box = {L, T, pw, ph};
      const e = pts[sel], chain = new Set([sel]);
      for (let i = sel; up[i].via >= 0; i = up[i].via) chain.add(up[i].via);
      for (let i = sel; down[i].via >= 0; i = down[i].via) chain.add(down[i].via);
      let past = 0, future = 0, s = `<defs><clipPath id="kr-order-clip"><rect x="${L}" y="${T}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" rx="8"/></clipPath></defs>`;
      s += `<rect x="${L}" y="${T}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" rx="8" fill="#f6f9fb" stroke="${LINE}"/>`;
      s += `<g clip-path="url(#kr-order-clip)"><path d="M${X(e.x).toFixed(1)} ${Y(e.t).toFixed(1)}L${X(e.x - (1 - e.t)).toFixed(1)} ${Y(1).toFixed(1)}H${X(e.x + (1 - e.t)).toFixed(1)}Z" fill="${ORANGE}" opacity=".13"/>
        <path d="M${X(e.x).toFixed(1)} ${Y(e.t).toFixed(1)}L${X(e.x - e.t).toFixed(1)} ${Y(0).toFixed(1)}H${X(e.x + e.t).toFixed(1)}Z" fill="${BLUE}" opacity=".13"/>`;
      for (const [i, j] of links) {
        const on = chain.has(i) && chain.has(j) && (up[j].via === i || down[i].via === j);
        s += F.seg(X(pts[i].x), Y(pts[i].t), X(pts[j].x), Y(pts[j].t), {stroke: on ? INK : "#cfd9e0", width: on ? 2.4 : 1});
      }
      s += "</g>";
      pts.forEach((p, i) => {
        const was = reaches(p, e), will = reaches(e, p);
        past += was; future += will;
        s += i === sel ? F.dot(X(p.x), Y(p.t), 8, PURPLE, {stroke: "#fff", width: 2.5}) : F.dot(X(p.x), Y(p.t), 4.4, was ? BLUE : will ? ORANGE : "#a9b6c1", {stroke: "#fff", width: 1});
      });
      s += F.txt(X(e.x), Y(1) + 15, "its future", {anchor: F.anchorFor(X(e.x), w, 50), size: 11.5, weight: 700, fill: ORANGE, halo: true});
      s += F.txt(X(e.x), Y(0) - 7, "its past", {anchor: F.anchorFor(X(e.x), w, 50), size: 11.5, weight: 700, fill: BLUE, halo: true});
      s += F.txt(14, T + ph / 2, "later →", {anchor: "middle", size: 11, rotate: -90}) + F.txt(L + pw / 2, h - 6, "space →", {anchor: "middle", size: 11});
      const others = N - 1 - past - future, len = up[sel].n + down[sel].n;
      out.innerHTML = `<b>${past}</b> of the other ${N - 1} events could have sent a signal to the purple one. It could have sent one to <b>${future}</b>. The remaining <b>${others}</b> are out of reach: too far away for the time there was. The longest chain through it has <b>${len} links</b> from bottom to top. A causal set counts time in such links.`;
      return F.frame(w, h, s, `Sixty events in space and time. For the chosen event, ${past} lie in its past, ${future} in its future and ${others} out of reach.`);
    };
    const render = F.figure(fig, draw);
    const near = ev => {
      if (!box) return -1;
      const r = fig.getBoundingClientRect(), x = (ev.clientX - r.left - box.L) / box.pw * wide, t = 1 - (ev.clientY - r.top - box.T) / box.ph;
      let best = -1, d = .06;
      pts.forEach((p, i) => { const q = Math.hypot(p.x - x, p.t - t); if (q < d) { d = q; best = i; } });
      return best;
    };
    const choose = ev => { const i = near(ev); if (i >= 0 && i !== sel) { sel = i; render(); } };
    fig.addEventListener("pointermove", ev => { if (ev.pointerType === "mouse") choose(ev); });
    fig.addEventListener("click", choose);
    host.addEventListener("click", ev => {
      const b = ev.target.closest("[data-go]");
      if (!b) return;
      if (b.dataset.go === "new") { seed++; sprinkle(); } else sel = Math.max(0, Math.min(N - 1, sel + Number(b.dataset.go)));
      render();
    });
  }

  // 2. Two boards of sand, the same grains, two orders of toppling.
  function sandDemo(host) {
    const N = 17, mid = (N - 1) / 2 * N + (N - 1) / 2, rnd = dice(1990);
    const shade = ["#f3f6f8", "#cfe6e2", "#7fc2b8", "#0d6f66"];
    host.innerHTML = `<div class="kr-boards">
        <figure><div class="kw-stage"><canvas class="kid-canvas sq" role="img" aria-label="A board of sand that topples row by row"></canvas></div><figcaption><b>Board A</b> topples row by row, from the top left <span data-n="0"></span></figcaption></figure>
        <figure><div class="kw-stage"><canvas class="kid-canvas sq" role="img" aria-label="A board of sand that topples at random"></canvas></div><figcaption><b>Board B</b> topples a square picked at random <span data-n="1"></span></figcaption></figure>
      </div>
      <div class="kid-keys" aria-hidden="true">${shade.map((c, i) => `<span><i style="background:${c};border-radius:3px;border:1px solid #dbe4ea"></i>${i} grain${i === 1 ? "" : "s"}</span>`).join("")}<span><i style="background:${GOLD};border-radius:3px"></i>4 or more: about to topple</span></div>
      <div class="kd-jumps kr-buttons"><button type="button" data-pour="mid">Pour 300 grains in the middle</button><button type="button" data-pour="rain">Sprinkle 300 grains all over</button><button type="button" data-pour="clear">Sweep both boards</button></div>
      <p class="kf-verdict" data-out aria-live="polite"></p>`;
    const out = host.querySelector("[data-out]");
    const boards = Array.from(host.querySelectorAll("canvas")).map((canvas, i) => ({canvas, h: new Int32Array(N * N), topples: 0, label: host.querySelector(`[data-n="${i}"]`)}));
    let rate = 0, owed = 0, said = null;
    const unstable = b => { for (let i = 0; i < b.h.length; i++) if (b.h[i] >= 4) return true; return false; };
    function topple(b, i) {
      const x = i % N, y = (i - x) / N;
      b.h[i] -= 4;
      if (x > 0) b.h[i - 1]++;
      if (x < N - 1) b.h[i + 1]++;
      if (y > 0) b.h[i - N]++;
      if (y < N - 1) b.h[i + N]++;
      b.topples++;
    }
    // Board A takes the first square that is too high. Board B takes any of them.
    function one(b, random) {
      if (!random) { for (let i = 0; i < b.h.length; i++) if (b.h[i] >= 4) { topple(b, i); return true; } return false; }
      const list = [];
      for (let i = 0; i < b.h.length; i++) if (b.h[i] >= 4) list.push(i);
      if (!list.length) return false;
      topple(b, list[Math.floor(rnd() * list.length)]);
      return true;
    }
    function settleNow() { boards.forEach((b, k) => { while (one(b, k === 1)); }); }
    function pour(kind, quick) {
      if (kind === "clear") boards.forEach(b => { b.h.fill(0); b.topples = 0; });
      else {
        const grains = kind === "mid" ? Array(300).fill(mid) : Array.from({length: 300}, () => Math.floor(rnd() * N * N));
        boards.forEach(b => { for (const i of grains) b.h[i]++; });
      }
      // The work ahead is the same on both boards, so one dry run sets the pace.
      const dry = {h: boards[0].h.slice(), topples: 0};
      while (one(dry, false));
      rate = Math.max(40, dry.topples / 3.2);
      if (quick || still) settleNow();
      report();
      redrawAll();
    }
    function report() {
      boards.forEach(b => { b.label.textContent = `· ${whole(b.topples)} topples`; });
      const busy = boards.some(unstable), same = boards[0].h.every((v, i) => v === boards[1].h[i]);
      const text = busy ? "Toppling…" : boards[0].topples === 0 && boards[0].h.every(v => v === 0) ? "Two empty boards. Pour some sand."
        : same ? `Both boards have come to rest with <b>the same pile in all ${N * N} squares</b>. Each square toppled equally often on both: ${whole(boards[0].topples)} topples on board A, ${whole(boards[1].topples)} on board B. The sharing rule needs the same property: the computer may pick the homes in any order, and nobody inside can tell.`
          : "The boards have come to rest with different piles.";
      if (text !== said) { said = text; out.innerHTML = text; out.classList.toggle("hit", !busy && same && boards[0].topples > 0); }
    }
    actor(host.querySelector(".kr-boards"), {
      playing: () => boards.some(unstable),
      step(dt) {
        owed += dt * rate;
        const n = Math.floor(owed);
        owed -= n;
        boards.forEach((b, k) => { for (let i = 0; i < n && one(b, k === 1); i++); });
        report();
      },
      draw() {
        for (const b of boards) {
          const f = fit(b.canvas);
          if (!f) continue;
          const {ctx, w} = f, s = w / N;
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, w, w);
          for (let i = 0; i < b.h.length; i++) {
            ctx.fillStyle = b.h[i] >= 4 ? GOLD : shade[b.h[i]];
            ctx.fillRect((i % N) * s + .5, Math.floor(i / N) * s + .5, s - 1, s - 1);
          }
        }
      }
    });
    host.addEventListener("click", e => { const b = e.target.closest("[data-pour]"); if (b) pour(b.dataset.pour, false); });
    pour("mid", true);
  }

  // 3. How much fits inside a ball: every smallest cube, or its surface?
  function surfaceDemo(host) {
    const LP = 1.616255e-35, screen = M ? M.byLevel[202].radiusM : 1.66e26;
    const things = [["a proton", 8.4e-16, "a proton"], ["an apple", .04, "an apple"], ["the Earth", 6.371e6, "the Earth"], ["the Sun", 6.957e8, "the Sun"], ["the horizon scientists infer", screen, "everything inside the horizon scientists infer"]];
    let sel = 1;
    host.innerHTML = `<div class="kd-jumps kr-buttons" role="group" aria-label="Choose a ball">${things.map((t, i) => `<button type="button" data-ball="${i}" aria-pressed="${i === sel}">${t[0]}</button>`).join("")}</div>
      <div class="kr-fig" data-fig></div><p class="kf-verdict" data-out aria-live="polite"></p>`;
    const out = host.querySelector("[data-out]");
    const render = F.figure(host.querySelector("[data-fig]"), w => {
      const r = things[sel][1], cubes = Math.log10(4 / 3 * Math.PI * r ** 3 / LP ** 3), bits = Math.log10(Math.PI * r * r / (LP * LP * Math.LN2));
      const narrow = w < 560, L = narrow ? 8 : 250, R = 64, T = 12, rowH = narrow ? 52 : 44, ya = T + 2 * rowH, h = ya + 36, hi = 200;
      const X = v => L + (w - L - R) * v / hi;
      let s = "";
      for (let v = 0; v <= hi; v += narrow ? 50 : 25) s += F.seg(X(v), T, X(v), ya, {stroke: "#eef2f5"}) + F.txt(X(v), ya + 16, v ? "10" + sup(v) : "1", {anchor: "middle", size: 11});
      [["One bit in every smallest cube inside", "A bit in every smallest cube", cubes, GREY, MUTED], ["The most its surface allows", "The most its surface allows", bits, PURPLE, PURPLE]].forEach(([label, short, v, colour, ink], i) => {
        const y = T + rowH * i + (narrow ? 34 : rowH / 2);
        s += narrow ? F.txt(L, y - 17, short, {size: 11.5, weight: 600, fill: INK}) : F.txt(L - 14, y + 4, label, {anchor: "end", size: 12.5, weight: 500, fill: INK});
        s += `<rect x="${X(0).toFixed(1)}" y="${(y - 8).toFixed(1)}" width="${Math.max(3, X(v) - X(0)).toFixed(1)}" height="16" rx="4" fill="${colour}" opacity="${i ? 1 : .55}"/>`;
        s += F.txt(X(v) + 8, y + 4, "10" + sup(Math.round(v)), {size: 13, weight: 700, fill: ink});
      });
      s += F.seg(L, ya, w - R, ya, {stroke: GREY}) + F.txt(L + (w - L - R) / 2, h - 4, "bits, each step a factor of ten", {anchor: "middle", size: 11});
      const last = sel === things.length - 1;
      out.innerHTML = `Fill ${things[sel][2]} with the smallest cubes physics allows, one bit in each, and you count 10${sup(Math.round(cubes))} bits. The true limit is set by the surface: about <b>10${sup(Math.round(bits))} bits</b>. Try to pack in more and the ball collapses into a black hole.` +
        (last ? ` The cosmic horizon is the edge beyond which no news can ever reach us. The Level 202 holographic screen has ${F.sciText(20 * 4 ** 202, 2)} triangles. The two numbers are close because the holographic screen has the area of that horizon.` : "");
      return F.frame(w, h, s, `Two bars on a scale of powers of ten. Counting every smallest cube inside ${things[sel][2]} gives 10 to the ${Math.round(cubes)} bits. Its surface allows 10 to the ${Math.round(bits)}.`);
    });
    host.addEventListener("click", e => {
      const b = e.target.closest("[data-ball]");
      if (!b) return;
      sel = Number(b.dataset.ball);
      for (const x of host.querySelectorAll("[data-ball]")) x.setAttribute("aria-pressed", String(x === b));
      render();
    });
  }

  // 4. A row of squares and a rule for the next row. Which rules can be skipped ahead?
  function shortcutDemo(host) {
    const W = 161, H = 80;
    const list = [
      [250, "A checkerboard that widens by one square a row. You can say what any square of row one million will be without computing anything. A shortcut exists."],
      [90, "Triangles inside triangles. A formula from Pascal’s triangle gives every square directly. A shortcut exists."],
      [30, "It looks like static. Nobody has found a shortcut for the middle column, and a prize is on offer for anyone who settles the question. The only known way to see row one million is to compute the rows before it."],
      [110, "Stripes with stray pieces that collide. Matthew Cook proved that this rule can run any computer program, so asking what it will do can be as hard as any question in computing."]];
    let sel = 2, rows, shown, wait;
    host.innerHTML = `<div class="kd-jumps kr-buttons" role="group" aria-label="Choose a rule">${list.map(([n], i) => `<button type="button" data-rule="${i}" aria-pressed="${i === sel}">Rule ${n}</button>`).join("")}</div>
      <div class="kr-rulebar" data-bar></div>
      <div class="kw-stage"><canvas class="kid-canvas wide" role="img" aria-label="Rows of black and white squares, each row computed from the row above"></canvas></div>
      <p class="kf-verdict" data-out aria-live="polite"></p>`;
    const canvas = host.querySelector("canvas"), out = host.querySelector("[data-out]"), bar = host.querySelector("[data-bar]");
    function start() {
      const rule = list[sel][0];
      let row = new Uint8Array(W);
      row[rule === 110 ? W - 2 : (W - 1) / 2] = 1;
      rows = [row];
      for (let y = 1; y < H; y++) {
        const next = new Uint8Array(W);
        for (let x = 0; x < W; x++) next[x] = rule >> ((row[(x + W - 1) % W] << 2) | (row[x] << 1) | row[(x + 1) % W]) & 1;
        rows.push(row = next);
      }
      shown = still ? H : 1;
      wait = 0;
      // The rule itself: eight little pictures, three squares above and the square they produce.
      bar.innerHTML = [7, 6, 5, 4, 3, 2, 1, 0].map(k => `<span><i>${[4, 2, 1].map(b => `<s class="${k & b ? "on" : ""}"></s>`).join("")}</i><s class="${rule >> k & 1 ? "on" : ""}"></s></span>`).join("") + `<em>The whole rule: three squares above decide the square below.</em>`;
      out.innerHTML = `<b>Rule ${rule}.</b> ${list[sel][1]}`;
    }
    start();
    actor(canvas, {
      playing: () => shown < H,
      step(dt) { wait += dt * 34; while (wait >= 1 && shown < H) { wait -= 1; shown++; } },
      draw() {
        const f = fit(canvas);
        if (!f) return;
        const {ctx, w, h} = f, s = w / W;
        ctx.fillStyle = "#f1f6f8";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = INK;
        for (let y = 0; y < shown; y++) for (let x = 0; x < W; x++) if (rows[y][x]) ctx.fillRect(x * s, y * s, s + .3, s + .3);
      }
    });
    host.addEventListener("click", e => {
      const b = e.target.closest("[data-rule]");
      if (!b) return;
      sel = Number(b.dataset.rule);
      for (const x of host.querySelectorAll("[data-rule]")) x.setAttribute("aria-pressed", String(x === b));
      start();
      redrawAll();
    });
  }

  // ---- Related ideas: the fields ----------------------------------------------
  const icon = body => `<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const LINKS = window.OPH_RELATED_LINKS || {};
  const CARDS = {
    "causal-sets": {
      title: "Causal sets", tag: "a universe made of before and after",
      icon: icon('<circle cx="13" cy="21" r="2"/><circle cx="6" cy="13" r="2"/><circle cx="20" cy="13" r="2"/><circle cx="13" cy="5" r="2"/><path d="M11.700 19.500 7.300 14.500M14.300 19.500l4.400-5M7.300 11.500l4.400-5M18.700 11.500l-4.400-5"/>'),
      what: "Take spacetime apart until two things are left: events, and which event came before which. Rafael Sorkin and his colleagues proposed in 1987 that this is all there is. Their motto: order plus number equals geometry. Know which event came before which, count the events, and you get sizes and durations.",
      meets: "OPH observers also begin with an order: which notes could have reached whom. The Sharing notes page shows homes agreeing on one.",
      differs: "A causal set contains no observers, and it counts time in links. In OPH every observer brings a clock, because an order alone does not say how long anything took."},
    "bit-strings": {
      title: "Bit-string physics", tag: "counting what can be told apart",
      icon: icon('<rect x="3" y="8" width="5.500" height="10" rx="2.700"/><path d="M13 8v10"/><rect x="17.500" y="8" width="5.500" height="10" rx="2.700"/>'),
      what: "Start with strings of 0s and 1s and one move: compare two strings bit by bit. Counting how many strings such comparisons can keep apart gives the numbers 3, 7 and 127. Their sum is 137, and the strength of the electric force is 1/137.036. Pierre Noyes at Stanford and a small group built a research programme on this.",
      meets: "Both start from the same place: a physical fact is a comparison of records. The question OPH takes from it: which differences can a later experiment still use?",
      differs: "On this site the strength of the electric force, written 1/α, is part of the kit. Whether the 137 of the bit strings is a clue or a coincidence is debated."},
    "quantum-memory": {
      title: "Quantum experiments with a memory", tag: "what happens when you ask three times",
      icon: icon('<circle cx="5" cy="15" r="2.500"/><circle cx="13" cy="15" r="2.500"/><circle cx="21" cy="15" r="2.500"/><path d="M7.500 15h3M15.500 15h3M5 11.500c2-6 14-6 16 0"/>'),
      what: "Question a quantum system three times in a row and the third answer can depend on the first two. Physicists have built the mathematics for whole sequences of questions. They call it a process tensor or a quantum comb.",
      meets: "A notebook is such a sequence of questions and answers. One lesson for the repair rule: two rules can agree on every pair of answers and differ on the third.",
      differs: "These tools describe a laboratory with the experimenter outside the system. OPH has to put the experimenter inside."},
    automata: {
      title: "Cellular automata", tag: "the Game of Life and its family",
      icon: icon('<path d="M4 4h18v18H4zM10 4v18M16 4v18M4 10h18M4 16h18"/><path d="M10 4h6v6h-6zM16 10h6v6h-6zM4 16h18v6H4z" fill="currentColor" opacity=".55" stroke="none"/>'),
      what: "A grid of cells. Each cell looks at its neighbours and follows one rule, again and again. John Conway’s Game of Life from 1970 needs four lines of rules and produces gliders, factories and working computers. Konrad Zuse suggested in 1969 that the universe might be such a machine.",
      meets: "A holographic screen is also made of many small cells that follow one local rule.",
      differs: "A cellular automaton has one clock for all cells, and its world is the whole grid seen from outside. A holographic screen has no master clock, its repair comes to rest, and its world is what the observers inside can record."},
    wolfram: {
      title: "Wolfram’s rewriting networks", tag: "space as a web that rewrites itself",
      icon: icon('<circle cx="6" cy="20" r="1.800"/><circle cx="13" cy="5" r="1.800"/><circle cx="20" cy="20" r="1.800"/><circle cx="13" cy="14" r="1.800"/><path d="M6.800 18.300 12.200 6.700M13.800 6.700l5.400 11.600M7.800 20h10.400M13 6.800v5.400M11.500 15 7.500 19M14.500 15l4 4"/>'),
      what: `Stephen Wolfram, Jonathan Gorard and Max Piskunov launched the Wolfram Physics Project in 2020. Space is a network of points, a ${tip("hypergraph", "hypergraph")}. One rule finds a small pattern in it and swaps that for another, over and over. There is no master clock. What counts is the web of causes: which swap needed which.`,
      meets: "Neither has a master clock. Wolfram looks for rules whose swaps can be done in any order and still give one web of causes. He calls that causal invariance, and the sharing rule of this site has it. Both also start from the observer. Wolfram argues that we find the laws we do because of the kind of observers we are: limited in how much we can compute, and sure that we stay the same from one moment to the next. In OPH a law is a statement about what observers can record and agree on.",
      differs: "Wolfram’s network is space itself and keeps growing. An OPH holographic screen is a surface whose notes come to rest, and three-dimensional space is a picture that its observers work out."},
    sandpiles: {
      title: "Sandpiles", tag: "when the order does not matter",
      icon: icon('<path d="M3 22h20"/><circle cx="8" cy="19" r="2"/><circle cx="13" cy="19" r="2"/><circle cx="18" cy="19" r="2"/><circle cx="10.500" cy="15" r="2"/><circle cx="15.500" cy="15" r="2"/><circle cx="13" cy="11" r="2"/>'),
      what: `Drop sand on a board. A square with four grains topples and hands one to each neighbour, which can set off an avalanche. Per Bak, Chao Tang and Kurt Wiesenfeld studied this in 1987. Deepak Dhar proved in 1990 that the final pile is the same whatever order the topples happen in. Mathematicians call such systems ${tip("abelian", "abelian")} networks.`,
      meets: "A computer has to work through the homes of a holographic screen in some order, and no observer may ever find out which. Abelian networks say when that is guaranteed and when the work is sure to stop. One detector on this site is a cousin: a ring of arrows that pops its loops until none is left. The order of the pops does not matter either.",
      differs: "Sand keeps no notebook. For a holographic screen the same final pile is too little: every note taken on the way has to come out the same as well."},
    settling: {
      title: "Networks that settle", tag: "Hopfield networks and the free energy principle",
      icon: icon('<path d="M3 6c4 0 4 13 10 13S19 6 23 6"/><circle cx="13" cy="15.500" r="2.300" fill="currentColor" stroke="none"/>'),
      what: "A Hopfield network stores memories as valleys in a landscape. Show it a damaged picture and it rolls downhill into the nearest valley: the picture is repaired. John Hopfield shared the 2024 Nobel Prize in Physics for it. Karl Friston’s free energy principle says something similar about living things: they keep predicting what they will sense and correct their mistakes.",
      meets: "Repair on a holographic screen is a settling process: neighbours trade notes until nothing is missing. An OPH observer, whether one home or a group of homes, gets all its news through its edge. Friston says the same of a living thing and calls that edge its “blanket”.",
      differs: "Knowing the valley floor does not tell you which path the ball took. OPH needs the path too: the exact rule for each repair."},
    holography: {
      title: "Holography", tag: "a world written on a surface",
      icon: icon('<circle cx="13" cy="13" r="9.500"/><path d="M3.500 13h19M13 3.500c-5.500 3-5.500 16 0 19M13 3.500c5.500 3 5.500 16 0 19"/>'),
      what: `A black hole can hold only as much information as fits on its surface. Gerard ’t Hooft and Leonard Susskind proposed in the 1990s that this is true of every region: all that happens inside can be written on its boundary. In 1997 Juan Maldacena found an exact example, known as AdS/CFT. It became one of the most cited results in physics.`,
      meets: "OPH takes the idea literally. The universe is written on a spherical holographic screen, and the three-dimensional world is the observers’ reading of it. In Maldacena’s example the inside turned out to be protected like a message in an error-correcting code, the trick that lets a scratched QR code still scan. That is close to what repair does.",
      differs: `Maldacena’s universe is shaped like a tin can with the holographic screen on its wall. In the history scientists fit to our sky, the expansion speeds up late on, and each observer then has a ${tip("horizon", "horizon")} around it. Holography for such a universe is an open problem. OPH puts the holographic screen at that horizon.`},
    "heat-gravity": {
      title: "Gravity from heat", tag: "Einstein’s equations as a summary",
      icon: icon('<path d="M13 3c3 4 6 6 6 11a6 6 0 01-12 0c0-2 1-3.500 2.500-5 .5 2 1.500 3 2.500 3 0-3-1-5 1-9z"/>'),
      what: `Ted Jacobson showed in 1995 that Einstein’s equations of gravity follow from two older ideas: every horizon has an ${tip("entropy", "entropy")}, a count of what it hides, in proportion to its area, and heat flows the way the laws of heat say. Gravity then resembles the pressure of a gas: a summary of something smaller.`,
      meets: "This is OPH’s route to gravity. If the entropy on a holographic screen behaves as Jacobson requires, its observers measure Einstein’s gravity.",
      differs: "In the sketch on this site Einstein’s equations are part of the kit. Getting them out of the repair rule is the open job."},
    "fermion-systems": {
      title: "Causal fermion systems", tag: "space and time from overlaps",
      icon: icon('<path d="M2 10c2.500-6 4.500-6 7 0s4.500 6 7 0 4.500-6 8 0"/><path d="M2 17c2.500 6 4.500 6 7 0s4.500-6 7 0 4.500 6 8 0" opacity=".5"/>'),
      what: "Felix Finster’s theory starts with the quantum waves of matter particles and how much they overlap. Where and when things happen is computed from those overlaps. Spacetime comes out at the end.",
      meets: "The same direction of travel: start from what can be compared, and work out the where and when afterwards.",
      differs: "Finster’s building blocks are waves and one master equation. OPH’s are notebooks and a repair rule. One lesson carries over: the same readings can fit more than one picture of space, so the picture needs a test of its own."},
    lattice: {
      title: "Lattice QCD", tag: "quarks on a grid",
      icon: icon('<path d="M5 5h16v16H5zM5 13h16M13 5v16"/><g fill="currentColor" stroke="none"><circle cx="5" cy="5" r="1.800"/><circle cx="13" cy="5" r="1.800"/><circle cx="21" cy="5" r="1.800"/><circle cx="5" cy="13" r="1.800"/><circle cx="13" cy="13" r="1.800"/><circle cx="21" cy="13" r="1.800"/><circle cx="5" cy="21" r="1.800"/><circle cx="13" cy="21" r="1.800"/><circle cx="21" cy="21" r="1.800"/></g>'),
      what: "The theory of quarks is too hard for pencil and paper. So physicists chop space and time into a grid, as Kenneth Wilson proposed in 1974, and let supercomputers do the sums. They repeat the run on finer grids and in bigger boxes and follow the trend. That is how the mass of the proton was computed from first principles.",
      meets: "The same trick as on this site: run small versions in full, watch how the answers change with size and follow the trend. Baby universes are our small grids.",
      differs: "In lattice QCD the grid is scaffolding, and a good answer must not depend on it. In OPH the triangles are meant to be real and their number matters: Level 201 would be a different universe."},
    complexity: {
      title: "Complexity", tag: "when there is no shortcut",
      icon: icon('<path d="M3 22h5v-5h5v-5h5V7h5"/>'),
      what: `Complexity theory asks how much work a computation needs as the problem grows. Some problems have clever shortcuts. For others nobody has found one. Stephen Wolfram noticed that even tiny rules can be like that and called it ${tip("irreducible", "computational irreducibility")}.`,
      meets: "It explains the plan of this site. The size of a holographic screen follows a shortcut: one level up doubles its radius. Which note reaches which home has to be run, and the Level 202 holographic screen has more triangles than the visible universe has atoms. So we run the babies and use shortcuts for the giant.",
      differs: "A law of physics is a shortcut. A universe without any would leave its scientists nothing to find."},
    "it-from-bit": {
      title: "Digital physics", tag: "it from bit",
      icon: icon('<path d="M9 9.500a4 4 0 117 2.600c-1.500 1.200-3 2-3 4"/><circle cx="13" cy="20.500" r=".900" fill="currentColor"/>'),
      what: "Is the universe made of information? Konrad Zuse, Edward Fredkin and John Wheeler thought so. Wheeler’s motto was “it from bit”: every thing owes its existence to answers to yes-or-no questions.",
      meets: "In OPH a holographic screen has room for a finite amount of information, and everything its observers call real is read from it.",
      differs: "Digital physics often pictures the universe as the memory of a giant computer. OPH’s motto runs the other way. What sits in the computer’s memory is only the paper. The universe is what observers inside can record and agree on."}
  };
  const GROUPS = [
    {id: "record", n: "1", step: "Record", short: "A home writes down a reading.", title: "What is a fact, and what came first?",
      lead: "<b>Short answer.</b> A fact is a note that others can check against their own notes. What came first is set by which notes could have reached which. OPH starts from records: who noted what, and in which order the notes could have met. These fields start in the same place.",
      demo: ["order", "Try it: a universe made of before and after", "Sixty events. Time runs upwards. Nothing travels faster than light, and in this picture that means a signal’s path is never flatter than a diagonal. A thin line joins two events when one could have signalled the other with no event in between. A causal set forgets where the events sit and keeps only those lines. Point at an event."],
      cards: ["causal-sets", "bit-strings", "quantum-memory"]},
    {id: "repair", n: "2", step: "Repair", short: "Neighbours copy what they were missing.", title: "One small rule, used everywhere",
      lead: "On a holographic screen, neighbours compare notes and copy what they were missing. Small local rules that build large, orderly worlds have a long history.",
      demo: ["sand", "Try it: does the order matter?", "<b>Short answer.</b> No. Both boards end with the same pile, whatever the order of the topples. Both boards get the same grains. A square with four grains topples and hands one to each of its four neighbours. Grains that leave the board are gone. Board A topples row by row. Board B picks at random."],
      cards: ["automata", "wolfram", "sandpiles", "settling"]},
    {id: "reconstruct", n: "3", step: "Reconstruct", short: "Observers work out a world.", title: "From a surface to a world with gravity",
      lead: "The notes sit on a two-dimensional holographic screen. The scientists describe a three-dimensional universe with gravity. These fields study that step.",
      demo: ["surface", "Try it: how much fits inside?", `You might expect the room for information to grow with the volume of a ball. Black holes say otherwise: the limit grows with the surface, at about one bit for every three squares a ${tip("planck", "Planck length")} wide. Sharp readers will do the sum: a home on our holographic screens covers 1.6 such squares, so it gets about half a bit, and no notebook fits into half a bit. In our sketch storage is free and a home keeps as many pages as we like. Whether a real holographic screen can afford such notebooks is something the sketch has not shown.`],
      cards: ["holography", "heat-gravity", "fermion-systems"]},
    {id: "compute", n: "", step: "On a computer", short: "Someone has to run it.", title: "Running a universe on a machine",
      lead: "This site computes small universes and follows the trend to a large one. Others have done that for decades, and some have asked how hard it can get.",
      demo: ["shortcut", "Try it: can you skip ahead?", "Each row of squares is computed from the row above by one tiny rule. Rules 250 and 90 let you jump straight to any row. For Rules 30 and 110 nobody knows a way, and you have to do all the work."],
      cards: ["lattice", "complexity", "it-from-bit"]}
  ];
  const linkList = (label, list) => list && list.length ? `<p><span>${label}</span>${list.map(([text, url, kind]) => `<a href="${url}" target="_blank" rel="noopener">${text}${kind ? ` <small>(${kind})</small>` : ""} ↗</a>`).join("")}</p>` : "";
  function related() {
    const host = $("kid-related");
    if (!host) return;
    const card = id => {
      const c = CARDS[id], l = LINKS[id] || {};
      return `<details class="kr-card" id="related-${id}"><summary><span class="kr-glyph">${c.icon}</span><span><b>${c.title}</b><i>${c.tag}</i></span></summary>
        <div class="kr-body"><dl><div><dt>What they study</dt><dd>${c.what}</dd></div><div><dt>Where it meets OPH</dt><dd>${c.meets}</dd></div><div><dt>${id === "complexity" ? "Worth knowing" : id === "heat-gravity" ? "Where this site stands" : "Where it differs"}</dt><dd>${c.differs}</dd></div></dl>
        <div class="kr-links">${linkList("Start here", l.start)}${linkList("Go deeper", l.deeper)}</div></div></details>`;
    };
    host.innerHTML = `<nav class="kr-map" aria-label="The fields, sorted by the steps of the recipe">${GROUPS.map(g =>
        `<section class="kr-step${g.n ? "" : " wide"}"><h3>${g.n ? `<i>${g.n}</i>` : ""}${g.step}</h3><p>${g.short}</p><ul>${g.cards.map(id => `<li><a href="#related-${id}">${CARDS[id].title}</a></li>`).join("")}</ul></section>`).join("")}</nav>
      ${GROUPS.map(g => `<section class="kr-group" id="related-${g.id}"><p class="kr-eye">${g.n ? `Step ${g.n} · ${g.step}` : g.step}</p><h3 class="kid-h">${g.title}</h3><p class="kid-lead">${g.lead}</p>
        <div class="kf-panel kr-demo"><h4 class="kf-h4">${g.demo[1]}</h4><p class="kf-p">${g.demo[2]}</p><div data-demo="${g.demo[0]}"></div></div>
        <div class="kr-cards">${g.cards.map(card).join("")}</div></section>`).join("")}
      <p class="kid-note">The comparisons follow a review of this literature made for the search for the repair rule. Each field is far larger than its paragraph here, and the people who work in it may see the overlap differently.</p>`;
    const demo = key => host.querySelector(`[data-demo="${key}"]`);
    orderDemo(demo("order"));
    sandDemo(demo("sand"));
    surfaceDemo(demo("surface"));
    shortcutDemo(demo("shortcut"));
  }

  // ---- One line in the tabs where a field belongs -----------------------------
  function kin() {
    const note = (label, text, id, link) => `<aside class="kid-kin"><span>${label}</span><p>${text} <a href="#related-${id}">${link} →</a></p></aside>`;
    const place = (id, where, html) => { const el = $(id); if (el) el.insertAdjacentHTML(where, html); };
    const foot = (panel, html) => {
      const p = $(panel);
      if (!p) return;
      const next = p.querySelector(":scope > .kid-next");
      if (next) next.insertAdjacentHTML("beforebegin", html); else p.insertAdjacentHTML("beforeend", html);
    };
    place("why-small", "beforeend", note("Who else does this?", "Physicists who study quarks use the same trick: small grids first, then follow the trend.", "lattice", "Lattice QCD"));
    place("bulk-lesson", "afterend", note("Who else studies this?", "Causal set theory builds a whole spacetime from one ingredient: the order of events.", "causal-sets", "Causal sets"));
    place("kid-alpha", "afterend", note("Who else studies this?", "The number 137 has puzzled physicists for a century. One small school gets it by counting strings of 0s and 1s.", "bit-strings", "Bit-string physics"));
    const firstDive = $("particles") && $("particles").querySelector(":scope > details.dive");
    if (firstDive) firstDive.insertAdjacentHTML("beforebegin", note("Who else studies this?", "How do you compute a proton from its quarks? On a grid, with a supercomputer.", "lattice", "Lattice QCD"));
    foot("gravity", note("Where could gravity come from?", "In this sketch Einstein’s gravity is handed over. Ted Jacobson showed in 1995 how it could follow from heat and horizons. A horizon is an edge that no signal from beyond can cross to reach you.", "heat-gravity", "Gravity from heat"));
    place("detector-memory", "afterend", note("Who else studies this?", "Mathematicians draw a perfectly fair random maze the same way: let arrows point at random and pop every loop. David Wilson found the method in 1996.", "sandpiles", "Sandpiles and their cousins"));
    foot("laboratory", note("Who else studies this?", "A computer works through the homes in some order, and no notebook may show which. Sandpiles are the classic case.", "sandpiles", "Try the sandpile"));
  }

  // ---- The workshop: boxes that try to take a handed-over piece away -----------
  // They are written into a tab wherever they were born, some above the lesson.
  // A reader should meet the lesson first, so each tab gathers them at its end
  // under one heading. Without this script they simply stay where they are.
  function workshop() {
    const SHOPS = [
      ["gravity", ["weigh-a-counter", "ruler-test", "counter-pull", "counter-rings", "gravity-arrow-memory", "compass-rim", "source-bearing", "reciprocal-range", "bulk-witness", "observer-doors"],
        "Einstein’s gravity, the clocks and the distance scales",
        "Can counters that homes pass to their neighbours stand in for light times, areas and, one day, gravity?",
        "Not yet for gravity. Counters can count deliveries, point at a sender and settle an order, and Ada’s payment book reads like a flat sheet. No box below gets a pull or a distance in metres out of them, and each box says which piece is still handed over."],
      ["particles", ["two-turns", "three-reflections", "gauge-loops"], "the particle types and their detectors",
        "What could Ada learn by taking two different routes and comparing what comes back?",
        "Not yet. Every box below still hands over part of the job, and each one says which part."],
      ["bulk", ["fifth-echo", "light-books", "five-source-dimension", "free-survey", "radar-cells", "received-rate"], "the distance and volume calibrations",
        "Can the homes survey their own sky, and can anything they do by themselves check a map that we handed over?",
        "Not yet. The homes count, relay and settle by themselves, but no box below lets them check a map that we handed over."],
      ["hilbert", ["nine-lamps", "paired-notebooks", "three-gap-clock", "paid-choices", "detector-memory", "face-clock", "stopwatch-letters"],
        "the square rule and the detector’s dice",
        "Where could a detector’s dice come from, and how would Ada catch a detector that cheats?",
        "Partly. The homes carry the notes, and in some detectors their own hands count the trials. The square rule and the detector’s dice are still handed over, and the boxes below try to take them away."]
    ];
    for (const [panelId, ids, handed, question, short] of SHOPS) {
      const panel = $(panelId), boxes = ids.map($).filter(Boolean);
      if (!panel || !boxes.length) continue;
      const shop = document.createElement("section");
      shop.className = "kid-workshop";
      shop.id = panelId + "-workshop";
      shop.innerHTML = `<h2 class="kid-h">The workshop: can the homes do it themselves?</h2>${short ? `<p class="kid-box"><b>Short answer.</b> ${short}</p>` : ""}<p class="kid-lead">Everything above uses the sketch as we built it, with ${handed} handed over. Down here we try to take such pieces away, one at a time, and let the homes do the job with a simple rule of their own. ${question}</p><p class="kid-note">This is the newest and hardest material on the page. Each box starts with a short answer and says what is still handed over.</p>`;
      for (const box of boxes) shop.appendChild(box);
      const next = panel.querySelector(":scope > .kid-next");
      if (next) panel.insertBefore(shop, next); else panel.appendChild(shop);
    }
  }

  function start() {
    for (const run of [tips, rules, related, workshop, kin]) {
      try { run(); } catch (error) { console.error("kid_links: " + run.name, error); }
    }
  }
  // A link to a place that a script draws. The tabs were set up before that place
  // existed, so the page opened on Start. Ask once more when every script has run.
  function deepLink() {
    let id = "";
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (error) { return; }
    const place = id && $(id);
    if (place && !place.classList.contains("topic-panel")) window.dispatchEvent(new Event("hashchange"));
  }
  if (document.readyState === "complete") deepLink(); else document.addEventListener("DOMContentLoaded", deepLink);
  if (!F) return;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
