'use strict';

(async function dipoleLab() {
  const el = id => document.getElementById(id);
  const arm = el('dipole-arm');
  const names = ['Hα', 'Hβ', 'Hγ', 'Hδ', 'Hε', 'H8'];
  let data;

  function renderPeaks(peaks, red, highlights, selected, width) {
    const svg = el('dipole-spikes');
    const w = Math.max(235, width), h = 192, l = 37, r = w-7, t = 24, b = h-40;
    const x = ratio => l + (r-l)*(ratio-0.8)/1.4;
    const y = amp => b - (b-t)*(Math.log10(Math.max(0.0001, amp))+4)/4;
    svg.replaceChildren();
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
    svg.setAttribute('aria-labelledby','dplot-title dplot-desc');
    function add(tag, at, value) {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [k,v] of Object.entries(at)) node.setAttribute(k,String(v));
      if (value!==undefined) node.textContent=value;
      svg.append(node);
      return node;
    }
    const text = (x,y,value,a='start',color='#4c636a') =>
      add('text',{x,y,'text-anchor':a,'font-size':11,fill:color},value);
    add('title',{id:'dplot-title'},'Frequencies in Bea’s detector record');
    add('desc',{id:'dplot-desc'},peaks.length+' measured peaks in this frequency window. '+
      (highlights.length ? 'Four earlier lines and the two new predictions are marked.' : 'The control has no unique red reference.'));
    text(l,12,'Amplitude · log scale');
    for (const a of [0.001,0.01,0.1,1]) {
      add('line',{x1:l,x2:r,y1:y(a),y2:y(a),stroke:'#dbe3df'});
      text(l-4,y(a)+4,String(a),'end');
    }
    for (const v of [0.8,1,1.2,1.4,1.6,1.8,2,2.2]) {
      if (w<310 && [1.2,1.6,2].includes(v)) continue;
      const pos=x(v);
      add('line',{x1:pos,x2:pos,y1:b,y2:b+4,stroke:'#9caeaa'});
      text(pos,b+17,v.toFixed(1),'middle');
    }
    text((l+r)/2,h-3,'Frequency / original red frequency','middle');
    add('line',{x1:l,x2:r,y1:b,y2:b,stroke:'#a5b5b0'});
    for (const peak of peaks) {
      const i=highlights.findIndex(marker=>marker.bin===peak.bin);
      const pos=x(peak.frequency/red), height=y(peak.amplitude);
      const color=i<0?'#85979a':i<4?'#00756b':'#7a408f';
      const line=add('line',{x1:pos,x2:pos,y1:b,y2:height,stroke:color,
        'stroke-width':i===selected+4?3.5:i>=0?2.3:1.25});
      const title=document.createElementNS(svg.namespaceURI,'title');
      title.textContent=(i>=0?names[i]+' · ':'')+(peak.frequency/red).toFixed(5)+' × red, amplitude '+peak.amplitude.toPrecision(3);
      line.append(title);
      if (i>=0) {
        const dx=(w<350?[0,-6,-13,0,6,19]:[0,0,-9,-12,1,17])[i];
        const dy=(w<350?[0,0,0,27,59,18]:[0,0,0,15,42,23])[i];
        const tx=pos+dx, ty=Math.max(t+5,height-6-dy);
        if (dx || dy) add('line',{x1:pos,x2:tx,y1:height-1,y2:ty+3,stroke:color,'stroke-width':0.8});
        text(tx,ty,names[i],'middle',color);
      }
    }
  }

  function render() {
    const selected=Number(document.querySelector('input[name="dip-window"]:checked').value);
    const ordinary=data.cases.find(c=>c.level===202 && c.arm==='ordinary');
    const find=level=>data.cases.find(c=>c.level===level && c.arm===arm.value);
    const reference=data.spectra[ordinary.spectrum].redCandidates[0].frequency;
    const visible=s=>s.peaks.filter(p=>p.frequency/reference>=.8 && p.frequency/reference<=2.2);
    const small=find(4), large=find(202);
    const s=data.spectra[large.spectrum];
    const peaks=visible(s), marked=arm.value==='ordinary'?s.optical.slice(0,6):[];
    renderPeaks(peaks,reference,marked,selected,el('dipole-spikes').parentElement.clientWidth);
    el('dipole-legend').textContent=marked.length
      ? 'Hα–Hδ repeat the four earlier rhythms. Hε and H8 mark the next two candidates. Grey peaks also crossed the detection threshold.'
      : 'Positions still use the original red reference so you can compare the recordings directly.';
    const summary=c=>{
      const spec=data.spectra[c.spectrum];
      return visible(spec).length+' in view · '+spec.peaks.length+' in full search';
    };
    el('dipole-small-name').textContent=arm.value==='ordinary'?'Levels 4–8':'Level 4';
    el('dipole-small').textContent=summary(small);
    el('dipole-large').textContent=summary(large);
    const findings={
      ordinary:'All six local benches gave the same signed signal. The two new rhythms ran at '+
        data.reserved[0].ratio.toFixed(4)+' and '+data.reserved[1].ratio.toFixed(4)+' times the red rate.',
      groundS:'Changing the starting shape changes the spectrum. The whole-band search finds peaks, but none qualifies as the original red line. This control ran on Level 4 and the bounded 202 patch.',
      disconnected:'The disconnected detector reports zero at every contact. There is no red reference and no forecast in this control. It ran on Level 4 and the bounded 202 patch.'
    };
    el('dipole-control').textContent=findings[arm.value];
    const row=data.earthWindows[selected], p=row.forecast;
    const label=names[selected+4];
    drawSpectrum(label,{pixels:row.pixels,detected:row.detectedEmission},p,'dipole-sky');
    el('dipole-earth-label').textContent=label+' window · sealed '+wave(p.center);
    el('dipole-earth').textContent='−'+Math.abs(row.fixed.signedSignalToNoise).toFixed(2)+' × noise';
    el('dipole-earth-text').textContent='The galaxy is dimmer than the local baseline here. '+
      'A positive fitted peak would need '+(5*row.fixed.statSigma).toFixed(2)+' brightness units to pass. The +40 Å control scored +'+row.offset40.signedSignalToNoise.toFixed(2)+'. '+
      (selected===0?'Calcium absorption and neon emission can overlap this window.':'Helium can overlap this window.')+
      ' The hydrogen line centre remains unmeasured.';
  }

  try {
    const response=await fetch('data/dipole-lines.json');
    if (!response.ok) throw Error('Missing dipole measurements');
    data=await response.json();
    el('dipole-live').hidden=false;
    el('dipole-load').hidden=true;
    arm.addEventListener('change',render);
    document.querySelectorAll('input[name="dip-window"]').forEach(node=>node.addEventListener('change',render));
    render();
    if ('ResizeObserver' in window) {
      let width=el('dipole-spikes').parentElement.clientWidth;
      const observer=new ResizeObserver(()=>{
        const next=el('dipole-spikes').parentElement.clientWidth;
        if (width!==next) {width=next;render();}
      });
      observer.observe(el('dipole-spikes').parentElement);
    } else window.addEventListener('resize',render);
  } catch {
    el('dipole-load').hidden=false;
    el('dipole-load').textContent='Unable to open the dipole spectra. Reload the page or use the data download below.';
  }
})();
