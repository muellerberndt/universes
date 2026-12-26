(() => {
  const article = document.getElementById("tiny-press-office");
  const data = window.OPH_REWIND;
  if (!article || !data) return;
  const get = name => document.getElementById("rw-" + name);
  const slider = get("time");
  const frames = data.movie.frames;
  let animation = 0;
  let previous = 0;
  function stop() {
    cancelAnimationFrame(animation);
    animation = 0;
    previous = 0;
    get("play").textContent = Number(slider.value) === frames.length - 1 ? "Replay from today" : "Rewind both films";
  }
  function film(canvas, scale, colour) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpi = window.devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * dpi);
    canvas.height = Math.round(rect.height * dpi);
    const ctx = canvas.getContext("2d");
    ctx.scale(dpi, dpi);
    const w = rect.width;
    const h = rect.height;
    ctx.translate(w / 2, h / 2);
    if (scale === null) {
      ctx.fillStyle = "#52636a";
      ctx.textAlign = "center";
      ctx.font = "14px system-ui";
      ctx.fillText("End of this fit", 0, 4);
      return;
    }
    const span = Math.min(w * .34, h * .40) * scale;
    const [originX, originY] = get("chair").value === "bea" ? [.39, .19] : [-.21, -.14];
    const points = [[-.91,.53],[.88,.48],[-.12,-.9],[.26,-.12]].map(([x,y]) => [(x-originX)*span,(y-originY)*span]);
    ctx.strokeStyle = "#6b7679";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4, 0); ctx.lineTo(4, 0);
    ctx.moveTo(0, -4); ctx.lineTo(0, 4);
    ctx.stroke();
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < points.length; i++) {
      for (let j = 0; j < i; j++) {
        ctx.beginPath();
        ctx.moveTo(...points[i]);
        ctx.lineTo(...points[j]);
        ctx.stroke();
      }
    }
    ctx.fillStyle = colour;
    for (const [x,y] of points) {
      ctx.beginPath(); ctx.arc(x,y,2.6,0,Math.PI*2); ctx.fill();
    }
  }
  function render() {
    const f = frames[Number(slider.value)];
    film(get("hot"), f.hot, "#75558f");
    film(get("long"), f.extended, "#087168");
    get("hot-size").textContent = f.hot === null ? "No earlier frame" : (100*f.hot).toFixed(1) + "% of today’s width";
    get("long-size").textContent = (100*f.extended).toFixed(1) + "% of today’s width";
    const share = Math.round(100*f.lookback);
    const when = share === 0 ? "Today." : share <= 100 ? "Rewound " + share + "% of the way to the first frame of the Hot Big Bang film." : "Rewound past the first frame of the Hot Big Bang film, to " + share + "% of its age.";
    const mapmaker = get("chair").value === "bea" ? "Bea" : "Ada";
    get("position").textContent = when + (f.lookback <= data.movie.joinAtLookback ? " Both films agree here." : " Here the two films tell different pasts.") + " Drawn from " + mapmaker + "’s chair. The six distances are the same from either chair.";
    slider.setAttribute("aria-valuetext",get("position").textContent);
  }
  function advance(now) {
    if (!previous || now-previous>=55) {
      slider.value = Math.min(Number(slider.value)+1,frames.length-1);
      render();
      previous=now;
    }
    if (Number(slider.value)<frames.length-1) animation=requestAnimationFrame(advance);
    else stop();
  }
  get("play").onclick = () => {
    if (animation) { stop(); return; }
    if (Number(slider.value)>=frames.length-1) slider.value=0;
    get("play").textContent="Pause";
    animation=requestAnimationFrame(advance);
  };
  slider.oninput = () => { stop(); render(); };
  get("chair").onchange = render;
  function changeLevel() {
    const n = get("level").value;
    const row=data.byLevel[n];
    const [digits,power]=row.ageFitSeconds.toExponential(2).split("e");
    const age=n==="202" ? (row.ageFitSeconds/(365.25*86400*1e9)).toFixed(2)+" billion years" : digits+" × 10<sup>"+power.replace("-","−")+"</sup> seconds";
    get("age").innerHTML="Level "+n+" · The Hot Big Bang film makes this universe "+age+" old on Ada’s clock. That is about 1% more than in the tables, because this film was made with OPH’s own triangle size. <a href=\"#level-202\">The two sizes</a>. In both films the pyramid between her beacons grows eightfold in volume from her first survey to her last.";
  }
  get("level").onchange=changeLevel;
  get("post").onclick=() => {
    const panel=get("message");
    panel.hidden=!panel.hidden;
    get("post").setAttribute("aria-expanded",String(!panel.hidden));
    get("post").textContent=panel.hidden ? "Open a real telescope message" : "Fold up the telegram";
  };
  const buttons=article.querySelectorAll("[data-rw-case]");
  for (const choice of buttons) choice.onclick=() => {
    stop();
    for (const b of buttons) {
      const selected=b===choice;
      b.setAttribute("aria-pressed",String(selected));
      get(b.dataset.rwCase).hidden=!selected;
    }
    render();
  };
  article.addEventListener("toggle", () => { if (!article.open) stop(); else render(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  new IntersectionObserver(entries => { if (!entries[0].isIntersecting) stop(); }).observe(get("rewind"));
  new ResizeObserver(render).observe(get("hot").parentElement);
  changeLevel(); render();
})();
