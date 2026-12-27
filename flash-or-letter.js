"use strict";
(() => {
  const root = document.getElementById("flash-or-letter");
  const data = window.flashOrLetter;
  if (!root || !data) return;
  const loc = id => root.querySelector("#"+id);
  const put = (id, text) => { loc(id).textContent=text; };
  const number = n => n.toLocaleString("en-US");
  // A register is one notebook of one home: register = 2 × home + notebook.
  const place = register => "home "+number(Math.floor(register/2))+", notebook "+(register%2);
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
    put("flash-address", world==="patch" ?
        "Level 202 patch, run "+run.seed+". B and the listener are two homes of the patch. Her clock is her count of receipts." :
        "Level "+run.level+", run "+run.seed+". B flashes at "+place(run.source)+". The listener is "+place(run.listener)+". Her clock is her count of receipts.");
    const marks = [["Receipt "+read.write, "She finishes her page: A, C, D and E."]];
    if (read.flash===read.letter) {
      marks.push(["Receipt "+read.letter, "B’s lamp mark and B’s letter arrive."]);
    } else {
      if (read.flash!==null) marks.push(["Receipt "+read.flash, "B’s lamp mark arrives."]);
      marks.push(["Receipt "+read.letter, "B’s letter arrives."]);
    }
    track("flash-native-line", marks);
    const words = {fast:"Both ride on every payment, so they arrive together with the first chain of payments from B. They have to.",
                   holdLetters:"We told the program to hold the letter back for six receipts. It arrives six receipts later. That checks the program.",
                   mute2:"We switched B’s lamp off. The lamp mark stays away and the letter still comes. That checks the program too."};
    put("flash-native-summary",words[mode]);
    if (world==="held") {
      track("flash-prediction-line",[["At least "+data.leadAda+" of Ada’s ticks before she writes the page","B’s light must already have reached the listener."],
                                     ["When she writes","Her page has no B."]]);
      put("flash-map-summary",mode==="mute2"?
         "The lamp is off and the clash stays. It is between the map and her page.":
         "So the simple map contradicts her page, and at least one of its four assumptions is wrong. The ticks are Ada’s. Nothing converts them into the listener’s receipts or into seconds.");
    } else {
      track("flash-prediction-line",[["Before the page","This test finds no clash here."],
                                     ["When she writes","Her page has no B."]]);
      put("flash-map-summary",world==="patch"?
        "On the patch one flat map with a drifting Ada holds all 21 pages and both clocks.":
        "On Level 4 one flat map with a drifting Ada holds the five flashes, the ten pair pages and both clocks. For the full book of 31 pages with the clocks no map has been found or ruled out.");
    }
  }
  loc("flash-choice").addEventListener("change",draw);
  loc("flash-screen").addEventListener("change",draw);
  draw();
  const earth = data.earth;
  track("flash-earth-line",[["Launch","The laser fires at LAGEOS-1."],
                            [earth.roundTripMs.toFixed(5)+" ms later","The pulse is back at the telescope."]]);
  const day = new Date(earth.date+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
  put("flash-earth-summary","On "+day+" the station combined "+earth.accepted+" returns into this reading. Half the round trip at the speed of light puts the satellite about "+
      number(Math.round(earth.rangeKm))+" km from the telescope at that moment.");
  loc("flash-earth-source").href=earth.source;
  const powerDigits = {"-":"⁻","0":"⁰","1":"¹","2":"²","3":"³","4":"⁴","5":"⁵","6":"⁶","7":"⁷","8":"⁸","9":"⁹"};
  function scientific(value) {
    const [mantissa,power] = Number(value).toExponential(2).split("e");
    return mantissa+" × 10"+Array.from(power,n=>powerDigits[n]).join("");
  }
  const chance=scientific(data.photon.atFirst);
  const [early,first] = data.pulse.credits;
  put("flash-photon","First a partly silvered mirror, which lets some of the light through and turns the rest aside. Imagine one at every home on Level 5 and send a single photon from B. Multiply the mirrors’ shares along the recorded payments. The chance of a click at the listener comes out as "+
      data.photon.atEarly+" at her receipt "+early+", because no chain of payments has arrived yet, and as about "+chance+" at receipt "+first+".");
  put("flash-near","A detector at the home next to B would catch the photon with a chance of "+data.photon.nearby+". The chance that both it and a detector at B click is "+data.photon.both+": one photon gives one click. Only the report of a click can be copied.");
  put("flash-pulse","Leave the relay pages out for a moment. With the lamp reading the Level 5 book has "+data.pulse.events+" events and "+(data.pulse.ticks/2)+
      " ticks on each clock, which makes "+number(data.pulse.dirs)+" comparisons. One map that fits them all puts the listener’s receipt "+early+
      " out of reach of B’s light and her receipt "+first+" exactly on its edge.");
  put("flash-motion","Flat space fits, and so do two growing universes, one filled with dust and one with light. All three need the chosen paths. On those paths three receipts take one unit of the traveller’s own time, because we made the paths that way.");
  put("flash-clock-note","Would another clock rescue the simple map? Ada also counted the full turns of her own hand, "+data.turns+
      " of them. The same four pages rule the simple map out again. A turn of the hand and three receipts tick almost together, so this is hardly a second witness.");
  put("flash-moving","With the chosen paths, flat space and both growing universes agree with all "+
      number(data.movingComparisons)+" comparisons between the pages and the two clocks of the four runs.");
  const relay=data.relay;
  put("flash-shared-relay","The home next to B hears of B at its receipt "+relay.commonIncomingCredits[0]+
      ". Its receipts 2 and "+relay.commonIncomingCredits[1]+" come in before it pays through either of its two onward doors. So the news waited there.");
  for(const [name,station] of [["X",relay.x],["Y",relay.y]]) {
    const branch=document.createElement("span");
    branch.textContent=name+" · writes its mark at its receipt "+station[1];
    loc("flash-fork").append(branch);
  }
  put("flash-branches","When X writes it has not heard of Y’s mark, and when Y writes it has not heard of X’s. Both marks reach the listener at her receipt "+
      relay.end[1]+". Ada had both routes back from Bea at her own receipt "+relay.adaAck+".");
  put("flash-ray-choice","Leave X and Y out and a map can put the listener’s receipt "+relay.end[1]+" exactly on a ray of light from B. Put them in and it cannot. On a straight ray every stop lies before or after every other stop, and X and Y are neither. Copying at infinite speed would not mend that. The "+relay.payments+" payments of each branch are a route.");
  put("flash-delayed-map","The larger book has "+relay.chartEvents+" events and "+relay.ticksEach+" ticks on each clock, which makes "+
      number(relay.checkedDirections)+" comparisons. Flat space and the two growing universes each fit all of them, provided the mail is slower than light. On those maps a ray of light from B would reach the listener between her receipts "+early+" and "+first+", ahead of the mail. Nothing in the run looks between two receipts, so that is a forecast. The run timed the mail.");
  const forecast=data.earthForecast;
  put("flash-packet-agreement","The two stations publish their measured round trips. We left those times out of the "+
      forecast.packetCount+" files that Ada and Bea passed between them and kept them for the scoring. Ada had the full set at her receipt "+forecast.received["4"]+" on Level 4 and at receipt "+
      forecast.received["202"]+" on the Level 202 patch. Both runs then give the same forecast, as they must: the same program reads the same files. Leave out the file with the laser colours and the program refuses to forecast. We had made the same comparison once before, so this was no blind test.");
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
  put("flash-earth-trend","A microsecond of round trip is 150 metres of distance, and a nanosecond is 15 centimetres. The forecast that follows both ends misses by 2.8 cm at Grasse and by 6.9 cm at Herstmonceux on average. The one that freezes them misses by about 40 metres. Both get every rise and fall from one reading to the next right, "+
    forecast.signMatches[0]+" of "+forecast.signOpportunities+". That is easy: those changes are at least a thousand times larger than the misses.");
  const orbit=forecast.twoEarlierPositions, score=n=>n+" of "+forecast.total;
  put("flash-earth-orbit","Now give the program just two forecast positions of the satellite per pass and let it work out the rest from Earth’s gravity. With Earth’s bulge at the equator included it gets "+
      score(orbit.quadrupole.microsecond)+" round trips right to the nearest microsecond and "+score(orbit.quadrupole.nanosecond)+
      " to the nearest nanosecond. Treat Earth as a perfect ball and the microsecond score falls to "+score(orbit.spherical.microsecond)+
      ". Let the satellite drift in a straight line and it falls to "+score(orbit.drift.microsecond)+".");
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
        "Door 0 stays dark: the waves that leave there cancel. For a mirror of this kind that settles the odds for a single photon. It comes back through the door it entered with a chance of "+probs[0]+" and leaves through each of the other two with a chance of "+probs[1]+".":
        "This mirror gives other numbers. For one photon entering at door 0 the chances at doors 0, 1 and 2 are "+probs.join(", ")+".";
    put("flash-door-local",local);
    const far=mode==="identity"?"This mirror bounces the photon back and forth between two homes. Its chance of a click at the distant listener at her receipt "+data.threeDoor.firstReceiverCredit+" is 0.":
      "With this mirror at every home on Level 5, run 3, the chance of a click at the listener at her receipt "+data.threeDoor.firstReceiverCredit+" works out as about "+scientific(setting.firstGate)+".";
    put("flash-door-far",far+" Receipt "+data.threeDoor.firstReceiverCredit+" is when the mail arrived. The photon’s chance is a sum. No run here could check it: one click would take more launches than anyone can make.");
  }
  loc("flash-mount").addEventListener("change",drawDoors);
  drawDoors();
  const controls=loc("flash-controls");
  for(const [key,title] of [["held","Level 5"],["small","Level 4"],["patch","Level 202 patch"]]) {
    const row=document.createElement("p"), label=document.createElement("b"), item=data[key];
    const gap=item.fast.flash-item.fast.write;
    label.textContent=title+" · ";
    row.append(label,document.createTextNode("page at receipt "+item.fast.write+", B’s news at receipt "+item.fast.flash+
      ": "+(gap===1?"one receipt":gap===2?"two receipts":gap+" receipts")+" later."));
    controls.append(row);
  }
  put("flash-full-book","One flat map with a drifting Ada comes close for all "+data.book.pages+" pages of the Level 5 book. It allows "+
      data.book.extraLinks+" influences that the pages do not show. Whether a flat map can do with fewer is open.");
})();
