"use strict";

(() => {
  const host = document.getElementById("phase-pointer-lab");
  if (!host) return;
  // Same addressed rows as the linked JSON; bundled for file-based offline use.
  const cases = {"4":[[4801,2,0,2,1,0,1],[4801,7,1,0,1,1,1],[4801,12,2,2,0,2,0],[4801,17,0,1,2,0,2],[4801,22,1,0,1,1,1],[4801,27,2,1,1,2,1],[4801,32,0,1,2,0,2],[4801,37,1,0,1,1,1],[4801,42,2,2,0,2,0],[4801,47,0,0,0,0,0],[4801,52,1,0,1,1,1],[4801,57,2,1,1,2,1],[4802,0,1,2,2,1,2],[4802,5,2,2,0,2,0],[4802,10,0,2,1,0,1],[4802,15,1,2,2,1,2],[4802,20,2,0,2,2,2],[4802,25,0,1,2,0,2],[4802,30,1,0,1,1,1],[4802,35,2,2,0,2,0],[4802,40,0,0,0,0,0],[4802,45,1,1,0,1,0],[4802,50,2,1,1,2,1],[4802,55,0,2,1,0,1],[4802,60,1,1,0,1,0],[4803,3,0,1,2,0,2],[4803,8,1,2,2,1,2],[4803,13,2,1,1,2,1],[4803,18,0,0,0,0,0],[4803,23,1,0,1,1,1],[4803,28,2,1,1,2,1],[4803,33,0,2,1,0,1],[4803,38,1,1,0,1,0],[4803,43,2,2,0,2,0],[4803,48,0,1,2,0,2],[4803,53,1,2,2,1,2],[4803,58,2,1,1,2,1],[4803,63,0,1,2,0,2],[4804,1,1,1,0,1,0],[4804,6,2,1,1,2,1],[4804,11,0,1,2,0,2],[4804,16,1,1,0,1,0],[4804,21,2,2,0,2,0],[4804,26,0,2,1,0,1],[4804,31,1,0,1,1,1],[4804,36,2,2,0,2,0],[4804,41,0,2,1,0,1],[4804,46,1,2,2,1,2],[4804,51,2,1,1,2,1],[4804,56,0,2,1,0,1],[4804,61,1,0,1,1,1],[4805,4,0,0,0,0,0],[4805,9,1,2,2,1,2],[4805,14,2,2,0,2,0],[4805,19,0,1,2,0,2],[4805,24,1,0,1,1,1],[4805,29,2,2,0,2,0],[4805,34,0,1,2,0,2],[4805,39,1,2,2,1,2],[4805,44,2,1,1,2,1],[4805,49,0,2,1,0,1],[4805,54,1,2,2,1,2],[4805,59,2,2,0,2,0],[4806,2,1,2,2,1,2],[4806,7,2,2,0,2,0],[4806,12,0,1,2,0,2],[4806,17,1,0,1,1,1],[4806,22,2,2,0,2,0],[4806,27,0,2,1,0,1],[4806,32,1,0,1,1,1],[4806,37,2,1,1,2,1],[4806,42,0,0,0,0,0],[4806,47,1,2,2,1,2],[4806,52,2,2,0,2,0],[4806,57,0,0,0,0,0],[4806,62,1,1,0,1,0]],"202":[[4801,2,0,1,2,0,2],[4801,7,1,0,1,1,1],[4801,12,2,2,0,2,0],[4802,0,1,2,2,1,2],[4802,5,2,1,1,2,1],[4802,10,0,0,0,0,0],[4802,15,1,0,1,1,1],[4803,3,0,2,1,0,1],[4803,8,1,2,2,1,2],[4803,13,2,1,1,2,1],[4804,1,1,2,2,1,2],[4804,6,2,1,1,2,1],[4805,4,0,0,0,0,0],[4805,9,1,0,1,1,1],[4806,2,1,0,1,1,1],[4806,7,2,0,2,2,2]]};
  const earth = [["000020",2,7,5,210],["100010",2,7,6,261],["202122",0,375,15,26],["012210",0,391,10,29],["110121",0,336,7,23],["211111",1,7,373,22],["022001",2,16,13,313],["122222",2,19,8,248],["221011",1,9,284,22]];
  const style = document.createElement("style");
  style.textContent = `
    #phase-pointer-lab { --pp-ink:#173342; color:var(--pp-ink); }
    #phase-pointer-lab .pp-controls { display:flex; flex-wrap:wrap; align-items:end; gap:.45rem 1.1rem; margin:.8rem 0 1rem; }
    #phase-pointer-lab label { display:grid; gap:.28rem; font-size:.86rem; font-weight:650; }
    #phase-pointer-lab select { min-height:2.6rem; max-width:100%; width:max-content; font:inherit; color:inherit; background:white; }
    #phase-pointer-lab .pp-columns { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:clamp(.32rem,1.6vw,1.35rem); margin:.6rem 0 .8rem; }
    #phase-pointer-lab .pp-column { min-width:0; border-block-start:2px solid var(--pp-tone); padding-top:.45rem; }
    #phase-pointer-lab .pp-column h4 { font-size:clamp(.74rem,1.1vw,1rem); margin:0 0 .35rem; line-height:1.25; }
    #phase-pointer-lab .pp-column strong { display:inline; font-size:clamp(1rem,2.4vw,1.65rem); color:var(--pp-tone); font-weight:700; line-height:1.1; }
    #phase-pointer-lab .pp-column small { display:block; font-size:clamp(.72rem,1vw,.87rem); line-height:1.35; }
    #phase-pointer-lab .pp-track { height:.4rem; margin:.42rem 0; background:#e4e8e7; border-radius:.23rem; overflow:hidden; }
    #phase-pointer-lab .pp-fill { height:100%; background:var(--pp-tone); }
    #phase-pointer-lab .pp-example { border-inline-start:2px solid #087c72; padding-inline-start:.7rem; margin:.6rem 0 .7rem; }
    #phase-pointer-lab .pp-example b { font-variant-numeric:tabular-nums; }
    #phase-pointer-lab .pp-note { font-size:.9rem; line-height:1.5; }
    #phase-pointer-lab .pp-sr { clip-path:inset(50%); width:1px;height:1px;position:absolute;overflow:hidden; }
  `;
  host.append(style);
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  const controls = el("div", "pp-controls");
  host.append(controls);
  function choice(title, options) {
    const label = el("label", "", title);
    const select = el("select");
    for (const [value, name] of options) {
      const item = el("option", "", name);
      item.value = value;
      select.append(item);
    }
    label.append(select);
    controls.append(label);
    select.addEventListener("change", render);
    return select;
  }
  const phase = choice("Phase setting", [["all","All three settings"],["0","Door 0"],["1","Door 1"],["2","Door 2"]]);
  const wiring = choice("Pointer wiring", [["return","Copy and send a signal back"],["copy","Copy only"]]);
  const columns = el("div", "pp-columns");
  host.append(columns);
  function card(heading, tone) {
    const box = el("section", "pp-column");
    box.style.setProperty("--pp-tone", tone);
    const number = el("strong");
    const track = el("div", "pp-track");
    track.setAttribute("aria-hidden", "true");
    const fill = el("div", "pp-fill");
    track.append(fill);
    const caption = el("small");
    box.append(el("h4", "", heading), number, track, caption);
    columns.append(box);
    return (matches, total, label) => {
      number.textContent = Math.round(100 * matches / total) + "%";
      caption.textContent = matches.toLocaleString("en-US") + " of " + total.toLocaleString("en-US") + " " + label;
      fill.style.width = (100 * matches / total) + "%";
    };
  }
  const small = card("Level 4", "#087c72");
  const large = card("Level 202 · patch", "#7157bf");
  const real = card("Our universe", "#ab5818");
  const details = el("p", "pp-example");
  const status = el("p", "pp-sr");
  status.setAttribute("aria-live", "polite");
  host.append(details, status);
  const note = el("p", "pp-note");
  note.append("We added two linked three-position dials at each worker. Old payment receipts set them. The original 467 trials recorded door and pointer readings. On Earth, Smania and colleagues counted light pulses at three doors. Their experiment tested the selected door and had no extra pointer. ");
  const paper = el("a", "", "Optical measurements, Table 1");
  paper.href = "https://inspirehep.net/files/769b9d14e06ce6baf8d76ecd958fabc0#page=3";
  const archive = el("a", "", "Detector records");
  archive.href = "data/phase-pointer.json";
  note.append(paper, " · ", archive);
  host.append(note);
  const clock = el("details", "dive");
  clock.append(el("summary", "", "Could a stopwatch give the answer away?"));
  const body = el("div", "dive-body");
  body.append(el("p", "", "Yes. In a timed Level 202 replay, a signal at door 1 after 7,232 clock divisions revealed both hidden dial settings when the workers replied immediately."));
  body.append(el("p", "", "In a separate experiment the workers asked all three neighbours privately and waited for fixed release times. Across all nine hidden dial pairs, reader 0 kept the same 188 earlier transfers and reader 3 the same 389. They received the signal at 9,770 and 9,642 divisions on their own clocks every time. Reader 0 could then choose a question. For the path question, the replies arrived at 10,858 and 10,730. These are calibrated model clock divisions."));
  body.append(el("p", "", "On the complete Level 4 sphere the same test preserved 5,119 and 10,765 earlier transfers. The signal arrived at 14,218 and 14,090 divisions for all nine dial pairs."));
  const clockArchive = el("a", "", "Read the clock receipts");
  clockArchive.href = "data/phase-pointer-clocks.json";
  body.append(clockArchive);
  clock.append(body);
  host.append(clock);
  function render() {
    const setting = phase.value === "all" ? null : Number(phase.value);
    const signalIndex = wiring.value === "return" ? 3 : 5;
    const pointerIndex = signalIndex + 1;
    const selected = row => setting === null || row[2] === setting;
    const agrees = row => (row[signalIndex] + row[pointerIndex]) % 3 === row[2];
    const a = cases["4"].filter(selected);
    const b = cases["202"].filter(selected);
    const count = rows => rows.filter(agrees).length;
    small(count(a), a.length, "pairs recover the phase.");
    large(count(b), b.length, "pairs recover the phase.");
    const hits = earth.filter(row => setting === null || row[1] === setting);
    const target = hits.reduce((n, row) => n + row[2 + row[1]], 0);
    const total = hits.reduce((n, row) => n + row[2] + row[3] + row[4], 0);
    real(target, total, "light detections at the phase-selected door.");
    const exemplar = wiring.value === "return"
      ? a.find(row => row[signalIndex] + row[pointerIndex] >= 3 && row[pointerIndex] !== 0) || a[0]
      : a.find(row => !agrees(row)) || a[0];
    const sum = exemplar[signalIndex] + exemplar[pointerIndex];
    const equation = el("b", "", exemplar[signalIndex] + " + " + exemplar[pointerIndex] + " = " + sum);
    details.replaceChildren("One Level 4 pair read signal door " + exemplar[signalIndex] + " and pointer " + exemplar[pointerIndex] + ". ", equation,
      (sum >= 3 ? ", which wraps to " + sum % 3 : "") + ". The phase was " + exemplar[2] + ".");
    status.textContent = "Level 4 matches " + count(a) + " of " + a.length + ". Level 202 matches " + count(b) + " of " + b.length + ". Earth recorded " + target + " of " + total + " at the selected door.";
  }
  render();
})();
