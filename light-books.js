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
    echo.textContent = "Echo back in " + panel.pilot + " mounted marks.";
    card.append(title, canvas, count, echo);
    mount.append(card);
    views.push({canvas, count});
  }
  const earth = document.createElement("article");
  earth.className = "light-card";
  earth.innerHTML = '<h4>Our universe</h4><p><b>How twisted is the light from a black hole?</b></p><p>The Event Horizon Telescope used these same kinds of brightness differences on M87*. Its team put the average circular polarization across the image below 3.7%. That measures a property of the light. Finding the galaxy’s distance takes another observation.</p><p><a href="https://arxiv.org/abs/2311.10976">Read the telescope team’s measurement ↗</a></p>';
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

  const volumes = {"0":"zero volume", "1/2":"the one-flash volume", "5/2":"5× the one-flash volume"};
  function showLayer() {
    const k = Number(layer.value);
    document.getElementById("light-number").textContent = k + " of 5";
    layer.setAttribute("aria-valuetext", k + " flashes in each notebook");
    panels.forEach((p,i) => {
      const shape = p.layers[k];
      const text = shape.books + (shape.books === 1 ? " possible notebook" : " possible notebooks") +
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
    const head = wait ? "Bea had to wait for Ada." : "Both homes could close their books independently.";
    summary.replaceChildren();
    for (const line of [head, "Ada’s seal (" + m.seals[0].join(", ") + ") · Bea’s seal (" +
      m.seals[1].join(", ") + "). The page comparison gets all " + m.events*m.events +
      " ordered-pair checks right on both screens.", "The same filter still pays " +
      p.simple[0] + " at Ada’s home and " + p.simple[1] + " at Bea’s. In a separate run, encoding the same labels on three channels lets Ada detect which notebook carries the first label. Her filter pays " +
      p.three[0] + " here and " + p.three[1] + " there."]) {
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
