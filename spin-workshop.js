"use strict";
(() => {
  const rows = window.OPHSpinWorkshop;
  const get = id => document.getElementById(id);
  if (!rows || !get("spin-guide")) return;
  const node = (tag, text, cls) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (cls) element.className = cls;
    return element;
  };
  function dial(label, degrees) {
    const face = node("div", undefined, "spin-dial");
    face.setAttribute("aria-hidden", "true");
    const hand = node("i");
    hand.style.transform = "rotate(" + degrees + "deg)";
    face.append(hand);
    const wrap = node("div", undefined, "spin-reading");
    wrap.append(face, node("b", (degrees % 360) + "°"), node("span", label));
    return wrap;
  }
  function render() {
    const n = get("spin-guide").value;
    const laps = Number(get("spin-laps").value);
    const q = Number(get("spin-query").value);
    const tagged = Number(get("spin-tag").value);
    get("spin-count").textContent = laps + (laps === 1 ? " trip" : " trips");
    for (const [level, suffix] of [["4","small"],["202","large"]]) {
      const example = rows[level][n], phase = example.pointer[laps];
      const clocks = node("div", undefined, "spin-dials");
      clocks.append(dial("Direction", phase*60), dial("Half-angle", phase*30));
      const status = !laps ? "The marker is at home." :
        n === "6" ? "Both dials point home again." :
        phase === 6 ? "The arrow is back. The second hand points the other way." :
        phase === 0 ? "Both hands have returned to their starting marks." : "Read both hands when the marker returns.";
      get("spin-"+suffix).replaceChildren(clocks, node("p", status));
      const bins = example.menus[tagged][q];
      const board = node("div");
      const sum = bins.reduce((a,b) => a+b, 0);
      for (const [exit, count] of bins.entries()) {
        const line = node("div",undefined,"ring-bar door-bar");
        const track = node("span",undefined,"ring-track"), bar = node("i");
        bar.style.width = (100*count/sum) + "%";
        track.append(bar);
        line.append(node("span","Exit "+exit),node("b",String(count)),track);
        board.append(line);
      }
      get("shutter-"+suffix).replaceChildren(board, node("p",sum+" ready signals"));
    }
    get("spin-explain").textContent = tagged ?
      "With a path label left behind, all three exits get six. The two devices agree on the number of ready signals." :
      n === "5" ? "Five contacts reverse the orientation sent to the second shutter. With the paths combined, changing Ada’s question changes the counts." :
      "Six contacts restore the starting orientation. The first mixer gets all 18 at exit zero. This is the same instrument with a different circuit.";
  }
  function renderSlits() {
    const mask = ["a","b","c"].map(letter => get("slit-"+letter).checked ? "1" : "0").join("");
    const phase = get("slit-phase").value;
    const meter = get("slit-meter").value;
    for (const [level, suffix] of [["4","small"],["202","large"]]) {
      const r = rows.slits[level].find(row => row.phase === phase && row.panel === meter);
      const first = key => r.eightOutputTriples[key][0];
      const forecast = first("110") + first("101") + first("011") - first("100") - first("010") - first("001") + first("000");
      const observed = first(mask);
      const dots = node("div", undefined, "slit-marks");
      dots.setAttribute("aria-hidden", "true");
      for (let i=0; i<observed; i++) dots.append(node("i"));
      get("slits-"+suffix).replaceChildren(node("strong",observed+(observed===1?" mark":" marks")), dots,
        node("p","First detector with "+(mask==="000"?"all shutters closed":mask==="111"?"all shutters open":mask.split("").map((v,i)=>v==="1"?"ABC"[i]:"").join(" and ")+" open")+"." ));
      if (level==="4") {
        const diff = first("111") - forecast;
        get("slit-result").textContent = "All three open together: the pairs predict "+forecast+
          " marks. Ada counts "+first("111")+". "+(diff===0?"Exactly the count she forecast.":Math.abs(diff)+" "+(diff<0?"fewer":"more")+" than she forecast.");
      }
    }
  }
  for (const id of ["slit-a","slit-b","slit-c","slit-phase","slit-meter"]) get(id).addEventListener("change",renderSlits);
  renderSlits();
  for (const id of ["spin-query","spin-tag","spin-guide"]) get(id).addEventListener("change", render);
  get("spin-laps").addEventListener("input", render);
  render();
})();
