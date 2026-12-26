(() => {
  "use strict";
  const boot = () => {
    const lab = document.getElementById("fit-lab");
    const data = window.OPH_SIZE_PLAY;
    if (!lab || !data || lab.dataset.ready === "true") return;
    lab.dataset.ready = "true";
    const node = (tag, cls, text) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text !== undefined) el.textContent = text;
      return el;
    };
    const linked = (label, url) => {
      const link = node("a", "", label);
      link.href = url;
      return link;
    };
    const num = (x, precision = 3) => {
      if (x >= .001 && x < 1e5) return Number(x.toPrecision(precision)).toLocaleString("en-US");
      const [base, exp] = x.toExponential(precision - 1).split("e");
      const powers = {"-":"⁻","+":"","0":"⁰","1":"¹","2":"²","3":"³","4":"⁴","5":"⁵","6":"⁶","7":"⁷","8":"⁸","9":"⁹"};
      return Number(base) + " × 10" + [...exp].map(c => powers[c]).join("");
    };
    const metres = x => num(x) + " m";
    const age = s => s > 1e12 ? num(s / data.yearSeconds / 1e9, 4) + " billion years" : num(s) + " seconds";
    const opt = (label, pairs) => {
      const wrapper = node("label", "fit-select", label);
      const select = node("select");
      select.setAttribute("aria-label", label);
      for (const [value, text] of pairs) {
        const option = node("option", "", text);
        option.value = value;
        select.append(option);
      }
      wrapper.append(select);
      return [wrapper, select];
    };
    const heading = node("div", "fit-header");
    heading.append(node("h2", "", "Will it fit?"),
      node("p", "", "Pick a length from our universe. Guess whether it fits across the model’s round vacuum region."));
    const panel = node("div", "fit-panel");
    const selectors = node("div", "fit-selectors");
    const [levelWrap, level] = opt("Sphere level", data.levels.map(n => [String(n), "Level " + n]));
    const [kindWrap, kind] = opt("Size rule", [["fixedCell", "Fixed area per home"], ["halfRadius", "Large-region example"]]);
    selectors.append(levelWrap, kindWrap);
    level.value = data.levels.includes(Number(window.ophTestedLevel)) ? String(window.ophTestedLevel) : "7";
    const choices = node("fieldset", "fit-objects");
    choices.append(node("legend", "", "Choose a length"));
    const objectButtons = node("div", "fit-objects-buttons");
    const objects = new Map(data.objects.map(o => [o.id,o]));
    const buttonById = new Map();
    let selected = "ruler";
    let guess = null;
    for (const object of data.objects) {
      const button = node("button", "fit-object");
      button.type = "button";
      const drawing = node("span", "fit-glyph glyph-" + object.id);
      drawing.setAttribute("aria-hidden", "true");
      button.append(drawing, node("span", "", object.label));
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => { selected = object.id; reset(); });
      objectButtons.append(button);
      buttonById.set(object.id, button);
    }
    choices.append(objectButtons);
    const prompt = node("div", "fit-prompt");
    const big = node("strong", "fit-length");
    const explanation = node("span", "fit-definition");
    prompt.append(big, explanation);
    const challenge = node("div", "fit-challenge");
    const ask = node("p","fit-question");
    const yes = node("button", "fit-guess", "Yes, it fits");
    const no = node("button", "fit-guess", "Too long");
    yes.type = no.type = "button";
    const guessGroup = node("div", "fit-guess-buttons");
    guessGroup.append(yes,no);
    challenge.append(ask,guessGroup);
    const answer = node("section","fit-answer");
    answer.hidden = true;
    const verdict = node("h3", "fit-verdict");
    const why = node("p","fit-why");
    const graph = node("figure","fit-scale");
    const caption = node("figcaption","","A ruler for very different sizes");
    const graphRows = node("div", "fit-chart-rows");
    const graphHint = node("p","fit-chart-note", "Each equal step to the right multiplies a length by ten. Each dot marks one length.");
    graph.append(caption, graphRows, graphHint);
    const earth = node("p","fit-earth");
    const time = node("p","fit-time");
    answer.append(verdict,why,graph,earth,time);
    const feedback = node("div","fit-sr");
    feedback.setAttribute("role","status");
    feedback.setAttribute("aria-live","polite");
    const detail = node("details","fit-detail");
    detail.append(node("summary","","How did we choose these sizes?"));
    const detailText = node("div","fit-detail-body");
    detail.append(detailText);
    panel.append(selectors,choices,prompt,challenge,feedback,answer,detail);
    lab.replaceChildren(heading,panel);

    function settings() { return data.byLevel[level.value][kind.value]; }
    function chartRow(label, value, role) {
      const row = node("div","fit-chart-row role-" + role);
      row.append(node("span","fit-chart-key",label));
      const track = node("div","fit-track");
      const point = node("span","fit-point");
      // A universal, shared 10^-35 to 10^28 m axis keeps like positions comparable.
      point.style.left = (100 * (Math.log10(value)+35)/63).toFixed(3) + "%";
      track.append(point);
      row.append(track,node("span","fit-chart-num",metres(value)));
      return row;
    }

    function updateDetail() {
      const row = settings();
      const o = objects.get(selected);
      const first = node("p", "", "Observers use clocks and light readings to fit a length. A round region has diameter twice its radius. Both size rules use the same Level 202 clock-and-light anchor.");
      const second = node("p", "", kind.value === "fixedCell"
        ? "With fixed area per home, each extra level doubles the radius. The estimate uses a flat expanding universe with a constant vacuum term."
        : "In this large-region example Level 7 is given half the Level 202 radius. This size rule is an assumption. Smaller levels use its distance transfer.");
      const evidence = node("p", "", "The frozen comparison gives a diameter between " +
        num(row.diameterIntervalM[0], 7) + " m and " + num(row.diameterIntervalM[1], 7) + " m at this setting. " +
        (row.ageTransferred ? "The age uses the Level 202 fit scaled to this radius under the same expansion history." : "The age is an inference from the archived observer readings under that expansion history."));
      const refs = node("p","fit-links");
      refs.append(linked("Object source",o.source), linked("Planck sky fit", data.earth.source),
        linked("Clock and metre readings","data/si_ruler.js"), linked("Game numbers","data/size_play.js"));
      detailText.replaceChildren(first,second,evidence,refs);
      if (o.id === "proton") {
        evidence.append(" This game borrows a proton’s charge length from Earth experiments. Identifying a proton in the model would take its own detector.");
      }
    }

    function reset() {
      guess = null;
      const object = objects.get(selected);
      for (const [id, button] of buttonById) button.setAttribute("aria-pressed", String(id===selected));
      big.textContent = object.length;
      explanation.textContent = object.description;
      ask.textContent = "Will this length fit from one side of the Level " + level.value + " region to the other?";
      for (const button of [yes,no]) button.setAttribute("aria-pressed","false");
      answer.hidden = true;
      feedback.textContent = "";
      updateDetail();
    }

    function reveal(value) {
      guess = value;
      yes.setAttribute("aria-pressed", String(guess));
      no.setAttribute("aria-pressed", String(!guess));
      const test = settings();
      const object = objects.get(selected);
      const fits = test.fits[selected];
      const factor = fits ? test.diameterM/object.metres : object.metres/test.diameterM;
      verdict.textContent = guess === fits ? (fits ? "You called it. There’s room!" : "You called it. Too long!") :
        (fits ? "Surprise! There’s room." : "Surprise! The line is too long.");
      why.textContent = fits ? "The model region is about " + num(factor) + " times as wide as your line is long."
        : "Your line is about " + num(factor) + " times as long as the model region is wide.";
      graphRows.replaceChildren(chartRow(object.label,object.metres,"object"),
        chartRow("Model region",test.diameterM,"model"), chartRow("Our sky’s region",data.earth.diameterM,"earth"));
      earth.textContent = "OUR UNIVERSE · The same length " + (data.earth.fits[selected]?"fits":"is too long") +
        " across the vacuum region inferred from Planck’s sky measurements. That’s a particular cosmic length scale. The whole universe could extend much farther.";
      time.textContent = "And the clock? This model’s fitted cosmic age is " + age(test.ageSeconds) +
        (test.ageSeconds < 1 ? ", less than one second." : ", much longer than one second.") +
        " Our sky gives about " + Number(data.earth.ageGyr.toFixed(3)) + " billion years.";
      feedback.textContent = verdict.textContent + " " + why.textContent;
      answer.hidden = false;
    }
    yes.addEventListener("click", () => reveal(true));
    no.addEventListener("click", () => reveal(false));
    level.addEventListener("change", reset);
    kind.addEventListener("change", reset);
    window.addEventListener("oph:level", e => {
      if (data.levels.includes(Number(e.detail?.level))) {
        level.value = String(e.detail.level);
        reset();
      }
    });
    reset();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",boot,{once:true});
  else boot();
})();
