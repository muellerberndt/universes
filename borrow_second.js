"use strict";

(() => {
  const byId = id => document.getElementById(id);
  const level = byId("second-level");
  const clock = window.OPH_MODULAR_CLOCKS, earth = window.OPH_OUR_UNIVERSE;
  const ladder = byId("second-ladder"), button = byId("second-start");
  const status = byId("second-finish");
  let running = false, timer = 0;

  function scientific(value, digits = 3) {
    if (value === 1) return "1";
    if (value >= 0.01 && value < 1000) return Number(value.toPrecision(digits)).toLocaleString("en-US");
    const [m, e] = value.toExponential(digits - 1).split("e");
    return m + " × 10<sup>" + String(Number(e)).replace("-", "−") + "</sup>";
  }
  function drawRow(label, value, selected) {
    const row = document.createElement("div");
    row.className = "time-row" + (selected ? " selected" : "");
    const text = document.createElement("span");
    text.textContent = label;
    const track = document.createElement("span");
    track.className = "time-track";track.setAttribute("aria-hidden","true");
    track.style.setProperty("--place", 100 * (Math.log10(value) + 44) / 63 + "%");
    track.append(document.createElement("i"));
    const reading = document.createElement("span");
    reading.innerHTML = scientific(value) + " s";
    row.append(text,track,reading);ladder.append(row);
  }
  function setDial(t) {
    byId("second-face").style.setProperty("--dial", 360*t+"deg");
    byId("second-display").textContent=t.toFixed(1);
  }
  function cancel() {
    running=false;
    cancelAnimationFrame(timer);
    clearTimeout(timer);
    setDial(0);
    button.disabled=false;
    status.textContent="";
  }
  function display() {
    cancel();
    const n=Number(level.value);
    const book=window.OPH_MATCH_HISTORY.byLevel[n].clock.integer;
    const age=book.ageSeconds;
    const ratioPhrase=age<1
      ? "One second could hold about <strong>"+scientific(1/age)+" of these inferred ages</strong> end to end."
      : "You would need about <strong>"+scientific(age)+" one-second waits</strong> to reach this inferred age.";
    byId("second-result").innerHTML="Reading her clock in whole ticks, the astronomer at Level "+n+" works out an age of <strong>"+scientific(age)+" seconds.</strong> "+ratioPhrase;
    byId("second-evidence").textContent="The companion at home 1 counted "+(n===202 ? Number(book.clockGapTicks[0]).toExponential(2) : book.clockGapTicks[0])+" local ticks between two redshift readings. The fitted expansion model extends back to zero scale. The cartoon stopwatch measures one second for the website visitor.";
    ladder.replaceChildren();
    drawRow("One modular tick",clock.localCalibration.planckSeconds,false);
    drawRow("Level "+n+" fitted age",age,true);
    drawRow("Your stopwatch",1,false);
    drawRow("Our fitted age",earth.ageSeconds,false);
    byId("second-earth-age").textContent="Astronomers infer "+earth.ageGyr+" ± "+earth.ageUncertaintyGyr+" billion years from the microwave sky and the expansion model.";
  }
  function finish() {
    running=false;setDial(1);button.disabled=false;
    status.textContent="One Earth second elapsed.";
  }
  button.addEventListener("click",()=>{
    if(running)return;
    cancel();running=true;button.disabled=true;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {timer=setTimeout(finish,1000);return;}
    const start=performance.now();
    function frame(now) {
      if(!running)return;
      const elapsed=Math.min(1,Math.max(0,(now-start)/1000));
      setDial(elapsed);
      if(elapsed===1)finish();else timer=requestAnimationFrame(frame);
    }
    timer=requestAnimationFrame(frame);
  });
  level.addEventListener("change",()=>{
    if(Number(level.value) !== 202)window.dispatchEvent(new CustomEvent("oph:level",{detail:{level:Number(level.value)}}));
    else display();
  });
  window.addEventListener("oph:level",event=>{
    if (event.detail.level>=4 && event.detail.level<=8) {level.value=String(event.detail.level);display();}
  });
  window.addEventListener("oph:tab",event=>{if(event.detail.panel!=="history")cancel();});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)cancel();});
  display();
})();
