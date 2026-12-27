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
    get("spin-count").textContent = laps + (laps === 1 ? " walk" : " walks");
    for (const [level, suffix] of [["4","small"],["202","large"]]) {
      const example = rows[level][n], phase = example.pointer[laps];
      const clocks = node("div", undefined, "spin-dials");
      clocks.append(dial("First dial: direction", phase*60), dial("Second dial: half the angle", phase*30));
      const status = !laps ? "The marker has not left yet." :
        n === "6" ? "Both dials are back at the start." :
        phase === 6 ? "The first dial is back at the start. The second points the opposite way." :
        phase === 0 ? "Both dials are back at the start." : "Neither dial is back at the start yet.";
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
      get("shutter-"+suffix).replaceChildren(board, node("p",sum+" runs with a ready signal"));
    }
    get("spin-explain").textContent = tagged ?
      "With the clerk, every exit gets six whatever Ada asks. Shutter and clerk send the same number of ready signals, so the first answer cannot tell them apart." :
      n === "5" ? "Ada’s ring, chosen in the neutron box above, has five homes. Each of the five relays on it flips a sign, so the signal reaches the second shutter the other way round. With the quantum shutter, a new question gives new counts." :
      "Ada’s ring, chosen in the neutron box above, has six homes. Six flips cancel. The first mixer then sends all 18 clicks to exit 0, and every other question gives six each. It is the same apparatus on a different ring.";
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
      get("slits-"+suffix).replaceChildren(node("strong",observed+(observed===1?" click":" clicks")), dots,
        node("p","First detector with "+(mask==="000"?"all slits closed":mask==="111"?"all slits open":mask.split("").map((v,i)=>v==="1"?"ABC"[i]:"").filter(Boolean).join(" and ")+" open")+"." ));
      if (level==="4") {
        const diff = first("111") - forecast;
        get("slit-result").textContent = "With all three slits open, the smaller readings predict "+forecast+
          " clicks. Ada counts "+first("111")+". "+(diff===0?"Exactly as forecast.":Math.abs(diff)+" "+(diff<0?"fewer":"more")+" than forecast.");
      }
    }
  }
  for (const id of ["slit-a","slit-b","slit-c","slit-phase","slit-meter"]) get(id).addEventListener("change",renderSlits);
  renderSlits();
  for (const id of ["spin-query","spin-tag","spin-guide"]) get(id).addEventListener("change", render);
  get("spin-laps").addEventListener("input", render);
  render();
})();
