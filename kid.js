"use strict";

// Shared pieces for the all-levels comparisons: every universe we ran gets a
// row (Levels 4 to 8), with the Level 202 OPH Universe and our own universe
// highlighted. Other scripts call window.Kid.board and window.Kid.strip.
(() => {
  const M = window.OPH_MATCH_HISTORY, E = window.OPH_OUR_UNIVERSE;
  const SMALL = M.levels.filter(n => n < 100);
  const ALL = [...SMALL, 202, "earth"];
  const YEAR = 31557600, LIGHT_YEAR = 9.4607304725808e15;
  const TICK = M.calibration.secondsPerLocalTick;
  const name = n => n === "earth" ? "Our universe" : n === 202 ? "Level 202 OPH Universe" : "Level " + n;
  const kind = n => n === "earth" ? "earth" : n === 202 ? "big" : "small";
  const minus = text => String(text).replace("-", "−");

  function sci(x, digits = 3) {
    if (!x) return "0";
    const [m, e] = Number(x).toExponential(digits - 1).split("e");
    return `${m} × 10<sup>${minus(Number(e))}</sup>`;
  }
  function num(x, digits = 4) {
    return Number(x).toLocaleString("en-US", {maximumSignificantDigits: digits});
  }
  function time(seconds, digits = 3) {
    const s = Number(seconds);
    if (s < 1e-9) return sci(s, digits) + " s";
    if (s < 1e-6) return num(s * 1e9, digits) + " billionths of a second";
    if (s < 1e-3) return num(s * 1e6, digits) + " millionths of a second";
    if (s < 1) return num(s * 1e3, digits) + " thousandths of a second";
    if (s < 120) return num(s, digits) + " seconds";
    if (s < 7200) return num(s / 60, digits) + " minutes";
    if (s < 172800) return num(s / 3600, digits) + " hours";
    if (s < 2 * YEAR) return num(s / 86400, digits) + " days";
    const years = s / YEAR;
    if (years < 1e4) return num(years, digits) + " years";
    if (years < 1e6) return num(years / 1e3, digits) + " thousand years";
    if (years < 1e9) return num(years / 1e6, digits) + " million years";
    return (years / 1e9).toFixed(digits) + " billion years";
  }
  function length(metres, digits = 4) {
    return sci(metres, digits) + " m";
  }
  function kelvin(k) {
    return (k > 1e4 ? sci(k, 4) : Number(k).toFixed(5)) + " K";
  }
  function triangles(n) {
    return 20n * 4n ** BigInt(n);
  }
  function grouped(big) {
    return big.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function trianglesShort(n) {
    const count = triangles(n);
    if (n <= 12) return grouped(count);
    const text = count.toString();
    return `${text[0]}.${text.slice(1, 3)} × 10<sup>${text.length - 1}</sup>`;
  }
  // Position of a value on a logarithmic track, as a percentage.
  const logShare = (value, low, high) =>
    Math.max(1.5, Math.min(100, 100 * (Math.log10(value) - low) / (high - low)));

  const age = n => n === "earth" ? E.ageSeconds : M.byLevel[n].ageSeconds;
  const radius = n => n === "earth" ? E.particleRadiusM : M.byLevel[n].particleHorizonM;
  const temperature = n => n === "earth" ? E.temperatureK : M.byLevel[n].temperatureK;

  const rowNote = {
    small: n => trianglesShort(n) + " triangles",
    big: () => 'the holographic screen OPH says is ours · <a class="kid-what" href="#level-202">why 202?</a>',
    earth: () => "what humans measure and conclude"
  };

  function cellHtml(cell) {
    if (cell === null || cell === undefined) return '<span class="kb-sub">no reading</span>';
    if (typeof cell === "string") return `<b class="kb-val">${cell}</b>`;
    let out = cell.html ? `<b class="kb-val">${cell.html}</b>` : "";
    if (cell.pair) {
      const top = Math.max(...cell.pair.map(p => p.value));
      out += '<span class="kb-pair">' + cell.pair.map(p =>
        `<span><i><s style="width:${100 * p.value / top}%"></s></i><b>${p.label}</b></span>`).join("") + "</span>";
    }
    if (cell.bar !== undefined) out += `<i class="kb-bar"><s style="width:${cell.bar}%"></s></i>`;
    if (cell.sub) out += `<small class="kb-sub">${cell.sub}</small>`;
    if (cell.chip) out += `<span class="kb-chip${cell.ok === false ? " no" : ""}">${cell.chip}</span>`;
    return out;
  }

  // spec.columns: [{label, hint, cell(n)}], n runs over 4..8, 202, "earth".
  // spec.gap: text between the baby universes and the two highlighted rows.
  // spec.who: [typed in by us, done by the sharing rule, worked out by the astronomer], three lines under the board.
  function board(host, spec) {
    if (!host) return;
    const picked = Number(window.ophTestedLevel) || 7;
    const span = spec.columns.length + 1;
    // On a phone the board shows one column at a time. The choice survives a redraw.
    const show = Math.min(Number(host.dataset.kbShow) || 0, spec.columns.length - 1);
    const tabs = '<div class="kb-tabs" role="group" aria-label="Choose what to compare">' + spec.columns.map((c, i) =>
      `<button type="button" data-kb-tab="${i}" aria-pressed="${i === show}">${c.short || c.label}</button>`).join("") + "</div>";
    const head = spec.columns.map((c, i) =>
      `<th scope="col" data-c="${i}">${c.kind ? `<em class="kb-kind ${c.kind}">${c.kind}</em>` : ""}${c.label}${c.hint ? `<small>${c.hint}</small>` : ""}</th>`).join("");
    const row = n => {
      const k = kind(n);
      const cells = spec.columns.map((c, i) => `<td data-c="${i}">${cellHtml(c.cell(n))}</td>`).join("");
      const attrs = k === "small"
        ? ` data-kid-level="${n}" tabindex="0" role="row" aria-label="Level ${n}. Select to explore this universe in the exhibits."${n === picked ? ' class="is-picked"' : ""}`
        : ` class="kb-${k}"`;
      return `<tr${attrs}><th scope="row">${name(n)}<small>${rowNote[k](n)}</small></th>${cells}</tr>`;
    };
    const who = spec.who ? '<dl class="kb-who">' + ["Typed in by us", "Done by the sharing rule", "Worked out by the astronomer"]
      .map((t, i) => `<div><dt>${t}</dt><dd>${spec.who[i]}</dd></div>`).join("") + "</dl>" : "";
    host.innerHTML = tabs + `<div class="kid-board-wrap"><table class="kid-board" data-show="${show}">
      <thead><tr><th scope="col">Universe</th>${head}</tr></thead>
      <tbody class="kb-small"><tr class="kb-group"><th colspan="${span}" scope="colgroup">${spec.smallGroup || "Baby universes · every triangle run, starter kit included"}</th></tr>
        ${SMALL.map(row).join("")}</tbody>
      <tbody><tr class="kb-gap"><td colspan="${span}">${spec.gap || "194 doublings separate Level 8 from Level 202"}</td></tr></tbody>
      <tbody class="kb-stars">${row(202)}${row("earth")}</tbody></table></div>` + who +
      (spec.note ? `<p class="kid-note">${spec.note}</p>` : "");
  }

  // spec.picture(n, big) returns HTML for the picture, spec.value(n) and
  // spec.caption(n) return the line and the small print under it.
  function strip(host, spec) {
    if (!host) return;
    const picked = Number(window.ophTestedLevel) || 7;
    host.innerHTML = `<div class="kid-strip${spec.rows ? " rows" : ""}">` + ALL.map(n => {
      const k = kind(n), big = k !== "small";
      const attrs = big ? ` class="ks-${k}"`
        : ` class="ks-small${n === picked ? " is-picked" : ""}" data-kid-level="${n}" tabindex="0" role="button" aria-label="Level ${n}. Select to explore this universe in the exhibits."`;
      const caption = spec.caption ? spec.caption(n) : "";
      return `<article${attrs}><h4>${big ? name(n) : "Level " + n}</h4>
        <div class="ks-pic">${spec.picture(n, big)}</div>
        ${spec.value ? `<strong>${spec.value(n)}</strong>` : ""}${caption ? `<p>${caption}</p>` : ""}</article>`;
    }).join("") + "</div>" + (spec.note ? `<p class="kid-note">${spec.note}</p>` : "");
  }

  function pick(n) {
    if (!SMALL.includes(n)) return;
    window.dispatchEvent(new CustomEvent("oph:level", {detail: {level: n}}));
  }
  function mark(n) {
    for (const el of document.querySelectorAll("[data-kid-level]"))
      el.classList.toggle("is-picked", Number(el.dataset.kidLevel) === n);
  }
  window.addEventListener("oph:level", e => mark(Number(e.detail.level)));
  document.addEventListener("click", e => {
    const tab = e.target.closest("[data-kb-tab]");
    if (tab) {
      const host = tab.parentElement.parentElement;
      host.dataset.kbShow = tab.dataset.kbTab;
      host.querySelector(".kid-board").dataset.show = tab.dataset.kbTab;
      for (const other of tab.parentElement.children) other.setAttribute("aria-pressed", String(other === tab));
      return;
    }
    if (e.target.closest("a,button,select,input")) return;
    const target = e.target.closest("[data-kid-level]");
    if (target) pick(Number(target.dataset.kidLevel));
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const target = e.target.closest?.("[data-kid-level]");
    if (!target || target !== e.target) return;
    e.preventDefault();
    pick(Number(target.dataset.kidLevel));
  });

  // A small astronomer for the speech bubbles, in the colour of its universe.
  function face(tone) {
    return `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="${tone}" opacity=".13"/>
      <circle cx="21" cy="21" r="9" fill="#fff" stroke="${tone}" stroke-width="2.4"/>
      <circle cx="18" cy="20" r="1.5" fill="${tone}"/><circle cx="24" cy="20" r="1.5" fill="${tone}"/>
      <path d="M17.5 24.5q3.5 3 7 0" fill="none" stroke="${tone}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M28 31l13-9 3 4.5-13 9z" fill="${tone}"/><path d="M29 38l-3 7M33 36l4 9" stroke="${tone}" stroke-width="2.2" stroke-linecap="round"/></svg>`;
  }
  function say(n, html) {
    const k = kind(n);
    const tone = {small: "#087c72", big: "#7157bf", earth: "#ab5818"}[k];
    return `<div class="kid-say${k === "small" ? "" : " " + k}">${face(tone)}<div>${html}</div></div>`;
  }

  window.Kid = {SMALL, ALL, YEAR, LIGHT_YEAR, TICK, name, kind, sci, num, time, length, kelvin,
    triangles, grouped, trianglesShort, logShare, age, radius, temperature, board, strip, pick, say, face};
})();
