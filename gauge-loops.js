(() => {
  const data = window.OPHGaugeLoops;
  const el = id => document.getElementById(id);
  if (!data || !el("gauge-drawing")) return;
  const order = el("gauge-order"), rule = el("gauge-rule"), read = el("gauge-read");
  const svg = el("gauge-drawing"), shapes = data.levels["4"].paths;
  // Draw the recorded six-hop loop and the seven-hop visit to the adjacent
  // pentagon. Only the positions on this little diagram have been chosen.
  const [home, seam, shared, east, south, west] = shapes[0];
  const coords = new Map([[home,[35,111]],[seam,[63,77]],[shared,[115,77]],[east,[141,111]],
    [south,[115,150]],[west,[63,150]],[shapes[1][2],[62,38]],[shapes[1][3],[95,18]],[shapes[1][4],[132,40]]]);
  const edges = path => path.map(v => coords.get(v).join(",")).join(" ");
  const node = (key, attrs) => {
    const n = document.createElementNS("http://www.w3.org/2000/svg",key);
    Object.entries(attrs).forEach(([k,v]) => n.setAttribute(k,v)); return n;
  };
  let hop = 0;
  function route() {
    const [a,b] = order.value === "pq" ? shapes : [shapes[1],shapes[0]];
    return a.concat(b.slice(1));
  }
  function draw() {
    const path = route(), [x,y] = coords.get(path[hop]);
    svg.replaceChildren();
    shapes.forEach((p,i) => svg.append(node("polyline",{points:edges(p),fill:"none",
      stroke:i?"#a84a17":"#235a88","stroke-width":i?3:6,"stroke-linejoin":"round"})));
    for (const [v, [cx,cy]] of coords) svg.append(node("circle",{cx,cy,r:v===home?6:3,fill:"#243944"}));
    const label=node("text",{x:5,y:133,fill:"#243944","font-size":12}); label.textContent="Bea";svg.append(label);
    svg.append(node("circle",{cx:x,cy:y,r:7,fill:"#ffcf52",stroke:"#243944","stroke-width":2}));
    el("gauge-place").textContent = hop === 0 ? "At Bea’s home, ready to go" : `Step ${hop} of ${path.length - 1}${path[hop] === home ? " · back at Bea’s home" : ""}`;
    el("gauge-step").textContent = hop === path.length-1 ? "Start again" : "Take one step";
  }
  function world(id,level) {
    const host = el(id);host.replaceChildren();
    for(const [k,name] of [["pq","Blue loop, then orange"],["qp","Orange loop, then blue"]]) {
      const title=document.createElement("h5");title.textContent=name;
      const list=document.createElement("ul");list.className="gauge-meters";
      data.levels[level].counters[rule.value][k][Number(read.value)].forEach((v,i) => {
        const row=document.createElement("li"),label=document.createElement("span"),
          meter=document.createElement("meter"),number=document.createElement("b");
        label.textContent=`Exit ${i+1}`;meter.min=0;meter.max=8;meter.value=v;
        meter.setAttribute("aria-label",`${name}, exit ${i+1}: ${v} clicks`);
        number.textContent=v;row.append(label,meter,number);list.append(row);
      });
      host.append(title,list);
    }
  }
  function compare() {
    world("gauge-four","4");world("gauge-big","202");
    el("gauge-caption").textContent = read.value === "0"
      ? "Counted lane by lane, both orders look alike: 2, 2 and 0 clicks. A change of beat shows only when the lanes are mixed."
      : rule.value === "flow"
        ? "Swap the order of the loops and the busiest exit moves from exit 1 to exit 2. The clicks tell the two orders apart."
        : rule.value === "fan"
          ? "With the lanes matched and no turning of the beat, both orders send eight clicks to exit 1. The order makes no difference."
          : "With no rule at all, both orders send eight clicks to exit 1. The order makes no difference.";
  }
  order.addEventListener("change",()=>{hop=0;draw();});
  el("gauge-step").addEventListener("click",()=>{hop=(hop+1)%route().length;draw();});
  rule.addEventListener("change",compare);read.addEventListener("change",compare);
  draw();compare();
})();
