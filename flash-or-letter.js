"use strict";
(() => {
  const root = document.getElementById("flash-or-letter");
  const data = window.flashOrLetter;
  if (!root || !data) return;
  const loc = id => root.querySelector("#"+id);
  const put = (id, text) => { loc(id).textContent=text; };
  const number = n => n.toLocaleString("en-US");
  function track(id, events) {
    const list = document.createElement("ol");
    list.className = "flash-track";
    for (const [label, text] of events) {
      const row = document.createElement("li");
      const clock = document.createElement("b");
      clock.textContent = label;
      row.append(clock, document.createTextNode(text));
      list.append(row);
    }
    loc(id).replaceChildren(list);
  }
  function draw() {
    const mode = loc("flash-choice").value;
    const world = loc("flash-screen").value, run = data[world], read = run[mode];
    put("flash-address", (world==="patch"?"Bounded Level 202":"Level "+run.level)+", run "+run.seed+". B sends from register "+number(run.source)+
        ". The listener at register "+number(run.listener)+" counts incoming payments.");
    const marks = [["Credit "+read.write, "She seals her page for A, C, D and E."]];
    if (read.flash===read.letter) {
      marks.push(["Credit "+read.letter, "B’s flash and signed letter arrive."]);
    } else {
      if (read.flash!==null) marks.push(["Credit "+read.flash, "B’s flash arrives."]);
      marks.push(["Credit "+read.letter, "B’s signed letter arrives."]);
    }
    track("flash-native-line", marks);
    const words = {fast:"Copying B’s signal at every available payment gives its earliest possible arrival by that route.",
                   holdLetters:"Holding the signed letter separates its arrival from the flash. The flash still comes after the writing.",
                   mute2:"With B’s lamp switched off, she records the letter alone. The signed page has its own carrier."};
    put("flash-native-summary",words[mode]);
    if (world==="held") {
      track("flash-prediction-line",[["At least "+data.leadAda+" Ada ticks earlier","Light from B could already reach the listener’s fitted position."],
                                     ["At the writing","Her page still lacks B."]]);
      put("flash-map-summary",mode==="mute2"?
         "The map describes a possible light path. The dark lamp sends no pulse.":
         "These are Ada’s chart units. We have no measured conversion to the listener’s credits or to seconds.");
    } else {
      track("flash-prediction-line",[["Before the writing","This four-page test gives no required early arrival here."],
                                     ["At the writing","Her signed page lacks B."]]);
      put("flash-map-summary",world==="patch"?
        "On this patch all 21 signed events and both clocks can share a flat coasting map.":
        "On this whole screen, the ten pair pages and five sources fit a flat coasting map with both clocks.");
    }
  }
  loc("flash-choice").addEventListener("change",draw);
  loc("flash-screen").addEventListener("change",draw);
  draw();
  const earth = data.earth;
  track("flash-earth-line",[["Launch","Grasse fires its laser at LAGEOS-1."],
                            [earth.roundTripMs.toFixed(5)+" ms later","The pulse returns to the same station."]]);
  put("flash-earth-summary","On "+earth.date+" the station combined "+earth.accepted+" returns in this measurement. Halving the light-travel distance gives about "+
      number(Math.round(earth.rangeKm))+" km to the reflector.");
  loc("flash-earth-source").href=earth.source;
  const powerDigits = {"-":"⁻","0":"⁰","1":"¹","2":"²","3":"³","4":"⁴","5":"⁵","6":"⁶","7":"⁷","8":"⁸","9":"⁹"};
  function scientific(value) {
    const [mantissa,power] = Number(value).toExponential(2).split("e");
    return mantissa+" × 10"+Array.from(power,n=>powerDigits[n]).join("");
  }
  const chance=scientific(data.photon.atFirst);
  const [early,first] = data.pulse.credits;
  put("flash-photon","Send one photon from B through the supplied optical splitters on Level 5. The calculated chance of a click in the listener’s detector is "+
      data.photon.atEarly+" on credit "+early+" and about "+chance+" on credit "+first+". These are probabilities for one detector check per launch.");
  put("flash-near","A detector beside B has a "+data.photon.nearby+" chance of catching the photon on its first transfer. B and the neighbour both catching it has probability "+data.photon.both+". Only the report of a click can be copied.");
  put("flash-pulse","Adding the new lamp reading gives the Level 5 book "+data.pulse.events+" events, "+data.pulse.ticks+
      " ticks ("+(data.pulse.ticks/2)+" on each local clock) and "+number(data.pulse.dirs)+" directions to check. With just those events, one fitted map puts credit "+early+
      " outside B’s light cone and credit "+first+" exactly on its edge.");
  put("flash-motion","Flat empty space and two expanding models, one filled with dust and one with radiation, each fit every comparison. Along supplied accelerating paths, three credits take one unit of proper time. That accounts for both readers’ ticks and the intervals between each author’s recorded events. Even the earlier fitted event positions can stay fixed if we enlarge the map’s length scale. The test needs no faster signal.");
  put("flash-clock-note","Would a different local clock fix the mismatch? Ada also counted full turns of the rotor that sends her payments. "+
      "Across "+data.turns+" confirmed turns the same four pages still rule out a uniformly ticking, coasting observer who records every possible light contact in a flat universe.");
  put("flash-moving","We can draw paths that bring each clock back to its station for the next reading. With those supplied paths, flat empty space and expanding universes filled with dust or radiation each match all "+
      number(data.movingComparisons)+" comparisons between the original signed pages and the two incoming-credit clocks on four runs. The clocks can tick uniformly along these paths. Accelerometers would give the observers new evidence about whether they actually took them.");
  const relay=data.relay;
  put("flash-shared-relay","At register "+number(relay.commonRegister)+", B’s message arrives on credit "+relay.commonIncomingCredits[0]+
      ". The register has already logged credits 2 and "+relay.commonIncomingCredits[1]+" before sending through either door.");
  for(const [name,station] of [["X",relay.x],["Y",relay.y]]) {
    const branch=document.createElement("span");
    branch.textContent=name+" · register "+number(station[0])+" · credit "+station[1];
    loc("flash-fork").append(branch);
  }
  put("flash-branches","X and Y each mark their own page. Neither can read the other’s mark yet. Both marks reach register "+
      number(relay.end[0])+" on its credit "+relay.end[1]+". Ada gets Bea’s matching copies on her own credit "+relay.adaAck+".");
  put("flash-ray-choice","Without the relay pages, the first receipt could sit on one direct light ray. Add X and Y: every point along a single ray is in order, but these two marks are independent. Even instantaneous copying would leave that fork. The "+relay.payments+" paid steps describe a routed message.");
  put("flash-delayed-map","The larger book has "+relay.chartEvents+" events and "+relay.ticksEach+" ticks on each clock. Flat empty space and expanding dust or radiation each fit all "+
      number(relay.checkedDirections)+" directions. The fitted relay points include the shared stop, X and Y. Locating every payment would need more checks. In these maps a free light pulse would reach the listener between her credits 182 and 183, before the paid message. The run timed the paid message.");
  const forecast=data.earthForecast;
  put("flash-packet-agreement","Grasse and Herstmonceux held back the durations for all "+forecast.total+" laser-return groups. Ada and Bea shared "+
      forecast.packetCount+" files of forecast inputs. Ada confirmed the full set on her credit "+forecast.received["4"]+" on Level 4 and "+
      forecast.received["202"]+" on the bounded Level 202 patch. Withhold the wavelengths and neither run produces a complete forecast.");
  for (const scores of forecast.rows) {
    const row=document.createElement("tr");
    for (const [tag,value] of [["th",scores.unit],["td",scores.moving+" of "+forecast.total],["td",scores.frozen+" of "+forecast.total]]) {
      const cell=document.createElement(tag);
      cell.textContent=value;
      if(tag==="th")cell.scope="row";
      row.append(cell);
    }
    loc("flash-earth-bins").append(row);
  }
  put("flash-earth-trend","A nanosecond is one billionth of a second. The moving model follows both ends during flight. Both models correctly predict all "+
    forecast.signOpportunities+" increases or decreases from one group to the next.");
  const orbit=forecast.twoEarlierPositions, score=n=>n+" of "+forecast.total;
  put("flash-earth-orbit","Send just two earlier satellite positions per pass. Using Earth’s gravity, including its equatorial bulge, Ada still gets "+
      score(orbit.quadrupole.microsecond)+" return times right at the nearest microsecond and "+score(orbit.quadrupole.nanosecond)+
      " at the nearest nanosecond. Treat Earth as a perfect sphere and the microsecond score falls to "+score(orbit.spherical.microsecond)+
      ". Let the satellite drift in a straight line and it falls to "+score(orbit.drift.microsecond)+". All three use the same two starting positions.");
  loc("flash-grasse").href=forecast.sources.GRSM;
  loc("flash-herstmonceux").href=forecast.sources.HERL;
  function drawDoors() {
    const mode=loc("flash-mount").value;
    const setting=data.threeDoor.mounts[mode];
    const counts=setting.calibration.map((count,i)=>{
      const item=document.createElement("li");
      const label=document.createElement("small");
      const result=document.createElement("b");
      label.textContent="Door "+i;result.textContent=String(count);
      item.append(label,result);return item;
    });
    loc("flash-door-counts").replaceChildren(...counts);
    const probs=setting.singleDoorProbabilities;
    const local=mode==="real"?
        "Door 0 is dark because two reflected waves cancel one from the other door. With equal side doors and no loss, a single input must return with probability "+probs[0]+" or leave through either other door with probability "+probs[1]+" each.":
        "This mount gives different local calibration counts. For one input at door 0, the probabilities across doors 0, 1 and 2 are "+probs.join(", ")+".";
    put("flash-door-local",local);
    const far=mode==="identity"?"This reflector sends the signal back and forth between two homes. Its chance of a click at the distant listener on credit "+data.threeDoor.firstReceiverCredit+" is 0.":
      "On Level 5 run 3, a separate route label follows each possible path. With this mount the calculated chance of one detector click at the first possible credit, "+data.threeDoor.firstReceiverCredit+", is about "+scientific(setting.firstGate)+".";
    put("flash-door-far",far+" Credit "+data.threeDoor.firstReceiverCredit+" is when the native message arrived. The distant photon count is a prediction.");
  }
  loc("flash-mount").addEventListener("change",drawDoors);
  drawDoors();
  const controls=loc("flash-controls");
  for(const [key,title] of [["small","Level 4"],["held","Level 5"],["patch","Bounded Level 202"]]) {
    const row=document.createElement("p"), label=document.createElement("b"), item=data[key];
    label.textContent=title+" · ";
    row.append(label,document.createTextNode("Page on credit "+item.fast.write+", B’s flash on "+item.fast.flash+
      ", delayed letter on "+item.holdLetters.letter+"."));
    controls.append(row);
  }
  put("flash-full-book","For all "+data.book.pages+" signed events on Level 5, one flat coasting map would allow "+
      data.book.extraLinks+" directions of influence missing from the signed pages. The map shows how many this example needs. The smallest possible number remains open.");
})();
