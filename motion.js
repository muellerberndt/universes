'use strict';
// Two orthographic views of the same closed, piecewise flat surface.
// All positions are addresses in the delivered route. There is no tweening.
window.motion = (() => {
  const phi = (1 + Math.sqrt(5)) / 2;
  const vertices = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
  ].map(v => v.map(x => x / 2)); // Original edges have length one.
  const faces = [
    [0,11,5], [0,5,1], [0,1,7], [0,7,10], [0,10,11],
    [1,5,9], [5,11,4], [11,10,2], [10,7,6], [7,1,8],
    [3,9,4], [3,4,2], [3,2,6], [3,6,8], [3,8,9],
    [4,9,5], [2,4,11], [6,2,10], [8,6,7], [9,8,1]
  ].map(f => f.map(i => vertices[i]));
  const centre = ([a,b,c]) => a.map((v,i) => (v+b[i]+c[i])/3);
  const mid = (a,b) => a.map((v,i) => (v+b[i])/2);
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const unit = a => a.map(v => v / Math.hypot(...a));
  const ahead = unit(centre(faces[4]));
  const east = unit([-ahead[1], ahead[0], 0]);
  const north = [0,0,1]; // Face 4 is centred on the xy plane.
  const side = f => dot(centre(f), ahead) > 0 ? 0 : 1;
  const number = n => n.toLocaleString('en-US');
  let dispose = () => {};

  // chime/sphere.py numbers each parent's four children consecutively.
  function cell(home, level) {
    let divisor = 4 ** level;
    const base = faces[Math.floor(home / divisor)];
    let tri = base;
    while (divisor > 1) {
      divisor /= 4;
      const [a,b,c] = tri, x = mid(a,b), y = mid(b,c), z = mid(c,a);
      tri = [[a,x,z], [b,y,x], [c,z,y], [x,y,z]][Math.floor(home/divisor)%4];
    }
    return {tri, point: centre(tri), side: side(base)};
  }

  // A seam on the silhouette appears on both rims. Draw each half of a hop
  // on its own facet, never a line across the empty space between the maps.
  function route(track, level) {
    const cells = new Map();
    const get = h => {
      if (!cells.has(h)) cells.set(h,cell(h,level));
      return cells.get(h);
    };
    const start = get(track.start);
    let prev = start;
    const hops = track.path.map(([write,home]) => {
      const next = get(home);
      const edge = prev.tri.filter(a => next.tri.some(b => a.every((x,i) => Math.abs(x-b[i]) < 1e-10)));
      if (edge.length !== 2) throw Error('The recorded homes do not share a contact.');
      const hop = {write,home,prev,next,seam:mid(...edge)};
      prev = next;
      return hop;
    });
    return {start,hops};
  }

  // Radially project the planar home centres onto the supplied unit sphere.
  // This chart is azimuthal equidistant about the selected observer.
  function chart(observer) {
    const o = unit(observer.point);
    const ex = Math.hypot(o[0],o[1]) > 1e-12 ? unit([-o[1],o[0],0]) : [1,0,0];
    const ey = [-o[2]*ex[1], o[2]*ex[0], o[0]*ex[1]-o[1]*ex[0]];
    const cache = new WeakMap();
    return p => {
      if (cache.has(p)) return cache.get(p);
      const v = unit(p), a = dot(v,ex), b = dot(v,ey), z = dot(v,o);
      const length = Math.hypot(a,b);
      const at = length < 1e-10 ?
        {r:z<0 ? Math.PI : 0, angle:null, x:z<0 ? null : 0, y:z<0 ? null : 0} :
        {r:Math.atan2(length,z), angle:Math.atan2(b,a)};
      if (at.angle !== null) {
        at.x = at.r*a/length;
        at.y = at.r*b/length;
      }
      cache.set(p,at);
      return at;
    };
  }

  function grid(ctx, mode, w, h, scale, limit) {
    const radius = limit*scale, polar = mode === 'polar';
    const step = limit === Math.PI ? 1 : limit/4;
    ctx.save();
    ctx.translate(w/2,h/2);
    ctx.beginPath();
    ctx.arc(0,0,radius,0,2*Math.PI);
    ctx.fillStyle = '#0c2326'; ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = '#46787a'; ctx.stroke();
    ctx.beginPath();
    if (polar) {
      for (let i=1; i<=3; i++) {
        ctx.moveTo(i*step*scale,0);
        ctx.arc(0,0,i*step*scale,0,2*Math.PI);
      }
      for (let i=0; i<6; i++) {
        const theta = i*Math.PI/6;
        const x = radius*Math.cos(theta), y = radius*Math.sin(theta);
        ctx.moveTo(-x,-y); ctx.lineTo(x,y);
      }
    } else {
      for (let i=-3; i<=3; i++) {
        const a = i*step*scale, b = Math.sqrt(radius*radius-a*a);
        ctx.moveTo(a,b); ctx.lineTo(a,-b);
        ctx.moveTo(b,a); ctx.lineTo(-b,a);
      }
    }
    ctx.strokeStyle = '#20464b'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-radius,0); ctx.lineTo(radius,0);
    ctx.moveTo(0,-radius); ctx.lineTo(0,radius);
    ctx.strokeStyle = '#46787a'; ctx.stroke();
    ctx.font = '11px monospace'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    ctx.fillStyle = '#a2c3c5';
    const axes = polar ? ['0°','90°','180°','270°'] : ['+x','+y','−x','−y'];
    ctx.fillText(axes[0],radius+15,0); ctx.fillText(axes[1],0,-radius-11);
    ctx.fillText(axes[2],-radius-17,0); ctx.fillText(axes[3],0,radius+11);
    for (const i of limit < Math.PI ? (polar ? [2] : [-2,2]) : polar ? [1,2] : [-2,-1,1,2]) {
      const label = Number((i*step).toFixed(3));
      ctx.fillText(label,i*step*scale,10);
      if (!polar) ctx.fillText(label,-14,-i*step*scale);
    }
    ctx.restore();
  }

  function drawMap(canvas, level, observers, path, count, ending, color, mode, coords) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 3);
    const narrow = w < 440, size = Math.min(w / 4, h / 2 - 13) - (narrow ? 6 : 10);
    const flat = mode !== 'overhead';
    const limit = flat && path.focus && coords(observers[0].point).r===0 ? path.focus : Math.PI;
    const scale = Math.max(1,Math.min(w/2-34,h/2-21))/limit;
    const project = (point, s) => {
      if (flat) {
        const {x,y,r} = coords(point);
        return x === null || r>limit ? null : [w/2+scale*x,h/2-scale*y];
      }
      return [
        w * (s ? .75 : .25) + (s ? -1 : 1) * size * dot(point,east),
        h/2 + 8 - size * dot(point,north)
      ];
    };
    const ctx = canvas.getContext('2d');
    const setUp = c => {
      c.canvas.width = Math.round(w * ratio);
      c.canvas.height = Math.round(h * ratio);
      c.setTransform(ratio,0,0,ratio,0,0);
    };
    if (canvas.width !== Math.round(w*ratio) || canvas.height !== Math.round(h*ratio) || !path.base) {
      setUp(ctx);
      const base = document.createElement('canvas').getContext('2d');
      setUp(base);
      if (flat) grid(base,mode,w,h,scale,limit);
      else for (const f of faces) {
        const s = side(f), [a,b,c] = f.map(p => project(p,s));
        const normal = unit(centre(f));
        const light = .58 * Math.abs(dot(normal,ahead)) + .25 * normal[2] - .16 * (s ? -1 : 1) * dot(normal,east);
        base.beginPath();
        base.moveTo(...a); base.lineTo(...b); base.lineTo(...c); base.closePath();
        base.fillStyle = 'hsl(181 41% ' + (10+8*light) + '%)';
        base.fill();
        base.lineWidth = 1;
        base.strokeStyle = '#376568';
        base.stroke();
        // Coarsen grid lines only when homes fall below a few display pixels.
        let n = 2 ** level;
        while (n > 1 && size / n < 4) n /= 2;
        base.beginPath();
        for (const [p,q,r] of [[a,b,c],[b,c,a],[c,a,b]]) {
          for (let j=1; j<n; j++) {
            const u = j/n;
            base.moveTo(p[0]+u*(q[0]-p[0]),p[1]+u*(q[1]-p[1]));
            base.lineTo(p[0]+u*(r[0]-p[0]),p[1]+u*(r[1]-p[1]));
          }
        }
        base.lineWidth = .6;
        base.strokeStyle = 'rgba(137,208,207,.20)';
        base.stroke();
      }
      if (!flat) {
        base.fillStyle='#9ab4b5'; base.font=(narrow?10:12)+'px monospace'; base.textAlign='center';
        base.fillText('Front',w/4,16); base.fillText('Back',3*w/4,16);
      }
      path.base = base.canvas;
    }
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(path.base,0,0,w,h);
    ctx.lineCap = ctx.lineJoin = 'round';
    const {hops,start} = path;
    const stroke = (lo,hi,width,opacity) => {
      ctx.beginPath();
      for (let j=lo; j<hi; j++) {
        const {prev,next,seam} = hops[j];
        if (flat) {
          const a = project(prev.point), b = project(next.point);
          // The antipode has no unique bearing. Do not bridge opposite rims.
          if (!a || !b || Math.hypot(a[0]-b[0],a[1]-b[1]) > Math.PI*scale) continue;
          ctx.moveTo(...a); ctx.lineTo(...b);
          continue;
        }
        if (j === lo) ctx.moveTo(...project(prev.point,prev.side));
        ctx.lineTo(...project(seam,prev.side));
        if (prev.side !== next.side) ctx.moveTo(...project(seam,next.side));
        ctx.lineTo(...project(next.point,next.side));
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.globalAlpha = opacity;
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    const dotAt = (x,y,r,fill,ink,thickness=1.5) => {
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
      if (fill) {ctx.fillStyle=fill;ctx.fill();}
      if (ink) {ctx.lineWidth=thickness;ctx.strokeStyle=ink;ctx.stroke();}
    };
    const dark = '#051012';
    const pos = count ? hops[count-1].next : path.focus ? start : null;
    if (start) {
      stroke(count,hops.length,narrow ? 1 : 1.6,.32);
      stroke(0,count,narrow ? 1.2 : 1.9,.85);
      stroke(Math.max(0,count-6),count,narrow ? 2 : 3,1);
      const initial = project(start.point,start.side);
      if (initial) dotAt(...initial,narrow ? 2.5 : 3.5,dark,color);
    }
    const marker = pos && project(pos.point,pos.side);
    observers.forEach((o,i) => {
      const point = project(o.point,o.side);
      if (!point) return;
      const [x,y] = point;
      const r = narrow ? 7 : 9;
      const ink = '#9afffa';
      // Keep the letter off the measured address if the track meets it.
      const dx = x<w/2 ? 1 : -1, dy = y < h/2 ? 1 : -1;
      let lx = x+dx*(r+7), ly = y+dy*(r+7);
      if (marker && Math.hypot(marker[0]-lx,marker[1]-ly)<r+10) lx=x-dx*(r+7);
      lx=Math.min(w-10,Math.max(10,lx));
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(lx,ly);
      ctx.strokeStyle=ink; ctx.lineWidth=1; ctx.stroke();
      dotAt(x,y,narrow ? 2.5 : 3.5,ink,dark,1);
      dotAt(lx,ly,r,dark,ink,1);
      ctx.font='bold '+(narrow?10:12)+'px monospace';
      ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle=ink;
      ctx.fillText(i ? 'B' : 'A',lx,ly+.5);
    });
    if (!marker) return;
    const [x,y] = marker, r = narrow ? 4.5 : 6;
    if (ending === 'cancellation' || ending === 'meeting') {
      dotAt(x,y,r+2,dark,color);
      ctx.fillStyle=color; ctx.font='bold '+(narrow?11:14)+'px monospace';
      ctx.fillText(ending === 'cancellation' ? '×' : '?',x,y+.5);
    } else {
      dotAt(x,y,r+3,null,color,1);
      dotAt(x,y,r,color,dark,2);
    }
  }

  function returns(trips = []) {
    // Join excursions only across a common close of the very same mark.
    const groups=[];
    for (const trip of trips) {
      const last=groups.at(-1);
      if (last && trip.lineage===last.lineage && trip.departure===last.ending.write) {
        last.ending.write=trip.arrival;
        last.trips.push(trip);
      } else {
        groups.push({lineage:trip.lineage,sign:trip.sign,start:0,first:trip.departure,
          ending:{kind:'return',write:trip.arrival},trips:[trip]});
      }
    }
    for (const group of groups) {
      group.path=group.trips.flatMap(r=>r.moves.map(([w,,h])=>[w,h]));
    }
    return groups;
  }

  function show(s,panel,dt,law) {
    dispose();
    const box = document.getElementById('motion');
    if (!box) return;
    box.hidden=true;
    box.replaceChildren();
    const tracks = panel?.tracks?.filter(r => r.path?.length) || [];
    const trips=returns(panel?.trips);
    if (!tracks.length && !panel?.local) return;
    const last = s.homes-1, homes = [0,last], observers = homes.map(h => cell(h,s.level));
    const name = law === 'loom' ? 'Loom' : 'Spindle';
    const signIndex = law === 'loom' ? 5 : 4;
    const int = number;
    const info = (label, text) => '<button type="button" class="info" aria-label="'+label+'" data-info="'+text+'">i</button>';
    const maps = {overhead:'Overhead',xy:'x, y',polar:'r, φ'};
    box.dataset.map='overhead';
    box.innerHTML = `
      <div class="mo-head">
        <h3>Surface replay ${info('About this replay','After delivery, both observers reconstruct a proposed path from contact reports. Neither sees a particle directly. Faint lines show later moves. A cross marks cancellation and a question mark marks a same-sign encounter.')}</h3>
        <div class="mo-views">
          <div class="switch mo-mode" role="group" aria-label="Map coordinates">${Object.entries(maps).map(([key,label]) =>
            '<button type="button" data-view="'+key+'" aria-pressed="'+(key==='overhead')+'">'+label+'</button>').join('')}</div>
          <select class="mo-origin" hidden aria-label="Map centre"><option value="0">From A</option><option value="1">From B</option></select>
          ${info('About map coordinates','Overhead shows both sides of one closed icosahedron. The other views project home centres onto a supplied unit sphere. Radius is angular separation in radians. The rim is π except when zoomed in on a return from A. Bearing runs counterclockwise from local east (+x). x = r cos φ and y = r sin φ. These are map coordinates, not measured ranges.')}
        </div>
        <div class="switch mo-trace" role="group" aria-label="Proposed charge path">${tracks.map(r =>
          '<button type="button" aria-pressed="false">' + (r.sign>0 ? '+ Positive' : '− Negative') + '</button>').join('')}</div>
        <div class="mo-returns" ${trips.length?'':'hidden'}>
          <select aria-label="Returns to observer 0"><option value="">Returns</option>${trips.map((r,i)=>
            '<option value="'+i+'">'+(r.sign>0?'+':'−')+' '+r.first+'–'+r.ending.write+
            (r.trips.length>1?' ×'+r.trips.length:'')+'</option>').join('')}</select>
          ${info('About returns','A follows one charge through every contact until it comes back. Both observers agree on the contacts. The two electric meters could not confirm any complete route against reversal. ×3 marks three trips by the same charge. Select x, y or r, φ from A to zoom in.')}
        </div>
      </div>
      <div class="mo-frame">
        <div class="mo-map">
          <canvas role="img" aria-label="Opposite views of one closed surface"></canvas>
          <div class="mo-where"><span></span><span class="mo-values"></span><span></span></div>
        </div>
        <div class="mo-locals">${homes.map((h,i) => `
          <div class="mo-local">
            <div class="mo-name"><b>${i ? 'B' : 'A'}</b>Home ${int(h)} ${info('About observer '+(i?'B':'A'),'Local load before and after three comparisons. Hand signs point up (+) or down (−). ∅ means no sign. The white line marks this write. Each home counts its own writes. Both clocks use the same conversion to continuum time t.')}</div>
            <div class="mo-time"><span></span><span></span></div>
            <div class="mo-load"></div>
            <div class="mo-hand"></div>
            <svg viewBox="0 0 240 26" preserveAspectRatio="none" aria-hidden="true"></svg>
          </div>`).join('')}
        </div>
        <div class="mo-bar">
          <button type="button" class="mo-play">Play</button>
          <button type="button" class="mo-back" aria-label="Previous write">‹</button>
          <button type="button" class="mo-next" aria-label="Next write">›</button>
          <input type="range" min="1" max="${s.writes}" step="1" aria-label="Replay write">
          <output></output>
          <select aria-label="Playback speed" title="Playback speed">${[1,4,12,30,60].map(n =>
            '<option value="'+n+'" '+(n===12?'selected':'')+'>'+n+' writes/s</option>').join('')}</select>
        </div>
      </div>`;
    box.hidden=false;
    const get = selector => box.querySelector(selector);
    const canvas=get('canvas'), play=get('.mo-play'), back=get('.mo-back'), next=get('.mo-next');
    const scrub=get('input'), rate=get('.mo-bar select'), output=get('output');
    const pick=get('.mo-returns select');
    const choices=[...box.querySelectorAll('.mo-trace button')];
    const modes=[...box.querySelectorAll('.mo-mode button')], origin=get('.mo-origin');
    const locate=get('.mo-where span'), progress=get('.mo-where span:last-child'), values=get('.mo-values');
    let mode='overhead', coords=chart(observers[0]);
    const x = w => 2 + 236*(w-1)/Math.max(1,s.writes-1);
    const locals = [...box.querySelectorAll('.mo-local')].map((div,i) => {
      const rows = panel.local?.[i];
      const svg = div.querySelector('svg');
      const ticks = (rows || []).map((row,j) => {
        const value = row[signIndex];
        return value ? 'M'+x(j+1).toFixed(2)+' 13v'+(value>0 ? '-9' : '9') : '';
      }).join('');
      svg.innerHTML='<path d="M2 13h236" stroke="#356064"/><path d="'+ticks+'" stroke="#83d4d8"/><line y1="0" y2="26" stroke="#fff" stroke-width="2"/>';
      const cursor=svg.querySelector('line');
      const [write,time]=div.querySelectorAll('.mo-time span');
      return w => {
        const row=rows?.[w-1];
        write.textContent='Write '+int(w);
        time.textContent='t = '+(w*dt).toFixed(3);
        div.querySelector('.mo-load').textContent = row ? 'Load  '+row.slice(0,4).join('→') : 'No local readings';
        const sign = row?.[signIndex];
        div.querySelector('.mo-hand').textContent = name+' hand '+(sign==null ? 'unavailable' : sign>0 ? '+' : sign<0 ? '−' : '∅');
        cursor.setAttribute('x1',x(w)); cursor.setAttribute('x2',x(w));
      };
    });
    let t, track, path, color, timer;
    function paint() {
      let count=0;
      while (count<path.hops.length && path.hops[count].write<=t) count++;
      const ended=track && t>=track.ending.write ? track.ending.kind : '';
      const at=path.hops[count-1] || (track?.trips && {home:0,next:path.start});
      if (!track) locate.textContent='No proposed route';
      else if (track.trips) locate.textContent='Contact record · '+(t===track.first?'start at A':at.home===0?'back at A':'home '+int(at.home));
      else if (!at) locate.textContent='First move at write '+int(track.first);
      else if (ended==='cancellation') locate.textContent='Cancelled · last home '+int(at.home);
      else if (ended==='meeting') locate.textContent='Same sign · identity lost';
      else if (ended==='stop') locate.textContent='Record ends · home '+int(at.home);
      else locate.textContent='Proposed path · home '+int(at.home);
      progress.textContent=!track ? '' : track.trips ?
        track.trips.filter(r=>r.departure<t || t===track.first && r===track.trips[0])
          .map(r=>Math.min(t,r.arrival)-r.departure).join(' + ')+' ticks at A' :
        ended && track.ending.contact != null ?
        'Write '+int(track.ending.write)+' · contact '+int(track.ending.contact) :
        int(count)+' / '+int(path.hops.length)+' moves';
      values.textContent='';
      if (at && mode!=='overhead') {
        const p=coords(at.next.point);
        const angle=p.angle===null ? '—' : (Math.round(p.angle*1800/Math.PI+3600)%3600/10).toFixed(1)+'°';
        const fmt=v=>v===null?'—':v.toFixed(3);
        values.textContent=(ended?'Last · ':'')+(mode==='xy' ?
          'x '+fmt(p.x)+' · y '+fmt(p.y) : 'r '+fmt(p.r)+' rad · φ '+angle);
      }
      canvas.setAttribute('aria-label', maps[mode]+'. '+locate.textContent+'. '+values.textContent+' '+progress.textContent+'.');
      drawMap(canvas,s.level,observers,path,count,ended,color,mode,coords);
      output.value='Write '+int(t)+' / '+int(Number(scrub.max));
      scrub.value=t;
      scrub.setAttribute('aria-valuetext',output.value);
      back.disabled=t===Number(scrub.min);
      next.disabled=t===Number(scrub.max);
      for (const update of locals) update(t);
    }
    function stop() {
      clearTimeout(timer);
      timer=null;
      play.textContent='Play';
    }
    function seek(w) {stop();t=Math.max(Number(scrub.min),Math.min(Number(scrub.max),w));paint();}
    function choose(i) {
      if (i>=0) pick.value='';
      track=i<0 ? trips[Number(pick.value)] : tracks[i];
      path=track ? route(track,s.level) : {hops:[]};
      scrub.min=track?.trips ? track.first : 1;
      scrub.max=track?.trips ? track.ending.write : s.writes;
      if (track?.trips) {
        const fromA=chart(observers[0]);
        const extent=Math.max(...path.hops.map(h=>fromA(h.next.point).r));
        path.focus=[.08,.16,.4,.8,1.6].find(r=>r>=extent*1.15) || Math.PI;
      }
      color=track?.sign>0 ? '#ffc57c' : '#b8b1ff';
      box.style.setProperty('--trace',color);
      choices.forEach((b,j) => b.setAttribute('aria-pressed',String(i===j)));
      seek(track?.first || 1);
    }
    choices.forEach((b,i) => b.onclick=()=>choose(i));
    pick.onchange=()=>choose(pick.value==='' ? Math.max(0,tracks.findIndex(r=>r.preferred)) : -1);
    if (!tracks.length) get('.mo-trace').hidden=true;
    function redraw() {
      modes.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.view===mode)));
      origin.hidden=mode==='overhead';
      box.dataset.map=mode;
      coords=chart(observers[Number(origin.value)]);
      path.base=null;
      paint();
    }
    modes.forEach(b => b.onclick=()=>{mode=b.dataset.view;redraw();});
    origin.onchange=redraw;
    scrub.oninput=()=>seek(scrub.valueAsNumber);
    back.onclick=()=>seek(t-1);
    next.onclick=()=>seek(t+1);
    play.onclick=()=>{
      if (timer) return stop();
      const end=track?.ending.write || s.writes;
      if (t>=end) seek(track?.first || 1);
      play.textContent='Pause';
      function advance() {
        if (t<end) { t++; paint(); }
        if (t>=end) stop();
        else timer=setTimeout(advance,1000/Number(rate.value));
      }
      timer=setTimeout(advance,1000/Number(rate.value));
    };
    const observer = new ResizeObserver(paint);
    dispose = () => { stop(); observer.disconnect(); };
    choose(Math.max(0,tracks.findIndex(r=>r.preferred)));
    observer.observe(canvas);
  }

  return {show};
})();
