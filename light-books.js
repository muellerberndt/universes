"use strict";
(() => {
  const mount = document.getElementById("light-views");
  if (!mount || !window.OPH_LIGHT_BOOKS) return;
  const panels = window.OPH_LIGHT_BOOKS.screens;
  const layer = document.getElementById("light-layer");
  const mail = document.getElementById("light-mail");
  const play = document.getElementById("light-play");
  const summary = document.getElementById("light-answer");
  const colors = ["#087d70", "#7254ae"];
  const views = [];
  for (const [i, panel] of panels.entries()) {
    const card = document.createElement("article");
    card.className = "light-card";
    const title = document.createElement("h4");
    title.textContent = i === 0 ? "Level 4 · full sphere" : "Level 202 OPH Universe · one patch";
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 241;
    canvas.setAttribute("role", "img");
    const count = document.createElement("p");
    const echo = document.createElement("p");
    echo.textContent = "Echo from Bea after " + panel.pilot + " marks.";
    card.append(title, canvas, count, echo);
    mount.append(card);
    views.push({canvas, count});
  }
  const earth = document.createElement("article");
  earth.className = "light-card";
  earth.innerHTML = '<h4>Our universe</h4><p><b>How twisted is the light from a black hole?</b></p><p>Light can twist like a corkscrew as it travels. Astronomers call that circular polarisation and measure it with brightness differences of the same kind as Ada’s. For the black hole M87* the Event Horizon Telescope team found the twisted share to be below 3.7% on average across the image. That is a property of the light. How far away the galaxy is takes a different observation.</p><p><a href="https://arxiv.org/abs/2311.10976">Read the telescope team’s measurement ↗</a></p>';
  mount.append(earth);

  function draw(canvas, shape, color) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const project = ([x,y,z]) => [240 + 78*(.84*x-.54*y), 120 - 78*(.28*x+.43*y+.86*z), .46*x+.72*y-.51*z];
    const points = shape.points.map(project);
    function stroke(a,b) {
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.strokeStyle = "#adbfc2";
    ctx.lineWidth = 1.4;
    for (const axis of [[1,0,0],[0,1,0],[0,0,1]]) {
      stroke(project(axis.map(k=>-1.45*k)), project(axis.map(k=>1.45*k)));
    }
    const depth = face => face.reduce((sum,i)=>sum+points[i][2],0);
    ctx.fillStyle = color;
    ctx.globalAlpha = .10;
    for (const [i,j,k] of [...shape.faces].sort((a,b)=>depth(a)-depth(b))) {
      ctx.beginPath(); ctx.moveTo(points[i][0],points[i][1]);
      ctx.lineTo(points[j][0],points[j][1]); ctx.lineTo(points[k][0],points[k][1]);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = .8;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.7;
    for (const [i,j] of shape.edges) stroke(points[i],points[j]);
    ctx.globalAlpha = 1;
    for (const [x,y] of points) {
      ctx.beginPath(); ctx.arc(x,y,4.1,0,Math.PI*2); ctx.fill();
    }
  }

  const volumes = {"0":"a single dot", "1/2":"the size of the one-flash shape", "5/2":"5 times the size of the one-flash shape"};
  function showLayer() {
    const k = Number(layer.value);
    document.getElementById("light-number").textContent = k + " of 5";
    layer.setAttribute("aria-valuetext", k + " flashes picked");
    panels.forEach((p,i) => {
      const shape = p.layers[k];
      const text = (shape.books === 1 ? "1 way to pick" : shape.books + " ways to pick") +
        " · " + volumes[shape.vol] + ".";
      const {canvas, count} = views[i];
      count.textContent = text;
      canvas.setAttribute("aria-label", "Three brightness differences from " + k + " flashes. " + text);
      draw(canvas, shape, colors[i]);
    });
  }

  function showMail() {
    const p = panels[0];
    const wait = mail.value === "wait";
    const m = p.cases[mail.value];
    const head = wait ? "Bea sealed after Ada’s message came." : "Both sealed before any mail came.";
    const knows = wait ? "Bea’s seal shows page " + m.seals[1][0] + " of Ada’s, which is later than the page Ada sealed. Bea could have known what Ada wrote." :
      "Neither seal shows a page of the other’s. Neither could have known what the other wrote.";
    summary.replaceChildren();
    for (const line of [head, "Ada’s seal (" + m.seals[0].join(", ") + ") · Bea’s seal (" +
      m.seals[1].join(", ") + "). In each seal the first number is a page of Ada’s and the second a page of Bea’s. " + knows +
      " Checked against the full list of who sent what to whom, the seals get all " + m.events*m.events +
      " before-and-after questions right on both spheres. They always will: it is a standard bookkeeping rule from computer networks.", "The two-exit filter counts " +
      p.simple[0] + " clicks for Ada’s light and " + p.simple[1] + " for Bea’s either way. Counts do not change when mail arrives. In a separate run a filter with three exits, built for these five labels, shows that Bea’s light lacks the first label. It counts " +
      p.three[0] + " for Ada’s set and " + p.three[1] + " for Bea’s."]) {
      const node = document.createElement(summary.childElementCount ? "p" : "strong");
      node.textContent = line;
      summary.append(node);
    }
  }

  let timer = null;
  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = "Play six pictures";
    play.setAttribute("aria-pressed","false");
  }
  layer.addEventListener("input", () => { stop(); showLayer(); });
  mail.addEventListener("change", showMail);
  play.addEventListener("click", () => {
    if (timer !== null) { stop(); return; }
    layer.value = 0;
    showLayer();
    play.textContent = "Pause pictures";
    play.setAttribute("aria-pressed","true");
    timer = setInterval(() => {
      if (document.hidden || !mount.getClientRects().length) { stop(); return; }
      layer.value = Number(layer.value) + 1;
      showLayer();
      if (Number(layer.value) === 5) stop();
    }, 850);
  });
  stop(); showLayer(); showMail();
})();
