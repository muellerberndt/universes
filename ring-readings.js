(() => {
  const get = id => document.getElementById(id);
  const data = window.OPH_RING_READINGS;
  const level = get("ring-level");
  const radii = get("ring-radii");
  const reveal = get("ring-reveal");
  const integer = n => n.toLocaleString("en-US");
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
      ? "The second increase is " + (100*(c-b)/(b-a)).toFixed(1) + "% of the first. A flat sheet predicts 100%."
      : "With the cashiers " + s + " contacts away, Ada makes " + integer(b) + " payments in all. Guess the next increase, then open the third book.";
    target.replaceChildren(bar(r+" → "+s+" contacts",b-a,scale,false),
      bar(s+" → "+t+" contacts",c-b,scale,!visible), caption);
  }

  function paint() {
    const i = Number(radii.value);
    get("ring-small-title").textContent = "Level " + level.value + " · one patch";
    showBook(get("ring-small"),data.levels[level.value],i);
    showBook(get("ring-202"),data.levels["202"],i);
    const rival = data.control.ratios[i].observed[0];
    const [x,y,z] = data.control.rings.slice(i,i+3).map(row => row.sourceDebits[0]);
    const [r,s,t] = data.control.ratios[i].radii;
    get("ring-control-bars").replaceChildren(bar(r+" → "+s+" contacts",y-x,(y-x)*1.06,false),
      bar(s+" → "+t+" contacts",z-y,(y-x)*1.06,false));
    get("ring-control").textContent = "We also wired a test network in three dimensions. Each home there still has three neighbours. When its cashiers moved twice as far away, the second increase was " +
      (100*rival).toFixed(1) + "% of the first. Counters that spread evenly through a volume would give 50% each time the distance doubles. Counters that spread across a flat sheet would give 100%. Ada’s books above sit near 100%.";
    const measured = data.levels["202"].clock["321"];
    const [a,b,c] = measured.medians.slice(i,i+3).map(integer);
    get("ring-echo").textContent = "Before she sent any counters, Ada timed light echoes off each Level 202 ring. Her round-trip times, taking the middle value of several echoes, were " +
      a + ", " + b + " and " + c + " clock marks. Use those times as distances, assume that the counters spread through a volume, and you forecast " +
      (100*measured.forecasts[i].median).toFixed(1) + "% for the second increase. Her book above says about 100%. The volume forecast fails.";
    const full = data.whole[level.value];
    get("ring-whole").textContent = "Take the ring away. On the entire Level " + level.value + " sphere, the level you picked above, all " +
      integer(full.homes) + " homes started with one counter. One at a time, three distant homes each received one extra counter. All three counters reached Ada, in each of two runs. The last of those homes made " +
      full.lastSenderMarks.map(integer).join(" and ") + " payments of its own in the two runs. Across the whole network that last delivery took " +
      full.lastTransfers.map(integer).join(" and ") + " individual payments. Only Ada’s three receipts went into her incoming book.";
    get("ring-answer").hidden = !visible;
    reveal.textContent = visible ? "Cover the third book" : "Open the third book";
    reveal.setAttribute("aria-expanded", String(visible));
  }
  [level,radii].forEach(control => control.addEventListener("change",paint));
  reveal.addEventListener("click", () => { visible = !visible; paint(); });
  paint();
})();
