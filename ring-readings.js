(() => {
  const get = id => document.getElementById(id);
  const data = window.OPH_RING_READINGS;
  const level = get("ring-level");
  const radii = get("ring-radii");
  const reveal = get("ring-reveal");
  const integer = n => n.toLocaleString("en-US");
  const relative = n => n.toFixed(3);
  let visible = false;

  function bar(caption, value, scale, covered) {
    const line = document.createElement("p");
    line.className = "ring-bar";
    const label = document.createElement("span");
    label.textContent = caption;
    const amount = document.createElement("strong");
    amount.textContent = covered ? "Covered" : "+" + integer(value);
    line.append(label, amount);
    const track = document.createElement("span");
    track.className = "ring-track";
    const fill = document.createElement("i");
    fill.style.width = covered ? "0%" : (100 * value / scale) + "%";
    track.append(fill);
    line.append(track);
    return line;
  }

  function showBook(target, book, i) {
    const [a,b,c] = book.debits.slice(i,i+3).map(pair => pair[0]);
    const [r,s,t] = book.radii.slice(i,i+3);
    const scale = Math.max(b-a,c-b) * 1.06;
    const caption = document.createElement("p");
    caption.textContent = visible
      ? "Second increase ÷ first increase = " + relative((c-b)/(b-a)) + "."
      : "At " + s + " contacts Ada has made " + integer(b) + " payments.";
    target.replaceChildren(bar(r+" → "+s+" contacts",b-a,scale,false),
      bar(s+" → "+t+" contacts",c-b,scale,!visible), caption);
  }

  function paint() {
    const i = Number(radii.value);
    get("ring-small-title").textContent = "Level " + level.value + " patch";
    showBook(get("ring-small"),data.levels[level.value],i);
    showBook(get("ring-202"),data.levels["202"],i);
    const rival = data.control.ratios[i].observed[0];
    const [x,y,z] = data.control.rings.slice(i,i+3).map(row => row.sourceDebits[0]);
    const [r,s,t] = data.control.ratios[i].radii;
    get("ring-control-bars").replaceChildren(bar(r+" → "+s+" contacts",y-x,(y-x)*1.06,false),
      bar(s+" → "+t+" contacts",z-y,(y-x)*1.06,false));
    get("ring-control").textContent = "In a test network wired in three dimensions, each home still has three contacts. The second increase there was " +
      (100*rival).toFixed(1) + "% of the first. A uniform three-dimensional continuum predicts 50% when the radius doubles. Spreading across a flat sheet predicts 100%. These fractions refer to extra payments per doubling.";
    const measured = data.levels["202"].clock["321"];
    const [a,b,c] = measured.medians.slice(i,i+3).map(integer);
    get("ring-echo").textContent = "Ada also bounced a signal off each Level 202 ring before sending the counters. Her middle round-trip readings were " +
      a + ", " + b + " and " + c + " clock marks. Using those distances in the three-dimensional formula gives " +
      (100*measured.forecasts[i].median).toFixed(1) + "% for the second increase. You can check that forecast against her book above.";
    const full = data.whole[level.value];
    get("ring-whole").textContent = "On the entire Level " + level.value + " sphere, all " +
      integer(full.homes) + " homes started with one counter. Three distant senders each added one in turn. Ada recorded all three arrivals in each run. The last sender paid " +
      full.lastSenderMarks.map(integer).join(" and ") + " times on its own counter in the two runs. Across the whole network that last delivery took " +
      full.lastTransfers.map(integer).join(" and ") + " individual payments. Only Ada’s three receipts went into her incoming book.";
    get("ring-answer").hidden = !visible;
    reveal.textContent = visible ? "Cover the third book" : "Open the third book";
    reveal.setAttribute("aria-expanded", String(visible));
  }
  [level,radii].forEach(control => control.addEventListener("change",paint));
  reveal.addEventListener("click", () => { visible = !visible; paint(); });
  paint();
})();
